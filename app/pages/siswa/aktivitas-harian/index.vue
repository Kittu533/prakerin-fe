<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl lg:text-2xl font-bold text-slate-900">Flow Harian Siswa</h1>
      <p class="text-sm text-slate-500 mt-1">
        Ikuti urutan: check-in dengan selfie dan GPS, isi logbook, lalu check-out dengan GPS.
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <button
        type="button"
        class="rounded-xl border p-3 text-left transition-colors"
        :class="activeTab === 'checkin' ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
        @click="activeTab = 'checkin'"
      >
        <p class="text-xs text-slate-500">Langkah 1</p>
        <p class="font-semibold text-slate-900">Check In</p>
        <p class="text-xs mt-1" :class="todayAttendance ? 'text-green-600' : 'text-amber-600'">
          {{ todayAttendance ? 'Selesai' : 'Belum selesai' }}
        </p>
      </button>

      <button
        type="button"
        class="rounded-xl border p-3 text-left transition-colors"
        :class="activeTab === 'logbook' ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
        @click="activeTab = 'logbook'"
      >
        <p class="text-xs text-slate-500">Langkah 2</p>
        <p class="font-semibold text-slate-900">Logbook Hari Ini</p>
        <p class="text-xs mt-1" :class="todayLogbook ? 'text-green-600' : 'text-amber-600'">
          {{ todayLogbook ? 'Selesai' : 'Belum selesai' }}
        </p>
      </button>

      <button
        type="button"
        class="rounded-xl border p-3 text-left transition-colors"
        :class="activeTab === 'checkout' ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
        @click="activeTab = 'checkout'"
      >
        <p class="text-xs text-slate-500">Langkah 3</p>
        <p class="font-semibold text-slate-900">Check Out</p>
        <p
          class="text-xs mt-1"
          :class="hasCheckedOutToday ? 'text-green-600' : hasPresentAttendanceToday ? 'text-amber-600' : 'text-slate-500'"
        >
          {{ hasCheckedOutToday ? 'Selesai' : hasPresentAttendanceToday ? 'Belum selesai' : 'Belum tersedia' }}
        </p>
      </button>
    </div>

    <div v-if="activeTab === 'checkin'" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="font-semibold text-slate-900">Check In Harian PKL</h2>
          <p class="text-sm text-slate-500 mt-1">
            Pilih hadir jika berada di lokasi magang, atau izin/sakit jika tidak masuk hari ini.
          </p>
        </div>
        <UBadge
          v-if="attendanceForm.status_absensi === 'hadir' && !todayAttendance"
          :color="withinRange ? 'success' : 'warning'"
          variant="subtle"
        >
          {{ withinRange ? 'Dalam radius' : 'Di luar radius' }}
        </UBadge>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          v-for="option in attendanceStatusOptions"
          :key="option.value"
          type="button"
          class="rounded-xl border p-3 text-left transition-colors"
          :class="attendanceForm.status_absensi === option.value ? option.activeClass : 'border-slate-200 bg-white hover:bg-slate-50'"
          :disabled="!!todayAttendance"
          @click="attendanceForm.status_absensi = option.value"
        >
          <p class="font-semibold text-slate-900">{{ option.label }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ option.description }}</p>
        </button>
      </div>

      <template v-if="attendanceForm.status_absensi === 'hadir' && !todayAttendance">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div class="rounded-lg bg-slate-50 p-3">
            <p class="text-slate-500">Lokasi perusahaan</p>
            <p class="font-medium text-slate-900">{{ officeLocationText }}</p>
          </div>
          <div class="rounded-lg bg-slate-50 p-3">
            <p class="text-slate-500">Jarak saat ini</p>
            <p class="font-medium text-slate-900">{{ distanceText }}</p>
          </div>
        </div>

        <UAlert
          v-if="locationError && !userCoords"
          color="warning"
          variant="soft"
          title="Lokasi belum tersedia"
          :description="locationError"
        />

        <div class="space-y-3">
          <div>
            <h3 class="text-sm font-medium text-slate-900">Selfie Check In</h3>
            <p class="text-sm text-slate-500 mt-1">
              Selfie wajib menampilkan seluruh wajah dan rambut dengan jelas.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              class="rounded-lg border px-3 py-2 text-sm font-medium transition-colors"
              :class="selfieSource === 'camera' ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-700'"
              @click="setSelfieSource('camera')"
            >
              Foto langsung kamera
            </button>
            <button
              type="button"
              class="rounded-lg border px-3 py-2 text-sm font-medium transition-colors"
              :class="selfieSource === 'upload' ? 'border-sky-500 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-700'"
              @click="setSelfieSource('upload')"
            >
              Upload dari galeri/file
            </button>
          </div>

          <div v-if="selfieSource === 'camera'" class="space-y-3">
            <div class="w-full max-w-xs sm:max-w-sm mx-auto rounded-xl border border-slate-200 bg-slate-50 overflow-hidden aspect-9/16">
              <video
                ref="videoRef"
                autoplay
                playsinline
                muted
                class="w-full h-full object-cover bg-black"
              />
            </div>

            <p v-if="cameraError" class="text-sm text-red-600">{{ cameraError }}</p>

            <div class="flex flex-wrap gap-2">
              <UButton color="primary" variant="outline" @click="startCamera">
                Aktifkan Kamera
              </UButton>
              <UButton
                color="primary"
                :disabled="!cameraReady"
                @click="captureFromCamera"
              >
                Ambil Foto
              </UButton>
            </div>
          </div>

          <input
            v-if="selfieSource === 'upload'"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="user"
            @change="onSelfieChange"
          />

          <div v-if="selfiePreview" class="rounded-xl border border-slate-200 p-3">
            <img :src="selfiePreview" class="w-full max-w-xs sm:max-w-sm mx-auto rounded-lg aspect-9/16 object-cover" alt="Preview selfie" />
          </div>

          <label class="flex items-center gap-2 text-sm text-slate-700">
            <input v-model="selfieChecklist" type="checkbox" />
            Saya memastikan wajah dan rambut terlihat jelas pada selfie ini.
          </label>
        </div>
      </template>

      <UFormField v-else-if="!todayAttendance" label="Alasan tidak hadir" required>
        <UTextarea
          v-model="attendanceForm.keterangan"
          :rows="3"
          placeholder="Contoh: Sakit demam dan sedang istirahat di rumah."
          class="w-full"
        />
      </UFormField>

      <UAlert
        v-if="todayAttendance"
        :color="todayAttendance.status_absensi === 'hadir' ? 'success' : 'warning'"
        variant="soft"
        title="Check-in hari ini sudah tercatat"
        :description="todayAttendance.status_absensi === 'hadir'
          ? `Waktu masuk: ${formatAttendanceTime(todayAttendance.waktu_masuk)}. ${hasCheckedOutToday ? `Waktu keluar: ${formatAttendanceTime(todayAttendance.waktu_keluar)}.` : 'Lanjut ke logbook lalu check-out.'}`
          : `Status: ${attendanceLabel(todayAttendance.status_absensi)}.`"
      />

      <div class="flex gap-3">
        <UButton color="primary" :loading="submittingAbsensi" :disabled="!canSubmitAbsensi" @click="submitAbsensi">
          {{ submitAbsensiLabel }}
        </UButton>
        <UButton
          v-if="attendanceForm.status_absensi === 'hadir' && !todayAttendance"
          color="neutral"
          variant="outline"
          @click="refreshLocation"
        >
          Refresh Lokasi
        </UButton>
      </div>
    </div>

    <div v-if="activeTab === 'logbook'" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h2 class="font-semibold text-slate-900">Isi Logbook Kegiatan Hari Ini</h2>
        <p class="text-sm text-slate-500 mt-1">Logbook hanya bisa diisi setelah check-in hadir pada hari yang sama.</p>
      </div>

      <UAlert
        v-if="!todayAttendance"
        color="warning"
        variant="soft"
        title="Check-in belum selesai"
        description="Selesaikan langkah check-in dulu sebelum isi logbook."
      />

      <UAlert
        v-else-if="todayAttendance.status_absensi !== 'hadir'"
        color="warning"
        variant="soft"
        title="Logbook tidak diperlukan"
        description="Logbook hanya dibuat saat siswa hadir."
      />

      <UAlert
        v-else-if="hasCheckedOutToday"
        color="success"
        variant="soft"
        title="Logbook terkunci"
        description="Logbook hari ini sudah dikunci setelah check-out."
      />

      <UAlert
        v-else-if="todayLogbook"
        color="success"
        variant="soft"
        title="Logbook hari ini sudah dibuat"
        description="Lanjut ke langkah check-out."
      />

      <UAlert
        v-if="isDevMode && hasAnyFlowData"
        color="warning"
        variant="soft"
        title="Mode Dev Aktif"
        description="Gunakan reset flow harian untuk testing ulang check-in, logbook, dan check-out tanpa ganti akun."
      />

      <div v-if="!todayLogbook && hasPresentAttendanceToday && !hasCheckedOutToday" class="space-y-3">
        <UFormField label="Judul kegiatan" required>
          <UInput v-model="logbookForm.judul" placeholder="Contoh: Setup modul API monitoring" class="w-full" />
        </UFormField>
        <UFormField label="Rencana kegiatan hari ini" required>
          <UTextarea
            v-model="logbookForm.deskripsi"
            :rows="5"
            placeholder="Jelaskan kegiatan yang dikerjakan hari ini"
            class="w-full"
          />
        </UFormField>
      </div>

      <UButton
        v-if="!todayLogbook && hasPresentAttendanceToday && !hasCheckedOutToday"
        color="primary"
        class="w-full"
        :loading="submittingLogbook"
        :disabled="!canSubmitLogbook"
        @click="submitLogbook"
      >
        Simpan Logbook
      </UButton>

      <UButton
        v-if="isDevMode && hasAnyFlowData"
        color="error"
        variant="outline"
        :loading="deletingLogbook"
        @click="resetDailyFlowForDev"
      >
        Reset Flow Harian (Check-in + Logbook + Check-out) (Dev)
      </UButton>
    </div>

    <div v-if="activeTab === 'checkout'" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h2 class="font-semibold text-slate-900">Check Out Harian PKL</h2>
        <p class="text-sm text-slate-500 mt-1">
          Check-out hanya bisa dilakukan setelah logbook hari ini terisi.
        </p>
      </div>

      <UAlert
        v-if="!todayAttendance"
        color="warning"
        variant="soft"
        title="Check-in belum selesai"
        description="Selesaikan check-in dulu sebelum check-out."
      />

      <UAlert
        v-else-if="todayAttendance.status_absensi !== 'hadir'"
        color="warning"
        variant="soft"
        title="Check-out tidak diperlukan"
        description="Check-out hanya dilakukan untuk absensi hadir."
      />

      <UAlert
        v-else-if="!todayLogbook"
        color="warning"
        variant="soft"
        title="Logbook belum diisi"
        description="Simpan logbook hari ini terlebih dahulu sebelum check-out."
      />

      <UAlert
        v-else-if="hasCheckedOutToday"
        color="success"
        variant="soft"
        title="Check-out sudah selesai"
        :description="`Waktu keluar: ${formatAttendanceTime(todayAttendance?.waktu_keluar)}. Logbook hari ini sudah terkunci.`"
      />

      <template v-else>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div class="rounded-lg bg-slate-50 p-3">
            <p class="text-slate-500">Lokasi perusahaan</p>
            <p class="font-medium text-slate-900">{{ officeLocationText }}</p>
          </div>
          <div class="rounded-lg bg-slate-50 p-3">
            <p class="text-slate-500">Jarak saat ini</p>
            <p class="font-medium text-slate-900">{{ distanceText }}</p>
          </div>
        </div>

        <UAlert
          v-if="locationError && !userCoords"
          color="warning"
          variant="soft"
          title="Lokasi belum tersedia"
          :description="locationError"
        />

        <UAlert
          :color="withinRange ? 'success' : 'warning'"
          variant="soft"
          :title="withinRange ? 'Lokasi check-out valid' : 'Lokasi di luar radius'"
          :description="withinRange
            ? 'Anda bisa menyelesaikan check-out dari lokasi saat ini.'
            : 'Refresh lokasi atau kembali ke area PKL untuk menyelesaikan check-out.'"
        />

        <div class="flex gap-3">
          <UButton color="primary" :loading="submittingCheckout" :disabled="!canSubmitCheckout" @click="submitCheckout">
            Check Out Sekarang
          </UButton>
          <UButton color="neutral" variant="outline" @click="refreshLocation">
            Refresh Lokasi
          </UButton>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSiswaAbsensiApi, useSiswaLogbookApi, useSiswaPenempatanApi, type SiswaAbsensi, type SiswaLogbook } from '~/composables/api/use-siswa'
import { useSystemSettingsApi } from '~/composables/api/use-system-settings'
import { getLocalDateKey, getLocalTimeHHmm } from '~/utils/date-only'
import { formatTime } from '~/utils/format-date'

definePageMeta({ layout: 'siswa' })

const toast = useToast()
const config = useRuntimeConfig()
const absensiApi = useSiswaAbsensiApi()
const logbookApi = useSiswaLogbookApi()
const penempatanApi = useSiswaPenempatanApi()
const systemSettingsApi = useSystemSettingsApi()

const activeTab = ref<'checkin' | 'logbook' | 'checkout'>('checkin')
const submittingAbsensi = ref(false)
const submittingLogbook = ref(false)
const submittingCheckout = ref(false)
const deletingLogbook = ref(false)

const isDevMode = computed(() => Boolean(config.public.dev))

const penempatan = ref<any>(null)
const todayAttendance = ref<SiswaAbsensi | null>(null)
const todayLogbook = ref<SiswaLogbook | null>(null)
const geofenceRadiusMeters = ref<number | null>(null)

const attendanceForm = reactive({
  status_absensi: 'hadir' as 'hadir' | 'izin' | 'sakit',
  keterangan: '',
})

const attendanceStatusOptions = [
  {
    value: 'hadir' as const,
    label: 'Hadir',
    description: 'Masuk PKL dengan selfie dan validasi GPS.',
    activeClass: 'border-sky-500 bg-sky-50',
  },
  {
    value: 'izin' as const,
    label: 'Izin',
    description: 'Tidak masuk dengan izin/keterangan.',
    activeClass: 'border-amber-500 bg-amber-50',
  },
  {
    value: 'sakit' as const,
    label: 'Sakit',
    description: 'Tidak masuk karena kondisi kesehatan.',
    activeClass: 'border-blue-500 bg-blue-50',
  },
]

const logbookForm = reactive({
  judul: '',
  deskripsi: '',
})

const selfieFile = ref<File | null>(null)
const selfiePreview = ref('')
const selfieChecklist = ref(false)
const selfieSource = ref<'camera' | 'upload'>('camera')
const videoRef = ref<HTMLVideoElement | null>(null)
const cameraStream = ref<MediaStream | null>(null)
const cameraReady = ref(false)
const cameraError = ref('')
const currentCoords = ref<[number, number] | null>(null)
const locationError = ref('')
const isRefreshingLocation = ref(false)

const today = computed(() => getLocalDateKey())
const currentTime = computed(() => getLocalTimeHHmm())

function formatAttendanceTime(value?: string | null) {
  if (!value) return '-'
  return value.includes('T') ? formatTime(value) : value.slice(0, 5)
}

const locationRequestOptions: PositionOptions[] = [
  { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
  { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 },
  { enableHighAccuracy: true, timeout: 25000, maximumAge: 0 },
]
let locationRequestSeq = 0

const officeCoords = computed<[number, number] | null>(() => {
  const lat = Number(penempatan.value?.perusahaan?.latitude)
  const lng = Number(penempatan.value?.perusahaan?.longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return [lat, lng]
})

const userCoords = computed<[number, number] | null>(() => {
  return currentCoords.value
})

const distanceMeter = computed(() => {
  if (!userCoords.value || !officeCoords.value) return null
  const [lat1, lon1] = userCoords.value
  const [lat2, lon2] = officeCoords.value
  const toRad = (value: number) => (value * Math.PI) / 180
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
})

const withinRange = computed(() => {
  if (!officeCoords.value || distanceMeter.value === null || geofenceRadiusMeters.value === null) return false
  return distanceMeter.value <= geofenceRadiusMeters.value
})

const officeLocationText = computed(() => {
  if (!officeCoords.value) return 'Koordinat perusahaan belum tersedia'
  const [lat, lng] = officeCoords.value
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
})

const distanceText = computed(() => {
  if (isRefreshingLocation.value) return 'Sedang mengambil lokasi...'
  if (distanceMeter.value === null) return 'Lokasi belum terdeteksi'
  return `${distanceMeter.value} meter`
})

const hasPresentAttendanceToday = computed(() => todayAttendance.value?.status_absensi === 'hadir')
const hasCheckedOutToday = computed(() => Boolean(todayAttendance.value?.waktu_keluar))

const submitAbsensiLabel = computed(() => {
  if (attendanceForm.status_absensi === 'izin') return 'Simpan Izin'
  if (attendanceForm.status_absensi === 'sakit') return 'Simpan Sakit'
  return 'Check In Sekarang'
})

const canSubmitAbsensi = computed(() => {
  if (todayAttendance.value) return false
  if (!penempatan.value) return false
  if (attendanceForm.status_absensi !== 'hadir') return attendanceForm.keterangan.trim().length >= 5
  if (isRefreshingLocation.value || !userCoords.value || !withinRange.value) return false
  return Boolean(selfieFile.value) && selfieChecklist.value
})

const canSubmitLogbook = computed(() => {
  return hasPresentAttendanceToday.value &&
    !hasCheckedOutToday.value &&
    !todayLogbook.value &&
    Boolean(logbookForm.judul.trim()) &&
    Boolean(logbookForm.deskripsi.trim())
})

const canSubmitCheckout = computed(() => {
  return hasPresentAttendanceToday.value &&
    Boolean(todayLogbook.value) &&
    !hasCheckedOutToday.value &&
    !isRefreshingLocation.value &&
    Boolean(userCoords.value) &&
    withinRange.value
})

const hasAnyFlowData = computed(() => {
  return Boolean(todayAttendance.value || todayLogbook.value)
})

function syncActiveTab() {
  if (!todayAttendance.value) {
    activeTab.value = 'checkin'
    return
  }

  if (todayAttendance.value.status_absensi !== 'hadir') {
    activeTab.value = 'checkin'
    return
  }

  if (!todayLogbook.value) {
    activeTab.value = 'logbook'
    return
  }

  if (!todayAttendance.value.waktu_keluar) {
    activeTab.value = 'checkout'
    return
  }

  activeTab.value = 'checkout'
}

function clearSelfieSelection() {
  selfieFile.value = null
  selfieChecklist.value = false
  if (selfiePreview.value) {
    URL.revokeObjectURL(selfiePreview.value)
  }
  selfiePreview.value = ''
}

function getLocationErrorMessage(error?: GeolocationPositionError | null) {
  if (!error) {
    return 'Lokasi belum berhasil didapatkan. Pastikan izin lokasi aktif lalu coba lagi.'
  }

  if (error.code === 1) {
    return 'Izin lokasi ditolak. Aktifkan izin lokasi di browser lalu coba lagi.'
  }

  if (error.code === 2) {
    return 'Lokasi belum bisa ditentukan. Pastikan GPS aktif atau pindah ke area dengan sinyal lebih baik.'
  }

  if (error.code === 3) {
    return 'Pengambilan lokasi timeout. Coba refresh lokasi lagi.'
  }

  return 'Lokasi belum berhasil didapatkan. Coba refresh lokasi lagi.'
}

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function isRetryableLocationError(error: unknown) {
  const code = (error as GeolocationPositionError | undefined)?.code
  return code === 2 || code === 3
}

function requestDeviceLocation(options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      reject(null)
      return
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, options)
  })
}

async function getDeviceLocationWithRetry() {
  let lastError: unknown = null

  for (let index = 0; index < locationRequestOptions.length; index += 1) {
    try {
      return await requestDeviceLocation(locationRequestOptions[index])
    } catch (error) {
      lastError = error
      const canRetry = isRetryableLocationError(error) && index < locationRequestOptions.length - 1
      if (!canRetry) break
      await wait(1000 * (index + 1))
    }
  }

  throw lastError
}

const stopCamera = () => {
  if (cameraStream.value) {
    for (const track of cameraStream.value.getTracks()) {
      track.stop()
    }
  }
  cameraStream.value = null
  cameraReady.value = false
}

const startCamera = async () => {
  cameraError.value = ''
  if (typeof window === 'undefined') return
  if (activeTab.value !== 'checkin' || attendanceForm.status_absensi !== 'hadir' || todayAttendance.value) return

  try {
    stopCamera()
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user' },
      audio: false,
    })

    cameraStream.value = stream

    if (videoRef.value) {
      videoRef.value.srcObject = stream
      await videoRef.value.play()
      cameraReady.value = true
    }
  } catch {
    cameraError.value = 'Kamera tidak dapat diakses. Silakan izinkan kamera atau gunakan upload file.'
    stopCamera()
  }
}

const setSelfieSource = (source: 'camera' | 'upload') => {
  selfieSource.value = source
  cameraError.value = ''
  if (source !== 'camera') {
    stopCamera()
  }
}

const validateAndSetSelfieFile = (file: File) => {
  if (file.size > 2 * 1024 * 1024) {
    toast.add({ title: 'Ukuran file maksimal 2MB', color: 'warning' })
    return
  }

  const objectUrl = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    const width = img.naturalWidth
    const height = img.naturalHeight

    if (width < 480 || height < 640) {
      toast.add({ title: 'Resolusi selfie minimal 480x640', color: 'warning' })
      URL.revokeObjectURL(objectUrl)
      return
    }

    if (selfiePreview.value) {
      URL.revokeObjectURL(selfiePreview.value)
    }

    selfieFile.value = file
    selfiePreview.value = objectUrl
  }
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl)
    toast.add({ title: 'File selfie tidak valid', color: 'error' })
  }
  img.src = objectUrl
}

const captureFromCamera = async () => {
  if (!videoRef.value || !cameraReady.value) return

  const video = videoRef.value
  const canvas = document.createElement('canvas')
  const targetRatio = 9 / 16
  const sourceWidth = video.videoWidth
  const sourceHeight = video.videoHeight
  const sourceRatio = sourceWidth / sourceHeight

  let cropWidth = sourceWidth
  let cropHeight = sourceHeight
  let cropX = 0
  let cropY = 0

  if (sourceRatio > targetRatio) {
    cropWidth = sourceHeight * targetRatio
    cropX = (sourceWidth - cropWidth) / 2
  } else if (sourceRatio < targetRatio) {
    cropHeight = sourceWidth / targetRatio
    cropY = (sourceHeight - cropHeight) / 2
  }

  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    toast.add({ title: 'Gagal memproses hasil kamera', color: 'error' })
    return
  }

  ctx.drawImage(video, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))

  if (!blob) {
    toast.add({ title: 'Gagal mengambil foto', color: 'error' })
    return
  }

  const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' })
  validateAndSetSelfieFile(file)
}

const onSelfieChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  validateAndSetSelfieFile(file)
}

const refreshLocation = async () => {
  const requestSeq = locationRequestSeq + 1
  locationRequestSeq = requestSeq
  locationError.value = ''
  isRefreshingLocation.value = true

  try {
    const position = await getDeviceLocationWithRetry()
    if (requestSeq !== locationRequestSeq) return

    const lat = Number(position.coords.latitude)
    const lng = Number(position.coords.longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      locationError.value = getLocationErrorMessage()
      return
    }

    currentCoords.value = [lat, lng]
    locationError.value = ''
  } catch (error) {
    if (requestSeq !== locationRequestSeq) return
    if (!currentCoords.value) {
      locationError.value = getLocationErrorMessage(error as GeolocationPositionError | null)
    } else {
      toast.add({
        title: 'Lokasi belum bisa diperbarui',
        description: 'Sistem masih memakai lokasi terakhir yang berhasil didapatkan. Coba refresh lagi jika posisi sudah berubah.',
        color: 'warning',
      })
    }
  } finally {
    if (requestSeq === locationRequestSeq) {
      isRefreshingLocation.value = false
    }
  }
}

const loadGeofenceSettings = async () => {
  try {
    const response = await systemSettingsApi.getGeofenceSettings()
    if (response.success && response.data?.geofence_radius_meters) {
      geofenceRadiusMeters.value = response.data.geofence_radius_meters
    }
  } catch {
  }
}

const normalizeDate = (value?: string) => {
  if (!value) return ''
  return new Date(value).toISOString().slice(0, 10)
}

const loadTodayAttendance = async () => {
  const res = await absensiApi.getAll({
    page: 1,
    limit: 20,
    start_date: today.value,
    end_date: today.value,
  })

  if (!res.success || !res.data) {
    todayAttendance.value = null
    return
  }

  todayAttendance.value = (res.data as SiswaAbsensi[]).find((row) => normalizeDate(row.tanggal) === today.value) || null
}

const loadTodayLogbook = async () => {
  if (!penempatan.value?.id_penempatan) return

  const res = await logbookApi.getByPenempatan(penempatan.value.id_penempatan, {
    page: 1,
    limit: 20,
  })

  if (!res.success || !res.data) {
    todayLogbook.value = null
    return
  }

  todayLogbook.value = (res.data as SiswaLogbook[]).find((row) => normalizeDate(row.tanggal) === today.value) || null
}

const loadInitial = async () => {
  await loadGeofenceSettings()

  const penempatanRes = await penempatanApi.getMyPenempatan()
  if (!penempatanRes.success || !penempatanRes.data) {
    toast.add({ title: 'Penempatan aktif tidak ditemukan', color: 'warning' })
    return
  }

  penempatan.value = penempatanRes.data
  await Promise.all([loadTodayAttendance(), loadTodayLogbook()])
  syncActiveTab()
}

const submitAbsensi = async () => {
  if (!penempatan.value?.id_penempatan) return
  if (attendanceForm.status_absensi === 'hadir' && !userCoords.value) {
    toast.add({ title: locationError.value || 'Lokasi belum terdeteksi. Coba refresh lokasi.', color: 'warning' })
    return
  }

  submittingAbsensi.value = true
  try {
    let selfiePath: string | undefined

    if (attendanceForm.status_absensi === 'hadir') {
      if (!selfieFile.value) {
        toast.add({ title: 'Selfie check-in wajib diunggah', color: 'warning' })
        return
      }

      const upload = await absensiApi.uploadSelfie(selfieFile.value)
      if (!upload.success || !upload.data?.path) {
        toast.add({ title: upload.message || 'Upload selfie gagal', color: 'error' })
        return
      }

      selfiePath = upload.data.path
    }

    const payload = {
      id_penempatan: penempatan.value.id_penempatan,
      tanggal: today.value,
      waktu_masuk: attendanceForm.status_absensi === 'hadir' ? currentTime.value : undefined,
      status_absensi: attendanceForm.status_absensi,
      metode_absensi: attendanceForm.status_absensi === 'hadir' ? 'gps' as const : 'manual' as const,
      latitude: attendanceForm.status_absensi === 'hadir' ? userCoords.value?.[0] : undefined,
      longitude: attendanceForm.status_absensi === 'hadir' ? userCoords.value?.[1] : undefined,
      foto_absensi: selfiePath,
      keterangan: attendanceForm.status_absensi === 'hadir'
        ? 'Check-in melalui flow harian siswa'
        : attendanceForm.keterangan.trim(),
    }

    const res = await absensiApi.create(payload)
    if (!res.success) {
      toast.add({ title: res.message || 'Gagal check-in', color: 'error' })
      return
    }

    clearSelfieSelection()
    stopCamera()
    toast.add({ title: 'Check-in berhasil', color: 'success' })
    await loadTodayAttendance()
    syncActiveTab()
  } finally {
    submittingAbsensi.value = false
  }
}

function attendanceLabel(status?: string) {
  const labels: Record<string, string> = {
    hadir: 'Hadir',
    izin: 'Izin',
    sakit: 'Sakit',
    alpa: 'Alpa',
    alpha: 'Alpa',
  }
  return status ? labels[status] || status : '-'
}

const submitLogbook = async () => {
  submittingLogbook.value = true
  try {
    const res = await logbookApi.create({
      tanggal: today.value,
      judul_kegiatan: logbookForm.judul,
      isi_kegiatan: logbookForm.deskripsi,
    })

    if (!res.success) {
      toast.add({ title: res.message || 'Gagal simpan logbook', color: 'error' })
      return
    }

    toast.add({ title: 'Logbook berhasil disimpan', color: 'success' })
    await loadTodayLogbook()
    syncActiveTab()
  } finally {
    submittingLogbook.value = false
  }
}

const submitCheckout = async () => {
  if (!todayAttendance.value?.id_absensi) return

  if (!userCoords.value) {
    toast.add({ title: locationError.value || 'Lokasi belum terdeteksi. Coba refresh lokasi.', color: 'warning' })
    return
  }

  submittingCheckout.value = true
  try {
    const res = await absensiApi.update(todayAttendance.value.id_absensi, {
      waktu_keluar: currentTime.value,
      latitude: userCoords.value[0],
      longitude: userCoords.value[1],
      keterangan: 'Check-out melalui flow harian siswa',
    })

    if (!res.success) {
      toast.add({ title: res.message || 'Gagal check-out', color: 'error' })
      return
    }

    toast.add({ title: 'Check-out berhasil', color: 'success' })
    await loadTodayAttendance()
    syncActiveTab()
  } finally {
    submittingCheckout.value = false
  }
}

const resetDailyFlowForDev = async () => {
  if (!hasAnyFlowData.value || !isDevMode.value) return

  const confirmed = typeof window !== 'undefined'
    ? window.confirm('Reset flow harian hari ini? Data check-in, logbook, dan check-out akan dihapus untuk testing.')
    : false

  if (!confirmed) return

  deletingLogbook.value = true
  try {
    const res = await absensiApi.resetDailyFlowDev()
    if (!res.success) {
      toast.add({ title: res.message || 'Gagal reset flow harian', color: 'error' })
      return
    }

    todayAttendance.value = null
    todayLogbook.value = null
    attendanceForm.status_absensi = 'hadir'
    attendanceForm.keterangan = ''
    logbookForm.judul = ''
    logbookForm.deskripsi = ''
    clearSelfieSelection()
    stopCamera()
    activeTab.value = 'checkin'

    toast.add({ title: 'Flow harian hari ini berhasil direset (dev)', color: 'success' })
  } finally {
    deletingLogbook.value = false
  }
}

onMounted(async () => {
  await loadInitial()
  refreshLocation()
  if (activeTab.value === 'checkin' && attendanceForm.status_absensi === 'hadir' && !todayAttendance.value && selfieSource.value === 'camera') {
    startCamera()
  }
})

watch(activeTab, (value) => {
  if (value === 'checkin' && attendanceForm.status_absensi === 'hadir' && !todayAttendance.value && selfieSource.value === 'camera') {
    startCamera()
    return
  }
  stopCamera()
})

watch(selfieSource, (source) => {
  if (source === 'camera' && activeTab.value === 'checkin' && attendanceForm.status_absensi === 'hadir' && !todayAttendance.value) {
    startCamera()
    return
  }
  stopCamera()
})

watch(() => attendanceForm.status_absensi, (status) => {
  if (status === 'hadir' && activeTab.value === 'checkin' && !todayAttendance.value && selfieSource.value === 'camera') {
    startCamera()
    return
  }

  stopCamera()
  clearSelfieSelection()
})

onBeforeUnmount(() => {
  locationRequestSeq += 1
  stopCamera()
  if (selfiePreview.value) {
    URL.revokeObjectURL(selfiePreview.value)
  }
})
</script>
