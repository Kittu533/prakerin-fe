/**
 * Auth Init Plugin — Client Only
 *
 * Dijalankan SEKALI saat app pertama kali boot di browser.
 * Nuxt menunggu plugin async ini selesai sebelum menjalankan middleware apapun.
 *
 * Strategi: "Access Token in Memory"
 * - Access token TIDAK pernah disimpan di cookie atau localStorage
 * - Plugin melakukan silent refresh ke backend menggunakan httpOnly refresh-token cookie
 * - Jika refresh berhasil → token disimpan di Pinia memory
 * - Jika refresh gagal  → store kosong → auth.global.ts redirect ke /login
 *
 * Ini menggantikan initializeFromLocalStorage() yang lama.
 */
import axios from 'axios';
import { useDataStore } from '~/stores/data-store';

export default defineNuxtPlugin(async () => {
  const config = useRuntimeConfig();
  const dataStore = useDataStore();

  // Hydrate profile dari cookie lebih awal untuk keperluan tampilan
  // Profile cookie tidak mengandung JWT — aman disimpan di cookie biasa
  dataStore.initializeProfile();

  // Skip refresh jika kita sudah di halaman login (hindari request tidak perlu)
  const route = useRoute();
  const publicPages = ['/login', '/register', '/', '/about', '/storage-health'];
  if (publicPages.includes(route.path)) {
    return;
  }

  try {
    const baseURL = config.public.apiUrl as string;

    // Browser otomatis mengirim httpOnly refresh-token cookie
    const response = await axios.post(
      `${baseURL}/auth/refresh`,
      {},
      { withCredentials: true },
    );

    if (response.data?.success && response.data?.data?.accessToken) {
      // Simpan HANYA di memory — tidak ada cookie, tidak ada localStorage
      dataStore.setToken(response.data.data.accessToken);

      if (import.meta.dev) {
        console.debug('[Auth Plugin] Silent refresh berhasil, token di-set ke memory');
      }
    }
  } catch {
    // Refresh gagal: refresh token tidak ada, expired, atau sudah dirotasi
    // Biarkan store kosong — auth.global.ts akan redirect ke /login
    if (import.meta.dev) {
      console.debug('[Auth Plugin] Silent refresh gagal — user belum login');
    }
  }
});
