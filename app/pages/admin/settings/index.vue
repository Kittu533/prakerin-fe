<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl lg:text-2xl font-bold text-slate-900">Pengaturan Sistem</h1>
      <p class="text-sm text-slate-500 mt-1">
        Kelola konfigurasi global yang dipakai untuk validasi absensi GPS siswa.
      </p>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-100 bg-slate-50/70">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-base font-semibold text-slate-900">Radius Geofence</h2>
            <p class="text-sm text-slate-500 mt-1">
              Nilai ini dipakai oleh backend absensi dan indikator radius di halaman siswa.
            </p>
          </div>
          <UBadge :color="settingsSource === 'database' ? 'success' : 'warning'" variant="subtle">
            {{ settingsSource === "database" ? "Tersimpan di sistem" : "Default dari env" }}
          </UBadge>
        </div>
      </div>

      <div class="p-5 space-y-5">
        <div class="grid gap-4 lg:grid-cols-[minmax(0,280px)_1fr] lg:items-start">
          <div>
            <label class="block text-sm font-medium text-slate-700 mb-2">Radius Geofence</label>
            <UInput
              v-model.number="form.geofence_radius_meters"
              type="number"
              min="1"
              step="1"
              size="lg"
              placeholder="Masukkan radius dari konfigurasi API"
              :disabled="loading"
            />
            <p class="text-xs text-slate-500 mt-2">Satuan meter, bilangan bulat, dan harus lebih dari 0.</p>
            <p v-if="validationError" class="text-xs text-rose-600 mt-2">{{ validationError }}</p>
          </div>

          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Ringkasan</p>
            <p class="text-sm text-slate-700">
              Radius aktif saat ini:
              <span class="font-semibold text-slate-900">{{ currentRadiusLabel }}</span>
            </p>
            <p class="text-sm text-slate-700">
              Source:
              <span class="font-semibold text-slate-900">{{ settingsSource === "database" ? "Database" : "Env fallback" }}</span>
            </p>
            <p class="text-sm text-slate-500">
              Perubahan diterapkan pada load halaman berikutnya di sisi siswa.
            </p>
          </div>
        </div>

        <div class="flex flex-wrap gap-3">
          <UButton color="primary" :loading="saving" :disabled="!canSubmit" @click="saveSettings">
            Simpan Radius
          </UButton>
          <UButton color="neutral" variant="outline" :loading="loading" @click="loadSettings">
            Muat Ulang
          </UButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSystemSettingsApi } from "~/composables/api/use-system-settings";

definePageMeta({ layout: "admin" });

const toast = useToast();
const systemSettingsApi = useSystemSettingsApi();

const loading = ref(false);
const saving = ref(false);
const settingsSource = ref<"database" | "env_default">("env_default");
const originalRadius = ref<number | null>(null);

const form = reactive({
  geofence_radius_meters: null as number | null,
});

const validationError = computed(() => {
  if (form.geofence_radius_meters === null || !Number.isFinite(form.geofence_radius_meters)) {
    return "Radius geofence wajib diisi.";
  }
  if (!Number.isInteger(form.geofence_radius_meters)) {
    return "Radius geofence harus berupa bilangan bulat.";
  }
  if (form.geofence_radius_meters <= 0) {
    return "Radius geofence harus lebih dari 0.";
  }
  return "";
});

const canSubmit = computed(() => originalRadius.value !== null && !validationError.value && form.geofence_radius_meters !== originalRadius.value);
const currentRadiusLabel = computed(() => {
  if (form.geofence_radius_meters === null) return "Belum dimuat";
  return `${form.geofence_radius_meters} meter`;
});

async function loadSettings() {
  loading.value = true;
  try {
    const response = await systemSettingsApi.getGeofenceSettings();
    if (!response.success || !response.data) {
      const message = response.message || "Gagal memuat pengaturan geofence";
      if (/route not found|not found/i.test(message)) {
        throw new Error("Endpoint geofence belum tersedia di backend. Restart backend yang aktif agar route /api/system-settings/geofence termuat.");
      }
      throw new Error(message);
    }

    form.geofence_radius_meters = response.data.geofence_radius_meters;
    originalRadius.value = response.data.geofence_radius_meters;
    settingsSource.value = response.data.source;
  } catch (error: any) {
    toast.add({
      title: "Gagal memuat pengaturan",
      description: error?.message || "Terjadi kesalahan saat mengambil radius geofence.",
      color: "error",
    });
  } finally {
    loading.value = false;
  }
}

async function saveSettings() {
  if (validationError.value) {
    toast.add({ title: validationError.value, color: "warning" });
    return;
  }

  saving.value = true;
  try {
    const response = await systemSettingsApi.updateGeofenceSettings({
      geofence_radius_meters: form.geofence_radius_meters,
    });

    if (!response.success || !response.data) {
      const message = response.message || "Gagal menyimpan radius geofence";
      if (/route not found|not found/i.test(message)) {
        throw new Error("Endpoint geofence belum tersedia di backend. Restart backend yang aktif agar route /api/system-settings/geofence termuat.");
      }
      throw new Error(message);
    }

    form.geofence_radius_meters = response.data.geofence_radius_meters;
    originalRadius.value = response.data.geofence_radius_meters;
    settingsSource.value = response.data.source;

    toast.add({
      title: "Radius geofence berhasil diperbarui",
      color: "success",
    });
  } catch (error: any) {
    toast.add({
      title: "Gagal menyimpan pengaturan",
      description: error?.message || "Terjadi kesalahan saat menyimpan radius geofence.",
      color: "error",
    });
  } finally {
    saving.value = false;
  }
}

onMounted(loadSettings);

useHead({ title: "Pengaturan Sistem | Admin" });
</script>
