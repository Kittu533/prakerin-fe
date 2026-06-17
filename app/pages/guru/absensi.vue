<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center gap-3">
      <UButton v-if="selectedSiswa" variant="ghost" color="neutral" size="sm" @click="backToList">
        <Icon name="lucide:arrow-left" class="w-5 h-5" />
      </UButton>
      <div>
        <h1 class="text-xl lg:text-2xl font-bold text-slate-900">
          {{ selectedSiswa ? `Absensi ${selectedSiswa.nama}` : 'Absensi Siswa Bimbingan' }}
        </h1>
        <p class="text-sm text-slate-500">{{ selectedSiswa ? `${selectedSiswa.kelas} • ${selectedSiswa.industri}` :
          'Pilih siswa untuk melihat detail absensi' }}</p>
      </div>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <template v-if="loading">
        <div v-for="i in 4" :key="i" class="bg-white rounded-xl border border-slate-200 p-4">
          <USkeleton class="h-4 w-20 mb-2" />
          <USkeleton class="h-6 w-12" />
        </div>
      </template>
      <template v-else>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-slate-500 mb-1">
            <Icon name="lucide:check-circle" class="w-4 h-4" />
            <span class="text-sm">Hadir</span>
          </div>
          <p class="text-xl font-bold text-green-600">{{ stats.hadir }}</p>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-slate-500 mb-1">
            <Icon name="lucide:file-text" class="w-4 h-4" />
            <span class="text-sm">Izin</span>
          </div>
          <p class="text-xl font-bold text-amber-600">{{ stats.izin }}</p>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-slate-500 mb-1">
            <Icon name="lucide:thermometer" class="w-4 h-4" />
            <span class="text-sm">Sakit</span>
          </div>
          <p class="text-xl font-bold text-sky-600">{{ stats.sakit }}</p>
        </div>
        <div class="bg-white rounded-xl border border-slate-200 p-4">
          <div class="flex items-center gap-2 text-slate-500 mb-1">
            <Icon name="lucide:x-circle" class="w-4 h-4" />
            <span class="text-sm">Alpa</span>
          </div>
          <p class="text-xl font-bold text-red-600">{{ stats.alpa }}</p>
        </div>
      </template>
    </div>

    <!-- Student List View -->
    <template v-if="!selectedSiswa">
      <div class="bg-white rounded-xl border border-slate-200 p-4">
        <UInput v-model="studentControls.search.value" placeholder="Cari nama siswa..." class="w-full"
          icon="i-lucide-search" />
      </div>

      <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div class="px-5 py-4 border-b border-slate-100">
          <h2 class="font-semibold text-slate-900">Siswa Bimbingan</h2>
          <p class="text-xs text-slate-500">Klik untuk melihat riwayat absensi siswa</p>
        </div>

        <div v-if="loading" class="divide-y divide-slate-100">
          <div v-for="i in 4" :key="i" class="flex items-center gap-4 px-5 py-4">
            <USkeleton class="w-12 h-12 rounded-xl" />
            <div class="flex-1 space-y-2">
              <USkeleton class="h-4 w-40" />
              <USkeleton class="h-3 w-32" />
            </div>
            <USkeleton class="h-6 w-16 rounded-full" />
          </div>
        </div>

        <div v-else class="divide-y divide-slate-100">
          <div v-for="siswa in siswaList" :key="siswa.id"
            class="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 cursor-pointer transition-colors"
            @click="selectSiswa(siswa)">
            <div
              class="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-semibold shrink-0">
              {{ siswa.inisial }}
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-medium text-slate-900">{{ siswa.nama }}</p>
              <p class="text-sm text-slate-500">{{ siswa.kelas }} • {{ siswa.industri }}</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right hidden sm:block">
                <p class="text-sm font-medium text-slate-900">{{ siswa.totalAbsensi }} hari</p>
                <p class="text-xs text-slate-500">Total absensi</p>
              </div>
              <div class="text-right hidden sm:block">
                <p class="text-sm font-medium" :class="siswa.kehadiran >= 80 ? 'text-green-600' : siswa.kehadiran >= 60 ? 'text-amber-600' : 'text-red-600'">{{ siswa.kehadiran }}%</p>
                <p class="text-xs text-slate-500">Kehadiran</p>
              </div>
              <Icon name="lucide:chevron-right" class="w-5 h-5 text-slate-400" />
            </div>
          </div>

          <div v-if="!siswaList.length" class="py-12 text-center">
            <Icon name="lucide:users" class="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p class="text-slate-500">Tidak ada siswa</p>
          </div>
        </div>

        <CommonTablePagination v-if="studentControls.total.value > 0" :page="studentControls.page.value"
          :limit="studentControls.limit.value" :total="studentControls.total.value"
          @update:page="studentControls.changePage" @update:limit="studentControls.changeLimit" />
      </div>
    </template>

    <!-- Absensi List View -->
    <template v-else>
      <CommonAppDataTable :data="absensiData" :columns="attendanceColumns" :loading="loadingAbsensi" mode="server"
        :page="attendanceControls.page.value" :limit="attendanceControls.limit.value"
        :total="attendanceControls.total.value" :searchable="false" title="Data Absensi"
        description="Riwayat absensi siswa terpilih" @update:page="attendanceControls.changePage"
        @update:limit="attendanceControls.changeLimit">
        <template #toolbar-right>
          <div class="flex flex-col sm:flex-row gap-3">
            <UInput v-model="filterDate" type="date" class="w-full sm:w-44" />
            <USelectMenu v-model="filterStatus" :options="['Hadir', 'Izin', 'Sakit', 'Alpa']" placeholder="Filter Status"
              class="w-full sm:w-40" />
          </div>
        </template>
      </CommonAppDataTable>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useGuruApi } from '~/composables/api/use-guru'
import { useServerTableControls } from '~/composables/use-server-table-controls'
import { normalizeTablePaginationMeta } from '~/utils/table-pagination'
import { h, resolveComponent } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'

definePageMeta({ layout: 'guru' })

const guruApi = useGuruApi()

const toast = useToast()
const loading = ref(true)
const loadingAbsensi = ref(false)
const actionLoading = ref<string | null>(null)
const filterStatus = ref<string | null>(null)
const filterDate = ref('')
const selectedSiswa = ref<any>(null)

const stats = reactive({ hadir: 0, izin: 0, sakit: 0, alpa: 0, total: 0 })

// Data
const siswaList = ref<any[]>([])
const absensiData = ref<any[]>([])

// Controls for Student List
const studentControls = useServerTableControls({
  initialLimit: 10,
  onChange: () => fetchSiswa()
})

// Controls for Attendance List
const attendanceControls = useServerTableControls({
  initialLimit: 10,
  onChange: () => fetchAbsensi()
})

function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

function formatTime(dt: string | null): string {
  if (!dt) return '-'
  try {
    const d = new Date(dt)
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  } catch {
    return dt
  }
}

function isValidTimeHHmm(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function formatStatus(raw: string): string {
  const map: Record<string, string> = { hadir: 'Hadir', izin: 'Izin', sakit: 'Sakit', alpa: 'Alpa' }
  return map[raw] || raw
}

function calculateDuration(start: string, end: string): string {
  try {
    const s = new Date(start)
    const e = new Date(end)
    const diffMs = e.getTime() - s.getTime()
    const hours = Math.floor(diffMs / 3600000)
    const mins = Math.round((diffMs % 3600000) / 60000)
    if (hours > 0 && mins > 0) return `${hours}j ${mins}m`
    if (hours > 0) return `${hours} jam`
    return `${mins} menit`
  } catch {
    return '-'
  }
}

type BadgeColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'neutral'

const getStatusColor = (status: string): BadgeColor => {
  const colors: Record<string, BadgeColor> = { Hadir: 'success', Izin: 'warning', Sakit: 'info', Alpa: 'error' }
  return colors[status] || 'neutral'
}

const getStatusBg = (status: string) => {
  const bgs: Record<string, string> = {
    Hadir: 'bg-green-100 text-green-600',
    Izin: 'bg-amber-100 text-amber-600',
    Sakit: 'bg-sky-100 text-sky-600',
    Alpa: 'bg-red-100 text-red-600'
  }
  return bgs[status] || 'bg-slate-100 text-slate-600'
}

const attendanceColumns: ColumnDef<any, any>[] = [
  {
    id: 'no',
    header: 'No',
    cell: ({ row }) => (attendanceControls.page.value - 1) * attendanceControls.limit.value + row.index + 1,
  },
  {
    accessorKey: 'tanggal',
    header: 'Tanggal',
  },
  {
    accessorKey: 'checkIn',
    header: 'Check In',
  },
  {
    accessorKey: 'checkOut',
    header: 'Check Out',
  },
  {
    accessorKey: 'checkoutStatus',
    header: 'Status Checkout',
    cell: ({ row }) => h(resolveComponent('UBadge'), {
      color: row.original.needsManualClose ? 'warning' : row.original.checkoutStatus === '-' ? 'neutral' : 'success',
      variant: 'subtle',
      size: 'xs'
    }, () => row.original.checkoutStatus),
  },
  {
    accessorKey: 'durasi',
    header: 'Durasi',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => h(resolveComponent('UBadge'), {
      color: getStatusColor(row.original.status),
      variant: 'subtle',
      size: 'xs'
    }, () => row.original.status),
  },
  {
    accessorKey: 'keterangan',
    header: 'Keterangan',
  },
  {
    id: 'aksi',
    header: 'Aksi',
    cell: ({ row }) => {
      if (!row.original.needsManualClose) {
        return h('span', { class: 'text-xs text-slate-400' }, '-')
      }

      return h(resolveComponent('UButton'), {
        size: 'xs',
        color: 'warning',
        variant: 'soft',
        loading: actionLoading.value === row.original.id,
        onClick: () => closeAttendanceManually(row.original),
      }, () => 'Tutup Manual')
    },
  },
]

const selectSiswa = async (siswa: any) => {
  selectedSiswa.value = siswa
  attendanceControls.resetPage()
  await fetchAbsensi()
}

const fetchAbsensi = async () => {
  if (!selectedSiswa.value) return
  loadingAbsensi.value = true

  try {
    const res = await guruApi.getAbsensiByPenempatan(
      selectedSiswa.value.id_penempatan,
      {
      page: attendanceControls.page.value,
      limit: attendanceControls.limit.value,
      status_absensi: filterStatus.value?.toLowerCase() || undefined,
      start_date: filterDate.value || undefined,
      end_date: filterDate.value || undefined
      }
    )

    if (res?.data) {
      absensiData.value = res.data.map((a: any) => ({
        id: a.id_absensi,
        tanggal: new Date(a.tanggal).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
        checkIn: formatTime(a.jam_masuk || a.waktu_masuk),
        checkOut: formatTime(a.jam_keluar || a.waktu_keluar),
        checkoutStatus: !['hadir'].includes((a.status_absensi || a.status || '').toLowerCase())
          ? '-'
          : (a.jam_keluar || a.waktu_keluar)
            ? (String(a.catatan_validasi || '').includes('Checkout ditutup manual oleh guru') ? 'Ditutup guru' : 'Selesai')
            : 'Belum checkout',
        durasi: (a.jam_masuk || a.waktu_masuk) && (a.jam_keluar || a.waktu_keluar) ? calculateDuration(a.jam_masuk || a.waktu_masuk, a.jam_keluar || a.waktu_keluar) : '-',
        status: formatStatus(a.status_absensi || a.status),
        statusRaw: a.status_absensi || a.status,
        keterangan: a.keterangan || '',
        needsManualClose: (a.status_absensi || a.status) === 'hadir' && !(a.jam_keluar || a.waktu_keluar),
      }))

      const meta = normalizeTablePaginationMeta(res.pagination || res.meta || res)
      attendanceControls.setTotal(meta.total)

      // Update stats for selected student (we'd need all records for accurate stats, but for now we use what we have or another API)
      // Since stats are shown at the top, maybe we should fetch them separately.
      await fetchStudentStats(selectedSiswa.value.id_penempatan)
    }
  } catch (e) {
    console.warn('Failed to fetch absensi:', e)
    absensiData.value = []
  } finally {
    loadingAbsensi.value = false
  }
}

async function fetchStudentStats(id_penempatan: string) {
  try {
    // There is getStatsByPenempatan in guruApi
    const res = await guruApi.getStatsByPenempatan(id_penempatan)
    if (res?.data) {
      // Note: the backend response for getStatsByPenempatan might differ from our needs.
      // Based on use-guru.ts:
      // kehadiran_persen: number; total_logbook: number; total_hari_pkl: number; logbook_pending: number; logbook_approved: number;
      // It doesn't have breakdown of hadir/izin/sakit/alpa.
      
      // If so, we might need another way or just use the current page's data for breakdown (less accurate)
      // Let's try to get all absensi for stats
      const allRes = await guruApi.getAbsensiByPenempatan(id_penempatan, { limit: 1000 })
      if (allRes?.data) {
        const counts = { hadir: 0, izin: 0, sakit: 0, alpa: 0 }
        for (const a of allRes.data) {
          const status = (a.status_absensi || a.status || '').toLowerCase()
          if (status === 'hadir') counts.hadir++
          else if (status === 'izin') counts.izin++
          else if (status === 'sakit') counts.sakit++
          else if (status === 'alpa' || status === 'alpha') counts.alpa++
        }
        stats.hadir = counts.hadir
        stats.izin = counts.izin
        stats.sakit = counts.sakit
        stats.alpa = counts.alpa
        stats.total = allRes.data.length
      }
    }
  } catch (e) {
    console.warn('Failed to fetch student stats:', e)
  }
}

async function closeAttendanceManually(row: any) {
  if (typeof window === 'undefined') return

  const waktuKeluar = window.prompt('Masukkan jam keluar (HH:mm)', '17:00')
  if (!waktuKeluar) return

  if (!isValidTimeHHmm(waktuKeluar)) {
    toast.add({ title: 'Format jam keluar harus HH:mm', color: 'warning' })
    return
  }

  actionLoading.value = row.id
  try {
    const res = await guruApi.validateAbsensi(row.id, {
      waktu_keluar: waktuKeluar,
      keterangan: 'Checkout ditutup manual oleh guru',
    })

    if (!res?.success) {
      toast.add({ title: res?.message || 'Gagal menutup absensi manual', color: 'error' })
      return
    }

    toast.add({ title: 'Absensi berhasil ditutup manual', color: 'success' })
    await fetchAbsensi()
  } catch (error) {
    console.warn('Failed to close attendance manually:', error)
    toast.add({ title: 'Gagal menutup absensi manual', color: 'error' })
  } finally {
    actionLoading.value = null
  }
}

const backToList = () => {
  selectedSiswa.value = null
  absensiData.value = []
  filterStatus.value = null
  filterDate.value = ''
  attendanceControls.resetPage()
  fetchOverallStats()
}

async function fetchOverallStats() {
  try {
    const res = await guruApi.getSiswaBimbingan({ limit: 1000 })
    if (res?.data) {
      let h = 0, i = 0, s = 0, a = 0
      for (const p of res.data) {
        const absensiArr = p.absensi || []
        h += absensiArr.filter((a: any) => a.status_absensi === 'hadir').length
        i += absensiArr.filter((a: any) => a.status_absensi === 'izin').length
        s += absensiArr.filter((a: any) => a.status_absensi === 'sakit').length
        a += absensiArr.filter((a: any) => a.status_absensi === 'alpa' || a.status_absensi === 'alpha').length
      }
      stats.hadir = h
      stats.izin = i
      stats.sakit = s
      stats.alpa = a
      stats.total = h + i + s + a
    }
  } catch (e) {
    console.warn('Failed to fetch overall stats:', e)
  }
}

async function fetchSiswa() {
  loading.value = true
  try {
    const res = await guruApi.getSiswaBimbingan({
      page: studentControls.page.value,
      limit: studentControls.limit.value,
      search: studentControls.debouncedSearch.value || undefined,
      status_penempatan: 'aktif'
    })

    if (res?.data) {
      siswaList.value = res.data.map((p: any) => {
        const absensiArr = p.absensi || []
        const countHadir = absensiArr.filter((a: any) => a.status_absensi === 'hadir').length
        const total = absensiArr.length
        const kehadiran = total > 0 ? Math.round((countHadir / total) * 100) : 0

        return {
          id: p.siswa?.id_siswa || p.id_penempatan,
          id_penempatan: p.id_penempatan,
          nama: p.siswa?.nama_siswa || '-',
          inisial: getInitials(p.siswa?.nama_siswa || 'XX'),
          kelas: p.siswa?.kelas?.nama_kelas || '-',
          industri: p.perusahaan?.nama_perusahaan || '-',
          kehadiran,
          totalAbsensi: total,
        }
      })

      const meta = normalizeTablePaginationMeta(res.pagination || res.meta || res)
      studentControls.setTotal(meta.total)
    }
  } catch (e) {
    console.warn('Failed to fetch siswa:', e)
  } finally {
    loading.value = false
  }
}

watch([filterStatus, filterDate], () => {
  if (selectedSiswa.value) {
    attendanceControls.resetPage()
    fetchAbsensi()
  }
})

onMounted(() => {
  fetchSiswa()
  fetchOverallStats()
})

useHead({ title: 'Absensi Siswa | Guru PKL' })
</script>
