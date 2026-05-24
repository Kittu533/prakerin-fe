<template>
  <div class="login-bg min-h-screen w-full flex items-center justify-center p-4 relative">

    <!-- Container Utama -->
    <div class="w-full max-w-[440px]">
      <!-- Logo & Judul -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center mb-4">
          <img
            src="~/assets/img/logo-skanda.png"
            alt="Logo SMKN 2 Wonogiri"
            class="w-20 h-20 object-contain drop-shadow-lg"
          />
        </div>
        <h1 class="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
          SIM Prakerin
        </h1>
        <p class="text-sm text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
          SMK Negeri 2 Wonogiri
        </p>
      </div>

      <!-- Kartu Login -->
      <div
        class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-3xl shadow-2xl shadow-slate-200/60 dark:shadow-black/30 border border-white/80 dark:border-slate-800 overflow-hidden"
      >
        <!-- Header Kartu -->
        <div class="px-8 pt-8 pb-6">
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Selamat Datang</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Masuk ke akun Anda untuk mengakses sistem
          </p>
        </div>

        <!-- Notifikasi Error -->
        <transition
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 -translate-y-2"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 -translate-y-2"
        >
          <div
            v-if="errorMessage"
            class="mx-8 mb-2 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200/80 dark:border-red-800/30 rounded-2xl"
          >
            <div class="flex items-start gap-3">
              <Icon name="lucide:alert-circle" class="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p class="text-sm font-medium text-red-600 dark:text-red-400 leading-snug">
                {{ errorMessage }}
              </p>
            </div>
          </div>
        </transition>

        <!-- Formulir -->
        <div class="px-8 pb-8">
          <form @submit.prevent="handleSubmit" class="space-y-5">
            <!-- Identitas -->
            <div class="space-y-2">
              <label
                for="identifier"
                class="text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Email / NIS / NIP
              </label>
              <div class="relative group">
                <div
                  class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none"
                >
                  <Icon
                    name="lucide:user"
                    class="w-[18px] h-[18px] text-slate-400 group-focus-within:text-sky-500 transition-colors"
                  />
                </div>
                <input
                  id="identifier"
                  v-model="form.identifier"
                  type="text"
                  placeholder="Masukkan email, NIS, atau NIP"
                  class="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-800 dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-all text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  required
                  :disabled="isLoading || !isHydrated"
                  autocomplete="username"
                />
              </div>
            </div>

            <!-- Kata Sandi -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <label
                  for="password"
                  class="text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Kata Sandi
                </label>
                <a
                  href="#"
                  class="text-xs font-semibold text-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
                >
                  Lupa kata sandi?
                </a>
              </div>
              <div class="relative group">
                <div
                  class="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none"
                >
                  <Icon
                    name="lucide:lock"
                    class="w-[18px] h-[18px] text-slate-400 group-focus-within:text-sky-500 transition-colors"
                  />
                </div>
                <input
                  id="password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  placeholder="Masukkan kata sandi"
                  class="w-full pl-11 pr-12 py-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-slate-800 dark:text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-all text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  required
                  :disabled="isLoading || !isHydrated"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  @click="togglePasswordVisibility"
                  class="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  :disabled="isLoading || !isHydrated"
                  :aria-label="showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                >
                  <Icon
                    :name="showPassword ? 'lucide:eye-off' : 'lucide:eye'"
                    class="w-[18px] h-[18px]"
                  />
                </button>
              </div>
            </div>

            <!-- Ingat Saya -->
            <div class="flex items-center gap-2.5">
              <input
                id="remember"
                v-model="form.rememberMe"
                type="checkbox"
                class="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-sky-500 focus:ring-sky-500/30 cursor-pointer"
              />
              <label
                for="remember"
                class="text-sm text-slate-600 dark:text-slate-400 cursor-pointer select-none"
              >
                Ingat saya
              </label>
            </div>

            <!-- Tombol Masuk -->
            <button
              type="submit"
              :disabled="isLoading || !isHydrated"
              class="w-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 active:from-sky-700 active:to-sky-800 text-white font-semibold py-3.5 rounded-2xl transition-all shadow-lg shadow-sky-500/30 hover:shadow-sky-500/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-y-0 flex items-center justify-center gap-2.5 text-sm"
            >
              <Icon
                v-if="isLoading"
                name="lucide:loader-circle"
                class="w-[18px] h-[18px] animate-spin"
              />
              <Icon v-else name="lucide:log-in" class="w-[18px] h-[18px]" />
              <span>{{ isLoading ? 'Sedang masuk...' : 'Masuk' }}</span>
            </button>
          </form>
        </div>

        <!-- Footer Kartu -->
        <div
          class="px-8 py-4 bg-slate-50/80 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800/60"
        >
          <p class="text-xs text-center text-slate-400 dark:text-slate-500">
            &copy; 2026 SIM Prakerin &mdash; SMK Negeri 2 Wonogiri
          </p>
        </div>
      </div>

      <!-- Teks Bantuan -->
      <p class="text-xs text-center text-slate-400 dark:text-slate-600 mt-5">
        Butuh bantuan? Hubungi administrator sekolah
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useAuth } from '~/composables/auth/use-auth';
import { useSweetAlert } from '~/composables/use-sweet-alert';

definePageMeta({
  layout: false,
});

useHead({
  title: 'Masuk | SIM Prakerin - SMK Negeri 2 Wonogiri',
  meta: [
    { name: 'password-manager', content: 'false' },
    { name: 'save-password', content: 'false' },
  ],
});

const { login, getDashboardRoute } = useAuth();
const { showSuccess, showError } = useSweetAlert();

const form = reactive({
  identifier: '',
  password: '',
  rememberMe: false,
});

const isLoading = ref(false);
const errorMessage = ref('');
const showPassword = ref(false);
const isHydrated = ref(false);
let isUnmounted = false;

onMounted(() => {
  isHydrated.value = true;
});

onUnmounted(() => {
  isUnmounted = true;
});

function togglePasswordVisibility() {
  showPassword.value = !showPassword.value;
}

async function handleSubmit() {
  errorMessage.value = '';
  isLoading.value = true;

  try {
    const result = await login({
      identifier: form.identifier,
      password: form.password,
    });

    if (result.success) {
      await showSuccess(
        'Login Berhasil!',
        'Selamat datang kembali! Anda akan diarahkan ke dashboard.',
        { timer: 2000 },
      );

      const dashboardRoute = getDashboardRoute();
      await navigateTo(dashboardRoute);
    } else {
      const isDeactivated =
        result.message?.toLowerCase().includes('nonaktif') ||
        result.message?.toLowerCase().includes('deactivated') ||
        result.message?.toLowerCase().includes('aktif');

      if (isDeactivated) {
        await showError(
          'Akun Dinonaktifkan',
          result.message || 'Akun Anda telah dinonaktifkan. Silakan hubungi admin.',
        );
      } else {
        errorMessage.value = result.message || 'Identitas atau kata sandi salah.';
        await showError('Login Gagal', errorMessage.value);
      }
    }
  } catch (error: any) {
    if (!isUnmounted) {
      await showError(
        'Terjadi Kesalahan',
        'Terjadi kesalahan sistem. Silakan coba lagi nanti.',
      );
    }
    console.error('[Login] Error:', error);
  } finally {
    if (!isUnmounted) {
      isLoading.value = false;
    }
  }
}
</script>

<style scoped>
/* Fine grid + radial vignette - light mode */
.login-bg {
  background-color: #f1f5f9;
  background-image:
    radial-gradient(ellipse 75% 75% at 50% 50%, rgba(248, 250, 252, 0.85) 0%, transparent 100%),
    linear-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 184, 0.35) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px, 28px 28px;
}

/* Dark mode */
:root.dark .login-bg,
.dark .login-bg {
  background-color: #0f172a;
  background-image:
    radial-gradient(ellipse 75% 75% at 50% 50%, rgba(15, 23, 42, 0.6) 0%, transparent 100%),
    linear-gradient(rgba(51, 65, 85, 0.5) 1px, transparent 1px),
    linear-gradient(90deg, rgba(51, 65, 85, 0.5) 1px, transparent 1px);
  background-size: 100% 100%, 28px 28px, 28px 28px;
}
</style>
