<script setup lang="ts">
import { computed, h, onMounted, ref, resolveComponent, watch } from "vue";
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
const filterLoading = ref(false);
const placements = ref<Penempatan[]>([]);
const logbooks = ref<Logbook[]>([]);
const selectedPembimbing = ref("");
const selectedSiswa = ref("");
const selectedStatus = ref("");
const initialized = ref(false);

const tableControls = useServerTableControls({
  initialLimit: 10,
  async onChange({ page, limit, search }) {
    await fetchLogbooks({ page, limit, search });
  },
});

const pembimbingOptions = computed(() => {
  const map = new Map<string, { value: string; label: string }>();

  for (const item of placements.value) {
    const guru = item.guru;
    if (!guru?.id_guru || map.has(guru.id_guru)) continue;

    map.set(guru.id_guru, {
      value: guru.id_guru,
      label: guru.nama_guru || "Pembimbing tanpa nama",
    });
  }

  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
});

const siswaOptions = computed(() => {
  return placements.value
    .filter((item) =>
      selectedPembimbing.value
        ? item.guru?.id_guru === selectedPembimbing.value
        : true,
    )
    .map((item) => ({
      value: item.id_penempatan,
      label: [
        item.siswa?.nis || "NIS",
        item.siswa?.nama_siswa || "Siswa tanpa nama",
        item.perusahaan?.nama_perusahaan || "IDUKA belum diisi",
      ].join(" - "),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
});

const stats = computed(() => {
  const totalHalaman = logbooks.value.length;
  const sudahFeedback = logbooks.value.filter(
    (item) => item.status_persetujuan !== "menunggu",
  ).length;
  const belumFeedback = logbooks.value.filter(
    (item) => item.status_persetujuan === "menunggu",
  ).length;

  return {
    totalHalaman,
    sudahFeedback,
    belumFeedback,
  };
});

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
      ditolak: "Perlu Revisi",
    }[status] || status
  );
}

function statusClass(status: Logbook["status_persetujuan"]) {
  return (
    {
      menunggu: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
      disetujui: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
      ditolak: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    }[status] || "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
  );
}

async function loadPlacements() {
  filterLoading.value = true;

  try {
    const response = await penempatanApi.getAll({
      page: 1,
      limit: 100,
      status_penempatan: "aktif",
    });
    placements.value = response.data || [];
  } catch (error) {
    console.error("Failed to load placement filters:", error);
    toast.add({
      title: "Gagal memuat filter pembimbing/siswa",
      color: "error",
    });
  } finally {
    filterLoading.value = false;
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
      id_penempatan: selectedSiswa.value || undefined,
      guru_id: selectedPembimbing.value || undefined,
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
    console.error("Failed to load monitoring logbooks:", error);
    logbooks.value = [];
    tableControls.setTotal(0);
    toast.add({
      title: "Gagal memuat data monitoring jurnal",
      color: "error",
    });
  } finally {
    loading.value = false;
  }
}

function resetFilters() {
  selectedPembimbing.value = "";
  selectedSiswa.value = "";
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
        h("p", { class: "text-sm font-semibold text-slate-900" }, formatDate(row.original.tanggal)),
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
          { class: "text-sm font-semibold text-slate-900 truncate" },
          row.original.penempatan?.siswa?.nama_siswa || "-",
        ),
        h(
          "p",
          { class: "text-xs text-slate-500 truncate" },
          [
            row.original.penempatan?.siswa?.nis,
            row.original.penempatan?.perusahaan?.nama_perusahaan,
          ]
            .filter(Boolean)
            .join(" • ") || "-",
        ),
      ]),
  }),
  columnHelper.display({
    id: "pembimbing",
    header: "Pembimbing",
    cell: ({ row }) =>
      h("div", { class: "space-y-1 min-w-0" }, [
        h(
          "p",
          { class: "text-sm font-medium text-slate-900 truncate" },
          row.original.penempatan?.guru?.nama_guru || "-",
        ),
        h(
          "p",
          { class: "text-xs text-slate-500 truncate line-clamp-2" },
          row.original.catatan_pembimbing || "Belum ada feedback",
        ),
      ]),
  }),
  columnHelper.display({
    id: "kegiatan",
    header: "Kegiatan PKL",
    cell: ({ row }) =>
      h("div", { class: "space-y-1 max-w-md" }, [
        h(
          "p",
          { class: "text-sm font-semibold text-blue-700 line-clamp-1" },
          row.original.judul_kegiatan,
        ),
        h(
          "p",
          { class: "text-xs leading-5 text-slate-500 line-clamp-2" },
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
          class: `inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(row.original.status_persetujuan)}`,
        },
        statusLabel(row.original.status_persetujuan),
      ),
  }),
  columnHelper.display({
    id: "foto",
    header: "Foto",
    cell: ({ row }) =>
      row.original.foto_kegiatan
        ? h(
            "a",
            {
              href: row.original.foto_kegiatan,
              target: "_blank",
              rel: "noopener noreferrer",
              class: "inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700",
            },
            [
              h(resolveComponent("Icon"), {
                name: "lucide:image",
                class: "h-4 w-4",
              }),
              "Lihat",
            ],
          )
        : h("span", { class: "text-xs text-slate-400" }, "-"),
  }),
];

watch(selectedPembimbing, async () => {
  if (!initialized.value) return;

  if (
    selectedSiswa.value &&
    !siswaOptions.value.some((item) => item.value === selectedSiswa.value)
  ) {
    selectedSiswa.value = "";
  }

  tableControls.resetPage();
  await tableControls.triggerChange();
});

watch(selectedSiswa, async () => {
  if (!initialized.value) return;

  tableControls.resetPage();
  await tableControls.triggerChange();
});

watch(selectedStatus, async () => {
  if (!initialized.value) return;

  tableControls.resetPage();
  await tableControls.triggerChange();
});

onMounted(async () => {
  await loadPlacements();
  initialized.value = true;
  await tableControls.triggerChange();
});

useHead({
  title: "Monitoring Jurnal PKL | Admin",
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-4 font-sans text-slate-900 md:p-6">
    <div class="mx-auto max-w-7xl space-y-6">
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="bg-gradient-to-r from-blue-700 via-sky-700 to-cyan-700 p-6 text-white md:p-8">
          <div class="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div class="flex items-start gap-4">
              <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                <Icon name="lucide:book-open-check" class="h-7 w-7" />
              </div>
              <div>
                <p class="text-[11px] font-black uppercase tracking-widest text-cyan-100">
                  Monitoring Jurnal PKL
                </p>
                <h1 class="mt-2 text-3xl font-black uppercase tracking-tight">
                  Tinjau Catatan Harian Siswa
                </h1>
                <p class="mt-2 max-w-2xl text-sm font-medium leading-6 text-cyan-50/90">
                  Pantau logbook siswa berdasarkan pembimbing, penempatan, dan status review tanpa
                  meninggalkan alur kerja admin PKL.
                </p>
              </div>
            </div>

            <div class="flex flex-col gap-2 sm:flex-row">
              <NuxtLink
                to="/admin/siap-pkl/jurnal/isi"
                class="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:bg-white/15"
              >
                <Icon name="lucide:list-checks" class="h-4 w-4" />
                Data Jurnal
              </NuxtLink>
              <NuxtLink
                to="/admin/siap-pkl/jurnal"
                class="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-sky-700 transition hover:bg-sky-50"
              >
                <Icon name="lucide:arrow-left" class="h-4 w-4" />
                Kembali
              </NuxtLink>
            </div>
          </div>
        </div>

        <div class="border-t border-amber-100 bg-amber-50 px-6 py-4">
          <div class="flex items-start gap-3 text-sm text-amber-900">
            <Icon name="lucide:badge-alert" class="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p class="font-medium">
              Status <span class="font-black">Menunggu</span> menandakan jurnal belum diberi
              feedback oleh pembimbing. Search dikirim ke server dengan debounce `300ms`, dan
              pagination memakai limit standar `10/20/30/50/100`.
            </p>
          </div>
        </div>
      </section>

      <section class="grid gap-4 md:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Data</p>
          <p class="mt-2 text-3xl font-black text-slate-900">{{ tableControls.total }}</p>
          <p class="mt-1 text-xs font-medium text-slate-500">Total hasil sesuai filter aktif</p>
        </div>
        <div class="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 shadow-sm">
          <p class="text-[10px] font-black uppercase tracking-widest text-emerald-600">
            Sudah Feedback
          </p>
          <p class="mt-2 text-3xl font-black text-emerald-700">{{ stats.sudahFeedback }}</p>
          <p class="mt-1 text-xs font-medium text-emerald-700/80">Jumlah pada halaman saat ini</p>
        </div>
        <div class="rounded-2xl border border-amber-100 bg-amber-50/70 p-5 shadow-sm">
          <p class="text-[10px] font-black uppercase tracking-widest text-amber-600">
            Belum Feedback
          </p>
          <p class="mt-2 text-3xl font-black text-amber-700">{{ stats.belumFeedback }}</p>
          <p class="mt-1 text-xs font-medium text-amber-700/80">Jumlah pada halaman saat ini</p>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex items-center gap-2">
            <Icon name="lucide:filter" class="h-5 w-5 text-blue-600" />
            <h2 class="text-sm font-black uppercase tracking-widest text-slate-700">Filter Data</h2>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              :disabled="loading || filterLoading"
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

        <div class="grid gap-4 lg:grid-cols-[1.2fr_1fr_220px_200px]">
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
                placeholder="Cari siswa, pembimbing, perusahaan, judul, atau isi kegiatan"
                class="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Pembimbing
            </label>
            <select
              v-model="selectedPembimbing"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              :disabled="filterLoading"
            >
              <option value="">Semua pembimbing</option>
              <option v-for="option in pembimbingOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </div>

          <div class="space-y-2">
            <label class="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Siswa PKL
            </label>
            <select
              v-model="selectedSiswa"
              class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              :disabled="filterLoading || siswaOptions.length === 0"
            >
              <option value="">Semua siswa</option>
              <option v-for="option in siswaOptions" :key="option.value" :value="option.value">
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
              <option value="ditolak">Perlu revisi</option>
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
        title="Data Jurnal Harian"
        description="List monitoring jurnal siswa PKL dengan pagination dan search server-side."
        empty-title="Tidak ada jurnal yang cocok"
        empty-description="Coba ubah pembimbing, siswa, status, atau kata kunci pencarian."
        empty-icon="lucide:notebook-tabs"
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
