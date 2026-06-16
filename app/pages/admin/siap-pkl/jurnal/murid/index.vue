<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { usePenempatanApi, type Penempatan } from "~/composables/api/use-internship";
import { useSuratKeluar, type SuratKeluar } from "~/composables/api/use-surat-keluar";
import { useGuruApi } from "~/composables/api/use-guru";
import { usePerusahaanApi, type Perusahaan } from "~/composables/api/use-partner";
import { useServerTableControls } from "~/composables/use-server-table-controls";
import TablePagination from "~/components/common/TablePagination.vue";
import { normalizeTablePaginationMeta } from "~/utils/table-pagination";
import { buildStoredFileUrl, normalizeStoredFileRef } from "~/utils/stored-file";

definePageMeta({
  layout: "admin",
});

interface StudentRow {
  id: string;
  id_siswa: string;
  id_perusahaan?: string;
  nama: string;
  nis: string;
  kelas: string;
  industri: string;
  alamat: string;
  periode: string;
  durasi: string;
  isTerbit: boolean;
  docxPath?: string;
  pdfPath?: string;
  selected: boolean;
}

const toast = useToast();

const penempatanApi = usePenempatanApi();
const suratKeluarApi = useSuratKeluar();
const guruApi = useGuruApi();
const perusahaanApi = usePerusahaanApi();

const loading = ref(false);
const generating = ref(false);
const optionLoading = ref(false);

const selectedPlotFilter = ref("");
const selectedDokumenFilter = ref("SEMUA DOKUMEN");

const studentData = ref<StudentRow[]>([]);
const suratTugasRows = ref<SuratKeluar[]>([]);
const companyOptions = ref<Perusahaan[]>([]);

const kepalaSekolahId = ref("");
const kepalaSekolahNama = ref("Kepala Sekolah");
const selectAll = ref(false);

const tableControls = useServerTableControls({
  initialLimit: 10,
  async onChange({ page, limit, search }) {
    await fetchStudents({ page, limit, search });
  },
});

const plottedOptions = computed(() => [
  { value: "", label: "SEMUA PLOTTING" },
  ...companyOptions.value.map((item) => ({
    value: item.id_perusahaan,
    label: item.nama_perusahaan,
  })),
]);

const visibleStudents = computed(() => {
  return studentData.value.filter((row) => {
    if (selectedDokumenFilter.value === "SUDAH TERBIT") return row.isTerbit;
    if (selectedDokumenFilter.value === "BELUM TERBIT") return !row.isTerbit;
    return true;
  });
});

const selectedRows = computed(() => visibleStudents.value.filter((row) => row.selected));

const pageSummary = computed(() => {
  const total = tableControls.total.value;
  const start = total === 0 ? 0 : (tableControls.page.value - 1) * tableControls.limit.value + 1;
  const end = total === 0
    ? 0
    : Math.min(tableControls.page.value * tableControls.limit.value, total);

  if (selectedDokumenFilter.value !== "SEMUA DOKUMEN") {
    return `Menampilkan ${visibleStudents.value.length} data pada halaman ini (filter dokumen lokal)`;
  }

  if (total === 0) return "Menampilkan 0 data";
  return `Menampilkan ${start} - ${end} dari ${total} data`;
});

function formatDate(dateStr: string) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPeriode(startDate: string, endDate: string) {
  return `${formatDate(startDate)} s.d ${formatDate(endDate)}`;
}

function calculateDuration(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const months = Math.max(
    1,
    (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()),
  );
  return `${months} Bulan`;
}

function normalizeFilePath(path?: string | null) {
  return normalizeStoredFileRef(path);
}

function downloadFile(path?: string) {
  if (!path) return;
  const link = document.createElement("a");
  link.href = buildStoredFileUrl(path);
  link.target = "_blank";
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function isSuratTugasMurid(surat: SuratKeluar) {
  const templateJenis = String((surat as { template_jenis?: string }).template_jenis || "").toLowerCase();
  const perihal = String(surat.perihal || "").toLowerCase();
  const hasGeneratedFile = Boolean(
    normalizeFilePath(surat.file_surat_docx) || normalizeFilePath(surat.file_surat_pdf || surat.file_surat),
  );

  if (templateJenis) {
    return templateJenis === "surat_tugas_murid";
  }

  return hasGeneratedFile && (perihal.includes("pelaksanaan pkl") || perihal.includes("a.n."));
}

function inferSuratForSiswa(nis: string, nama: string) {
  const targetNis = nis.trim().toLowerCase();
  const targetNama = nama.trim().toLowerCase();

  return suratTugasRows.value.find((surat) => {
    if (!isSuratTugasMurid(surat)) return false;

    const perihal = String(surat.perihal || "").toLowerCase();
    const ditujukan = String(surat.ditujukan_kepada || "").toLowerCase();
    const matchByNis = Boolean(targetNis) && (perihal.includes(targetNis) || ditujukan.includes(targetNis));
    const matchByNama = Boolean(targetNama) && (perihal.includes(targetNama) || ditujukan === targetNama);

    return matchByNis || matchByNama;
  });
}

async function fetchKepalaSekolah() {
  const guruRes = await guruApi.getAllGuru({ page: 1, limit: 100, penandatangan: true });

  if (!guruRes.success || !guruRes.data?.data?.length) {
    throw new Error("Data penandatangan kepala sekolah tidak ditemukan");
  }

  const activeSigners = guruRes.data.data.filter((guru) => guru.status_aktif !== false);
  const preferred = activeSigners.find((guru) => {
    const nama = String(guru.nama_guru || "").toLowerCase();
    const jabatan = String((guru as unknown as { jabatan?: string }).jabatan || "").toLowerCase();
    return nama.includes("kepala sekolah") || jabatan.includes("kepala sekolah");
  });

  if (!preferred?.id_guru) {
    throw new Error("Guru penandatangan dengan jabatan kepala sekolah belum ditemukan");
  }

  kepalaSekolahId.value = preferred.id_guru;
  kepalaSekolahNama.value = preferred.nama_guru || "Kepala Sekolah";
}

async function fetchSuratTugasRows() {
  const suratRes = await suratKeluarApi.getAll({ page: 1, limit: 1000 });

  if (!suratRes.success || !suratRes.data) {
    throw new Error(suratRes.message || "Gagal memuat data surat tugas");
  }

  suratTugasRows.value = (suratRes.data.data || []).filter((item) => isSuratTugasMurid(item));
}

async function fetchCompanyOptions() {
  optionLoading.value = true;
  try {
    const response = await perusahaanApi.getAll({ page: 1, limit: 100 });
    companyOptions.value = response.data || [];
  } finally {
    optionLoading.value = false;
  }
}

async function fetchStudents(params?: {
  page?: number;
  limit?: number;
  search?: string;
}) {
  loading.value = true;

  try {
    const penempatanRes = await penempatanApi.getAll({
      page: params?.page ?? tableControls.page.value,
      limit: params?.limit ?? tableControls.limit.value,
      search: params?.search ?? tableControls.debouncedSearch.value,
      status_penempatan: "aktif",
      id_perusahaan: selectedPlotFilter.value || undefined,
    });

    if (!penempatanRes.success) {
      throw new Error(penempatanRes.message || "Gagal memuat data penempatan");
    }

    const placements = (penempatanRes.data || []).filter(
      (item) => String(item.status_penempatan || "") === "aktif" && item.siswa,
    );

    studentData.value = placements.map((item: Penempatan) => {
      const relatedSurat = inferSuratForSiswa(item.siswa?.nis || "", item.siswa?.nama_siswa || "");

      return {
        id: item.id_penempatan,
        id_siswa: item.siswa_id,
        id_perusahaan: item.id_perusahaan,
        nama: item.siswa?.nama_siswa || "-",
        nis: item.siswa?.nis || "-",
        kelas: item.siswa?.kelas?.nama_kelas || "-",
        industri: item.perusahaan?.nama_perusahaan || "-",
        alamat: item.perusahaan?.alamat || "-",
        periode: formatPeriode(item.tanggal_mulai, item.tanggal_selesai),
        durasi: calculateDuration(item.tanggal_mulai, item.tanggal_selesai),
        isTerbit: Boolean(relatedSurat),
        docxPath: normalizeFilePath(relatedSurat?.file_surat_docx),
        pdfPath: normalizeFilePath(relatedSurat?.file_surat_pdf || relatedSurat?.file_surat),
        selected: false,
      };
    });

    const meta = normalizeTablePaginationMeta(penempatanRes);
    tableControls.page.value = meta.page;
    tableControls.limit.value = meta.limit as typeof tableControls.limit.value;
    tableControls.setTotal(meta.total);
    selectAll.value = false;
  } catch (error: any) {
    studentData.value = [];
    tableControls.setTotal(0);
    toast.add({
      title: "Gagal memuat data",
      description: error?.message || "Terjadi kesalahan saat memuat halaman",
      color: "error",
    });
  } finally {
    loading.value = false;
  }
}

function toggleSelectAll() {
  visibleStudents.value.forEach((item) => {
    item.selected = selectAll.value;
  });
}

function clearSelections() {
  studentData.value.forEach((item) => {
    item.selected = false;
  });
  selectAll.value = false;
}

async function generateSelected() {
  if (!kepalaSekolahId.value) {
    toast.add({
      title: "Penandatangan kepala sekolah belum tersedia",
      color: "error",
    });
    return;
  }

  const targets = selectedRows.value;
  if (targets.length === 0) {
    toast.add({
      title: "Pilih minimal 1 siswa",
      color: "warning",
    });
    return;
  }

  generating.value = true;

  try {
    let successCount = 0;

    for (const row of targets) {
      const nomorRes = await suratKeluarApi.generateNomor("surat_keluar");
      if (!nomorRes.success || !nomorRes.data?.nomor_surat) {
        throw new Error(nomorRes.message || `Gagal generate nomor surat untuk ${row.nama}`);
      }

      const createRes = await suratKeluarApi.create({
        nomor_surat: nomorRes.data.nomor_surat,
        tanggal_surat: new Date().toISOString(),
        ditujukan_kepada: row.nama,
        alamat_tujuan: row.alamat,
        perihal: `Pelaksanaan PKL a.n. ${row.nama} (${row.nis})`,
        klasifikasi_surat: "lainnya",
        sifat_surat: "biasa",
        isi_lampiran: `Penempatan PKL ${row.periode}`,
        template_jenis: "surat_tugas_murid",
        template_payload: {
          siswa: [
            {
              id_siswa: row.id_siswa,
              nama: row.nama,
              nis: row.nis,
              kelas: row.kelas,
            },
          ],
        },
        penandatangan_guru_id: kepalaSekolahId.value,
      });

      if (!createRes.success) {
        throw new Error(createRes.message || `Gagal membuat surat tugas untuk ${row.nama}`);
      }

      successCount += 1;
    }

    toast.add({
      title: "Generate surat berhasil",
      description: `${successCount} surat tugas murid berhasil dibuat dan ditandatangani ${kepalaSekolahNama.value}`,
      color: "success",
    });

    clearSelections();
    await fetchSuratTugasRows();
    await fetchStudents();
  } catch (error: any) {
    toast.add({
      title: "Generate surat gagal",
      description: error?.message || "Terjadi kesalahan saat membuat surat tugas murid",
      color: "error",
    });
  } finally {
    generating.value = false;
  }
}

async function refreshPageData() {
  await fetchSuratTugasRows();
  await fetchStudents();
}

watch(selectedPlotFilter, async () => {
  tableControls.resetPage();
  await tableControls.triggerChange();
});

watch(selectedDokumenFilter, () => {
  clearSelections();
});

onMounted(async () => {
  loading.value = true;
  try {
    await Promise.all([
      fetchKepalaSekolah(),
      fetchSuratTugasRows(),
      fetchCompanyOptions(),
    ]);
    await tableControls.triggerChange();
  } finally {
    loading.value = false;
  }
});

useHead({
  title: "Surat Tugas PKL Murid | Admin",
});
</script>

<template>
  <div class="min-h-screen bg-slate-50 p-6 font-sans">
    <div class="space-y-6 rounded-3xl border border-slate-100 bg-white p-8 shadow-sm">
      <div class="flex items-center gap-6">
        <div class="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-blue-100 bg-blue-50 shadow-inner">
          <img src="/assets/img/logo-skanda.png" alt="Logo" class="h-14 w-14 object-contain" />
        </div>
        <div class="space-y-1">
          <h1 class="text-3xl font-black uppercase tracking-tight text-blue-600">
            Manajemen Surat Tugas PKL : Murid
          </h1>
          <div class="flex items-center gap-3">
            <span class="rounded bg-blue-600 px-4 py-1 text-[10px] font-black uppercase tracking-widest text-white">
              SMK Gita Laras
            </span>
            <div class="flex items-center gap-1.5 text-sm font-bold text-slate-500">
              <Icon name="lucide:pen-square" class="h-4 w-4" />
              TTD: {{ kepalaSekolahNama }}
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-start gap-3 rounded-r-xl border-l-4 border-amber-400 bg-amber-50 p-4">
        <Icon name="lucide:alert-circle" class="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p class="text-xs font-bold leading-relaxed text-amber-800">
          <span class="uppercase text-red-600">Penting:</span>
          Search, page, dan limit sekarang mengikuti server-side list penempatan aktif. Filter
          <span class="font-black">status dokumen</span> masih lokal pada halaman aktif karena status
          terbit masih diinferensikan dari data surat keluar.
        </p>
      </div>
    </div>

    <div class="mt-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div class="flex flex-wrap items-center gap-3">
        <button
          class="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-blue-100 transition-all active:scale-95 hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          :disabled="generating"
          @click="generateSelected"
        >
          <Icon name="lucide:zap" class="h-4 w-4" />
          {{ generating ? "GENERATING..." : "GENERATE TERPILIH" }}
        </button>

        <button
          class="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition-all hover:bg-slate-50"
          :disabled="loading"
          @click="refreshPageData"
        >
          <Icon name="lucide:refresh-cw" class="h-5 w-5" />
        </button>

        <div class="relative">
          <select
            v-model="selectedPlotFilter"
            class="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-[10px] font-black uppercase tracking-widest text-slate-600 outline-none focus:ring-2 focus:ring-blue-500"
            :disabled="optionLoading"
          >
            <option v-for="plot in plottedOptions" :key="plot.value || plot.label" :value="plot.value">
              {{ plot.label }}
            </option>
          </select>
          <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        <div class="relative">
          <select
            v-model="selectedDokumenFilter"
            class="cursor-pointer appearance-none rounded-xl border border-blue-200 bg-white py-2.5 pl-4 pr-10 text-[10px] font-black uppercase tracking-widest text-blue-600 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="SEMUA DOKUMEN">SEMUA DOKUMEN</option>
            <option value="SUDAH TERBIT">SUDAH TERBIT</option>
            <option value="BELUM TERBIT">BELUM TERBIT</option>
          </select>
          <Icon name="lucide:chevron-down" class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-400" />
        </div>

        <div class="relative min-w-[200px] flex-1">
          <input
            v-model="tableControls.search"
            type="text"
            placeholder="Cari nama, NIS, atau industri..."
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>

    <div class="mt-6 overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <div class="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-8 py-4">
        <span class="text-xs text-slate-400">{{ pageSummary }}</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <th class="w-12 px-8 py-5">
                <input
                  v-model="selectAll"
                  type="checkbox"
                  @change="toggleSelectAll"
                  class="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </th>
              <th class="px-4 py-5">Identitas Siswa</th>
              <th class="px-6 py-5">Industri & Alamat</th>
              <th class="px-6 py-5">Periode & Durasi</th>
              <th class="px-6 py-5">Dokumen</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="5" class="px-6 py-10 text-center text-slate-500">
                Memuat data siswa terplot...
              </td>
            </tr>
            <tr v-else-if="visibleStudents.length === 0">
              <td colspan="5" class="px-6 py-10 text-center text-slate-500">
                Belum ada data siswa terplot yang sesuai filter.
              </td>
            </tr>
            <tr
              v-for="student in visibleStudents"
              v-else
              :key="student.id"
              class="group transition-colors hover:bg-slate-50/50"
            >
              <td class="px-8 py-6">
                <input
                  v-model="student.selected"
                  type="checkbox"
                  class="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
              </td>
              <td class="px-4 py-6">
                <div class="space-y-1">
                  <div class="text-sm font-black tracking-tight text-slate-800">
                    {{ student.nama }}
                  </div>
                  <div class="text-[10px] font-bold text-slate-400">
                    NIS: {{ student.nis }} | {{ student.kelas }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-6">
                <div class="max-w-[350px] space-y-1.5">
                  <div class="text-sm font-bold tracking-tight text-blue-600">
                    {{ student.industri }}
                  </div>
                  <div class="flex items-start gap-1.5 text-[10px] italic leading-relaxed text-slate-400">
                    <Icon name="lucide:map-pin" class="mt-0.5 h-3 w-3 shrink-0" />
                    {{ student.alamat }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-6">
                <div class="space-y-2">
                  <div class="text-xs font-bold text-slate-700">{{ student.periode }}</div>
                  <div class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-green-600">
                    <Icon name="lucide:clock" class="h-3.5 w-3.5" />
                    Durasi: {{ student.durasi }}
                  </div>
                </div>
              </td>
              <td class="px-6 py-6">
                <div v-if="student.isTerbit" class="flex items-center gap-2">
                  <button
                    class="rounded border border-blue-100 bg-blue-50 px-3 py-1 text-[9px] font-black uppercase text-blue-600 transition-all hover:bg-blue-100"
                    @click="downloadFile(student.docxPath)"
                  >
                    DOCX
                  </button>
                  <button
                    class="rounded border border-red-100 bg-red-50 px-3 py-1 text-[9px] font-black uppercase text-red-600 transition-all hover:bg-red-100"
                    @click="downloadFile(student.pdfPath)"
                  >
                    PDF
                  </button>
                </div>
                <div v-else>
                  <span class="rounded-full border border-slate-200 bg-slate-100 px-4 py-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400">
                    Belum Terbit
                  </span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="border-t border-slate-100 bg-slate-50/50 px-6 py-4">
        <TablePagination
          :page="tableControls.page.value"
          :limit="tableControls.limit.value"
          :total="selectedDokumenFilter === 'SEMUA DOKUMEN' ? tableControls.total.value : visibleStudents.length"
          @update:page="tableControls.changePage"
          @update:limit="tableControls.changeLimit"
        />
      </div>
    </div>

    <div class="py-4 text-center">
      <p class="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        SIM PRAKERIN &copy; 2026 | SMK NEGERI 2 WONOGIRI
      </p>
    </div>
  </div>
</template>
