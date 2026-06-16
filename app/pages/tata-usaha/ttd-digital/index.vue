<template>
    <div class="space-y-5">
        <!-- ============================================================
             HEADER
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div class="min-w-0 flex-1 space-y-1.5">
                    <div class="flex items-center gap-2.5">
                        <span class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                            <Icon name="lucide:signature" class="h-5 w-5" />
                        </span>
                        <h2 class="text-xl font-bold text-slate-900">Master Data TTD Digital</h2>
                    </div>
                    <p class="text-sm leading-relaxed text-slate-500">
                        Aktifkan guru sebagai penandatangan dan generate QR verifikasi tanda tangan digital.
                        QR akan terembed otomatis saat surat di-generate.
                    </p>
                </div>
                <div class="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                    <UButton
                        color="warning"
                        variant="soft"
                        icon="lucide:shield-check"
                        class="justify-center font-semibold"
                        :loading="verifyingAll"
                        @click="verifyAllSignatures"
                    >
                        Verifikasi Massal
                    </UButton>
                    <UButton
                        color="primary"
                        variant="outline"
                        icon="lucide:refresh-cw"
                        class="justify-center font-semibold"
                        :loading="loading"
                        @click="fetchData"
                    >
                        Muat Ulang
                    </UButton>
                </div>
            </div>
        </div>

        <!-- ============================================================
             STAT CARDS
        ============================================================ -->
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div
                v-for="card in statCards"
                :key="card.key"
                class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
                <div class="flex items-start justify-between">
                    <div>
                        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">{{ card.label }}</p>
                        <p class="mt-2 text-2xl font-black text-slate-900">{{ card.value }}</p>
                        <p class="mt-1 text-[11px] text-slate-400">{{ card.hint }}</p>
                    </div>
                    <span
                        class="flex h-10 w-10 items-center justify-center rounded-xl"
                        :class="card.iconClass"
                    >
                        <Icon :name="card.icon" class="h-5 w-5" />
                    </span>
                </div>
            </div>
        </div>

        <!-- Verifikasi summary banner -->
        <div
            v-if="lastVerification && lastVerification.invalidCount > 0"
            class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
            <Icon name="lucide:alert-triangle" class="mt-0.5 h-4 w-4 shrink-0" />
            <div class="flex-1">
                <p class="font-semibold">
                    {{ lastVerification.invalidCount }} dari {{ lastVerification.total }} guru memiliki QR TTD tidak valid
                </p>
                <p class="mt-0.5 text-xs text-rose-700">
                    Reset dan generate ulang QR pada guru terkait. Klik "Hanya Tidak Valid" untuk filter cepat.
                </p>
            </div>
        </div>

        <!-- ============================================================
             FILTERS
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div class="space-y-1.5 lg:col-span-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Cari Guru</label>
                    <UInput
                        v-model="tableSearch"
                        placeholder="Nama atau NIP..."
                        icon="lucide:search"
                        size="lg"
                        class="w-full"
                    />
                </div>
                <div class="space-y-1.5 lg:col-span-2">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Status QR TTD</label>
                    <div class="flex flex-wrap gap-2">
                        <UButton
                            v-for="opt in statusFilterOptions"
                            :key="opt.value"
                            :color="filters.status === opt.value ? 'primary' : 'neutral'"
                            :variant="filters.status === opt.value ? 'solid' : 'outline'"
                            size="sm"
                            class="font-semibold"
                            @click="filters.status = opt.value"
                        >
                            {{ opt.label }}
                            <span
                                v-if="opt.count !== undefined"
                                class="ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]"
                                :class="filters.status === opt.value ? 'bg-white/20' : 'bg-slate-100 text-slate-600'"
                            >
                                {{ opt.count }}
                            </span>
                        </UButton>
                    </div>
                </div>
            </div>

            <div v-if="hasActiveFilters" class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <p class="text-xs text-slate-500">
                    Menampilkan {{ displayedGuruList.length }} dari {{ guruList.length }} guru di halaman ini
                </p>
                <UButton variant="ghost" color="neutral" size="sm" icon="lucide:x" @click="resetFilters">
                    Reset Filter
                </UButton>
            </div>
        </div>

        <!-- ============================================================
             GURU LIST
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h3 class="text-sm font-bold text-slate-900">
                    Daftar Guru
                    <span v-if="!loading" class="ml-1 text-slate-400">({{ pagination.total }})</span>
                </h3>
                <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500">Per halaman</span>
                    <USelect
                        :model-value="pagination.limit"
                        :items="pageSizeOptions"
                        size="xs"
                        class="w-20"
                        @update:model-value="changeLimit"
                    />
                </div>
            </div>

            <!-- Loading -->
            <div v-if="loading" class="space-y-3 p-5">
                <USkeleton v-for="i in 5" :key="i" class="h-24 rounded-xl" />
            </div>

            <!-- Empty -->
            <div v-else-if="!displayedGuruList.length" class="flex flex-col items-center justify-center py-16 text-center">
                <span class="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                    <Icon name="lucide:users" class="h-8 w-8" />
                </span>
                <p class="mt-4 text-sm font-bold text-slate-700">
                    {{ filters.status === "all" && !filters.search ? "Tidak ada data guru" : "Tidak ada guru sesuai filter" }}
                </p>
                <p class="mt-1 max-w-md text-xs text-slate-500">
                    {{ filters.status === "all" && !filters.search ? "Tambahkan data guru terlebih dahulu di Master Guru." : "Coba ubah atau reset filter." }}
                </p>
            </div>

            <!-- Guru cards -->
            <div v-else class="divide-y divide-slate-100">
                <div
                    v-for="guru in displayedGuruList"
                    :key="guru.id_guru"
                    class="px-5 py-4 transition-colors hover:bg-slate-50/40"
                    :class="{
                        'bg-rose-50/30': verificationMap[guru.id_guru]?.isValid === false,
                        'bg-sky-50/40': editingGuruId === guru.id_guru,
                    }"
                >
                    <!-- Main row -->
                    <div class="flex flex-col gap-4 lg:flex-row lg:items-center">
                        <!-- Identity -->
                        <div class="flex min-w-0 flex-1 items-center gap-3">
                            <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-600">
                                {{ getInitials(guru.nama_guru) }}
                            </span>
                            <div class="min-w-0 flex-1">
                                <p class="truncate text-sm font-bold text-slate-900">{{ guru.nama_guru }}</p>
                                <p class="mt-0.5 text-[11px] text-slate-500">
                                    NIP {{ guru.nip || '-' }}
                                    <span v-if="guru.jabatan" class="text-slate-300"> • </span>
                                    <span v-if="guru.jabatan">{{ guru.jabatan }}</span>
                                </p>
                                <div class="mt-2 flex flex-wrap items-center gap-1.5">
                                    <UBadge
                                        :color="guru.is_penandatangan ? 'success' : 'neutral'"
                                        variant="subtle"
                                        size="xs"
                                    >
                                        <Icon
                                            :name="guru.is_penandatangan ? 'lucide:circle-check' : 'lucide:circle'"
                                            class="mr-1 h-3 w-3"
                                        />
                                        {{ guru.is_penandatangan ? "Penandatangan Aktif" : "Bukan Penandatangan" }}
                                    </UBadge>
                                    <UBadge
                                        :color="signatureStatusColor(guru.id_guru)"
                                        variant="subtle"
                                        size="xs"
                                    >
                                        {{ signatureStatusLabel(guru.id_guru) }}
                                    </UBadge>
                                    <UBadge
                                        v-if="verificationMap[guru.id_guru]"
                                        :color="verificationMap[guru.id_guru].isValid ? 'success' : 'error'"
                                        variant="solid"
                                        size="xs"
                                    >
                                        <Icon
                                            :name="verificationMap[guru.id_guru].isValid ? 'lucide:shield-check' : 'lucide:shield-x'"
                                            class="mr-1 h-3 w-3"
                                        />
                                        {{ verificationMap[guru.id_guru].isValid ? "QR Valid" : "QR Tidak Valid" }}
                                    </UBadge>
                                </div>
                            </div>
                        </div>

                        <!-- QR thumbnail -->
                        <div class="flex shrink-0 items-center justify-center">
                            <div class="grid h-20 w-20 place-items-center rounded-xl border border-slate-200 bg-white">
                                <img
                                    v-if="qrPreviewMap[guru.id_guru]"
                                    :src="qrPreviewMap[guru.id_guru]"
                                    :alt="`QR TTD ${guru.nama_guru}`"
                                    class="h-full w-full object-contain p-1.5"
                                />
                                <Icon v-else name="lucide:qr-code" class="h-8 w-8 text-slate-200" />
                            </div>
                        </div>

                        <!-- Actions -->
                        <div class="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
                            <UButton
                                :color="guru.is_penandatangan ? 'neutral' : 'primary'"
                                :variant="guru.is_penandatangan ? 'outline' : 'solid'"
                                size="sm"
                                class="justify-center font-semibold"
                                :icon="guru.is_penandatangan ? 'lucide:user-x' : 'lucide:user-check'"
                                :loading="savingId === guru.id_guru"
                                @click="toggleSigner(guru)"
                            >
                                {{ guru.is_penandatangan ? "Nonaktifkan" : "Aktifkan" }}
                            </UButton>
                            <UButton
                                color="info"
                                variant="soft"
                                size="sm"
                                class="justify-center font-semibold"
                                :icon="editingGuruId === guru.id_guru ? 'lucide:chevron-up' : 'lucide:settings-2'"
                                :loading="loadingSignatureId === guru.id_guru"
                                :disabled="!guru.is_penandatangan && !signatureStateMap[guru.id_guru]?.exists"
                                @click="openSignatureEditor(guru.id_guru)"
                            >
                                {{ editingGuruId === guru.id_guru ? "Tutup" : "Kelola QR" }}
                            </UButton>
                        </div>
                    </div>

                    <!-- Editor panel -->
                    <Transition
                        enter-active-class="transition-all duration-200"
                        enter-from-class="opacity-0 max-h-0"
                        enter-to-class="opacity-100 max-h-[600px]"
                        leave-active-class="transition-all duration-150"
                        leave-from-class="opacity-100 max-h-[600px]"
                        leave-to-class="opacity-0 max-h-0"
                    >
                        <div
                            v-if="editingGuruId === guru.id_guru"
                            class="mt-4 overflow-hidden rounded-xl border border-sky-200 bg-sky-50/40"
                        >
                            <div class="flex flex-col gap-4 p-4 lg:flex-row lg:items-start">
                                <!-- Big QR preview -->
                                <div class="flex flex-col items-center gap-2 lg:items-start">
                                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                        Preview QR Verifikasi
                                    </p>
                                    <div class="grid h-32 w-32 place-items-center rounded-xl border border-slate-200 bg-white">
                                        <img
                                            v-if="qrPreviewMap[guru.id_guru]"
                                            :src="qrPreviewMap[guru.id_guru]"
                                            :alt="`QR TTD ${guru.nama_guru}`"
                                            class="h-full w-full object-contain p-2"
                                        />
                                        <Icon v-else name="lucide:qr-code" class="h-12 w-12 text-slate-300" />
                                    </div>
                                    <p
                                        v-if="signatureStateMap[guru.id_guru]?.timestamp"
                                        class="text-[10px] text-slate-500"
                                    >
                                        Update: {{ formatTimestamp(signatureStateMap[guru.id_guru]?.timestamp) }}
                                    </p>
                                </div>

                                <!-- Info & actions -->
                                <div class="min-w-0 flex-1 space-y-3">
                                    <div>
                                        <p class="text-sm font-bold text-slate-900">QR Verifikasi TTD Digital</p>
                                        <p class="mt-1 text-xs leading-relaxed text-slate-600">
                                            QR akan ter-embed pada setiap surat resmi yang ditandatangani guru ini.
                                            Pemindai QR akan diarahkan ke halaman publik verifikasi keaslian tanda tangan.
                                        </p>
                                    </div>

                                    <div
                                        v-if="signatureStateMap[guru.id_guru]?.signatureData"
                                        class="rounded-lg border border-slate-200 bg-white p-2.5"
                                    >
                                        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Payload</p>
                                        <p class="mt-1 break-all font-mono text-[11px] text-slate-700">
                                            {{ signatureStateMap[guru.id_guru].signatureData }}
                                        </p>
                                    </div>

                                    <div
                                        v-if="verificationMap[guru.id_guru]"
                                        class="rounded-lg p-2.5 text-xs"
                                        :class="verificationMap[guru.id_guru].isValid ? 'border border-emerald-200 bg-emerald-50 text-emerald-800' : 'border border-rose-200 bg-rose-50 text-rose-800'"
                                    >
                                        <p class="font-bold">
                                            <Icon
                                                :name="verificationMap[guru.id_guru].isValid ? 'lucide:check-circle' : 'lucide:x-circle'"
                                                class="mr-1 inline h-3.5 w-3.5"
                                            />
                                            Hasil Verifikasi
                                        </p>
                                        <p class="mt-1">{{ verificationMap[guru.id_guru].message }}</p>
                                    </div>

                                    <div class="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
                                        <UButton
                                            color="primary"
                                            class="justify-center font-semibold"
                                            icon="lucide:save"
                                            :loading="savingSignatureId === guru.id_guru"
                                            @click="saveSignature(guru)"
                                        >
                                            {{ signatureStateMap[guru.id_guru]?.exists ? "Generate Ulang QR" : "Generate QR TTD" }}
                                        </UButton>
                                        <UButton
                                            v-if="signatureStateMap[guru.id_guru]?.exists"
                                            color="error"
                                            variant="soft"
                                            class="justify-center font-semibold"
                                            icon="lucide:trash-2"
                                            :loading="resettingSignatureId === guru.id_guru"
                                            @click="resetSignature(guru)"
                                        >
                                            Reset QR
                                        </UButton>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Transition>
                </div>
            </div>

            <!-- Pagination -->
            <div
                v-if="!loading && pagination.total > 0"
                class="flex flex-col items-start gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
                <TablePagination
                    :page="pagination.page"
                    :limit="pagination.limit"
                    :total="pagination.total"
                    :total-pages="pagination.totalPages"
                    :page-size-options="pageSizeOptions"
                    @update:page="changePage"
                    @update:limit="changeLimit"
                />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import QRCode from "qrcode";
import TablePagination from "~/components/common/TablePagination.vue";
import { useGuruApi, type Guru } from "~/composables/api/use-academic";
import { useSignatureApi } from "~/composables/api/use-signature";
import { useServerTableControls } from "~/composables/use-server-table-controls";
import { useSweetAlert } from "~/composables/use-sweet-alert";
import { normalizeTablePaginationMeta } from "~/utils/table-pagination";

definePageMeta({ layout: "tata-usaha" });

const { getAll, update } = useGuruApi();
const {
    saveGuruMasterSignature,
    getLatestGuruMasterSignature,
    resetGuruMasterSignature,
    verifyGuruMasterSignatureBatch,
} = useSignatureApi();
const { showError, showSuccess, showConfirmation, showInfo } = useSweetAlert();

type StatusFilter = "all" | "penandatangan" | "has_qr" | "no_qr" | "invalid";

// =====================
// State
// =====================
const loading = ref(false);
const savingId = ref<string | null>(null);
const savingSignatureId = ref<string | null>(null);
const resettingSignatureId = ref<string | null>(null);
const loadingSignatureId = ref<string | null>(null);
const editingGuruId = ref<string | null>(null);
const verifyingAll = ref(false);

const guruList = ref<Guru[]>([]);
const filters = ref<{ search: string; status: StatusFilter }>({
    search: "",
    status: "all",
});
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
const pageSizeOptions = tableControls.pageSizeOptions;
const tableSearch = tableControls.search;

const qrPreviewMap = ref<Record<string, string>>({});
const verificationMap = ref<
    Record<
        string,
        {
            isValid: boolean;
            message: string;
            payloadType: string;
            updatedAt?: string;
        }
    >
>({});
const signatureStateMap = ref<
    Record<
        string,
        {
            exists: boolean;
            hasImagePayload: boolean;
            signatureData?: string;
            timestamp?: string;
        }
    >
>({});
const lastVerification = ref<{ total: number; validCount: number; invalidCount: number } | null>(
    null,
);

// =====================
// Computed
// =====================
const statusFilterOptions = computed<Array<{ label: string; value: StatusFilter; count?: number }>>(() => {
    const list = guruList.value;
    return [
        { label: "Semua", value: "all", count: list.length },
        { label: "Penandatangan", value: "penandatangan", count: list.filter((g) => g.is_penandatangan).length },
        { label: "Sudah Ada QR", value: "has_qr", count: list.filter((g) => signatureStateMap.value[g.id_guru]?.exists).length },
        { label: "Belum Ada QR", value: "no_qr", count: list.filter((g) => g.is_penandatangan && !signatureStateMap.value[g.id_guru]?.exists).length },
        { label: "Tidak Valid", value: "invalid", count: list.filter((g) => verificationMap.value[g.id_guru]?.isValid === false).length },
    ];
});

const hasActiveFilters = computed(() => Boolean(tableSearch.value) || filters.value.status !== "all");

const displayedGuruList = computed(() => {
    return guruList.value.filter((guru) => {
        const state = signatureStateMap.value[guru.id_guru];
        const verification = verificationMap.value[guru.id_guru];

        switch (filters.value.status) {
            case "penandatangan":
                return guru.is_penandatangan;
            case "has_qr":
                return Boolean(state?.exists);
            case "no_qr":
                return guru.is_penandatangan && !state?.exists;
            case "invalid":
                return verification?.isValid === false;
            case "all":
            default:
                return true;
        }
    });
});

const statCards = computed(() => {
    const total = pagination.value.total;
    const aktifPada = guruList.value.filter((g) => g.is_penandatangan).length;
    const punyaQr = guruList.value.filter((g) => signatureStateMap.value[g.id_guru]?.exists).length;
    const tidakValid = lastVerification.value?.invalidCount ?? 0;

    return [
        {
            key: "total",
            label: "Total Guru",
            value: total,
            hint: "Seluruh data guru terdaftar",
            icon: "lucide:users",
            iconClass: "bg-blue-50 text-blue-600",
        },
        {
            key: "penandatangan",
            label: "Penandatangan Aktif",
            value: aktifPada,
            hint: "Di halaman ini",
            icon: "lucide:user-check",
            iconClass: "bg-emerald-50 text-emerald-600",
        },
        {
            key: "qr",
            label: "QR Tersimpan",
            value: punyaQr,
            hint: "Di halaman ini",
            icon: "lucide:qr-code",
            iconClass: "bg-sky-50 text-sky-600",
        },
        {
            key: "invalid",
            label: "QR Tidak Valid",
            value: tidakValid,
            hint: lastVerification.value ? "Hasil verifikasi terakhir" : "Klik Verifikasi Massal",
            icon: "lucide:shield-alert",
            iconClass: "bg-rose-50 text-rose-600",
        },
    ];
});

// =====================
// Display helpers
// =====================
function getInitials(name?: string): string {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/).slice(0, 2);
    return parts.map((p) => p.charAt(0).toUpperCase()).join("") || "?";
}

function formatTimestamp(value?: string) {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

function signatureStatusColor(guruId: string) {
    const state = signatureStateMap.value[guruId];
    if (!state?.exists) return "warning";
    return state.hasImagePayload ? "success" : "info";
}

function signatureStatusLabel(guruId: string) {
    const state = signatureStateMap.value[guruId];
    if (!state?.exists) return "QR Belum Ada";
    return "QR Tersimpan";
}

// =====================
// Fetch
// =====================
async function fetchData(override?: { page?: number; limit?: number; search?: string }) {
    loading.value = true;
    try {
        const result = await getAll({
            page: override?.page ?? tableControls.page.value,
            limit: override?.limit ?? tableControls.limit.value,
            search: (override?.search ?? tableControls.debouncedSearch.value)?.trim() || undefined,
        });

        if (!result.success) {
            await showError("Gagal", result.message || "Gagal mengambil data guru.");
            return;
        }

        guruList.value = result.data || [];
        const meta = normalizeTablePaginationMeta(result);
        tableControls.page.value = meta.page;
        tableControls.limit.value = meta.limit;
        tableControls.setTotal(meta.total);
        filters.value.search = tableSearch.value;

        await refreshSignatureStates();
    } catch (error: any) {
        console.error("[TTD Master] fetch error:", error);
        await showError("Gagal", "Terjadi kesalahan saat memuat data guru.");
    } finally {
        loading.value = false;
    }
}

async function refreshSignatureStates() {
    if (!guruList.value.length) {
        signatureStateMap.value = {};
        qrPreviewMap.value = {};
        return;
    }

    const entries = await Promise.all(
        guruList.value.map(async (guru) => {
            try {
                const result = await getLatestGuruMasterSignature(guru.id_guru);
                const latest = result.success ? result.data : null;
                return [
                    guru.id_guru,
                    {
                        exists: Boolean(latest),
                        hasImagePayload: Boolean(latest?.hasImagePayload),
                        signatureData: latest?.signatureData,
                        timestamp: latest?.timestamp,
                    },
                ] as const;
            } catch {
                return [guru.id_guru, { exists: false, hasImagePayload: false }] as const;
            }
        }),
    );

    signatureStateMap.value = entries.reduce(
        (acc, [guruId, state]) => {
            acc[guruId] = state;
            return acc;
        },
        {} as Record<string, { exists: boolean; hasImagePayload: boolean; signatureData?: string; timestamp?: string }>,
    );

    await refreshQrPreviews();
}

async function buildQrPreview(payload?: string) {
    const value = String(payload || "").trim();
    if (!value) return "";
    try {
        return await QRCode.toDataURL(value, {
            errorCorrectionLevel: "M",
            margin: 1,
            width: 220,
        });
    } catch (error) {
        console.error("[TTD Master] QR preview error:", error);
        return "";
    }
}

async function refreshQrPreviews() {
    const previews = await Promise.all(
        guruList.value.map(async (guru) => {
            const payload = signatureStateMap.value[guru.id_guru]?.signatureData;
            return [guru.id_guru, await buildQrPreview(payload)] as const;
        }),
    );

    qrPreviewMap.value = previews.reduce(
        (acc, [guruId, preview]) => {
            if (preview) acc[guruId] = preview;
            return acc;
        },
        {} as Record<string, string>,
    );
}

// =====================
// Verification
// =====================
async function verifyAllSignatures() {
    verifyingAll.value = true;
    try {
        const result = await verifyGuruMasterSignatureBatch();
        if (!result.success || !result.data) {
            await showError("Gagal", result.message || "Gagal menjalankan verifikasi massal.");
            return;
        }

        verificationMap.value = result.data.items.reduce(
            (acc, item) => {
                acc[item.guruId] = {
                    isValid: item.isValid,
                    message: item.message,
                    payloadType: item.payloadType,
                    updatedAt: item.updatedAt,
                };
                return acc;
            },
            {} as Record<string, { isValid: boolean; message: string; payloadType: string; updatedAt?: string }>,
        );

        lastVerification.value = {
            total: result.data.total,
            validCount: result.data.validCount,
            invalidCount: result.data.invalidCount,
        };

        await showInfo(
            "Verifikasi Selesai",
            `Total ${result.data.total} guru diperiksa. Valid: ${result.data.validCount}. Tidak valid: ${result.data.invalidCount}.`,
            { showCancelButton: false },
        );
    } catch (error) {
        console.error("[TTD Master] verify all signatures error:", error);
        await showError("Gagal", "Terjadi kesalahan saat verifikasi massal.");
    } finally {
        verifyingAll.value = false;
    }
}

// =====================
// Editor / signature actions
// =====================
async function openSignatureEditor(guruId: string) {
    if (editingGuruId.value === guruId) {
        editingGuruId.value = null;
        return;
    }

    editingGuruId.value = guruId;
    loadingSignatureId.value = guruId;
    try {
        const result = await getLatestGuruMasterSignature(guruId);
        if (result.success && result.data?.signatureData) {
            signatureStateMap.value[guruId] = {
                exists: true,
                hasImagePayload: Boolean(result.data.hasImagePayload),
                signatureData: result.data.signatureData,
                timestamp: result.data.timestamp,
            };
            qrPreviewMap.value[guruId] = await buildQrPreview(result.data.signatureData);
        }
    } catch (error) {
        console.error("[TTD Master] get latest signature error:", error);
    } finally {
        loadingSignatureId.value = null;
    }
}

async function saveSignature(guru: Guru) {
    const signatureData = `QR_TTD_GURU:${guru.id_guru}`;
    savingSignatureId.value = guru.id_guru;
    try {
        const result = await saveGuruMasterSignature(guru.id_guru, {
            signatureData,
            metadata: { guruName: guru.nama_guru },
        });

        if (!result.success) {
            await showError("Gagal", result.message || "Gagal menyimpan TTD digital guru.");
            return;
        }

        signatureStateMap.value[guru.id_guru] = {
            exists: true,
            hasImagePayload: false,
            signatureData: result.data?.signatureData,
            timestamp: new Date().toISOString(),
        };

        if (result.data?.signatureData) {
            qrPreviewMap.value[guru.id_guru] = await buildQrPreview(result.data.signatureData);
        }

        // Clear stale verification result for this guru since we regenerated QR
        delete verificationMap.value[guru.id_guru];

        await showSuccess("Berhasil", `QR TTD digital untuk ${guru.nama_guru} berhasil disimpan.`);
    } catch (error) {
        console.error("[TTD Master] save signature error:", error);
        await showError("Gagal", "Terjadi kesalahan saat menyimpan TTD digital.");
    } finally {
        savingSignatureId.value = null;
    }
}

async function resetSignature(guru: Guru) {
    const confirm = await showConfirmation(
        "Reset QR TTD?",
        `QR TTD untuk ${guru.nama_guru} akan dihapus dan tidak bisa dipulihkan. Lanjutkan?`,
    );
    if (!confirm.isConfirmed) return;

    resettingSignatureId.value = guru.id_guru;
    try {
        const result = await resetGuruMasterSignature(guru.id_guru);
        if (!result.success) {
            await showError("Gagal", result.message || "Gagal mereset signature guru.");
            return;
        }

        signatureStateMap.value[guru.id_guru] = { exists: false, hasImagePayload: false };
        delete qrPreviewMap.value[guru.id_guru];
        delete verificationMap.value[guru.id_guru];

        await showSuccess("Berhasil", `QR TTD ${guru.nama_guru} berhasil direset.`);
    } catch (error) {
        console.error("[TTD Master] reset signature error:", error);
        await showError("Gagal", "Terjadi kesalahan saat mereset signature guru.");
    } finally {
        resettingSignatureId.value = null;
    }
}

async function toggleSigner(guru: Guru) {
    savingId.value = guru.id_guru;
    try {
        const result = await update(guru.id_guru, { is_penandatangan: !guru.is_penandatangan });
        if (!result.success) {
            await showError("Gagal", result.message || "Gagal mengubah status penandatangan.");
            return;
        }

        await showSuccess(
            "Berhasil",
            !guru.is_penandatangan
                ? `${guru.nama_guru} ditetapkan sebagai penandatangan.`
                : `${guru.nama_guru} dihapus dari penandatangan.`,
        );

        await fetchData();
    } catch (error: any) {
        console.error("[TTD Master] toggle signer error:", error);
        await showError("Gagal", "Terjadi kesalahan saat mengubah status penandatangan.");
    } finally {
        savingId.value = null;
    }
}

// =====================
// Pagination & filters
// =====================
function changePage(page: number) {
    void tableControls.changePage(page);
}

function changeLimit(limit: number | string) {
    void tableControls.changeLimit(Number(limit));
}

function resetFilters() {
    tableSearch.value = "";
    filters.value.search = "";
    filters.value.status = "all";
    tableControls.resetPage();
    void fetchData({
        page: tableControls.page.value,
        limit: tableControls.limit.value,
        search: "",
    });
}

// =====================
// Init
// =====================
onMounted(() => {
    void fetchData();
});

useHead({ title: "Master TTD Digital | Tata Usaha" });
</script>
