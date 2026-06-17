import { computed, onMounted, ref, watch } from "vue";
import { useSuratKesiswaan, type SuratKesiswaan } from "~/composables/api/use-surat-kesiswaan";
import { useSuratMasuk, type SuratMasuk } from "~/composables/api/use-surat-masuk";
import { useSiswaApi, type Siswa } from "~/composables/api/use-academic";
import { useGuruApi } from "~/composables/api/use-guru";
import { useServerTableControls } from "~/composables/use-server-table-controls";
import { useSweetAlert } from "~/composables/use-sweet-alert";
import { useDataStore } from "~/stores/data-store";
import { buildStoredFileUrl, normalizeStoredFileRef, resolveStoredFileUrl } from "~/utils/stored-file";
import { normalizeTablePaginationMeta } from "~/utils/table-pagination";

const DOC_TUGAS = "Surat Tugas (Kegiatan Luar Sekolah)";
const DOC_KETERANGAN_SISWA = "Surat Keterangan Siswa Aktif";
const DOC_DISPENSASI = "Surat Izin / Dispensasi";
const DOC_KETERANGAN_ALUMNI = "Surat Keterangan Alumni";
const DEFAULT_JENIS_DOKUMEN = DOC_TUGAS;
const MAX_LOCATION_LENGTH = 200;
const MAX_WAKTU_LENGTH = 100;

interface PreviewSuratData {
  jenisDokumen: string;
  badge: string;
  nomorSurat: string;
  tanggalSurat: string;
  tujuanLabel: string;
  siswa: Array<{
    nama: string;
    nis: string;
    kelas: string;
  }>;
  keperluan: string;
  keteranganTambahan: string;
  tanggalKegiatan: string;
  tempat: string;
  alamat: string;
  waktuJam: string;
  penandatangan: string;
}

function createDefaultForm() {
  return {
    jenis_dokumen: DEFAULT_JENIS_DOKUMEN,
    dasar_penugasan_id: undefined as string | undefined,
    keperluan: "",
    tempat: "",
    alamat: "",
    waktu_jam: "",
    tgl_mulai: new Date().toISOString().split("T")[0],
    tgl_selesai: "",
    jenis_dispensasi: "lomba",
    alasan_dispensasi: "",
    keperluan_keterangan: "beasiswa",
    keperluan_alumni: "melamar_kerja",
    keperluan_lainnya: "",
    keterangan_tambahan: "",
    penandatangan_guru_id: "",
  };
}

function pickList<T>(payload: any): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (Array.isArray(payload?.data)) return payload.data as T[];
  return [];
}

export function useSuratKesiswaanPage() {
  const {
    getAll: getAllSuratKesiswaan,
    createTugas,
    createDispensasi,
    createKeteranganSiswa,
    createKeteranganAlumni,
    update,
    remove,
  } = useSuratKesiswaan();
  const { getAll: getAllSuratMasuk } = useSuratMasuk();
  const { getAll: getAllSiswa } = useSiswaApi();
  const { getAllGuru } = useGuruApi();
  const { showConfirmation, showSuccess, showLoading, closeLoading, showWarning } = useSweetAlert();
  const dataStore = useDataStore();
  const loading = ref(false);
  const loadingSiswa = ref(false);
  const loadingSuratMasuk = ref(false);
  const loadingGuru = ref(false);
  const saving = ref(false);
  const previewSubmitting = ref(false);
  const showDetailModal = ref(false);
  const showPreviewModal = ref(false);
  const isEditing = ref(false);
  const isFormExpanded = ref(true);
  const isMonitoringExpanded = ref(false);
  const selectedSurat = ref<SuratKesiswaan | null>(null);

  const suratKesiswaan = ref<SuratKesiswaan[]>([]);
  const rawSuratMasukList = ref<SuratMasuk[]>([]);
  const filters = ref({ search: "" });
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
  const tableSearch = computed({
    get: () => tableControls.search.value,
    set: (value: string) => {
      tableControls.setSearch(value);
      filters.value.search = value;
    },
  });

  const form = ref(createDefaultForm());

  const filterSiswa = ref({
    tingkat: "",
    id_kelas: "",
    search: "",
  });

  const siswaList = ref<Siswa[]>([]);
  const selectedSiswa = ref<Siswa[]>([]);
  const kelasMaster = ref<Array<{ id_kelas: string; nama_kelas: string; kode_tingkat: string }>>([]);

  const suratMasukOptions = ref<Array<{ label: string; value: string }>>([]);
  const guruPenandatanganOptions = ref<Array<{ label: string; value: string }>>([]);
  const tingkatOptions = ref<Array<{ label: string; value: string }>>([]);
  const kelasOptions = ref<Array<{ label: string; value: string }>>([]);

  const jenisDokumenOptions = [
    { label: DOC_TUGAS, value: DOC_TUGAS },
    { label: DOC_DISPENSASI, value: DOC_DISPENSASI },
    { label: DOC_KETERANGAN_SISWA, value: DOC_KETERANGAN_SISWA },
    { label: DOC_KETERANGAN_ALUMNI, value: DOC_KETERANGAN_ALUMNI },
  ];

  const jenisDokumenCards = [
    {
      label: DOC_TUGAS,
      value: DOC_TUGAS,
      icon: "lucide:clipboard-check",
      color: "blue",
      badge: "Multi siswa",
      description: "Untuk kegiatan luar sekolah, lomba, undangan, atau penugasan resmi.",
    },
    {
      label: DOC_DISPENSASI,
      value: DOC_DISPENSASI,
      icon: "lucide:file-clock",
      color: "amber",
      badge: "1 siswa",
      description: "Untuk izin atau dispensasi siswa pada rentang tanggal tertentu.",
    },
    {
      label: DOC_KETERANGAN_SISWA,
      value: DOC_KETERANGAN_SISWA,
      icon: "lucide:badge-check",
      color: "emerald",
      badge: "Siswa aktif",
      description: "Untuk kebutuhan administrasi seperti KTP, beasiswa, rekening, atau SKCK.",
    },
    {
      label: DOC_KETERANGAN_ALUMNI,
      value: DOC_KETERANGAN_ALUMNI,
      icon: "lucide:graduation-cap",
      color: "violet",
      badge: "Alumni",
      description: "Untuk lulusan atau siswa nonaktif yang membutuhkan surat keterangan.",
    },
  ];

  const jenisDispensasiOptions = [
    { label: "Lomba / Kompetisi", value: "lomba" },
    { label: "Kegiatan Keagamaan", value: "keagamaan" },
    { label: "Keperluan Keluarga", value: "keluarga" },
    { label: "Kesehatan", value: "kesehatan" },
    { label: "Lainnya", value: "lainnya" },
  ];

  const keperluanSiswaOptions = [
    { label: "Pembuatan KTP", value: "ktp" },
    { label: "Beasiswa", value: "beasiswa" },
    { label: "Pembukaan Rekening Bank", value: "rekening_bank" },
    { label: "SKCK", value: "skck" },
    { label: "Lainnya", value: "lainnya" },
  ];

  const keperluanAlumniOptions = [
    { label: "Melamar Kerja", value: "melamar_kerja" },
    { label: "Studi Lanjut", value: "studi_lanjut" },
    { label: "Kelengkapan Dokumen", value: "dokumen" },
    { label: "Lainnya", value: "lainnya" },
  ];

  const columns = [
    { accessorKey: "nomor_surat", header: "No. Surat" },
    { accessorKey: "jenis", header: "Jenis" },
    { accessorKey: "nama", header: "Nama / Personil" },
    { accessorKey: "tanggal_surat", header: "Tgl Surat" },
    { accessorKey: "status", header: "Status" },
    { accessorKey: "dokumen", header: "Dokumen" },
    { accessorKey: "actions", header: "Aksi" },
  ];

  const filteredSiswaList = computed(() => {
    if (!filterSiswa.value.search) return siswaList.value;
    const search = filterSiswa.value.search.toLowerCase();
    return siswaList.value.filter(
      (s) => s.nama_siswa.toLowerCase().includes(search) || s.nis.includes(search),
    );
  });

  const isTugasDocument = computed(() => form.value.jenis_dokumen === DOC_TUGAS);
  const isDispensasiDocument = computed(() => form.value.jenis_dokumen === DOC_DISPENSASI);
  const isKeteranganSiswaDocument = computed(() => form.value.jenis_dokumen === DOC_KETERANGAN_SISWA);
  const isKeteranganAlumniDocument = computed(() => form.value.jenis_dokumen === DOC_KETERANGAN_ALUMNI);
  const isSingleSiswaDocument = computed(() => !isTugasDocument.value);
  const showDateSection = computed(() => isTugasDocument.value || isDispensasiDocument.value);

  const selectedPersonLabel = computed(() =>
    isKeteranganAlumniDocument.value ? "Alumni" : "Siswa",
  );

  const submitButtonLabel = computed(() => {
    if (isEditing.value) return "UPDATE DATA SURAT";
    return "GENERATE DOCX & PDF";
  });

  const submitHelpText = computed(() => {
    if (isEditing.value) return "";
    if (isTugasDocument.value) {
      return "Sistem akan membuat record terpisah untuk setiap siswa terpilih";
    }
    return `Sistem akan membuat satu surat untuk ${selectedPersonLabel.value.toLowerCase()} yang dipilih`;
  });

  const activeDocumentCard = computed(() =>
    jenisDokumenCards.find((item) => item.value === form.value.jenis_dokumen) || jenisDokumenCards[0],
  );

  const previewSuratData = computed<PreviewSuratData>(() => {
    const tanggalKegiatan = form.value.tgl_selesai
      ? `${formatDate(form.value.tgl_mulai)} s/d ${formatDate(form.value.tgl_selesai)}`
      : formatDate(form.value.tgl_mulai);
    const selectedKeperluanSiswa = keperluanSiswaOptions.find((item) => item.value === form.value.keperluan_keterangan);
    const selectedKeperluanAlumni = keperluanAlumniOptions.find((item) => item.value === form.value.keperluan_alumni);
    const selectedJenisDispensasi = jenisDispensasiOptions.find((item) => item.value === form.value.jenis_dispensasi);
    const penandatanganOption = guruPenandatanganOptions.value.find((item) => item.value === form.value.penandatangan_guru_id);
    const penandatangan = penandatanganOption?.label?.replace(/\s+-\s+[^-]+$/, "") || "-";

    let keperluan = form.value.keperluan;
    if (isDispensasiDocument.value) {
      keperluan = `${selectedJenisDispensasi?.label || "Dispensasi"} - ${form.value.alasan_dispensasi}`;
    } else if (isKeteranganSiswaDocument.value) {
      keperluan = form.value.keperluan_keterangan === "lainnya"
        ? form.value.keperluan_lainnya
        : selectedKeperluanSiswa?.label || "-";
    } else if (isKeteranganAlumniDocument.value) {
      keperluan = form.value.keperluan_alumni === "lainnya"
        ? form.value.keperluan_lainnya
        : selectedKeperluanAlumni?.label || "-";
    }

    return {
      jenisDokumen: activeDocumentCard.value.label,
      badge: activeDocumentCard.value.badge,
      nomorSurat: "Akan dibuat otomatis",
      tanggalSurat: formatDate(new Date().toISOString()),
      tujuanLabel: selectedPersonLabel.value,
      siswa: selectedSiswa.value.map((siswa) => ({
        nama: siswa.nama_siswa || "-",
        nis: siswa.nis || "-",
        kelas: siswa.kelas?.nama_kelas || "-",
      })),
      keperluan: keperluan || "-",
      keteranganTambahan: form.value.keterangan_tambahan || "-",
      tanggalKegiatan: showDateSection.value ? tanggalKegiatan : "-",
      tempat: form.value.tempat || "-",
      alamat: form.value.alamat || "-",
      waktuJam: form.value.waktu_jam || "-",
      penandatangan,
    };
  });

  function getJenisSuratLabel(jenis?: string): string {
    switch (jenis) {
      case "tugas":
        return "Surat Tugas";
      case "dispensasi":
        return "Dispensasi";
      case "keterangan_siswa":
        return "Ket. Siswa";
      case "keterangan_alumni":
        return "Ket. Alumni";
      default:
        return jenis || "-";
    }
  }

  function getJenisSuratColor(jenis?: string): "primary" | "warning" | "success" | "info" | "neutral" {
    switch (jenis) {
      case "tugas":
        return "primary";
      case "dispensasi":
        return "warning";
      case "keterangan_siswa":
        return "success";
      case "keterangan_alumni":
        return "info";
      default:
        return "neutral";
    }
  }

  function formatDate(dateStr: string): string {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function getStatusColor(status: string): string {
    switch (status) {
      case "selesai":
        return "success";
      case "sedang_diproses":
        return "warning";
      case "ditolak":
        return "error";
      default:
        return "neutral";
    }
  }

  function resolveVariantPath(sourcePath: string, extension: "docx" | "pdf"): string {
    if (/\.(pdf|docx)$/i.test(sourcePath)) {
      return sourcePath.replace(/\.(pdf|docx)$/i, `.${extension}`);
    }
    return `${sourcePath}.${extension}`;
  }

  function pickFirstFilePath(record: Record<string, unknown>, keys: string[]): string | null {
    for (const key of keys) {
        const value = record[key];
      if (typeof value === "string") {
        const normalized = normalizeStoredFileRef(value) || null;
        if (normalized) {
          return normalized;
        }
      }
    }
    return null;
  }

  function getGeneratedFilePath(surat: SuratKesiswaan, extension: "docx" | "pdf"): string | null {
    const record = surat as unknown as Record<string, unknown>;
    const explicitPath = extension === "docx"
      ? pickFirstFilePath(record, ["file_surat_docx"])
      : pickFirstFilePath(record, ["file_surat_pdf", "file_surat"]);

    if (explicitPath) {
      return explicitPath;
    }

    const fallbackPath = normalizeStoredFileRef(surat.file_surat) || null;
    if (!fallbackPath) {
      return null;
    }

    return resolveVariantPath(fallbackPath, extension);
  }

  function hasGeneratedFile(surat: SuratKesiswaan, extension: "docx" | "pdf"): boolean {
    return Boolean(getGeneratedFilePath(surat, extension));
  }

  function getFileRequestHeaders(): HeadersInit {
    const token = import.meta.client
      ? dataStore.token || useCookie<string | null>("token").value
      : null;

    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async function fetchStoredFileBlob(url: string): Promise<Blob | null> {
    try {
      const response = await fetch(url, {
        cache: "no-store",
        headers: getFileRequestHeaders(),
      });

      if (!response.ok) {
        return null;
      }

      return await response.blob();
    } catch {
      return null;
    }
  }

  async function downloadGeneratedFile(surat: SuratKesiswaan, extension: "docx" | "pdf") {
    const path = getGeneratedFilePath(surat, extension);
    if (!path) {
      await showWarning("Berkas belum tersedia", `File ${extension.toUpperCase()} untuk surat ini belum tersedia.`);
      return;
    }

    const downloadField = extension === "docx" ? "file_surat_docx_download_url" : "file_surat_pdf_download_url";
    const downloadUrl =
      resolveStoredFileUrl(surat as unknown as Record<string, unknown>, `file_surat_${extension}`, downloadField) ||
      buildStoredFileUrl(path);
    const blob = await fetchStoredFileBlob(downloadUrl);
    if (!blob) {
      await showWarning("Berkas tidak ditemukan", `File ${extension.toUpperCase()} belum tersedia di server.`);
      return;
    }

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.rel = "noopener";
    link.download = `${(surat.nomor_surat || "surat-kesiswaan").replace(/[^a-zA-Z0-9-_]+/g, "_")}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  }

  function blurActiveElement() {
    if (!import.meta.client) return;
    const active = document.activeElement as HTMLElement | null;
    if (active && typeof active.blur === "function") {
      active.blur();
    }
  }

  function extractMeta(payload: any) {
    return payload?.meta || payload?.pagination || null;
  }

  async function fetchSiswaFilterOptions() {
    const collected: Siswa[] = [];
    const limit = 200;

    for (let page = 1; page <= 20; page += 1) {
      const res = await getAllSiswa({ page, limit });
      if (!res.success) break;

      const records = pickList<Siswa>(res.data);
      if (!records.length) break;
      collected.push(...records);

      const meta = extractMeta(res.data);
      const totalPages = Number(meta?.totalPages || 1);
      if (page >= totalPages) break;
    }

    const kelasMap = new Map<string, { id_kelas: string; nama_kelas: string; kode_tingkat: string }>();
    for (const siswa of collected) {
      const kelas = siswa.kelas;
      if (!kelas?.id_kelas) continue;
      if (!kelasMap.has(kelas.id_kelas)) {
        kelasMap.set(kelas.id_kelas, {
          id_kelas: kelas.id_kelas,
          nama_kelas: kelas.nama_kelas,
          kode_tingkat: kelas.kode_tingkat || "",
        });
      }
    }

    kelasMaster.value = Array.from(kelasMap.values());

    const tingkatOrder: Record<string, number> = { X: 1, XI: 2, XII: 3 };
    const tingkatSet = new Set(kelasMaster.value.map((k) => k.kode_tingkat).filter(Boolean));
    tingkatOptions.value = Array.from(tingkatSet)
      .sort((a, b) => (tingkatOrder[a] || 99) - (tingkatOrder[b] || 99))
      .map((tingkat) => ({
        label: `Kelas ${tingkat}`,
        value: tingkat,
      }));
  }

  async function fetchSuratMasuk() {
    loadingSuratMasuk.value = true;
    try {
      const res = await getAllSuratMasuk({ limit: 100 });
      if (res.success && res.data) {
        const records = pickList<SuratMasuk>(res.data);
        rawSuratMasukList.value = records;
        suratMasukOptions.value = records.map((s) => ({
          label: `${s.nomor_surat} - ${s.perkara || s.asal_surat}`,
          value: String(s.id),
        }));
      }
    } finally {
      loadingSuratMasuk.value = false;
    }
  }

  function onDasarPenugasanChange(id: string) {
    if (!id) return;
    const selected = rawSuratMasukList.value.find((s) => String(s.id) === id);
    if (selected && !form.value.keperluan) {
      form.value.keperluan = selected.perkara || `Menindaklanjuti surat dari ${selected.asal_surat}`;
    }
  }

  async function fetchKelas() {
    if (!filterSiswa.value.tingkat) return;
    kelasOptions.value = kelasMaster.value
      .filter((k) => k.kode_tingkat === filterSiswa.value.tingkat)
      .map((k) => ({
        label: k.nama_kelas,
        value: k.id_kelas,
      }));
  }

  async function fetchSiswa() {
    if (!filterSiswa.value.id_kelas) return;
    loadingSiswa.value = true;
    try {
      const res = await getAllSiswa({ id_kelas: filterSiswa.value.id_kelas, limit: 100 });
      if (res.success) {
        siswaList.value = pickList<Siswa>(res.data);
      }
    } finally {
      loadingSiswa.value = false;
    }
  }

  async function fetchGuruPenandatangan() {
    loadingGuru.value = true;
    try {
      const res = await getAllGuru({ page: 1, limit: 100, penandatangan: true });
      if (res.success && res.data) {
        const records = pickList<any>(res.data);
        guruPenandatanganOptions.value = records
          .filter((guru: any) => guru.status_aktif !== false)
          .map((guru: any) => ({
            label: `${guru.nama_guru} (${guru.nip}) - ${guru.id_guru}`,
            value: guru.id_guru,
          }));
      }
    } finally {
      loadingGuru.value = false;
    }
  }

  function toggleSiswa(siswa: Siswa) {
    if (isEditing.value) return;
    const idx = selectedSiswa.value.findIndex((s) => s.id_siswa === siswa.id_siswa);
    if (idx > -1) {
      selectedSiswa.value.splice(idx, 1);
    } else if (isSingleSiswaDocument.value) {
      selectedSiswa.value = [siswa];
    } else {
      selectedSiswa.value.push(siswa);
    }
  }

  function isSiswaSelected(id: string) {
    return selectedSiswa.value.some((s) => s.id_siswa === id);
  }

  function selectAllSiswa() {
    if (isEditing.value || isSingleSiswaDocument.value) return;
    filteredSiswaList.value.forEach((s) => {
      if (!isSiswaSelected(s.id_siswa)) {
        selectedSiswa.value.push(s);
      }
    });
  }

  async function fetchData(override?: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    loading.value = true;
    try {
      const res = await getAllSuratKesiswaan({
        page: override?.page ?? tableControls.page.value,
        limit: override?.limit ?? tableControls.limit.value,
        search: (override?.search ?? tableControls.debouncedSearch.value)?.trim() || undefined,
      });
      if (res.success && res.data) {
        suratKesiswaan.value = pickList<SuratKesiswaan>(res.data);
        const meta = normalizeTablePaginationMeta(res.data);
        tableControls.page.value = meta.page;
        tableControls.limit.value = meta.limit;
        tableControls.setTotal(meta.total);
        filters.value.search = tableControls.search.value;
      }
    } finally {
      loading.value = false;
    }
  }

  async function warnAndStop(title: string, message: string): Promise<false> {
    blurActiveElement();
    await showConfirmation(title, message, { showCancelButton: false });
    return false;
  }

  async function validateForm(): Promise<boolean> {
    if (!form.value.penandatangan_guru_id) {
      return warnAndStop("Data Tidak Lengkap", "Pilih guru penandatangan terlebih dahulu.");
    }

    if (!isEditing.value && selectedSiswa.value.length === 0) {
      return warnAndStop(
        "Peringatan",
        `Silakan pilih ${isSingleSiswaDocument.value ? "satu" : "setidaknya satu"} ${selectedPersonLabel.value.toLowerCase()} untuk surat ini.`,
      );
    }

    if (!isEditing.value && isSingleSiswaDocument.value && selectedSiswa.value.length !== 1) {
      return warnAndStop("Data Tidak Valid", `Jenis surat ini hanya boleh memilih satu ${selectedPersonLabel.value.toLowerCase()}.`);
    }

    if ((form.value.tempat || "").length > MAX_LOCATION_LENGTH) {
      return warnAndStop("Data Tidak Valid", "Tempat pelaksanaan maksimal 200 karakter.");
    }

    if ((form.value.alamat || "").length > MAX_LOCATION_LENGTH) {
      return warnAndStop("Data Tidak Valid", "Alamat lengkap maksimal 200 karakter.");
    }

    if ((form.value.waktu_jam || "").length > MAX_WAKTU_LENGTH) {
      return warnAndStop("Data Tidak Valid", "Waktu maksimal 100 karakter.");
    }

    if (isTugasDocument.value || isEditing.value) {
      if (!form.value.keperluan) {
        return warnAndStop("Data Tidak Lengkap", "Kolom Maksud / Keperluan harus diisi.");
      }

      if (!form.value.tgl_mulai) {
        return warnAndStop("Data Tidak Lengkap", "Tanggal mulai wajib diisi.");
      }
    }

    if (isDispensasiDocument.value) {
      if (!form.value.alasan_dispensasi) {
        return warnAndStop("Data Tidak Lengkap", "Alasan dispensasi wajib diisi.");
      }

      if (!form.value.tgl_mulai || !form.value.tgl_selesai) {
        return warnAndStop("Data Tidak Lengkap", "Tanggal mulai dan tanggal selesai dispensasi wajib diisi.");
      }
    }

    if (showDateSection.value && form.value.tgl_mulai && form.value.tgl_selesai) {
      const startDate = new Date(form.value.tgl_mulai);
      const endDate = new Date(form.value.tgl_selesai);
      if (endDate < startDate) {
        return warnAndStop("Data Tidak Valid", "Tanggal selesai tidak boleh sebelum tanggal mulai.");
      }
    }

    if (isKeteranganSiswaDocument.value && form.value.keperluan_keterangan === "lainnya" && !form.value.keperluan_lainnya.trim()) {
      return warnAndStop("Data Tidak Lengkap", "Keperluan lainnya wajib diisi.");
    }

    if (isKeteranganAlumniDocument.value && form.value.keperluan_alumni === "lainnya" && !form.value.keperluan_lainnya.trim()) {
      return warnAndStop("Data Tidak Lengkap", "Keperluan lainnya wajib diisi.");
    }

    return true;
  }

  function resetForm() {
    form.value = createDefaultForm();
    selectedSiswa.value = [];
    isEditing.value = false;
    selectedSurat.value = null;
    showPreviewModal.value = false;
  }

  async function openPreview() {
    if (isEditing.value) {
      await handleGenerate();
      return;
    }

    if (!(await validateForm())) return;
    blurActiveElement();
    showPreviewModal.value = true;
  }

  function closePreview() {
    showPreviewModal.value = false;
  }

  async function confirmGenerateFromPreview() {
    previewSubmitting.value = true;
    showPreviewModal.value = false;
    try {
      await handleGenerate();
    } finally {
      previewSubmitting.value = false;
    }
  }

  async function handleGenerate() {
    let processingModalOpen = false;

    if (!(await validateForm())) return;

    saving.value = true;
    try {
      if (isEditing.value && selectedSurat.value) {
        const res = await update(selectedSurat.value.id, {
          keperluan: form.value.keperluan,
          tempat: form.value.tempat,
          alamat: form.value.alamat,
          waktu_jam: form.value.waktu_jam,
          tgl_mulai: form.value.tgl_mulai ? new Date(form.value.tgl_mulai).toISOString() : undefined,
          tgl_selesai: form.value.tgl_selesai ? new Date(form.value.tgl_selesai).toISOString() : undefined,
          penandatangan_guru_id: form.value.penandatangan_guru_id,
        });

        if (!res.success) {
          throw new Error(res.message || "Gagal memperbarui surat.");
        }

        await showSuccess("Berhasil", "Data surat berhasil diperbarui.");
      } else {
        showLoading("Memproses Surat...", "Sistem sedang membuat dokumen dan PDF. Mohon tunggu.");
        processingModalOpen = true;

        const selected = selectedSiswa.value[0];
        let res: { success: boolean; message: string };
        let successMessage = `${selectedSiswa.value.length} data surat berhasil dibuat dan dicatat.`;

        if (isDispensasiDocument.value) {
          res = await createDispensasi({
            siswa_id: selected.id_siswa,
            alasan_dispensasi: form.value.alasan_dispensasi,
            jenis_dispensasi: form.value.jenis_dispensasi,
            tanggal_mulai: new Date(form.value.tgl_mulai).toISOString(),
            tanggal_selesai: new Date(form.value.tgl_selesai).toISOString(),
            keterangan_pendukung: form.value.keterangan_tambahan || undefined,
            penandatangan_guru_id: form.value.penandatangan_guru_id,
          });
          successMessage = "Surat dispensasi berhasil dibuat dan dicatat.";
        } else if (isKeteranganSiswaDocument.value) {
          res = await createKeteranganSiswa({
            siswa_id: selected.id_siswa,
            keperluan: form.value.keperluan_keterangan,
            keperluan_lainnya: form.value.keperluan_lainnya || undefined,
            keterangan_tambahan: form.value.keterangan_tambahan || undefined,
            penandatangan_guru_id: form.value.penandatangan_guru_id,
          });
          successMessage = "Surat keterangan siswa aktif berhasil dibuat dan dicatat.";
        } else if (isKeteranganAlumniDocument.value) {
          res = await createKeteranganAlumni({
            siswa_id: selected.id_siswa,
            keperluan: form.value.keperluan_alumni,
            keperluan_lainnya: form.value.keperluan_lainnya || undefined,
            keterangan_tambahan: form.value.keterangan_tambahan || undefined,
            penandatangan_guru_id: form.value.penandatangan_guru_id,
          });
          successMessage = "Surat keterangan alumni berhasil dibuat dan dicatat.";
        } else {
          res = await createTugas({
            siswa_ids: selectedSiswa.value.map((s) => s.id_siswa),
            jenis_dokumen: form.value.jenis_dokumen,
            dasar_penugasan_id: form.value.dasar_penugasan_id,
            keperluan: form.value.keperluan,
            tempat: form.value.tempat,
            alamat: form.value.alamat,
            waktu_jam: form.value.waktu_jam,
            tgl_mulai: new Date(form.value.tgl_mulai).toISOString(),
            tgl_selesai: form.value.tgl_selesai ? new Date(form.value.tgl_selesai).toISOString() : undefined,
            penandatangan_guru_id: form.value.penandatangan_guru_id,
          });
        }

        if (!res.success) {
          throw new Error(res.message || "Gagal membuat surat kesiswaan.");
        }

        closeLoading();
        processingModalOpen = false;

        await showSuccess("Berhasil", successMessage);
      }

      resetForm();
      await fetchData();
      isFormExpanded.value = false;
      isMonitoringExpanded.value = true;
      if (import.meta.client) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (error: any) {
      if (processingModalOpen) {
        closeLoading();
        processingModalOpen = false;
      }
      blurActiveElement();
      await showConfirmation("Gagal", error?.message || "Terjadi kesalahan saat menyimpan data.", {
        showCancelButton: false,
      });
    } finally {
      if (processingModalOpen) {
        closeLoading();
      }
      saving.value = false;
    }
  }

  function viewDetail(surat: SuratKesiswaan) {
    blurActiveElement();
    selectedSurat.value = surat;
    showDetailModal.value = true;
  }

  function editSurat(surat: SuratKesiswaan) {
    selectedSurat.value = surat;
    isEditing.value = true;
    isFormExpanded.value = true;

    form.value.jenis_dokumen = DEFAULT_JENIS_DOKUMEN;
    form.value.keperluan = surat.keperluan || "";
    form.value.tempat = surat.tempat || "";
    form.value.alamat = surat.alamat || "";
    form.value.waktu_jam = surat.waktu_jam || "";
    form.value.tgl_mulai = (surat.tanggal_kegiatan || surat.tanggal_surat || "").split("T")[0] || new Date().toISOString().split("T")[0];
    form.value.tgl_selesai = "";
    form.value.penandatangan_guru_id = surat.penandatangan_guru_id || "";

    selectedSiswa.value = [
      {
        id_siswa: surat.siswa_id || "temp",
        nama_siswa: surat.nama,
        nis: surat.nis || "-",
        id_kelas: "temp",
        kelas: {
          id_kelas: "temp",
          nama_kelas: surat.kelas || "-",
          kode_tingkat: "",
        },
      },
    ];

    if (import.meta.client) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function confirmDelete(surat: SuratKesiswaan) {
    blurActiveElement();
    const result = await showConfirmation(
      "Hapus Data",
      "Tindakan ini tidak dapat dibatalkan. Yakin ingin menghapus data surat ini?",
    );

    if (!result.isConfirmed) return;

    const res = await remove(surat.id);
    if (res.success) {
      await showSuccess("Terhapus", "Data surat berhasil dihapus dari database.");
      await fetchData();
      return;
    }

    await showConfirmation("Gagal", res.message || "Gagal menghapus data surat.", {
      showCancelButton: false,
    });
  }

  async function changePage(page: number) {
    await tableControls.changePage(page);
  }

  async function changeLimit(limit: number) {
    await tableControls.changeLimit(limit);
  }

  watch(
    () => filterSiswa.value.tingkat,
    () => {
      filterSiswa.value.id_kelas = "";
      kelasOptions.value = [];
      siswaList.value = [];
      fetchKelas();
    },
  );

  watch(
    () => filterSiswa.value.id_kelas,
    () => {
      siswaList.value = [];
      fetchSiswa();
    },
  );

  watch(
    () => form.value.jenis_dokumen,
    () => {
      if (isEditing.value) return;
      selectedSiswa.value = [];
      form.value.dasar_penugasan_id = undefined;
      form.value.keperluan = "";
      form.value.tempat = "";
      form.value.alamat = "";
      form.value.waktu_jam = "";
      form.value.tgl_mulai = new Date().toISOString().split("T")[0];
      form.value.tgl_selesai = "";
      form.value.alasan_dispensasi = "";
      form.value.keperluan_lainnya = "";
      form.value.keterangan_tambahan = "";
    },
  );

  onMounted(() => {
    fetchData();
    fetchSuratMasuk();
    fetchGuruPenandatangan();
    fetchSiswaFilterOptions();
  });

  return {
    loading,
    loadingSiswa,
    loadingSuratMasuk,
    loadingGuru,
    saving,
    previewSubmitting,
    showDetailModal,
    showPreviewModal,
    isEditing,
    isFormExpanded,
    isMonitoringExpanded,
    selectedSurat,
    suratKesiswaan,
    pagination,
    filters,
    pageSizeOptions: tableControls.pageSizeOptions,
    tableSearch,
    form,
    filterSiswa,
    selectedSiswa,
    suratMasukOptions,
    guruPenandatanganOptions,
    tingkatOptions,
    kelasOptions,
    jenisDokumenOptions,
    jenisDokumenCards,
    jenisDispensasiOptions,
    keperluanSiswaOptions,
    keperluanAlumniOptions,
    columns,
    filteredSiswaList,
    activeDocumentCard,
    previewSuratData,
    isTugasDocument,
    isDispensasiDocument,
    isKeteranganSiswaDocument,
    isKeteranganAlumniDocument,
    isSingleSiswaDocument,
    showDateSection,
    selectedPersonLabel,
    submitButtonLabel,
    submitHelpText,
    getJenisSuratLabel,
    getJenisSuratColor,
    formatDate,
    getStatusColor,
    onDasarPenugasanChange,
    toggleSiswa,
    isSiswaSelected,
    selectAllSiswa,
    fetchData,
    resetForm,
    openPreview,
    closePreview,
    confirmGenerateFromPreview,
    handleGenerate,
    viewDetail,
    editSurat,
    confirmDelete,
    changePage,
    changeLimit,
    hasGeneratedFile,
    downloadGeneratedFile,
  };
}
