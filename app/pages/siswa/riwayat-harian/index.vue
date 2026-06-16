<template>
  <div class="space-y-5">
    <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 class="text-xl lg:text-2xl font-bold text-slate-900">Riwayat Harian PKL</h1>
        <p class="mt-1 text-sm text-slate-500">
          Rekap absensi, logbook, dan bukti selfie dalam satu tabel.
        </p>
      </div>
      <UButton color="primary" variant="soft" :loading="loading" @click="loadData">
        <Icon name="lucide:refresh-cw" class="mr-1.5 h-4 w-4" />
        Refresh
      </UButton>
    </div>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <p class="text-xs font-medium text-slate-500">Total Hari</p>
        <p class="mt-1 text-2xl font-bold text-slate-900">{{ summary.total }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <p class="text-xs font-medium text-slate-500">Hadir</p>
        <p class="mt-1 text-2xl font-bold text-emerald-600">{{ summary.hadir }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <p class="text-xs font-medium text-slate-500">Logbook</p>
        <p class="mt-1 text-2xl font-bold text-sky-600">{{ summary.logbook }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-4">
        <p class="text-xs font-medium text-slate-500">Selfie</p>
        <p class="mt-1 text-2xl font-bold text-indigo-600">{{ summary.selfie }}</p>
      </div>
    </div>

    <CommonAppDataTable
      :data="filteredRows"
      :columns="columns"
      title="Daftar Riwayat"
      description="Rekap absensi, logbook, dan bukti selfie harian"
      :loading="loading"
      mode="client"
      :page-size="pageSize"
      :searchable="true"
      @update:search="search = $event"
    >
      <template #toolbar-right>
        <select
          v-model="statusFilter"
          class="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
        >
          <option value="">Semua status</option>
          <option value="lengkap">Lengkap</option>
          <option value="belum_logbook">Belum logbook</option>
          <option value="belum_selfie">Belum selfie</option>
          <option value="belum_absen">Belum absen</option>
        </select>
      </template>
    </CommonAppDataTable>

    <!-- Selfie Viewer Modal -->
    <UModal
      :open="Boolean(selectedSelfieUrl)"
      class="max-w-2xl"
      @update:open="(open) => { if (!open) selectedSelfieUrl = '' }"
    >
      <template #content>
        <UCard class="relative overflow-hidden">
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="font-semibold text-slate-900">Bukti Foto Absensi</h3>
              <UButton variant="ghost" color="neutral" size="sm" @click="selectedSelfieUrl = ''">
                <Icon name="lucide:x" class="h-4 w-4" />
              </UButton>
            </div>
          </template>
          <div class="flex flex-col items-center justify-center bg-slate-50 p-2">
            <img :src="toSameOriginApiUrl(selectedSelfieUrl)" class="max-h-[70vh] rounded-lg object-contain shadow-md" />
            <p v-if="openingSelfieId" class="mt-4 text-xs text-slate-400">ID Absensi: {{ openingSelfieId }}</p>
          </div>
        </UCard>
      </template>
    </UModal>

    <!-- Correction Modal -->
    <UModal
      :open="Boolean(correctionTarget)"
      class="max-w-md"
      @update:open="(open) => { if (!open) correctionTarget = null }"
    >
      <template #content>
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="font-semibold text-slate-900">Ajukan Koreksi Alpa</h3>
              <UButton variant="ghost" color="neutral" size="sm" @click="correctionTarget = null">
                <Icon name="lucide:x" class="h-4 w-4" />
              </UButton>
            </div>
          </template>

          <form class="space-y-4" @submit.prevent="submitCorrection">
            <div class="rounded-lg bg-slate-50 p-3 text-sm">
              <p class="font-medium text-slate-700">Tanggal Absensi</p>
              <p class="mt-0.5 text-slate-600">{{ correctionTarget?.dateLabel }}</p>
            </div>

            <UFormField label="Ubah status menjadi" required>
              <div class="flex gap-4 mt-1">
                <URadio v-model="correctionForm.requested_status" value="izin" label="Izin" />
                <URadio v-model="correctionForm.requested_status" value="sakit" label="Sakit" />
              </div>
            </UFormField>

            <UFormField label="Alasan koreksi" required>
              <UTextarea
                v-model="correctionForm.alasan"
                placeholder="Contoh: Saya hadir tapi lupa melakukan absensi, atau ada kendala koneksi."
                :rows="4"
              />
            </UFormField>

            <div class="pt-2 flex gap-3">
              <UButton type="button" variant="outline" color="neutral" class="flex-1" @click="correctionTarget = null">Batal</UButton>
              <UButton type="submit" color="primary" class="flex-1" :loading="submittingCorrection">Kirim Pengajuan</UButton>
            </div>
          </form>
        </UCard>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { h, ref, reactive, computed, onMounted, watch } from 'vue'
import { createColumnHelper, type ColumnDef } from '@tanstack/vue-table'
import { useSiswaAbsensiApi, type SiswaAbsensi, useSiswaLogbookApi, type SiswaLogbook } from '~/composables/api/use-siswa'
import { useDataStore } from '~/stores/data-store'

definePageMeta({ layout: 'siswa' })

interface DailyRow {
  dateKey: string
  dateLabel: string
  absensi: SiswaAbsensi | null
  logbook: SiswaLogbook | null
  completionLabel: string
  completionColor: 'success' | 'warning' | 'error' | 'primary'
}

const toast = useToast()
const columnHelper = createColumnHelper<DailyRow>()

const absensiApi = useSiswaAbsensiApi()
const logbookApi = useSiswaLogbookApi()
const dataStore = useDataStore()

const loading = ref(true)
const rows = ref<DailyRow[]>([])
const search = ref('')
const statusFilter = ref('')
const pageSize = ref(10)

const selectedSelfieUrl = ref('')
const openingSelfieId = ref('')
const selfieUrls = ref<Record<string, string>>({})
const selfieObjectUrls = new Set<string>()
const correctionTarget = ref<DailyRow | null>(null)
const correctionForm = reactive({
  requested_status: 'izin' as 'izin' | 'sakit',
  alasan: '',
})
const submittingCorrection = ref(false)

const summary = computed(() => ({
  total: rows.value.length,
  hadir: rows.value.filter((row) => row.absensi?.status_absensi === 'hadir').length,
  logbook: rows.value.filter((row) => row.logbook).length,
  selfie: rows.value.filter((row) => row.absensi?.foto_absensi).length,
}))

const filteredRows = computed(() => {
  const keyword = search.value.trim().toLowerCase()

  return rows.value.filter((row) => {
    const haystack = [
      row.dateKey,
      row.dateLabel,
      row.absensi?.status_absensi,
      row.absensi?.keterangan,
      row.logbook?.judul_kegiatan,
      row.logbook?.isi_kegiatan,
      row.logbook?.status_persetujuan,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    const matchSearch = !keyword || haystack.includes(keyword)
    const matchStatus =
      !statusFilter.value ||
      (statusFilter.value === 'lengkap' && !!row.absensi && !!row.logbook && !!row.absensi.foto_absensi) ||
      (statusFilter.value === 'belum_logbook' && !!row.absensi && !row.logbook) ||
      (statusFilter.value === 'belum_selfie' && !!row.absensi && !row.absensi.foto_absensi) ||
      (statusFilter.value === 'belum_absen' && !row.absensi)

    return matchSearch && matchStatus
  })
})

const columns: ColumnDef<DailyRow, any>[] = [
  columnHelper.accessor('dateKey', {
    header: 'Tanggal',
    cell: (info) => h('div', [
      h('p', { class: 'font-semibold text-slate-900' }, info.row.original.dateLabel),
      h('p', { class: 'mt-0.5 text-xs text-slate-500' }, info.getValue())
    ])
  }),
  columnHelper.accessor('absensi', {
    header: 'Absensi',
    cell: (info) => {
      const absensi = info.getValue()
      if (!absensi) return h('p', { class: 'text-xs text-slate-400' }, 'Tidak ada absensi')
      
      const status = absensi.status_absensi
      const color = status === 'hadir' ? 'success' : status === 'alpa' ? 'error' : 'warning'
      const label = status === 'hadir' ? 'Hadir' : status === 'sakit' ? 'Sakit' : status === 'izin' ? 'Izin' : 'Alpa'
      
      return h('div', [
        h('span', { class: `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${color}-100 text-${color}-800` }, label),
        absensi.keterangan ? h('p', { class: 'mt-1.5 text-xs text-slate-500 line-clamp-2 italic' }, `"${absensi.keterangan}"`) : null
      ])
    }
  }),
  columnHelper.accessor('logbook', {
    header: 'Logbook',
    cell: (info) => {
      const logbook = info.getValue()
      if (!logbook) return h('p', { class: 'text-xs text-slate-400 italic' }, 'Belum mengisi logbook')
      return h('div', [
        h('p', { class: 'font-medium text-slate-900 line-clamp-1' }, logbook.judul_kegiatan),
        h('p', { class: 'mt-1 text-xs text-slate-500 line-clamp-2' }, logbook.isi_kegiatan)
      ])
    }
  }),
  columnHelper.accessor('completionLabel', {
    header: 'Status',
    cell: (info) => {
      const color = info.row.original.completionColor
      return h('span', { class: `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${color}-100 text-${color}-800` }, info.getValue())
    }
  })
]

function buildRows(absensiList: SiswaAbsensi[], logbookList: SiswaLogbook[]) {
  revokeSelfieObjectUrls()
  selfieUrls.value = {}
  const map = new Map<string, { absensi: SiswaAbsensi | null; logbook: SiswaLogbook | null }>()

  for (const absensi of absensiList) {
    const key = getLocalDateKey(new Date(absensi.tanggal))
    const existing = map.get(key) || { absensi: null, logbook: null }
    existing.absensi = absensi
    map.set(key, existing)
  }

  for (const logbook of logbookList) {
    const key = getLocalDateKey(new Date(logbook.tanggal))
    const existing = map.get(key) || { absensi: null, logbook: null }
    existing.logbook = logbook
    map.set(key, existing)
  }

  rows.value = Array.from(map.entries())
    .map(([dateKey, value]) => {
      const completion = getCompletion(value.absensi, value.logbook)
      return {
        dateKey,
        dateLabel: formatDate(`${dateKey}T00:00:00.000Z`, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
        absensi: value.absensi,
        logbook: value.logbook,
        ...completion,
      }
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
}

function getCompletion(absensi: SiswaAbsensi | null, logbook: SiswaLogbook | null) {
  if (!absensi) return { completionLabel: 'Belum absen', completionColor: 'error' as const }
  if (!logbook) return { completionLabel: 'Belum logbook', completionColor: 'warning' as const }
  if (!absensi.foto_absensi) return { completionLabel: 'Belum selfie', completionColor: 'warning' as const }
  return { completionLabel: 'Lengkap', completionColor: 'success' as const }
}

async function loadData() {
  loading.value = true
  try {
    const [absensiRes, logbookRes] = await Promise.all([
      absensiApi.getAll({ limit: 100 }),
      logbookApi.getByPenempatan('', { limit: 100 }),
    ])

    const absensiList = Array.isArray(absensiRes.data) ? absensiRes.data : []
    const logbookList = Array.isArray(logbookRes.data) ? logbookRes.data : []

    buildRows(absensiList, logbookList)
  } catch (e: any) {
    toast.add({ title: 'Gagal memuat data', description: e.message, color: 'error' })
  } finally {
    loading.value = false
  }
}

function toSameOriginApiUrl(value: string) {
  if (!import.meta.client) return value
  try {
    const url = new URL(value)
    if (url.pathname.startsWith('/api/')) {
      return `${window.location.origin}${url.pathname}${url.search}`
    }
  } catch {
    return value
  }
  return value
}

function revokeSelfieObjectUrls() {
  if (!import.meta.client) return
  selfieObjectUrls.forEach((url) => URL.revokeObjectURL(url))
  selfieObjectUrls.clear()
}

function openCorrection(row: DailyRow) {
  correctionTarget.value = row
  correctionForm.alasan = ''
  correctionForm.requested_status = 'izin'
}

async function submitCorrection() {
  if (!correctionTarget.value?.absensi?.id_absensi) return
  if (!correctionForm.alasan.trim()) {
    toast.add({ title: 'Alasan wajib diisi', color: 'error' })
    return
  }

  submittingCorrection.value = true
  try {
    const res = await absensiApi.requestCorrection(correctionTarget.value.absensi.id_absensi, {
      requested_status: correctionForm.requested_status,
      alasan: correctionForm.alasan,
    })

    if (res.success) {
      toast.add({ title: 'Koreksi berhasil diajukan', color: 'success' })
      correctionTarget.value = null
      await loadData()
    } else {
      toast.add({ title: 'Gagal mengajukan koreksi', description: res.message, color: 'error' })
    }
  } catch (e: any) {
    toast.add({ title: 'Terjadi kesalahan', description: e.message, color: 'error' })
  } finally {
    submittingCorrection.value = false
  }
}

onMounted(loadData)

useHead({ title: 'Riwayat Harian | Siswa PKL' })
</script>
