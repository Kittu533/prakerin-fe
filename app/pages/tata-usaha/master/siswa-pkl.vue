<template>
    <div class="space-y-5">
        <!-- ============================================================
             HEADER + ACTION BUTTONS
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div class="min-w-0 flex-1 space-y-1.5">
                    <div class="flex items-center gap-2">
                        <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Icon name="lucide:briefcase" class="h-5 w-5" />
                        </span>
                        <h2 class="text-xl font-bold text-slate-900">Monitoring PKL Aktif</h2>
                    </div>
                    <p class="text-sm leading-relaxed text-slate-500">
                        Pantau siswa yang sedang menjalani PKL: perusahaan, guru pembimbing, periode, dan progres.
                        Input dan perbaikan biodata tetap dilakukan dari Master Siswa.
                    </p>
                </div>
                <div class="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                    <UButton
                        color="neutral"
                        variant="outline"
                        icon="lucide:users"
                        class="justify-center"
                        @click="navigateTo('/tata-usaha/master/siswa')"
                    >
                        Master Siswa
                    </UButton>
                    <UButton
                        color="neutral"
                        variant="outline"
                        icon="lucide:filter"
                        class="justify-center"
                        :loading="exporting"
                        @click="exportFilteredData"
                    >
                        Export Filter
                    </UButton>
                    <UButton
                        color="primary"
                        icon="lucide:download"
                        class="justify-center"
                        :loading="exporting"
                        @click="exportAllData"
                    >
                        Export Semua
                    </UButton>
                </div>
            </div>
        </div>

        <!-- ============================================================
             STAT CARDS
        ============================================================ -->
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div
                v-for="card in statCards"
                :key="card.key"
                class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
                <div class="flex items-start justify-between">
                    <div>
                        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">{{ card.label }}</p>
                        <p class="mt-2 text-2xl font-black text-slate-900">
                            <template v-if="loadingStats">
                                <USkeleton class="h-7 w-12" />
                            </template>
                            <template v-else>
                                {{ card.value }}
                            </template>
                        </p>
                        <p class="mt-1 text-[11px] text-slate-400">{{ card.hint }}</p>
                    </div>
                    <span
                        class="flex h-10 w-10 items-center justify-center rounded-xl"
                        :class="card.iconClass"
                    >
                        <Icon :name="card.icon" class="h-5 w-5" />
                    </span>
                </div>
            </div>
        </div>

        <!-- Banner: highlight PKL akan selesai -->
        <div
            v-if="!loadingStats && stats.akan_selesai_30_hari > 0"
            class="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
            <Icon name="lucide:alert-triangle" class="mr-2 inline-block h-4 w-4 align-middle" />
            <strong>{{ stats.akan_selesai_30_hari }}</strong>
            siswa akan selesai PKL dalam 30 hari ke depan. Pastikan dokumen monitoring & pamit sudah disiapkan.
        </div>

        <!-- ============================================================
             FILTERS
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div class="space-y-1.5">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Cari Siswa</label>
                    <UInput
                        v-model="tableSearch"
                        placeholder="Nama, NIS, atau perusahaan..."
                        icon="lucide:search"
                        size="lg"
                        class="w-full"
                    />
                </div>
                <div class="space-y-1.5">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Kelas</label>
                    <USelectMenu
                        v-model="filters.kelas"
                        :items="kelasOptions"
                        value-key="value"
                        label-key="label"
                        size="lg"
                        class="w-full"
                        placeholder="Semua kelas"
                    />
                </div>
                <div class="space-y-1.5">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Perusahaan</label>
                    <USelectMenu
                        v-model="filters.perusahaan"
                        :items="perusahaanOptions"
                        value-key="value"
                        label-key="label"
                        size="lg"
                        class="w-full"
                        placeholder="Semua perusahaan"
                        :search-input="{ placeholder: 'Cari perusahaan...' }"
                    />
                </div>
                <div class="space-y-1.5">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Guru Pembimbing</label>
                    <USelectMenu
                        v-model="filters.guru"
                        :items="guruOptions"
                        value-key="value"
                        label-key="label"
                        size="lg"
                        class="w-full"
                        placeholder="Semua pembimbing"
                        :search-input="{ placeholder: 'Cari guru...' }"
                    />
                </div>
            </div>
            <div class="mt-4 flex items-center justify-between gap-3">
                <p class="text-xs text-slate-400">
                    {{ activeFilterLabel }}
                </p>
                <div class="flex items-center gap-2">
                    <UButton
                        v-if="hasActiveFilters"
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="lucide:x"
                        @click="resetFilters"
                    >
                        Reset
                    </UButton>
                    <UButton
                        variant="outline"
                        color="neutral"
                        size="sm"
                        icon="lucide:refresh-cw"
                        :loading="loading"
                        @click="fetchData"
                    >
                        Refresh
                    </UButton>
                </div>
            </div>
        </div>

        <!-- ============================================================
             TABLE
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h3 class="text-sm font-bold text-slate-900">
                    Daftar Siswa PKL Aktif
                    <span v-if="!loading" class="ml-1 text-slate-400">({{ pagination.total }})</span>
                </h3>
                <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500">Per halaman</span>
                    <USelect
                        :model-value="pagination.limit"
                        :items="pageSizeOptions"
                        size="xs"
                        class="w-20"
                        @update:model-value="changeLimit"
                    />
                </div>
            </div>

            <div v-if="loading" class="space-y-2 p-4">
                <USkeleton v-for="i in 5" :key="i" class="h-14 rounded-lg" />
            </div>

            <div v-else-if="!siswaList.length" class="flex flex-col items-center justify-center py-16 text-center">
                <span class="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                    <Icon name="lucide:inbox" class="h-8 w-8" />
                </span>
                <p class="mt-4 text-sm font-bold text-slate-700">Belum ada siswa PKL aktif</p>
                <p class="mt-1 max-w-md text-xs text-slate-500">
                    Lakukan plotting penempatan PKL dari menu Admin &gt; SIAP PKL &gt; Kelola Tempat PKL
                    setelah memastikan kelayakan siswa di Master Siswa.
                </p>
            </div>

            <UTable
                v-else
                :data="siswaList"
                :columns="columns"
                :ui="{
                    th: 'bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-700 py-3.5',
                    td: 'py-4 align-middle',
                }"
            >
                <template #index-cell="{ row }">
                    <span class="text-xs font-medium text-slate-400">
                        {{ ((pagination.page - 1) * pagination.limit) + row.index + 1 }}
                    </span>
                </template>

                <template #siswa-cell="{ row }">
                    <div class="flex items-center gap-3">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                            {{ getInitials(row.original.nama_siswa) }}
                        </span>
                        <div class="min-w-0">
                            <p class="truncate text-sm font-bold text-slate-900">{{ row.original.nama_siswa }}</p>
                            <div class="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                                <span>{{ row.original.nis }}</span>
                                <span class="text-slate-300">•</span>
                                <span>{{ row.original.kelas?.nama_kelas || '-' }}</span>
                            </div>
                        </div>
                    </div>
                </template>

                <template #perusahaan-cell="{ row }">
                    <div v-if="row.original.penempatan?.[0]" class="min-w-0 max-w-[260px]">
                        <p class="truncate text-sm font-bold text-slate-900">
                            {{ row.original.penempatan[0].perusahaan?.nama_perusahaan || '-' }}
                        </p>
                        <p class="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                            <Icon name="lucide:map-pin" class="mr-0.5 inline-block h-3 w-3 align-text-top" />
                            {{ row.original.penempatan[0].perusahaan?.alamat || 'Alamat belum diisi' }}
                        </p>
                    </div>
                    <span v-else class="text-xs italic text-slate-400">Belum ditempatkan</span>
                </template>

                <template #guru-cell="{ row }">
                    <div v-if="row.original.penempatan?.[0]?.guru" class="min-w-0">
                        <p class="truncate text-sm font-medium text-slate-900">
                            {{ row.original.penempatan[0].guru.nama_guru }}
                        </p>
                        <p class="mt-0.5 text-[11px] text-slate-500">
                            NIP {{ row.original.penempatan[0].guru.nip || '-' }}
                        </p>
                    </div>
                    <span v-else class="text-xs italic text-slate-400">-</span>
                </template>

                <template #periode-cell="{ row }">
                    <div v-if="row.original.penempatan?.[0]" class="space-y-1">
                        <div class="text-xs text-slate-700">
                            {{ formatDateShort(row.original.penempatan[0].tanggal_mulai) }}
                            <span class="text-slate-300">→</span>
                            {{ formatDateShort(row.original.penempatan[0].tanggal_selesai) }}
                        </div>
                        <UBadge
                            :color="getRemainingColor(row.original.penempatan[0].tanggal_selesai)"
                            variant="subtle"
                            size="xs"
                        >
                            {{ getRemainingLabel(row.original.penempatan[0].tanggal_selesai) }}
                        </UBadge>
                    </div>
                    <span v-else class="text-xs italic text-slate-400">-</span>
                </template>

                <template #actions-cell="{ row }">
                    <UButton
                        variant="ghost"
                        color="neutral"
                        size="sm"
                        icon="lucide:eye"
                        @click="viewDetail(row.original)"
                    >
                        Detail
                    </UButton>
                </template>
            </UTable>

            <!-- Pagination -->
            <div
                v-if="!loading && siswaList.length"
                class="border-t border-slate-100"
            >
                <TablePagination
                    :page="pagination.page"
                    :limit="pagination.limit"
                    :total="pagination.total"
                    :total-pages="pagination.totalPages"
                    :page-size-options="pageSizeOptions"
                    @update:page="changePage"
                    @update:limit="changeLimit"
                />
            </div>
        </div>

        <!-- ============================================================
             DETAIL MODAL
        ============================================================ -->
        <UModal
            v-model:open="showDetailModal"
            title="Detail Penempatan PKL"
            :description="detailModalDescription"
            size="xl"
        >
            <template #body>
                <div v-if="selectedSiswa" class="space-y-6 p-6">
                    <!-- Siswa identity -->
                    <div class="flex items-start gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                        <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-base font-bold text-slate-700 shadow-sm ring-1 ring-slate-200">
                            {{ getInitials(selectedSiswa.nama_siswa) }}
                        </span>
                        <div class="min-w-0 flex-1 space-y-1">
                            <h3 class="text-lg font-bold text-slate-900">{{ selectedSiswa.nama_siswa }}</h3>
                            <p class="text-xs text-slate-500">
                                NIS {{ selectedSiswa.nis }}
                                <span v-if="selectedSiswa.nisn" class="text-slate-300"> • NISN {{ selectedSiswa.nisn }}</span>
                            </p>
                            <div class="flex flex-wrap items-center gap-2 pt-1">
                                <UBadge variant="subtle" color="primary" size="xs">
                                    {{ selectedSiswa.kelas?.nama_kelas }}
                                </UBadge>
                                <UBadge variant="subtle" color="neutral" size="xs">
                                    {{ selectedSiswa.kelas?.jurusan?.nama_jurusan }}
                                </UBadge>
                                <UBadge
                                    variant="subtle"
                                    :color="selectedSiswa.jenis_kelamin === 'L' ? 'info' : 'pink' as any"
                                    size="xs"
                                >
                                    {{ selectedSiswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan' }}
                                </UBadge>
                            </div>
                        </div>
                    </div>

                    <!-- Penempatan info -->
                    <template v-if="selectedSiswa.penempatan?.[0]">
                        <!-- Status banner -->
                        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                            <div class="flex items-center justify-between">
                                <div class="flex items-center gap-2">
                                    <Icon name="lucide:circle-check" class="h-5 w-5 text-emerald-600" />
                                    <p class="text-sm font-bold text-emerald-900">Sedang Aktif Melaksanakan PKL</p>
                                </div>
                                <UBadge
                                    :color="getRemainingColor(selectedSiswa.penempatan[0].tanggal_selesai)"
                                    variant="solid"
                                    size="sm"
                                >
                                    {{ getRemainingLabel(selectedSiswa.penempatan[0].tanggal_selesai) }}
                                </UBadge>
                            </div>
                        </div>

                        <!-- Sections -->
                        <div class="space-y-1">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Tempat PKL</p>
                            <div class="rounded-xl border border-slate-100 p-4">
                                <p class="text-sm font-bold text-slate-900">
                                    {{ selectedSiswa.penempatan[0].perusahaan?.nama_perusahaan || '-' }}
                                </p>
                                <p class="mt-1 text-xs text-slate-500">
                                    {{ selectedSiswa.penempatan[0].perusahaan?.alamat || 'Alamat tidak tersedia' }}
                                </p>
                                <div v-if="selectedSiswa.penempatan[0].perusahaan?.no_telepon" class="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                                    <Icon name="lucide:phone" class="h-3.5 w-3.5" />
                                    {{ selectedSiswa.penempatan[0].perusahaan.no_telepon }}
                                </div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div class="space-y-1">
                                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Guru Pembimbing</p>
                                <div class="rounded-xl border border-slate-100 p-4">
                                    <p class="text-sm font-medium text-slate-900">
                                        {{ selectedSiswa.penempatan[0].guru?.nama_guru || '-' }}
                                    </p>
                                    <p class="mt-1 text-xs text-slate-500">
                                        NIP {{ selectedSiswa.penempatan[0].guru?.nip || '-' }}
                                    </p>
                                </div>
                            </div>

                            <div class="space-y-1">
                                <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Periode PKL</p>
                                <div class="rounded-xl border border-slate-100 p-4">
                                    <p class="text-sm font-medium text-slate-900">
                                        {{ formatDate(selectedSiswa.penempatan[0].tanggal_mulai) }}
                                    </p>
                                    <p class="mt-0.5 text-xs text-slate-500">
                                        s.d. {{ formatDate(selectedSiswa.penempatan[0].tanggal_selesai) }}
                                    </p>
                                    <p v-if="selectedSiswa.penempatan[0].tahun_ajaran?.nama_tahun_ajaran" class="mt-1 text-[11px] text-slate-400">
                                        T.A. {{ selectedSiswa.penempatan[0].tahun_ajaran.nama_tahun_ajaran }}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <!-- Kontak siswa -->
                        <div class="space-y-1">
                            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Kontak Siswa</p>
                            <div class="rounded-xl border border-slate-100 p-4">
                                <div class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                    <div class="flex items-center gap-2 text-slate-700">
                                        <Icon name="lucide:phone" class="h-3.5 w-3.5 text-slate-400" />
                                        {{ selectedSiswa.no_hp || '-' }}
                                    </div>
                                    <div class="flex items-center gap-2 text-slate-700">
                                        <Icon name="lucide:mail" class="h-3.5 w-3.5 text-slate-400" />
                                        {{ selectedSiswa.email || '-' }}
                                    </div>
                                </div>
                                <p class="mt-2 text-xs text-slate-600">
                                    <Icon name="lucide:home" class="mr-1 inline-block h-3 w-3 align-text-top text-slate-400" />
                                    {{ selectedSiswa.alamat || 'Alamat belum diisi' }}
                                </p>
                            </div>
                        </div>
                    </template>

                    <div v-else class="flex flex-col items-center py-10 text-center">
                        <Icon name="lucide:info" class="mb-2 h-10 w-10 text-slate-300" />
                        <p class="text-sm text-slate-500">Siswa ini belum memiliki data penempatan PKL aktif.</p>
                    </div>
                </div>
            </template>
            <template #footer>
                <div class="flex items-center justify-end gap-2">
                    <UButton
                        v-if="selectedSiswa"
                        variant="outline"
                        color="neutral"
                        icon="lucide:user"
                        @click="openMasterSiswa"
                    >
                        Buka di Master Siswa
                    </UButton>
                    <UButton variant="solid" color="neutral" @click="showDetailModal = false">
                        Tutup
                    </UButton>
                </div>
            </template>
        </UModal>
    </div>
</template>

<script setup lang="ts">
import TablePagination from "~/components/common/TablePagination.vue";
import {
    useKelasApi,
    useSiswaApi,
    useGuruApi,
    type Siswa,
} from "~/composables/api/use-academic";
import { usePerusahaanApi } from "~/composables/api/use-partner";
import { useServerTableControls } from "~/composables/use-server-table-controls";
import { TABLE_PAGE_SIZE_OPTIONS, normalizeTablePaginationMeta } from "~/utils/table-pagination";

definePageMeta({ layout: "tata-usaha" });

const { getPklStudents, getPklStats } = useSiswaApi();
const { getAll: getAllKelas } = useKelasApi();
const { getAll: getAllGuru } = useGuruApi();
const { getAll: getAllPerusahaan } = usePerusahaanApi();
const toast = useToast();

const ALL = "__all__";
const loading = ref(false);
const loadingStats = ref(false);
const exporting = ref(false);
const showDetailModal = ref(false);
const selectedSiswa = ref<Siswa | null>(null);

const siswaList = ref<Siswa[]>([]);
const stats = ref({
    total_siswa_pkl: 0,
    total_perusahaan: 0,
    total_guru_pembimbing: 0,
    akan_selesai_30_hari: 0,
});

const filters = ref({
    search: "",
    kelas: ALL,
    perusahaan: ALL,
    guru: ALL,
});
const tableControls = useServerTableControls({
    initialPage: 1,
    initialLimit: 10,
    initialSearch: "",
    onChange: async ({ page, limit, search }) => {
        await fetchData({ page, limit, search });
    },
});
const pagination = computed(() => ({
    page: tableControls.page.value,
    limit: tableControls.limit.value,
    total: tableControls.total.value,
    totalPages: tableControls.totalPages.value,
}));
const pageSizeOptions = TABLE_PAGE_SIZE_OPTIONS;
const tableSearch = computed({
    get: () => tableControls.search.value,
    set: (value: string) => {
        tableControls.setSearch(value);
        filters.value.search = value;
    },
});

const kelasOptions = ref<Array<{ label: string; value: string }>>([{ label: "Semua kelas", value: ALL }]);
const guruOptions = ref<Array<{ label: string; value: string }>>([{ label: "Semua pembimbing", value: ALL }]);
const perusahaanOptions = ref<Array<{ label: string; value: string }>>([{ label: "Semua perusahaan", value: ALL }]);

const columns = [
    { accessorKey: "index", header: "No" },
    { accessorKey: "siswa", header: "Siswa" },
    { accessorKey: "perusahaan", header: "Perusahaan" },
    { accessorKey: "guru", header: "Guru Pembimbing" },
    { accessorKey: "periode", header: "Periode PKL" },
    { accessorKey: "actions", header: "Aksi" },
];

const statCards = computed(() => [
    {
        key: "siswa",
        label: "Total Siswa PKL",
        value: stats.value.total_siswa_pkl,
        hint: "Sedang aktif melaksanakan PKL",
        icon: "lucide:users",
        iconClass: "bg-blue-50 text-blue-600",
    },
    {
        key: "perusahaan",
        label: "Perusahaan Mitra",
        value: stats.value.total_perusahaan,
        hint: "Tempat PKL aktif",
        icon: "lucide:building-2",
        iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
        key: "guru",
        label: "Guru Pembimbing",
        value: stats.value.total_guru_pembimbing,
        hint: "Mendampingi siswa PKL",
        icon: "lucide:user-cog",
        iconClass: "bg-purple-50 text-purple-600",
    },
    {
        key: "akan_selesai",
        label: "Akan Selesai (30 hari)",
        value: stats.value.akan_selesai_30_hari,
        hint: "Persiapkan dokumen pamit",
        icon: "lucide:calendar-clock",
        iconClass: "bg-amber-50 text-amber-600",
    },
]);

const hasActiveFilters = computed(() => {
    return (
        Boolean(filters.value.search) ||
        filters.value.kelas !== ALL ||
        filters.value.perusahaan !== ALL ||
        filters.value.guru !== ALL
    );
});

const activeFilterLabel = computed(() => {
    const parts: string[] = [];
    if (filters.value.search) parts.push(`Kata kunci: "${filters.value.search}"`);
    if (filters.value.kelas !== ALL) {
        const k = kelasOptions.value.find((o) => o.value === filters.value.kelas);
        if (k) parts.push(`Kelas: ${k.label}`);
    }
    if (filters.value.perusahaan !== ALL) {
        const p = perusahaanOptions.value.find((o) => o.value === filters.value.perusahaan);
        if (p) parts.push(`Perusahaan: ${p.label}`);
    }
    if (filters.value.guru !== ALL) {
        const g = guruOptions.value.find((o) => o.value === filters.value.guru);
        if (g) parts.push(`Guru: ${g.label}`);
    }
    return parts.length ? parts.join(" • ") : "Tidak ada filter aktif";
});

const detailModalDescription = computed(() =>
    selectedSiswa.value
        ? `Ringkasan penempatan PKL aktif untuk ${selectedSiswa.value.nama_siswa || "siswa terpilih"}.`
        : "Ringkasan penempatan PKL aktif siswa terpilih.",
);

// =====================
// Data parsing helpers
// =====================
function parsePklRows(result: any) {
    const payload = result?.data;
    if (Array.isArray(payload)) {
        return { rows: payload as Siswa[], meta: result?.meta || result?.pagination || null };
    }
    if (Array.isArray(payload?.data)) {
        return {
            rows: payload.data as Siswa[],
            meta: payload.meta || payload.pagination || result?.meta || result?.pagination || null,
        };
    }
    return {
        rows: [] as Siswa[],
        meta: payload?.meta || payload?.pagination || result?.meta || result?.pagination || null,
    };
}

function buildFilterParams() {
    return {
        search: filters.value.search.trim() || undefined,
        id_kelas: filters.value.kelas !== ALL ? filters.value.kelas : undefined,
        id_perusahaan: filters.value.perusahaan !== ALL ? filters.value.perusahaan : undefined,
        id_guru: filters.value.guru !== ALL ? filters.value.guru : undefined,
    };
}

// =====================
// Display helpers
// =====================
function getInitials(name?: string): string {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p.charAt(0).toUpperCase()).join("") || "?";
}

function formatDate(value?: string | Date | null): string {
    if (!value) return "-";
    return new Date(value).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

function formatDateShort(value?: string | Date | null): string {
    if (!value) return "-";
    return new Date(value).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getRemainingDays(endDate?: string | Date | null): number | null {
    if (!endDate) return null;
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    const now = new Date();
    return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getRemainingLabel(endDate?: string | Date | null): string {
    const days = getRemainingDays(endDate);
    if (days === null) return "-";
    if (days < 0) return "Sudah berakhir";
    if (days === 0) return "Berakhir hari ini";
    if (days <= 7) return `Sisa ${days} hari`;
    if (days <= 30) return `Sisa ${days} hari`;
    return `Sisa ${days} hari`;
}

function getRemainingColor(endDate?: string | Date | null): "error" | "warning" | "success" | "neutral" {
    const days = getRemainingDays(endDate);
    if (days === null) return "neutral";
    if (days < 0) return "neutral";
    if (days <= 7) return "error";
    if (days <= 30) return "warning";
    return "success";
}

// =====================
// Fetch functions
// =====================
async function fetchStats() {
    loadingStats.value = true;
    try {
        const result = await getPklStats();
        if (result?.success && result.data) {
            stats.value = {
                total_siswa_pkl: Number(result.data.total_siswa_pkl) || 0,
                total_perusahaan: Number(result.data.total_perusahaan) || 0,
                total_guru_pembimbing: Number(result.data.total_guru_pembimbing) || 0,
                akan_selesai_30_hari: Number(result.data.akan_selesai_30_hari) || 0,
            };
        }
    } catch (err) {
        console.error("[SiswaPKL] Error fetching stats:", err);
    } finally {
        loadingStats.value = false;
    }
}

async function fetchKelasOptions() {
    try {
        const result = await getAllKelas({ page: 1, limit: 200 });
        if (!result?.success) return;
        const rows = Array.isArray(result.data) ? result.data : (result.data as any)?.data || [];
        kelasOptions.value = [
            { label: "Semua kelas", value: ALL },
            ...rows
                .map((item: any) => ({ label: item.nama_kelas, value: String(item.id_kelas ?? "") }))
                .filter((o: any) => o.value),
        ];
    } catch (err) {
        console.error("[SiswaPKL] Error fetching kelas:", err);
    }
}

async function fetchGuruOptions() {
    try {
        const result = await getAllGuru({ page: 1, limit: 200 });
        if (!result?.success) return;
        const rows = Array.isArray(result.data) ? result.data : (result.data as any)?.data || [];
        guruOptions.value = [
            { label: "Semua pembimbing", value: ALL },
            ...rows
                .map((item: any) => ({ label: item.nama_guru, value: String(item.id_guru ?? "") }))
                .filter((o: any) => o.value),
        ];
    } catch (err) {
        console.error("[SiswaPKL] Error fetching guru:", err);
    }
}

async function fetchPerusahaanOptions() {
    try {
        const result = await getAllPerusahaan({ page: 1, limit: 200 });
        if (!result?.success) return;
        const rows = Array.isArray(result.data) ? result.data : (result.data as any)?.data || [];
        perusahaanOptions.value = [
            { label: "Semua perusahaan", value: ALL },
            ...rows
                .map((item: any) => ({
                    label: item.nama_perusahaan,
                    value: String(item.id_perusahaan ?? ""),
                }))
                .filter((o: any) => o.value),
        ];
    } catch (err) {
        console.error("[SiswaPKL] Error fetching perusahaan:", err);
    }
}

async function fetchData(override?: {
    page?: number;
    limit?: number;
    search?: string;
}) {
    loading.value = true;
    try {
        const result = await getPklStudents({
            page: override?.page ?? tableControls.page.value,
            limit: override?.limit ?? tableControls.limit.value,
            ...buildFilterParams(),
            search: (override?.search ?? tableControls.debouncedSearch.value)?.trim() || undefined,
        });

        if (result?.success) {
            const { rows, meta } = parsePklRows(result);
            siswaList.value = rows;
            const normalizedMeta = normalizeTablePaginationMeta(meta || result?.data || {});
            tableControls.page.value = normalizedMeta.page;
            tableControls.limit.value = normalizedMeta.limit;
            tableControls.setTotal(normalizedMeta.total || Number(meta?.total || rows.length));
            filters.value.search = tableControls.search.value;
        }
    } catch (err) {
        console.error("[SiswaPKL] Error fetching:", err);
        toast.add({
            title: "Gagal memuat data",
            description: "Terjadi kesalahan saat memuat siswa PKL.",
            color: "error",
        });
    } finally {
        loading.value = false;
    }
}

// =====================
// Pagination & filters
// =====================
async function changePage(page: number) {
    await tableControls.changePage(page);
}

async function changeLimit(limit: number | string) {
    await tableControls.changeLimit(Number(limit));
}

function resetFilters() {
    tableControls.setSearch("");
    filters.value.search = "";
    filters.value.kelas = ALL;
    filters.value.perusahaan = ALL;
    filters.value.guru = ALL;
    tableControls.resetPage();
    fetchData({
        page: tableControls.page.value,
        limit: tableControls.limit.value,
        search: "",
    });
}

watch(
    () => [filters.value.kelas, filters.value.perusahaan, filters.value.guru],
    () => {
        tableControls.resetPage();
        fetchData({
            page: tableControls.page.value,
            limit: tableControls.limit.value,
            search: tableControls.debouncedSearch.value,
        });
    },
);

// =====================
// Detail modal
// =====================
function viewDetail(siswa: Siswa) {
    selectedSiswa.value = siswa;
    showDetailModal.value = true;
}

function openMasterSiswa() {
    if (!selectedSiswa.value) return;
    navigateTo(`/tata-usaha/master/siswa?focus=${selectedSiswa.value.id_siswa}`);
}

// =====================
// Export
// =====================
async function collectPklRowsForExport(filteredOnly: boolean) {
    const limit = 200;
    let page = 1;
    let totalPages = 1;
    const collected: Siswa[] = [];
    const params = filteredOnly
        ? buildFilterParams()
        : { search: undefined, id_kelas: undefined, id_perusahaan: undefined, id_guru: undefined };

    while (page <= totalPages) {
        const result = await getPklStudents({ page, limit, ...params });
        if (!result?.success) {
            throw new Error(result?.message || "Gagal mengambil data siswa PKL");
        }
        const { rows, meta } = parsePklRows(result);
        collected.push(...rows);

        const parsedTotalPages = Number(meta?.totalPages || 1);
        const parsedTotal = Number(meta?.total || collected.length);
        totalPages = Number.isFinite(parsedTotalPages) && parsedTotalPages > 0
            ? parsedTotalPages
            : Math.max(1, Math.ceil(parsedTotal / limit));
        page += 1;
    }
    return collected;
}

function mapPklRowsToExport(rows: Siswa[]) {
    return rows.map((item, index) => ({
        NO: index + 1,
        NIS: item.nis || "-",
        NISN: item.nisn || "-",
        NAMA: item.nama_siswa || "-",
        JENIS_KELAMIN: item.jenis_kelamin === "L" ? "Laki-laki" : item.jenis_kelamin === "P" ? "Perempuan" : "-",
        KELAS: item.kelas?.nama_kelas || "-",
        JURUSAN: item.kelas?.jurusan?.nama_jurusan || "-",
        PERUSAHAAN: item.penempatan?.[0]?.perusahaan?.nama_perusahaan || "-",
        ALAMAT_PERUSAHAAN: item.penempatan?.[0]?.perusahaan?.alamat || "-",
        GURU_PEMBIMBING: item.penempatan?.[0]?.guru?.nama_guru || "-",
        NIP_GURU: item.penempatan?.[0]?.guru?.nip || "-",
        TANGGAL_MULAI_PKL: item.penempatan?.[0]?.tanggal_mulai || "-",
        TANGGAL_SELESAI_PKL: item.penempatan?.[0]?.tanggal_selesai || "-",
        TAHUN_AJARAN: item.penempatan?.[0]?.tahun_ajaran?.nama_tahun_ajaran || "-",
        NO_HP: item.no_hp || "-",
        EMAIL: item.email || "-",
        ALAMAT: item.alamat || "-",
    }));
}

async function downloadPklExport(rows: Siswa[], prefix: string) {
    const XLSX = await import("xlsx").then((m) => m.default || m);
    const worksheet = XLSX.utils.json_to_sheet(mapPklRowsToExport(rows));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Siswa PKL");

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
    XLSX.writeFile(workbook, `${prefix}_${stamp}.xlsx`);
}

async function exportFilteredData() {
    exporting.value = true;
    try {
        const rows = await collectPklRowsForExport(true);
        if (!rows.length) {
            toast.add({ title: "Tidak ada data", description: "Tidak ada data sesuai filter.", color: "warning" });
            return;
        }
        await downloadPklExport(rows, "Siswa_PKL_Filter");
        toast.add({
            title: "Unduh berhasil",
            description: `${rows.length} data siswa PKL berhasil diunduh.`,
            color: "success",
        });
    } catch (err: any) {
        toast.add({ title: "Gagal mengunduh", description: err?.message || "Terjadi kesalahan.", color: "error" });
    } finally {
        exporting.value = false;
    }
}

async function exportAllData() {
    exporting.value = true;
    try {
        const rows = await collectPklRowsForExport(false);
        if (!rows.length) {
            toast.add({ title: "Tidak ada data", description: "Data siswa PKL tidak tersedia.", color: "warning" });
            return;
        }
        await downloadPklExport(rows, "Backup_Siswa_PKL");
        toast.add({
            title: "Backup berhasil",
            description: `${rows.length} data siswa PKL diunduh sebagai backup.`,
            color: "success",
        });
    } catch (err: any) {
        toast.add({ title: "Gagal backup", description: err?.message || "Terjadi kesalahan.", color: "error" });
    } finally {
        exporting.value = false;
    }
}

// =====================
// Init
// =====================
onMounted(() => {
    fetchStats();
    fetchKelasOptions();
    fetchGuruOptions();
    fetchPerusahaanOptions();
    fetchData();
});

useHead({ title: "Monitoring Siswa PKL | Tata Usaha" });
</script>
