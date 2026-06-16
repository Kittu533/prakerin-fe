<template>
  <div class="space-y-6">
    <section class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p class="text-sm font-semibold uppercase tracking-wide text-sky-600">Review Guru Pembimbing</p>
          <h1 class="mt-1 text-2xl font-bold text-slate-900">Koreksi Absensi</h1>
          <p class="mt-2 max-w-2xl text-sm text-slate-500">
            Daftar pengajuan koreksi alpa menjadi izin atau sakit dari siswa bimbingan.
            Keputusan hanya bisa dilakukan oleh guru pembimbing siswa tersebut.
          </p>
        </div>

        <UButton
          icon="lucide:refresh-cw"
          color="primary"
          variant="soft"
          :loading="loading"
          @click="loadCorrections"
        >
          Refresh
        </UButton>
      </div>
    </section>

    <section class="grid gap-4 md:grid-cols-3">
      <div class="rounded-2xl border border-amber-100 bg-amber-50 p-5">
        <p class="text-sm font-medium text-amber-700">Menunggu Review</p>
        <p class="mt-2 text-3xl font-black text-amber-700">{{ pendingCorrections.length }}</p>
      </div>
      <div class="rounded-2xl border border-sky-100 bg-sky-50 p-5">
        <p class="text-sm font-medium text-sky-700">Filter Aktif</p>
        <p class="mt-2 text-lg font-bold text-sky-900">Alpa dengan koreksi</p>
      </div>
      <div class="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
        <p class="text-sm font-medium text-emerald-700">Aksi Tersedia</p>
        <p class="mt-2 text-lg font-bold text-emerald-900">Setujui / Tolak</p>
      </div>
    </section>

    <section class="rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div class="border-b border-slate-100 p-5">
        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 class="font-semibold text-slate-900">Pengajuan Koreksi Pending</h2>
            <p class="mt-1 text-sm text-slate-500">Cari berdasarkan nama siswa, NIS, perusahaan, atau alasan.</p>
          </div>
          <UInput
            v-model="controls.search.value"
            icon="lucide:search"
            placeholder="Cari koreksi..."
            class="w-full lg:w-80"
          />
        </div>
      </div>

      <div v-if="loading" class="space-y-3 p-5">
        <USkeleton v-for="item in 4" :key="item" class="h-24 rounded-2xl" />
      </div>

      <div v-else-if="pendingCorrections.length === 0" class="p-10 text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Icon name="lucide:clipboard-check" class="h-7 w-7" />
        </div>
        <h3 class="mt-4 font-semibold text-slate-900">Belum ada koreksi pending</h3>
        <p class="mt-1 text-sm text-slate-500">Kalau siswa mengajukan koreksi izin atau sakit, datanya akan muncul di sini.</p>
      </div>

      <div v-else class="divide-y divide-slate-100">
        <article
          v-for="item in pendingCorrections"
          :key="item.koreksi.id_koreksi"
          class="grid gap-4 p-5 lg:grid-cols-[1.2fr_1fr_auto]"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-semibold text-slate-900">{{ item.siswaNama }}</h3>
              <UBadge color="warning" variant="soft">Alpa</UBadge>
              <UBadge :color="item.koreksi.requested_status === 'sakit' ? 'error' : 'info'" variant="soft">
                Minta {{ getStatusLabel(item.koreksi.requested_status) }}
              </UBadge>
            </div>
            <p class="mt-1 text-sm text-slate-500">
              {{ item.siswaNis }} · {{ item.perusahaanNama }}
            </p>
            <p class="mt-3 text-sm font-medium text-slate-700">{{ formatDate(item.tanggal) }}</p>
          </div>

          <div class="rounded-2xl bg-slate-50 p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Alasan siswa</p>
            <p class="mt-2 text-sm text-slate-700">{{ item.koreksi.alasan }}</p>
          </div>

          <div class="flex flex-col gap-2 lg:min-w-40 lg:items-stretch">
            <UButton
              color="success"
              icon="lucide:check"
              :loading="actionLoading === `approve:${item.koreksi.id_koreksi}`"
              :disabled="!!actionLoading"
              @click="reviewCorrection(item, 'approve')"
            >
              Setujui
            </UButton>
            <UButton
              color="error"
              variant="soft"
              icon="lucide:x"
              :loading="actionLoading === `reject:${item.koreksi.id_koreksi}`"
              :disabled="!!actionLoading"
              @click="reviewCorrection(item, 'reject')"
            >
              Tolak
            </UButton>
            <UButton
              color="neutral"
              variant="ghost"
              icon="lucide:eye"
              :to="`/guru/siswa-bimbingan/${item.idPenempatan}`"
            >
              Detail
            </UButton>
          </div>
        </article>
      </div>

      <div class="border-t border-slate-100 p-5">
        <CommonTablePagination
          v-if="controls.total.value > 0"
          :page="controls.page.value"
          :limit="controls.limit.value"
          :total="controls.total.value"
          @update:page="controls.changePage"
          @update:limit="controls.changeLimit"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useGuruApi } from "~/composables/api/use-guru";
import { useServerTableControls } from "~/composables/use-server-table-controls";

type CorrectionItem = {
  idPenempatan: string;
  tanggal: string;
  siswaNama: string;
  siswaNis: string;
  perusahaanNama: string;
  koreksi: {
    id_koreksi: string;
    requested_status: "izin" | "sakit";
    alasan: string;
    status_persetujuan: string;
  };
};

const guruApi = useGuruApi();
const toast = useToast();

const loading = ref(false);
const actionLoading = ref("");

const controls = useServerTableControls({
  onChange: () => loadCorrections(),
});

const absensiList = ref<any[]>([]);

const pendingCorrections = computed<CorrectionItem[]>(() => {
  return absensiList.value
    .map((absensi) => {
      const koreksi = absensi.koreksi?.find((item: any) => item.status_persetujuan === "menunggu");
      if (!koreksi) return null;

      return {
        idPenempatan: absensi.id_penempatan,
        tanggal: absensi.tanggal,
        siswaNama: absensi.penempatan?.siswa?.nama_siswa || "Siswa",
        siswaNis: absensi.penempatan?.siswa?.nis || "-",
        perusahaanNama: absensi.penempatan?.perusahaan?.nama_perusahaan || "Perusahaan belum tersedia",
        koreksi,
      };
    })
    .filter((item): item is CorrectionItem => Boolean(item));
});

async function loadCorrections() {
  loading.value = true;
  try {
    const response = await guruApi.getAbsensiCorrections({
      page: controls.page.value,
      limit: controls.limit.value,
      search: controls.debouncedSearch.value,
    });
    absensiList.value = response.data || [];
    controls.setTotal(response.pagination?.total || 0);
  } catch (error: any) {
    toast.add({
      title: "Gagal memuat koreksi",
      description: error?.message || "Coba refresh beberapa saat lagi.",
      color: "error",
    });
  } finally {
    loading.value = false;
  }
}

async function reviewCorrection(item: CorrectionItem, action: "approve" | "reject") {
  actionLoading.value = `${action}:${item.koreksi.id_koreksi}`;
  try {
    if (action === "approve") {
      await guruApi.approveAbsensiCorrection(item.koreksi.id_koreksi);
      toast.add({
        title: "Koreksi disetujui",
        description: `Absensi ${item.siswaNama} berubah menjadi ${getStatusLabel(item.koreksi.requested_status)}.`,
        color: "success",
      });
    } else {
      await guruApi.rejectAbsensiCorrection(item.koreksi.id_koreksi);
      toast.add({
        title: "Koreksi ditolak",
        description: `Pengajuan koreksi ${item.siswaNama} sudah ditolak.`,
        color: "warning",
      });
    }

    await loadCorrections();
  } catch (error: any) {
    toast.add({
      title: action === "approve" ? "Gagal menyetujui koreksi" : "Gagal menolak koreksi",
      description: error?.message || "Coba beberapa saat lagi.",
      color: "error",
    });
  } finally {
    actionLoading.value = "";
  }
}

function getStatusLabel(status?: string) {
  if (status === "izin") return "Izin";
  if (status === "sakit") return "Sakit";
  return "Koreksi";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

onMounted(loadCorrections);

definePageMeta({ layout: "guru" });

useHead({ title: "Koreksi Absensi | Guru PKL" });
</script>
