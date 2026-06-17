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

    <!-- Daily Detail Modal -->
    <UModal
      :open="Boolean(selectedDetailRow)"
      class="max-w-4xl"
      @update:open="(open) => { if (!open) selectedDetailRow = null }"
    >
      <template #content>
        <UCard>
          <template #header>
            <div class="flex items-start justify-between gap-4">
              <div>
                <h3 class="font-semibold text-slate-900">Detail Riwayat Harian</h3>
                <p class="mt-0.5 text-sm text-slate-500">{{ selectedDetailRow?.dateLabel }}</p>
              </div>
              <UButton variant="ghost" color="neutral" size="sm" @click="selectedDetailRow = null">
                <Icon name="lucide:x" class="h-4 w-4" />
              </UButton>
            </div>
          </template>

          <div v-if="selectedDetailRow" class="space-y-5">
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p class="text-xs font-medium text-slate-500">Status Absensi</p>
                <p class="mt-1 font-semibold text-slate-900">{{ getAttendanceMeta(selectedDetailRow.absensi).label }}</p>
              </div>
              <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p class="text-xs font-medium text-slate-500">Waktu Masuk</p>
                <p class="mt-1 font-semibold text-slate-900">{{ formatAttendanceTime(selectedDetailRow.absensi?.waktu_masuk) }}</p>
              </div>
              <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p class="text-xs font-medium text-slate-500">Waktu Keluar</p>
                <p class="mt-1 font-semibold text-slate-900">{{ formatAttendanceTime(selectedDetailRow.absensi?.waktu_keluar) }}</p>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section class="space-y-3">
                <div>
                  <h4 class="text-sm font-semibold text-slate-900">Logbook</h4>
                  <p class="text-xs text-slate-500">Isi kegiatan harian siswa</p>
                </div>

                <div v-if="selectedDetailRow.logbook" class="rounded-lg border border-slate-200 p-4">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p class="font-semibold text-slate-900">{{ selectedDetailRow.logbook.judul_kegiatan }}</p>
                      <p class="mt-1 text-xs text-slate-500">Status: {{ getLogbookStatusLabel(selectedDetailRow.logbook.status_persetujuan) }}</p>
                    </div>
                    <span :class="getLogbookStatusClass(selectedDetailRow.logbook.status_persetujuan)">
                      {{ getLogbookStatusLabel(selectedDetailRow.logbook.status_persetujuan) }}
                    </span>
                  </div>
                  <p class="mt-3 whitespace-pre-line text-sm leading-6 text-slate-700">{{ selectedDetailRow.logbook.isi_kegiatan }}</p>
                  <div v-if="selectedDetailRow.logbook.foto_kegiatan" class="mt-4">
                    <p class="mb-2 text-xs font-medium text-slate-500">Foto kegiatan</p>
                    <img
                      :src="toSameOriginApiUrl(buildStoredFileUrl(selectedDetailRow.logbook.foto_kegiatan))"
                      class="max-h-64 w-full rounded-lg border border-slate-200 object-contain"
                      alt="Foto kegiatan logbook"
                    />
                  </div>
                </div>

                <div v-else class="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                  Logbook belum diisi untuk tanggal ini.
                </div>
              </section>

              <section class="space-y-3">
                <div>
                  <h4 class="text-sm font-semibold text-slate-900">Bukti Absensi</h4>
                  <p class="text-xs text-slate-500">Selfie, lokasi, dan keterangan</p>
                </div>

                <div class="rounded-lg border border-slate-200 p-4">
                  <div v-if="selectedDetailRow.absensi?.foto_absensi" class="space-y-3">
                    <UButton color="primary" variant="soft" size="sm" @click="openSelfie(selectedDetailRow)">
                      <Icon name="lucide:image" class="mr-1.5 h-4 w-4" />
                      Lihat Selfie
                    </UButton>
                    <p class="text-xs text-slate-500">ID Absensi: {{ selectedDetailRow.absensi.id_absensi }}</p>
                  </div>
                  <p v-else class="text-sm text-slate-500">Selfie belum tersedia.</p>

                  <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="rounded-lg bg-slate-50 p-3">
                      <p class="text-xs font-medium text-slate-500">Lokasi masuk</p>
                      <p class="mt-1 text-sm text-slate-700">{{ formatCoords(selectedDetailRow.absensi?.latitude_masuk, selectedDetailRow.absensi?.longitude_masuk) }}</p>
                    </div>
                    <div class="rounded-lg bg-slate-50 p-3">
                      <p class="text-xs font-medium text-slate-500">Lokasi keluar</p>
                      <p class="mt-1 text-sm text-slate-700">{{ formatCoords(selectedDetailRow.absensi?.latitude_keluar, selectedDetailRow.absensi?.longitude_keluar) }}</p>
                    </div>
                  </div>

                  <div class="mt-4">
                    <p class="text-xs font-medium text-slate-500">Keterangan absensi</p>
                    <p class="mt-1 whitespace-pre-line text-sm text-slate-700">{{ selectedDetailRow.absensi?.keterangan || '-' }}</p>
                  </div>

                  <div v-if="selectedDetailRow.absensi?.koreksi?.length" class="mt-4">
                    <p class="text-xs font-medium text-slate-500">Riwayat koreksi</p>
                    <div class="mt-2 space-y-2">
                      <div
                        v-for="correction in selectedDetailRow.absensi.koreksi"
                        :key="correction.id_koreksi"
                        class="rounded-lg bg-slate-50 p-3 text-sm"
                      >
                        <p class="font-medium text-slate-800">{{ correction.requested_status }} - {{ correction.status_persetujuan }}</p>
                        <p class="mt-1 text-slate-600">{{ correction.alasan }}</p>
                        <p v-if="correction.catatan_reviewer" class="mt-1 text-xs text-slate-500">Catatan: {{ correction.catatan_reviewer }}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </UCard>
      </template>
    </UModal>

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
import { h, ref, reactive, computed, onMounted } from 'vue'
import { createColumnHelper, type ColumnDef } from '@tanstack/vue-table'
import { useSiswaAbsensiApi, type SiswaAbsensi, useSiswaLogbookApi, type SiswaLogbook } from '~/composables/api/use-siswa'
import { useDataStore } from '~/stores/data-store'
import { buildStoredFileUrl } from '~/utils/stored-file'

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

const selectedDetailRow = ref<DailyRow | null>(null)
const selectedSelfieUrl = ref('')
const openingSelfieId = ref('')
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

function getAttendanceMeta(absensi?: SiswaAbsensi | null) {
  const status = absensi?.status_absensi
  if (status === 'hadir') return { label: 'Hadir', class: 'bg-emerald-100 text-emerald-800' }
  if (status === 'sakit') return { label: 'Sakit', class: 'bg-blue-100 text-blue-800' }
  if (status === 'izin') return { label: 'Izin', class: 'bg-amber-100 text-amber-800' }
  if (status === 'alpa' || status === 'alpha') return { label: 'Alpa', class: 'bg-red-100 text-red-800' }
  return { label: 'Belum absen', class: 'bg-slate-100 text-slate-600' }
}

function getCompletionClass(color: DailyRow['completionColor']) {
  const classes: Record<DailyRow['completionColor'], string> = {
    success: 'bg-emerald-100 text-emerald-800',
    warning: 'bg-amber-100 text-amber-800',
    error: 'bg-red-100 text-red-800',
    primary: 'bg-sky-100 text-sky-800',
  }
  return classes[color]
}

function getLogbookStatusLabel(status?: SiswaLogbook['status_persetujuan']) {
  if (status === 'disetujui') return 'Disetujui'
  if (status === 'revisi') return 'Revisi'
  return 'Menunggu'
}

function getLogbookStatusClass(status?: SiswaLogbook['status_persetujuan']) {
  if (status === 'disetujui') return 'inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800'
  if (status === 'revisi') return 'inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800'
  return 'inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800'
}

function formatAttendanceTime(value?: string | null) {
  if (!value) return '-'
  return value.includes('T') ? formatTime(value) : value.slice(0, 5)
}

function formatCoords(latitude?: number | null, longitude?: number | null) {
  const lat = Number(latitude)
  const lng = Number(longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '-'
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
}

function isLongLogbook(logbook?: SiswaLogbook | null) {
  return Boolean(logbook && `${logbook.judul_kegiatan} ${logbook.isi_kegiatan}`.length > 120)
}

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
      const status = getAttendanceMeta(absensi)
      
      return h('div', { class: 'min-w-36' }, [
        h('span', { class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${status.class}` }, status.label),
        h('p', { class: 'mt-1 text-xs text-slate-500' }, `Masuk: ${formatAttendanceTime(absensi.waktu_masuk)}`),
        absensi.waktu_keluar ? h('p', { class: 'text-xs text-slate-500' }, `Keluar: ${formatAttendanceTime(absensi.waktu_keluar)}`) : null
      ])
    }
  }),
  columnHelper.accessor('logbook', {
    header: 'Logbook',
    cell: (info) => {
      const logbook = info.getValue()
      if (!logbook) return h('p', { class: 'text-xs text-slate-400 italic' }, 'Belum mengisi logbook')
      return h('div', { class: 'max-w-md whitespace-normal' }, [
        h('p', { class: 'line-clamp-1 font-medium text-slate-900' }, logbook.judul_kegiatan),
        h('p', { class: 'mt-1 line-clamp-2 text-xs leading-5 text-slate-500' }, logbook.isi_kegiatan),
        isLongLogbook(logbook)
          ? h('button', {
            type: 'button',
            class: 'mt-1 text-xs font-medium text-sky-600 hover:text-sky-700',
            onClick: () => { selectedDetailRow.value = info.row.original },
          }, 'Lihat selengkapnya')
          : null
      ])
    }
  }),
  columnHelper.display({
    id: 'bukti',
    header: 'Bukti',
    cell: (info) => {
      const { absensi, logbook } = info.row.original
      return h('div', { class: 'min-w-32 space-y-1 text-xs' }, [
        absensi?.foto_absensi
          ? h('button', {
            type: 'button',
            class: 'inline-flex items-center rounded-md bg-indigo-50 px-2 py-1 font-medium text-indigo-700 hover:bg-indigo-100',
            onClick: () => openSelfie(info.row.original),
          }, 'Selfie')
          : h('span', { class: 'text-slate-400' }, 'Selfie -'),
        logbook?.foto_kegiatan
          ? h('p', { class: 'font-medium text-slate-600' }, 'Foto kegiatan ada')
          : h('p', { class: 'text-slate-400' }, 'Foto kegiatan -')
      ])
    }
  }),
  columnHelper.accessor('completionLabel', {
    header: 'Status',
    cell: (info) => {
      const color = info.row.original.completionColor
      return h('span', { class: `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getCompletionClass(color)}` }, info.getValue())
    }
  }),
  columnHelper.display({
    id: 'actions',
    header: 'Aksi',
    cell: (info) => h('div', { class: 'flex min-w-28 flex-wrap gap-2' }, [
      h('button', {
        type: 'button',
        class: 'rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50',
        onClick: () => { selectedDetailRow.value = info.row.original },
      }, 'Lihat'),
      ['alpa', 'alpha'].includes(info.row.original.absensi?.status_absensi || '')
        ? h('button', {
          type: 'button',
          class: 'rounded-md border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-700 hover:bg-amber-50',
          onClick: () => openCorrection(info.row.original),
        }, 'Koreksi')
        : null,
    ])
  })
]

function buildRows(absensiList: SiswaAbsensi[], logbookList: SiswaLogbook[]) {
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

function openCorrection(row: DailyRow) {
  correctionTarget.value = row
  correctionForm.alasan = ''
  correctionForm.requested_status = 'izin'
}

async function openSelfie(row: DailyRow) {
  if (!row.absensi?.id_absensi) return
  openingSelfieId.value = row.absensi.id_absensi
  try {
    const response = await absensiApi.getSelfieSignedUrl(row.absensi.id_absensi)
    if (response.success && response.data?.url) {
      selectedSelfieUrl.value = response.data.url
      return
    }
    if (row.absensi.foto_absensi) {
      selectedSelfieUrl.value = buildStoredFileUrl(row.absensi.foto_absensi)
      return
    }
    toast.add({ title: 'Selfie belum tersedia', color: 'warning' })
  } catch (error: any) {
    toast.add({ title: 'Gagal membuka selfie', description: error.message, color: 'error' })
  }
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
