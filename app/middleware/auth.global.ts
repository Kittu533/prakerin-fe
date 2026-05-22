/**
 * Global Auth Middleware
 *
 * Berjalan setelah plugin auth.client.ts selesai (Nuxt menjamin urutan ini).
 * Pada saat middleware ini berjalan, store sudah diisi oleh plugin (atau kosong
 * kalau refresh gagal).
 *
 * Middleware ini TIDAK lagi memanggil initializeFromLocalStorage() karena
 * token tidak disimpan di cookie — semua bootstrap dilakukan oleh plugin.
 *
 * CATATAN KEAMANAN:
 * Role check di sini berbasis JWT payload yang di-decode client-side.
 * Ini hanya untuk UX routing — bukan pengganti otorisasi backend.
 * Setiap API call tetap diverifikasi oleh middleware authenticate() di backend.
 */
import { useDataStore } from "~/stores/data-store";

export default defineNuxtRouteMiddleware((to) => {
  const publicPages = ["/login", "/register", "/", "/about", "/storage-health"];

  // Skip untuk halaman publik dan SSR (token hanya ada di client memory)
  if (publicPages.includes(to.path) || !import.meta.client) {
    return;
  }

  const dataStore = useDataStore();

  // Jika token tidak ada di memory → redirect ke login
  // (plugin sudah mencoba silent refresh sebelum ini)
  if (!dataStore.token || !dataStore.jwtPayload) {
    if (import.meta.dev) {
      console.debug("[Auth Middleware] Tidak ada token di memory → redirect login");
    }
    return navigateTo("/login");
  }

  // Cek expiry berdasarkan claim exp di payload
  const now = Math.floor(Date.now() / 1000);
  if (dataStore.jwtPayload.exp && now >= dataStore.jwtPayload.exp) {
    if (import.meta.dev) {
      console.debug("[Auth Middleware] Token expired → clear auth, redirect login");
    }
    dataStore.clearAuth();
    return navigateTo("/login");
  }

  // ─── Role-based route protection ───────────────────────────────────────────
  // CATATAN: Role diambil dari JWT payload yang di-decode lokal.
  // Ini hanya mencegah user masuk ke halaman yang salah di FE —
  // bukan pengganti authorize() middleware di backend.
  const role = dataStore.userRole;
  const path = to.path;

  const getDashboardRoute = (): string => {
    switch (role) {
      case "admin":       return "/admin";
      case "guru":        return "/guru";
      case "siswa":       return "/siswa";
      case "tata_usaha":  return "/tata-usaha";
      default:            return "/login";
    }
  };

  if (path.startsWith("/admin")      && role !== "admin")      return navigateTo(getDashboardRoute());
  if (path.startsWith("/guru")       && role !== "guru")       return navigateTo(getDashboardRoute());
  if (path.startsWith("/siswa")      && role !== "siswa")      return navigateTo(getDashboardRoute());
  if (path.startsWith("/tata-usaha") && role !== "tata_usaha") return navigateTo(getDashboardRoute());
});
