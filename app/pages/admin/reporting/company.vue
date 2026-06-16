<template>
    <div class="space-y-6">

        <!-- Hero Header -->
        <div
            class="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-600 via-blue-700 to-indigo-800 p-6 text-white shadow-xl">
            <div class="absolute inset-0 opacity-10"
                style="background-image: radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px); background-size: 30px 30px;">
            </div>
            <div class="relative flex items-center justify-between flex-wrap gap-4">
                <div class="flex items-center gap-4">
                    <div
                        class="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shadow-inner">
                        <Icon name="lucide:building-2" class="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <h1 class="text-2xl font-bold tracking-tight">Laporan Ketersediaan Kuota</h1>
                        <p class="text-sky-200 text-sm mt-0.5">Daftar DUDI, kuota maksimal, dan sisa slot kosong per
                            perusahaan</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <UButton color="white" variant="solid" size="sm" class="font-semibold shadow"
                        @click="showExportModal = true">
                        <Icon name="lucide:download" class="w-4 h-4 mr-1.5" />
                        Export Laporan
                    </UButton>
                    <UButton color="white" variant="ghost" size="sm" @click="fetchData" :loading="loading"
                        class="!text-white hover:!bg-white/20">
                        <Icon name="lucide:refresh-cw" class="w-4 h-4" />
                    </UButton>
                </div>
            </div>
        </div>

        <!-- Statistics Cards -->
        <div v-if="statistics" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div
                class="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-all hover:-translate-y-0.5">
                <div class="flex items-center justify-between mb-3">
                    <div class="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center">
                        <Icon name="lucide:building-2" class="w-5 h-5 text-sky-600" />
                    </div>
                    <span class="text-xs font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-full">DUDI</span>
                </div>
                <p class="text-3xl font-extrabold text-slate-900">{{ statistics.total_companies ?? 0 }}</p>
                <p class="text-sm text-slate-500 mt-1">Total Perusahaan</p>
            </div>

            <div
                class="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-all hover:-translate-y-0.5">
                <div class="flex items-center justify-between mb-3">
                    <div class="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                        <Icon name="lucide:handshake" class="w-5 h-5 text-emerald-600" />
                    </div>
                    <span class="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Aktif</span>
                </div>
                <p class="text-3xl font-extrabold text-slate-900">{{ statistics.active_partnerships ?? 0 }}</p>
                <p class="text-sm text-slate-500 mt-1">Kerjasama Aktif</p>
            </div>

            <div
                class="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-all hover:-translate-y-0.5">
                <div class="flex items-center justify-between mb-3">
                    <div class="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
                        <Icon name="lucide:users" class="w-5 h-5 text-violet-600" />
                    </div>
                </div>
                <p class="text-3xl font-extrabold text-slate-900">{{ statistics.total_capacity ?? 0 }}</p>
                <p class="text-sm text-slate-500 mt-1">Total Kapasitas</p>
                <div class="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div class="h-full bg-violet-500 rounded-full transition-all"
                        :style="{ width: `${Math.min(((statistics.utilized_capacity || 0) / (statistics.total_capacity || 1)) * 100, 100)}%` }">
                    </div>
                </div>
                <p class="text-xs text-slate-400 mt-1">{{ statistics.utilized_capacity ?? 0 }} terisi</p>
            </div>

            <div class="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-all hover:-translate-y-0.5"
                :class="{ 'border-red-200 bg-red-50/50': (statistics.over_capacity_companies ?? 0) > 0 }">
                <div class="flex items-center justify-between mb-3">
                    <div class="w-10 h-10 rounded-xl flex items-center justify-center"
                        :class="(statistics.over_capacity_companies ?? 0) > 0 ? 'bg-red-100' : 'bg-orange-50'">
                        <Icon name="lucide:alert-triangle" class="w-5 h-5"
                            :class="(statistics.over_capacity_companies ?? 0) > 0 ? 'text-red-600' : 'text-orange-500'" />
                    </div>
                    <span v-if="(statistics.over_capacity_companies ?? 0) > 0"
                        class="text-xs font-medium text-red-600 bg-red-100 px-2 py-1 rounded-full animate-pulse">
                        Perlu Tindakan
                    </span>
                </div>
                <p class="text-3xl font-extrabold"
                    :class="(statistics.over_capacity_companies ?? 0) > 0 ? 'text-red-700' : 'text-slate-900'">
                    {{ statistics.over_capacity_companies ?? 0 }}
                </p>
                <p class="text-sm text-slate-500 mt-1">Over Kapasitas</p>
            </div>
        </div>

        <!-- Filters -->
        <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <button @click="isFilterOpen = !isFilterOpen"
                class="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors focus:outline-none">
                <div class="flex items-center gap-3">
                    <div class="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center">
                        <Icon name="lucide:sliders-horizontal" class="w-4 h-4 text-sky-600" />
                    </div>
                    <span class="font-semibold text-slate-800 text-sm">Filter & Pencarian</span>
                    <span v-if="activeFilterCount > 0"
                        class="text-xs font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full">
                        {{ activeFilterCount }} aktif
                    </span>
                </div>
                <Icon :name="isFilterOpen ? 'lucide:chevron-up' : 'lucide:chevron-down'"
                    class="w-4 h-4 text-slate-400 transition-transform" />
            </button>

            <Transition enter-active-class="transition-all duration-300 ease-out" enter-from-class="opacity-0 max-h-0"
                enter-to-class="opacity-100 max-h-96" leave-active-class="transition-all duration-200 ease-in"
                leave-from-class="opacity-100 max-h-96" leave-to-class="opacity-0 max-h-0">
                <div v-if="isFilterOpen" class="border-t border-slate-100 overflow-hidden">
                    <div class="p-5">
                        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div>
                                <label
                                    class="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 block">Bidang
                                    Usaha</label>
                                <input v-model="filterDraft.bidang_usaha" type="text"
                                    placeholder="Contoh: Teknologi Informasi"
                                    class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-shadow bg-slate-50 focus:bg-white" />
                            </div>
                            <div>
                                <label
                                    class="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 block">Status
                                    Kerjasama</label>
                                <select v-model="filterDraft.status_kerjasama"
                                    class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-shadow bg-slate-50 focus:bg-white">
                                    <option value="">Semua Status</option>
                                    <option value="true">Aktif</option>
                                    <option value="false">Tidak Aktif</option>
                                </select>
                            </div>
                            <div>
                                <label
                                    class="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 block">Tampilkan</label>
                                <select v-model="filterDraft.sisa_slot"
                                    class="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-shadow bg-slate-50 focus:bg-white">
                                    <option value="">Semua Perusahaan</option>
                                    <option value="available">Ada Slot Kosong</option>
                                    <option value="full">Penuh</option>
                                </select>
                            </div>
                        </div>
                        <div class="flex items-center gap-3 mt-5 pt-4 border-t border-slate-100">
                            <UButton color="primary" variant="solid" size="sm" @click="applyFilters" :loading="loading">
                                <Icon name="lucide:search" class="w-4 h-4 mr-1.5" />
                                Terapkan Filter
                            </UButton>
                            <UButton color="neutral" variant="ghost" size="sm" class="text-slate-600"
                                @click="resetFilters">
                                <Icon name="lucide:x" class="w-4 h-4 mr-1.5" />
                                Reset
                            </UButton>
                        </div>
                    </div>
                </div>
            </Transition>
        </div>

        <!-- CommonAppDataTable -->
        <CommonAppDataTable
            :data="reportData"
            :columns="columns"
            title="Daftar Perusahaan DUDI"
            description="Daftar DUDI, kuota maksimal, dan sisa slot kosong per perusahaan"
            :loading="loading"
            mode="server"
            :page="controls.page.value"
            :limit="controls.limit.value"
            :total="controls.total.value"
            :searchable="true"
            @update:page="controls.changePage"
            @update:limit="controls.changeLimit"
            @update:search="controls.setSearch"
        >
            <template #toolbar-right>
                <UButton color="white" variant="solid" size="xs" class="font-semibold shadow"
                    @click="showExportModal = true">
                    <Icon name="lucide:download" class="w-3.5 h-3.5 mr-1" />
                    Export
                </UButton>
            </template>
        </CommonAppDataTable>

        <!-- Export Modal -->
        <UModal v-model:open="showExportModal">
            <template #content>
                <div class="p-6">
                    <div class="flex items-center gap-3 mb-4">
                        <div class="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center">
                            <Icon name="lucide:download" class="w-5 h-5 text-sky-600" />
                        </div>
                        <div>
                            <h3 class="text-base font-bold text-slate-900">Export Laporan</h3>
                            <p class="text-xs text-slate-500">Pilih format file yang diinginkan</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <button @click="handleExport('pdf')" :disabled="exporting"
                            class="flex flex-col items-center gap-2.5 p-4 border-2 border-red-200 rounded-xl hover:bg-red-50 hover:border-red-400 transition-all group disabled:opacity-50 disabled:cursor-not-allowed">
                            <div
                                class="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center group-hover:bg-red-200 transition-colors">
                                <Icon name="lucide:file-text" class="w-5 h-5 text-red-600" />
                            </div>
                            <div class="text-center">
                                <p class="font-semibold text-slate-800 text-sm">PDF</p>
                                <p class="text-xs text-slate-400">Siap cetak</p>
                            </div>
                        </button>
                        <button @click="handleExport('excel')" :disabled="exporting"
                            class="flex flex-col items-center gap-2.5 p-4 border-2 border-emerald-200 rounded-xl hover:bg-emerald-50 hover:border-emerald-400 transition-all group disabled:opacity-50 disabled:cursor-not-allowed">
                            <div
                                class="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                                <Icon name="lucide:file-spreadsheet" class="w-5 h-5 text-emerald-600" />
                            </div>
                            <div class="text-center">
                                <p class="font-semibold text-slate-800 text-sm">Excel</p>
                                <p class="text-xs text-slate-400">Dapat diedit</p>
                            </div>
                        </button>
                    </div>
                    <div v-if="exporting" class="mt-4 flex items-center justify-center gap-2 text-sm text-slate-600">
                        <div class="w-4 h-4 border-2 border-sky-200 border-t-sky-600 rounded-full animate-spin"></div>
                        Sedang {{ isPreviewing ? 'menyiapkan preview...' : 'mengunduh...' }}
                    </div>
                </div>
            </template>
        </UModal>

        <!-- Preview Modal -->
        <UModal v-model:open="showPreviewModal" prevent-close fullscreen>
            <template #content>
                <div class="h-screen flex flex-col bg-slate-50">
                    <!-- Header -->
                    <div
                        class="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 shadow-sm z-10">
                        <div class="flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                                <Icon name="lucide:file-text" class="w-5 h-5 text-red-600" />
                            </div>
                            <div>
                                <h3 class="text-base font-bold text-slate-900">Preview Laporan PDF</h3>
                                <p class="text-xs text-slate-500">Periksa laporan sebelum mengunduh</p>
                            </div>
                        </div>
                        <div class="flex items-center gap-3">
                            <UButton color="neutral" variant="ghost" @click="closePreview">
                                Batal
                            </UButton>
                            <UButton color="primary" variant="solid" @click="downloadPreviewedPdf">
                                <Icon name="lucide:download" class="w-4 h-4 mr-1.5" />
                                Download PDF
                            </UButton>
                        </div>
                    </div>

                    <!-- PDF Viewer (iframe) -->
                    <div
                        class="flex-1 bg-slate-100 p-4 md:p-8 overflow-hidden flex flex-col items-center justify-center relative">
                        <div v-if="!previewUrl" class="flex flex-col items-center justify-center gap-3 text-slate-400">
                            <div class="w-8 h-8 border-4 border-slate-200 border-t-slate-500 rounded-full animate-spin">
                            </div>
                            <p class="font-medium">Memuat preview PDF...</p>
                        </div>
                        <iframe v-else :src="previewUrl"
                            class="w-full max-w-5xl h-full bg-white rounded-xl shadow-lg border border-slate-300"
                            title="PDF Preview"></iframe>
                    </div>
                </div>
            </template>
        </UModal>
    </div>
</template>

<script setup lang="ts">
import { h, ref, reactive, computed, onMounted, defineComponent, watch } from "vue";
import { createColumnHelper, type ColumnDef } from "@tanstack/vue-table";
import { useReportingApi } from "~/composables/api/use-reporting-api";
import { useServerTableControls } from "~/composables/use-server-table-controls";

definePageMeta({ layout: "admin" });

// Mini component for capacity bar
const SlotCapacityBar = defineComponent({
    props: {
        kapasitas: { type: Number, default: 0 },
        terisi: { type: Number, default: 0 },
        sisa: { type: Number, default: 0 },
    },
    setup(props) {
        const pct = computed(() =>
            props.kapasitas > 0
                ? Math.min((props.terisi / props.kapasitas) * 100, 100)
                : 0
        );
        const barColor = computed(() => {
            if (pct.value >= 100) return "bg-red-500";
            if (pct.value >= 75) return "bg-amber-400";
            return "bg-emerald-500";
        });
        return () =>
            h("div", { class: "flex items-center gap-2.5 min-w-[140px]" }, [
                h("div", { class: "flex-1 h-2 bg-slate-100 rounded-full overflow-hidden" }, [
                    h("div", {
                        class: `h-full rounded-full transition-all ${barColor.value}`,
                        style: `width:${pct.value}%`,
                    }),
                ]),
                h("span", {
                    class: `text-xs font-semibold whitespace-nowrap ${props.sisa <= 0 ? "text-red-600" : props.sisa <= 2 ? "text-amber-600" : "text-emerald-700"}`
                }, `${props.sisa} slot`)
            ]);
    },
});

const api = useReportingApi();
const columnHelper = createColumnHelper<any>();

const controls = useServerTableControls({
    onChange: () => fetchData(),
});

const loading = ref(false);
const exporting = ref(false);
const showExportModal = ref(false);
const isFilterOpen = ref(false);
const reportData = ref<any[]>([]);
const statistics = ref<any>(null);
const lastUpdated = ref("—");

// Preview State
const showPreviewModal = ref(false);
const isPreviewing = ref(false);
const previewUrl = ref<string | null>(null);
const previewFilename = ref("");

const filterDraft = ref({
    bidang_usaha: "",
    status_kerjasama: "",
});

const activeFilterCount = computed(() =>
    Object.values(filterDraft.value).filter((v) => v !== "" && v !== null).length
);

const columns: ColumnDef<any, any>[] = [
    columnHelper.accessor("nama_perusahaan", {
        header: "Perusahaan",
        cell: (info) => {
            const row = info.row.original;
            return h("div", { class: "flex items-center gap-3" }, [
                h("div", { class: "w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-sm" }, 
                    (info.getValue() || "?").charAt(0).toUpperCase()
                ),
                h("div", [
                    h("p", { class: "font-semibold text-slate-800" }, info.getValue()),
                    row.alamat ? h("p", { class: "text-xs text-slate-400 truncate max-w-[180px]" }, row.alamat) : null
                ])
            ]);
        }
    }),
    columnHelper.accessor("bidang_usaha", {
        header: "Bidang Usaha",
        cell: (info) => h("span", { class: "inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full" }, info.getValue() || "-")
    }),
    columnHelper.accessor("kapasitas_siswa", {
        header: "Kapasitas",
        cell: (info) => h("div", { class: "text-center" }, [
            h("span", { class: "font-bold text-slate-800" }, info.getValue() || 0),
            h("span", { class: "text-slate-400 text-xs ml-1" }, "siswa")
        ])
    }),
    columnHelper.accessor("active_placements", {
        header: "Terisi",
        cell: (info) => {
            const row = info.row.original;
            const isFull = (info.getValue() || 0) >= (row.kapasitas_siswa || 0);
            return h("div", { class: "text-center" }, 
                h("span", { class: `font-bold ${isFull ? 'text-red-600' : 'text-slate-800'}` }, info.getValue() || 0)
            );
        }
    }),
    columnHelper.display({
        id: "slot",
        header: "Ketersediaan Slot",
        cell: (info) => {
            const row = info.row.original;
            const sisa = row.sisa_slot ?? ((row.kapasitas_siswa || 0) - (row.active_placements || 0));
            return h(SlotCapacityBar, { kapasitas: row.kapasitas_siswa || 0, terisi: row.active_placements || 0, sisa })
        }
    }),
    columnHelper.display({
        id: "status",
        header: "Status",
        cell: (info) => {
            const row = info.row.original;
            const sisa = row.sisa_slot ?? ((row.kapasitas_siswa || 0) - (row.active_placements || 0));
            
            if (sisa <= 0) {
                return h("span", { class: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700" }, [
                    h("span", { class: "w-1.5 h-1.5 rounded-full bg-red-500" }),
                    "Penuh"
                ]);
            } else if (sisa <= 2) {
                return h("span", { class: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700" }, [
                    h("span", { class: "w-1.5 h-1.5 rounded-full bg-amber-500" }),
                    "Hampir Penuh"
                ]);
            } else {
                return h("span", { class: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700" }, [
                    h("span", { class: "w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" }),
                    "Tersedia"
                ]);
            }
        }
    })
];

async function fetchData() {
    loading.value = true;
    try {
        const response = await api.getCompanyReport({
            page: controls.page.value,
            limit: controls.limit.value,
            search: controls.debouncedSearch.value,
            ...filterDraft.value
        });
        
        if (response.success) {
            reportData.value = response.data || [];
            statistics.value = response.statistics || null;
            controls.setTotal(response.pagination?.total ?? response.total ?? reportData.value.length);
        }
        lastUpdated.value = new Date().toLocaleTimeString("id-ID");
    } catch (error) { 
        console.error("Error fetching company report:", error); 
    } finally { 
        loading.value = false; 
    }
}

function applyFilters() { 
    controls.resetPage();
    fetchData(); 
}

function resetFilters() {
    filterDraft.value = { bidang_usaha: "", status_kerjasama: "" };
    controls.resetPage();
    controls.setSearch("");
    fetchData();
}

// Watchers for immediate refresh if needed, but we have an explicit apply button
// We'll follow the pattern of the apply button to avoid too many refreshes on report pages.

async function handleExport(format: "pdf" | "excel") {
    exporting.value = true;
    if (format === 'pdf') {
        isPreviewing.value = true;
    }

    try {
        const params: any = { ...filters.value, format };
        Object.keys(params).forEach((key) => { if (params[key] === null) delete params[key]; });
        const blob = await api.exportReport("company", params);
        const url = window.URL.createObjectURL(blob);
        const filename = `laporan-perusahaan-${new Date().getTime()}.${format === "pdf" ? "pdf" : "xlsx"}`;

        showExportModal.value = false;

        if (format === 'pdf') {
            previewUrl.value = url;
            previewFilename.value = filename;
            showPreviewModal.value = true;
        } else {
            const link = document.createElement("a");
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        }
    } catch (error) {
        console.error("Error exporting report:", error);
    } finally {
        exporting.value = false;
        isPreviewing.value = false;
    }
}

function closePreview() {
    showPreviewModal.value = false;
    if (previewUrl.value) {
        window.URL.revokeObjectURL(previewUrl.value);
        previewUrl.value = null;
    }
}

function downloadPreviewedPdf() {
    if (!previewUrl.value) return;

    const link = document.createElement("a");
    link.href = previewUrl.value;
    link.download = previewFilename.value || `laporan-perusahaan-${new Date().getTime()}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    closePreview();
}

onMounted(() => { fetchData(); });
</script>
