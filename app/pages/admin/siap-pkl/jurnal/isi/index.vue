<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from "vue";
import { createColumnHelper, type ColumnDef } from "@tanstack/vue-table";
import {
  type Logbook,
  type Penempatan,
  useLogbookApi,
  usePenempatanApi,
} from "~/composables/api/use-internship";
import { useServerTableControls } from "~/composables/use-server-table-controls";
import { normalizeTablePaginationMeta } from "~/utils/table-pagination";

definePageMeta({
  layout: "admin",
});

const toast = useToast();
const logbookApi = useLogbookApi();
const penempatanApi = usePenempatanApi();

const loading = ref(false);
const placements = ref<Penempatan[]>([]);
const logbooks = ref<Logbook[]>([]);
const selectedPenempatan = ref("");
const selectedStatus = ref("");

const tableControls = useServerTableControls({
  initialLimit: 10,
  async onChange({ page, limit, search }) {
    await fetchLogbooks({ page, limit, search });
  },
});

const summary = computed(() => {
  const currentRows = logbooks.value;

  return {
    total: tableControls.total.value,
    menunggu: currentRows.filter(
      (item) => item.status_persetujuan === "menunggu",
    ).length,
    disetujui: currentRows.filter(
      (item) => item.status_persetujuan === "disetujui",
    ).length,
    ditolak: currentRows.filter(
      (item) => item.status_persetujuan === "ditolak",
    ).length,
  };
});

const placementOptions = computed(() =>
  placements.value.map((item) => ({
    value: item.id_penempatan,
    label: [
      item.siswa?.nama_siswa || "Siswa tanpa nama",
      item.perusahaan?.nama_perusahaan || "Tempat PKL belum terisi",
    ].join(" - "),
  })),
);

function formatDate(value?: string) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function statusLabel(status: Logbook["status_persetujuan"]) {
  return (
    {
      menunggu: "Menunggu",
      disetujui: "Disetujui",
      ditolak: "Ditolak",
    }[status] || status
  );
}

function statusClass(status: Logbook["status_persetujuan"]) {
  return (
    {
      menunggu: "border-amber-100 bg-amber-50 text-amber-700",
      disetujui: "border-emerald-100 bg-emerald-50 text-emerald-700",
      ditolak: "border-rose-100 bg-rose-50 text-rose-700",
    }[status] || "border-slate-100 bg-slate-50 text-slate-700"
  );
}

async function loadPlacementOptions() {
  try {
    const placementResponse = await penempatanApi.getAll({
      page: 1,
      limit: 100,
      status_penempatan: "aktif",
    });

    placements.value = placementResponse.data || [];
  } catch (error) {
    console.error("Failed to load placement options:", error);
    toast.add({ title: "Gagal memuat daftar penempatan", color: "error" });
  }
}

async function fetchLogbooks(params?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  loading.value = true;

  try {
    const response = await logbookApi.getAll({
      page: params?.page ?? tableControls.page.value,
      limit: params?.limit ?? tableControls.limit.value,
      id_penempatan: selectedPenempatan.value || undefined,
      status_persetujuan: selectedStatus.value || undefined,
      search: params?.search ?? tableControls.debouncedSearch.value,
    });

    logbooks.value = response.data || [];

    const meta = normalizeTablePaginationMeta(
      response.pagination || response.meta || response,
    );
    tableControls.page.value = meta.page;
    tableControls.limit.value = meta.limit as typeof tableControls.limit.value;
    tableControls.setTotal(meta.total);
  } catch (error) {
    console.error("Failed to load jurnal data:", error);
    logbooks.value = [];
    tableControls.setTotal(0);
    toast.add({ title: "Gagal memuat data jurnal PKL", color: "error" });
  } finally {
    loading.value = false;
  }
}

async function reloadFromFirstPage() {
  tableControls.resetPage();
  await tableControls.triggerChange();
}

function resetFilters() {
  selectedPenempatan.value = "";
  selectedStatus.value = "";
  tableControls.setSearch("");
}

const columnHelper = createColumnHelper<Logbook>();

const columns: ColumnDef<Logbook, any>[] = [
  columnHelper.display({
    id: "tanggal",
    header: "Tanggal",
    cell: ({ row, table }) => {
      const index = table
        .getSortedRowModel()
        .rows.findIndex((item) => item.id === row.id);

      return h("div", { class: "space-y-1" }, [
        h(
          "p",
          { class: "text-sm font-semibold text-slate-900" },
          formatDate(row.original.tanggal),
        ),
        h(
          "p",
          { class: "text-xs text-slate-500" },
          `#${(tableControls.page.value - 1) * tableControls.limit.value + index + 1}`,
        ),
      ]);
    },
  }),
  columnHelper.display({
    id: "siswa",
    header: "Siswa",
    cell: ({ row }) =>
      h("div", { class: "space-y-1 min-w-0" }, [
        h(
          "p",
          { class: "font-semibold text-slate-900 truncate" },
          row.original.penempatan?.siswa?.nama_siswa || "-",
        ),
        h(
          "p",
          { class: "text-xs font-medium text-slate-400 truncate" },
          row.original.penempatan?.siswa?.nis || "NIS belum ada",
        ),
      ]),
  }),
  columnHelper.display({
    id: "perusahaan",
    header: "Tempat PKL",
    cell: ({ row }) =>
      h(
        "p",
        { class: "text-sm font-medium text-slate-600" },
        row.original.penempatan?.perusahaan?.nama_perusahaan || "-",
      ),
  }),
  columnHelper.display({
    id: "judul",
    header: "Judul",
    cell: ({ row }) =>
      h("div", { class: "space-y-1 max-w-md" }, [
        h(
          "p",
          { class: "font-semibold text-slate-900 line-clamp-1" },
          row.original.judul_kegiatan,
        ),
        h(
          "p",
          { class: "text-sm font-medium leading-6 text-slate-500 line-clamp-2" },
          row.original.isi_kegiatan,
        ),
      ]),
  }),
  columnHelper.display({
    id: "status",
    header: "Status",
    cell: ({ row }) =>
      h(
        "span",
        {
          class: `inline-flex rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-widest ${statusClass(row.original.status_persetujuan)}`,
        },
        statusLabel(row.original.status_persetujuan),
      ),
  }),
];

watch(selectedPenempatan, reloadFromFirstPage);
watch(selectedStatus, reloadFromFirstPage);

onMounted(async () => {
  await loadPlacementOptions();
  await tableControls.triggerChange();
});

useHead({
  title: "Data Jurnal PKL | Admin",
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-4 font-sans text-slate-900 md:p-6">
    <div class="mx-auto max-w-7xl space-y-6">
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="bg-slate-950 p-6 text-white md:p-8">
          <div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex items-start gap-4">
              <div
                class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-200 ring-1 ring-white/10"
              >
                <Icon name="lucide:book-open-check" class="h-7 w-7" />
              </div>
              <div>
                <p class="text-[11px] font-black uppercase tracking-widest text-blue-200">
                  Rekap Jurnal PKL
                </p>
                <h1 class="mt-2 text-3xl font-black uppercase tracking-tight">
                  Data Jurnal Siswa
                </h1>
                <p class="mt-2 max-w-2xl text-sm font-medium leading-6 text-slate-300">
                  Admin memantau jurnal/logbook yang diisi siswa, melihat status feedback
                  pembimbing, dan mengecek kelengkapan catatan kegiatan PKL.
                </p>
              </div>
            </div>

            <div class="flex flex-col gap-2 sm:flex-row">
              <NuxtLink
                to="/admin/siap-pkl/jurnal/monitoring"
                class="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-black text-white transition hover:bg-blue-500"
              >
                <Icon name="lucide:monitor-check" class="h-4 w-4" />
                Monitoring
              </NuxtLink>
              <NuxtLink
                to="/admin/siap-pkl/jurnal"
                class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:bg-white/15"
              >
                <Icon name="lucide:arrow-left" class="h-4 w-4" />
                Kembali
              </NuxtLink>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 divide-x divide-y divide-slate-100 md:grid-cols-4 md:divide-y-0">
          <div class="p-5">
            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Total Jurnal
            </p>
            <p class="mt-1 text-3xl font-black text-slate-900">{{ summary.total }}</p>
          </div>
          <div class="p-5">
            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Menunggu
            </p>
            <p class="mt-1 text-3xl font-black text-amber-600">{{ summary.menunggu }}</p>
          </div>
          <div class="p-5">
            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Disetujui
            </p>
            <p class="mt-1 text-3xl font-black text-emerald-600">{{ summary.disetujui }}</p>
          </div>
          <div class="p-5">
            <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Ditolak
            </p>
            <p class="mt-1 text-3xl font-black text-rose-600">{{ summary.ditolak }}</p>
          </div>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex items-center gap-2">
            <Icon name="lucide:filter" class="h-5 w-5 text-blue-600" />
            <h2 class="text-sm font-black uppercase tracking-widest text-slate-700">
              Filter Data
            </h2>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              @click="tableControls.triggerChange()"
            >
              <Icon name="lucide:refresh-cw" class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-black text-slate-700 transition hover:bg-slate-50"
              @click="resetFilters"
            >
              <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        <div class="grid gap-4 lg:grid-cols-[1fr_240px_220px]">
          <div class="space-y-2">
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Cari Jurnal
            </label>
            <div class="relative">
              <Icon
                name="lucide:search"
                class="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
              />
              <input
                v-model="tableControls.search"
                type="text"
                placeholder="Cari siswa, IDUKA, judul, atau isi kegiatan"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Penempatan
            </label>
            <select
              v-model="selectedPenempatan"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Semua penempatan</option>
              <option
                v-for="option in placementOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Status
            </label>
            <select
              v-model="selectedStatus"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Semua status</option>
              <option value="menunggu">Menunggu</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
            </select>
          </div>
        </div>
      </section>

      <CommonAppDataTable
        mode="server"
        :data="logbooks"
        :columns="columns"
        :loading="loading"
        :page="tableControls.page.value"
        :limit="tableControls.limit.value"
        :total="tableControls.total.value"
        :search="tableControls.search.value"
        :searchable="false"
        title="Daftar Jurnal"
        description="Data jurnal siswa PKL dengan filter status dan pagination server-side."
        empty-title="Jurnal tidak ditemukan"
        empty-description="Ubah filter atau cek lagi setelah siswa mengisi logbook."
        empty-icon="lucide:book-open"
        @update:page="tableControls.changePage"
        @update:limit="tableControls.changeLimit"
      />
    </div>
  </div>
</template>

<style scoped>
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
