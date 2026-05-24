<template>
    <div class="space-y-6">
        <!-- ============================================================
             HERO / WELCOME — gradient + greeting + ringkasan hari ini
        ============================================================ -->
        <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-6 text-white shadow-lg lg:p-8">
            <!-- Decorative blobs -->
            <div class="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl"></div>
            <div class="pointer-events-none absolute -bottom-16 -left-8 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl"></div>

            <div class="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div class="min-w-0">
                    <p class="text-sm font-medium text-emerald-100">{{ greeting }}, 👋</p>
                    <h1 class="mt-1 text-2xl font-black tracking-tight lg:text-3xl">
                        {{ userName }}
                    </h1>
                    <p class="mt-1 text-sm text-emerald-100/90">{{ todayLabel }} • Panel Administrasi Surat</p>
                </div>

                <!-- Mini summary (desktop only) -->
                <div class="grid grid-cols-3 gap-3 lg:gap-4">
                    <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm ring-1 ring-white/20">
                        <p class="text-[10px] font-bold uppercase tracking-wider text-emerald-100">Surat Masuk</p>
                        <p class="mt-1 text-2xl font-black">{{ todayCounts.suratMasuk }}</p>
                        <p class="text-[10px] text-emerald-100/80">hari ini</p>
                    </div>
                    <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm ring-1 ring-white/20">
                        <p class="text-[10px] font-bold uppercase tracking-wider text-emerald-100">Surat Keluar</p>
                        <p class="mt-1 text-2xl font-black">{{ todayCounts.suratKeluar }}</p>
                        <p class="text-[10px] text-emerald-100/80">hari ini</p>
                    </div>
                    <div class="rounded-2xl bg-white/15 px-4 py-3 backdrop-blur-sm ring-1 ring-white/20">
                        <p class="text-[10px] font-bold uppercase tracking-wider text-emerald-100">Disposisi</p>
                        <p class="mt-1 text-2xl font-black">{{ todayCounts.disposisiPending }}</p>
                        <p class="text-[10px] text-emerald-100/80">pending</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- ============================================================
             QUICK ACTIONS — di atas, akses cepat sebelum browsing data
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="mb-4 flex items-center justify-between">
                <div>
                    <h3 class="text-sm font-bold text-slate-900">Aksi Cepat</h3>
                    <p class="mt-0.5 text-xs text-slate-500">Buka modul yang sering kamu pakai</p>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <NuxtLink
                    v-for="action in quickActions"
                    :key="action.to"
                    :to="action.to"
                    class="group relative flex flex-col items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/40 p-4 transition-all hover:-translate-y-0.5 hover:border-slate-200 hover:bg-white hover:shadow-md"
                >
                    <span
                        class="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform group-hover:scale-110"
                        :class="action.iconClass"
                    >
                        <Icon :name="action.icon" class="h-6 w-6" />
                    </span>
                    <span class="text-center text-xs font-bold text-slate-700">{{ action.label }}</span>
                    <span
                        v-if="action.badge !== undefined && action.badge > 0"
                        class="absolute right-2 top-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white"
                    >
                        {{ action.badge }}
                    </span>
                </NuxtLink>
            </div>
        </div>

        <!-- ============================================================
             STAT CARDS — 4 metric utama dengan trend & icon menonjol
        ============================================================ -->
        <div v-if="loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <USkeleton v-for="i in 4" :key="i" class="h-32 rounded-2xl" />
        </div>
        <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NuxtLink
                v-for="stat in stats"
                :key="stat.label"
                :to="stat.to"
                class="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
                <!-- Decorative corner blob -->
                <div
                    class="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full opacity-10 blur-xl transition-opacity group-hover:opacity-20"
                    :class="stat.bg"
                ></div>

                <div class="relative">
                    <div class="flex items-start justify-between">
                        <span
                            class="flex h-11 w-11 items-center justify-center rounded-xl"
                            :class="stat.bg"
                        >
                            <Icon :name="stat.icon" class="h-5 w-5" :class="stat.color" />
                        </span>
                        <Icon name="lucide:arrow-up-right" class="h-4 w-4 text-slate-300 transition-colors group-hover:text-slate-600" />
                    </div>
                    <p class="mt-4 text-3xl font-black tracking-tight text-slate-900">{{ stat.value }}</p>
                    <p class="mt-1 text-sm font-medium text-slate-500">{{ stat.label }}</p>
                    <p class="mt-2 text-[11px] text-slate-400">{{ stat.hint }}</p>
                </div>
            </NuxtLink>
        </div>

        <!-- ============================================================
             RECENT ACTIVITY — Surat Masuk & Disposisi
        ============================================================ -->
        <div class="grid gap-4 lg:grid-cols-2 lg:gap-6">
            <!-- Surat Masuk Terbaru -->
            <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div class="flex items-center gap-2.5">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                            <Icon name="lucide:inbox" class="h-4 w-4" />
                        </span>
                        <h3 class="text-sm font-bold text-slate-900">Surat Masuk Terbaru</h3>
                    </div>
                    <UButton variant="ghost" color="primary" size="xs" trailing-icon="lucide:arrow-right" to="/tata-usaha/surat-masuk">
                        Lihat Semua
                    </UButton>
                </div>

                <div v-if="loading" class="space-y-2 p-4">
                    <USkeleton v-for="i in 3" :key="i" class="h-16 rounded-xl" />
                </div>
                <div v-else-if="!recentSuratMasuk.length" class="flex flex-col items-center py-12 text-center">
                    <span class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                        <Icon name="lucide:mail-open" class="h-7 w-7" />
                    </span>
                    <p class="mt-3 text-sm font-bold text-slate-700">Belum ada surat masuk</p>
                    <p class="mt-1 text-xs text-slate-500">Surat masuk yang baru ditambahkan akan tampil di sini.</p>
                </div>
                <div v-else class="divide-y divide-slate-100">
                    <NuxtLink
                        v-for="surat in recentSuratMasuk"
                        :key="surat.id"
                        to="/tata-usaha/surat-masuk"
                        class="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/60"
                    >
                        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Icon name="lucide:mail" class="h-4 w-4" />
                        </span>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-2">
                                <p class="truncate text-sm font-bold text-slate-900">{{ surat.nomor_surat }}</p>
                                <UBadge :color="getStatusColor(surat.status)" variant="subtle" size="xs">
                                    {{ surat.status }}
                                </UBadge>
                            </div>
                            <p class="mt-0.5 truncate text-xs text-slate-500">{{ surat.asal_surat }}</p>
                            <p class="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                                <Icon name="lucide:calendar" class="h-3 w-3" />
                                {{ formatDate(surat.tanggal_surat) }}
                            </p>
                        </div>
                    </NuxtLink>
                </div>
            </div>

            <!-- Disposisi Mendatang -->
            <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                    <div class="flex items-center gap-2.5">
                        <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                            <Icon name="lucide:clock" class="h-4 w-4" />
                        </span>
                        <h3 class="text-sm font-bold text-slate-900">Disposisi Mendatang</h3>
                    </div>
                    <UButton variant="ghost" color="primary" size="xs" trailing-icon="lucide:arrow-right" to="/tata-usaha/disposisi">
                        Lihat Semua
                    </UButton>
                </div>

                <div v-if="loading" class="space-y-2 p-4">
                    <USkeleton v-for="i in 3" :key="i" class="h-16 rounded-xl" />
                </div>
                <div v-else-if="!upcomingDisposisi.length" class="flex flex-col items-center py-12 text-center">
                    <span class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                        <Icon name="lucide:check-circle-2" class="h-7 w-7" />
                    </span>
                    <p class="mt-3 text-sm font-bold text-slate-700">Tidak ada disposisi mendatang</p>
                    <p class="mt-1 text-xs text-slate-500">Tugas disposisi yang punya batas waktu akan muncul di sini.</p>
                </div>
                <div v-else class="divide-y divide-slate-100">
                    <NuxtLink
                        v-for="disposisi in upcomingDisposisi"
                        :key="disposisi.id"
                        to="/tata-usaha/disposisi"
                        class="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/60"
                        :class="{ 'bg-rose-50/30': isDisposisiOverdue(disposisi.batas_waktu) }"
                    >
                        <span
                            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                            :class="isDisposisiOverdue(disposisi.batas_waktu) ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'"
                        >
                            <Icon name="lucide:file-signature" class="h-4 w-4" />
                        </span>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center justify-between gap-2">
                                <p class="truncate text-sm font-bold text-slate-900">{{ disposisi.nomor_surat }}</p>
                                <UBadge :color="getPrioritasColor(disposisi.prioritas)" variant="subtle" size="xs">
                                    {{ disposisi.prioritas }}
                                </UBadge>
                            </div>
                            <p class="mt-0.5 truncate text-xs text-slate-500">{{ disposisi.perihal }}</p>
                            <p
                                class="mt-1 flex items-center gap-1 text-[11px]"
                                :class="isDisposisiOverdue(disposisi.batas_waktu) ? 'font-bold text-rose-600' : 'text-slate-400'"
                            >
                                <Icon name="lucide:alarm-clock" class="h-3 w-3" />
                                {{ disposisiDeadlineLabel(disposisi.batas_waktu) }}
                            </p>
                        </div>
                    </NuxtLink>
                </div>
            </div>
        </div>

        <!-- ============================================================
             REKAP SURAT — period filter + 3 stat cards + MoU expired alert
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-center gap-2.5">
                    <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                        <Icon name="lucide:bar-chart-3" class="h-4 w-4" />
                    </span>
                    <div>
                        <h3 class="text-sm font-bold text-slate-900">Rekap Surat</h3>
                        <p class="mt-0.5 text-[11px] text-slate-500">
                            {{ rekapData?.periode?.label ?? "Memuat..." }}
                        </p>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <USelect
                        v-model="rekapBulan"
                        :items="bulanOptions"
                        size="sm"
                        class="w-32"
                        @update:model-value="fetchRekapData"
                    />
                    <USelect
                        v-model="rekapTahun"
                        :items="tahunOptions"
                        size="sm"
                        class="w-24"
                        @update:model-value="fetchRekapData"
                    />
                    <UButton
                        variant="outline"
                        color="neutral"
                        size="sm"
                        icon="lucide:refresh-cw"
                        :loading="loadingRekap"
                        @click="fetchRekapData"
                    >
                        Refresh
                    </UButton>
                </div>
            </div>

            <div class="p-5">
                <div v-if="loadingRekap" class="grid gap-3 sm:grid-cols-3">
                    <USkeleton v-for="i in 3" :key="i" class="h-28 rounded-2xl" />
                </div>

                <div v-else-if="rekapData" class="space-y-4">
                    <!-- 3 mini stat cards — masing-masing breakdown -->
                    <div class="grid gap-3 sm:grid-cols-3">
                        <div class="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-blue-100/40 p-4 transition-all hover:shadow-md">
                            <div class="flex items-center justify-between">
                                <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                                    <Icon name="lucide:inbox" class="h-4 w-4" />
                                </div>
                                <UBadge color="info" variant="subtle" size="xs">{{ rekapData.surat_masuk.total }}</UBadge>
                            </div>
                            <p class="mt-3 text-xs font-bold uppercase tracking-wider text-blue-600">Surat Masuk</p>
                            <p class="mt-1 text-2xl font-black text-blue-900">{{ rekapData.surat_masuk.total }}</p>
                            <div class="mt-3 space-y-1.5 text-[11px]">
                                <div class="flex items-center justify-between text-blue-700">
                                    <span>Belum ditindaklanjuti</span>
                                    <strong>{{ rekapData.surat_masuk.belum_ditindaklanjuti }}</strong>
                                </div>
                                <div class="flex items-center justify-between text-blue-700">
                                    <span>Sudah selesai</span>
                                    <strong>{{ rekapData.surat_masuk.sudah_selesai }}</strong>
                                </div>
                            </div>
                        </div>

                        <div class="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-emerald-100/40 p-4 transition-all hover:shadow-md">
                            <div class="flex items-center justify-between">
                                <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                                    <Icon name="lucide:send" class="h-4 w-4" />
                                </div>
                                <UBadge color="success" variant="subtle" size="xs">{{ rekapData.surat_keluar.total }}</UBadge>
                            </div>
                            <p class="mt-3 text-xs font-bold uppercase tracking-wider text-emerald-600">Surat Keluar</p>
                            <p class="mt-1 text-2xl font-black text-emerald-900">{{ rekapData.surat_keluar.total }}</p>
                            <div class="mt-3 space-y-1.5 text-[11px]">
                                <div class="flex items-center justify-between text-emerald-700">
                                    <span>Draft</span>
                                    <strong>{{ rekapData.surat_keluar.draft }}</strong>
                                </div>
                                <div class="flex items-center justify-between text-emerald-700">
                                    <span>Terkirim</span>
                                    <strong>{{ rekapData.surat_keluar.terkirim }}</strong>
                                </div>
                            </div>
                        </div>

                        <div class="group rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-amber-100/40 p-4 transition-all hover:shadow-md">
                            <div class="flex items-center justify-between">
                                <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                                    <Icon name="lucide:file-signature" class="h-4 w-4" />
                                </div>
                                <UBadge color="warning" variant="subtle" size="xs">{{ rekapData.disposisi.total }}</UBadge>
                            </div>
                            <p class="mt-3 text-xs font-bold uppercase tracking-wider text-amber-700">Disposisi</p>
                            <p class="mt-1 text-2xl font-black text-amber-900">{{ rekapData.disposisi.total }}</p>
                            <div class="mt-3 space-y-1.5 text-[11px]">
                                <div class="flex items-center justify-between text-amber-700">
                                    <span>Pending</span>
                                    <strong>{{ rekapData.disposisi.pending }}</strong>
                                </div>
                                <div class="flex items-center justify-between text-amber-700">
                                    <span>Selesai</span>
                                    <strong>{{ rekapData.disposisi.selesai }}</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- MoU akan expired alert -->
                    <div
                        v-if="rekapData.mou_akan_expired.length > 0"
                        class="rounded-2xl border border-rose-200 bg-rose-50 p-4"
                    >
                        <div class="flex items-start gap-3">
                            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                                <Icon name="lucide:alert-triangle" class="h-4 w-4" />
                            </span>
                            <div class="min-w-0 flex-1">
                                <p class="text-sm font-bold text-rose-900">
                                    {{ rekapData.mou_akan_expired.length }} MoU akan berakhir dalam 30 hari ke depan
                                </p>
                                <p class="mt-0.5 text-xs text-rose-700">Segera koordinasikan perpanjangan dengan perusahaan terkait.</p>
                                <ul class="mt-3 space-y-1.5">
                                    <li
                                        v-for="mou in rekapData.mou_akan_expired"
                                        :key="mou.id_mou"
                                        class="flex items-center justify-between gap-3 rounded-lg bg-white/70 px-3 py-2 text-xs"
                                    >
                                        <span class="truncate font-semibold text-rose-900">{{ mou.perusahaan }}</span>
                                        <span class="shrink-0 font-medium text-rose-600">{{ formatDateShort(mou.berakhir) }}</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- All clear -->
                    <div
                        v-else
                        class="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
                    >
                        <Icon name="lucide:check-circle-2" class="h-4 w-4" />
                        <span>Tidak ada MoU yang akan kedaluwarsa dalam 30 hari ke depan.</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import {
    useTUDashboard,
    type TUDashboardStats,
    type TURekapSurat,
} from "~/composables/api/use-tu-dashboard";
import { useDataStore } from "~/stores/data-store";

definePageMeta({ layout: "tata-usaha" });

const { getStats, getRekapSurat } = useTUDashboard();
const dataStore = useDataStore();

const loading = ref(true);
const loadingRekap = ref(false);
const statsData = ref<TUDashboardStats | null>(null);
const rekapData = ref<TURekapSurat | null>(null);

const rekapBulan = ref(new Date().getMonth() + 1);
const rekapTahun = ref(new Date().getFullYear());

// =====================
// Greeting & user info
// =====================
const greeting = computed(() => {
    const h = new Date().getHours();
    if (h < 11) return "Selamat pagi";
    if (h < 15) return "Selamat siang";
    if (h < 18) return "Selamat sore";
    return "Selamat malam";
});

const userName = computed(() => {
    const profile = dataStore.profile;
    if (profile?.identifier) {
        return profile.identifier
            .split("@")[0]
            .replace(/[._-]/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return "Tata Usaha";
});

const todayLabel = computed(() => {
    return new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
});

// =====================
// Stats data
// =====================
const todayCounts = computed(() => {
    const s = statsData.value?.statistik;
    return {
        suratMasuk: s?.surat_masuk_hari_ini ?? 0,
        suratKeluar: s?.surat_keluar_hari_ini ?? 0,
        disposisiPending: s?.disposisi_belum_selesai ?? 0,
    };
});

const stats = computed(() => {
    const s = statsData.value?.statistik;
    return [
        {
            label: "Surat Masuk Hari Ini",
            value: s?.surat_masuk_hari_ini ?? 0,
            hint: "Surat baru hari ini",
            icon: "lucide:inbox",
            bg: "bg-blue-100",
            color: "text-blue-600",
            to: "/tata-usaha/surat-masuk",
        },
        {
            label: "Surat Keluar Hari Ini",
            value: s?.surat_keluar_hari_ini ?? 0,
            hint: "Surat dikirim hari ini",
            icon: "lucide:send",
            bg: "bg-emerald-100",
            color: "text-emerald-600",
            to: "/tata-usaha/surat-keluar",
        },
        {
            label: "Disposisi Pending",
            value: s?.disposisi_belum_selesai ?? 0,
            hint: "Menunggu tindak lanjut",
            icon: "lucide:file-clock",
            bg: "bg-amber-100",
            color: "text-amber-600",
            to: "/tata-usaha/disposisi",
        },
        {
            label: "Surat Kesiswaan Bulan Ini",
            value: s?.surat_kesiswaan_bulan_ini ?? 0,
            hint: "Total bulan berjalan",
            icon: "lucide:graduation-cap",
            bg: "bg-violet-100",
            color: "text-violet-600",
            to: "/tata-usaha/surat-kesiswaan",
        },
    ];
});

// =====================
// Quick actions
// =====================
const quickActions = computed(() => [
    {
        to: "/tata-usaha/surat-masuk",
        label: "Surat Masuk",
        icon: "lucide:mail-plus",
        iconClass: "bg-blue-50 text-blue-600",
        badge: undefined as number | undefined,
    },
    {
        to: "/tata-usaha/surat-keluar",
        label: "Surat Keluar",
        icon: "lucide:send",
        iconClass: "bg-emerald-50 text-emerald-600",
        badge: undefined as number | undefined,
    },
    {
        to: "/tata-usaha/disposisi",
        label: "Disposisi",
        icon: "lucide:file-signature",
        iconClass: "bg-amber-50 text-amber-600",
        badge: statsData.value?.statistik?.disposisi_belum_selesai,
    },
    {
        to: "/tata-usaha/surat-kesiswaan",
        label: "Surat Kesiswaan",
        icon: "lucide:graduation-cap",
        iconClass: "bg-violet-50 text-violet-600",
        badge: undefined as number | undefined,
    },
    {
        to: "/tata-usaha/users",
        label: "Kelola Akun",
        icon: "lucide:user-cog",
        iconClass: "bg-sky-50 text-sky-600",
        badge: undefined as number | undefined,
    },
    {
        to: "/tata-usaha/ttd-digital",
        label: "TTD Digital",
        icon: "lucide:signature",
        iconClass: "bg-indigo-50 text-indigo-600",
        badge: undefined as number | undefined,
    },
]);

// =====================
// Lists
// =====================
const recentSuratMasuk = computed(() => statsData.value?.surat_masuk_terbaru || []);
const upcomingDisposisi = computed(() => statsData.value?.disposisi_mendatang || []);

// =====================
// Period filter
// =====================
const bulanOptions = [
    { label: "Januari", value: 1 },
    { label: "Februari", value: 2 },
    { label: "Maret", value: 3 },
    { label: "April", value: 4 },
    { label: "Mei", value: 5 },
    { label: "Juni", value: 6 },
    { label: "Juli", value: 7 },
    { label: "Agustus", value: 8 },
    { label: "September", value: 9 },
    { label: "Oktober", value: 10 },
    { label: "November", value: 11 },
    { label: "Desember", value: 12 },
];

const tahunOptions = computed(() => {
    const current = new Date().getFullYear();
    return [current - 2, current - 1, current, current + 1].map((y) => ({
        label: String(y),
        value: y,
    }));
});

// =====================
// Helpers
// =====================
function formatDate(dateStr: string): string {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function formatDateShort(dateStr: string): string {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function isDisposisiOverdue(batas?: string): boolean {
    if (!batas) return false;
    const end = new Date(batas);
    end.setHours(23, 59, 59, 999);
    return end.getTime() < Date.now();
}

function disposisiDeadlineLabel(batas?: string): string {
    if (!batas) return "Tanpa batas";
    const end = new Date(batas);
    end.setHours(23, 59, 59, 999);
    const days = Math.ceil((end.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (days < 0) return `Terlewat ${Math.abs(days)} hari`;
    if (days === 0) return "Berakhir hari ini";
    if (days === 1) return "Besok";
    if (days <= 7) return `${days} hari lagi`;
    return `Batas: ${formatDate(batas)}`;
}

function getStatusColor(status: string): "success" | "warning" | "error" | "neutral" {
    switch (status) {
        case "terkonfirmasi":
        case "disposisi":
            return "success";
        case "sedang_diproses":
            return "warning";
        case "ditolak":
            return "error";
        default:
            return "neutral";
    }
}

function getPrioritasColor(prioritas: string): "error" | "warning" | "info" | "neutral" {
    switch (prioritas) {
        case "urgent":
        case "segera":
            return "error";
        case "tinggi":
            return "warning";
        case "sedang":
        case "biasa":
            return "info";
        default:
            return "neutral";
    }
}

// =====================
// Fetchers
// =====================
async function fetchDashboardData() {
    loading.value = true;
    try {
        const result = await getStats();
        if (result.success && result.data) {
            statsData.value = result.data;
        }
    } catch (err) {
        console.error("[TUDashboard] Error fetching data:", err);
    } finally {
        loading.value = false;
    }
}

async function fetchRekapData() {
    loadingRekap.value = true;
    try {
        const result = await getRekapSurat(rekapBulan.value, rekapTahun.value);
        if (result.success && result.data) {
            rekapData.value = result.data;
        }
    } catch (err) {
        console.error("[TUDashboard] Error fetching rekap:", err);
    } finally {
        loadingRekap.value = false;
    }
}

onMounted(() => {
    fetchDashboardData();
    fetchRekapData();
});

useHead({ title: "Dashboard | Tata Usaha" });
</script>
