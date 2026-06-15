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
                            <Icon name="lucide:file-signature" class="h-5 w-5" />
                        </span>
                        <h2 class="text-xl font-bold text-slate-900">Manajemen Disposisi</h2>
                    </div>
                    <p class="text-sm leading-relaxed text-slate-500">
                        Teruskan surat masuk ke pihak terkait dengan instruksi tindak lanjut yang jelas.
                    </p>
                </div>
                <UButton
                    color="primary"
                    size="lg"
                    icon="lucide:plus"
                    class="justify-center font-semibold"
                    @click="openCreateModal"
                >
                    Buat Disposisi
                </UButton>
            </div>
        </div>

        <!-- ============================================================
             STAT CARDS
        ============================================================ -->
        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <NuxtLink
                v-for="card in statCards"
                :key="card.key"
                class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                :class="filters.status === card.filterStatus ? 'ring-2 ring-sky-300' : ''"
                to="#"
                @click.prevent="setStatusFilter(card.filterStatus)"
            >
                <div class="flex items-start justify-between">
                    <div>
                        <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">{{ card.label }}</p>
                        <p class="mt-2 text-2xl font-black text-slate-900">{{ card.value }}</p>
                        <p class="mt-1 text-[11px] text-slate-400">{{ card.hint }}</p>
                    </div>
                    <span class="flex h-10 w-10 items-center justify-center rounded-xl" :class="card.iconClass">
                        <Icon :name="card.icon" class="h-5 w-5" />
                    </span>
                </div>
            </NuxtLink>
        </div>

        <!-- Banner: deadline alert -->
        <div
            v-if="!loading && statusSummary.deadline > 0 && filters.status !== 'proses'"
            class="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
            <Icon name="lucide:alert-triangle" class="mt-0.5 h-4 w-4 shrink-0" />
            <div class="flex-1">
                <p class="font-semibold">
                    {{ statusSummary.deadline }} disposisi memiliki batas waktu mendesak
                </p>
                <p class="mt-0.5 text-xs text-rose-700">
                    Klik card "Deadline" di atas untuk filter cepat dan tindaklanjuti.
                </p>
            </div>
        </div>

        <!-- ============================================================
             FILTERS
        ============================================================ -->
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div class="space-y-1.5 lg:col-span-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Cari Disposisi</label>
                    <UInput
                        v-model="filters.search"
                        placeholder="Nomor surat, asal, atau perihal..."
                        icon="lucide:search"
                        size="lg"
                        class="w-full"
                    />
                </div>

                <div class="space-y-1.5 lg:col-span-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Status</label>
                    <div class="flex flex-wrap gap-2">
                        <UButton
                            v-for="option in statusFilterOptions"
                            :key="option.value"
                            :color="filters.status === option.value ? 'primary' : 'neutral'"
                            :variant="filters.status === option.value ? 'solid' : 'outline'"
                            size="sm"
                            class="font-semibold"
                            @click="filters.status = option.value; applyFilters()"
                        >
                            {{ option.label }}
                        </UButton>
                    </div>
                </div>

                <div class="space-y-1.5 lg:col-span-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-slate-600">Prioritas</label>
                    <div class="flex flex-wrap gap-2">
                        <UButton
                            v-for="option in prioritasFilterOptions"
                            :key="option.value"
                            :color="filters.prioritas === option.value ? 'warning' : 'neutral'"
                            :variant="filters.prioritas === option.value ? 'solid' : 'outline'"
                            size="sm"
                            class="font-semibold"
                            @click="filters.prioritas = option.value; applyFilters()"
                        >
                            {{ option.label }}
                        </UButton>
                    </div>
                </div>
            </div>

            <div v-if="hasActiveFilters" class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <p class="text-xs text-slate-500">{{ activeFilterLabel }}</p>
                <UButton variant="ghost" color="neutral" size="sm" icon="lucide:x" @click="resetFilters">
                    Reset Filter
                </UButton>
            </div>
        </div>

        <!-- ============================================================
             TABLE
        ============================================================ -->
        <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h3 class="text-sm font-bold text-slate-900">
                    Daftar Disposisi
                    <span v-if="!loading" class="ml-1 text-slate-400">({{ pagination.total }})</span>
                </h3>
                <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500">Per halaman</span>
                    <USelect
                        v-model="pagination.limit"
                        :items="pageSizeOptions"
                        size="xs"
                        class="w-20"
                        @update:model-value="applyFilters"
                    />
                </div>
            </div>

            <div v-if="loading" class="space-y-2 p-4">
                <USkeleton v-for="i in 5" :key="i" class="h-20 rounded-xl" />
            </div>

            <div v-else-if="!disposisiList.length" class="flex flex-col items-center py-16 text-center">
                <span class="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300">
                    <Icon name="lucide:file-question" class="h-8 w-8" />
                </span>
                <p class="mt-4 text-sm font-bold text-slate-700">Belum ada data disposisi</p>
                <p class="mt-1 max-w-md text-xs text-slate-500">
                    {{ hasActiveFilters ? "Coba ubah atau reset filter." : "Buat disposisi baru untuk meneruskan surat masuk ke pihak terkait." }}
                </p>
                <UButton
                    v-if="!hasActiveFilters"
                    color="primary"
                    size="sm"
                    icon="lucide:plus"
                    class="mt-4"
                    @click="openCreateModal"
                >
                    Buat Disposisi
                </UButton>
            </div>

            <div v-else class="overflow-x-auto">
                <table class="w-full min-w-[900px] border-collapse text-left">
                    <thead>
                        <tr class="border-b border-slate-100 bg-slate-50/60 text-[10px] font-black uppercase tracking-wider text-slate-700">
                            <th class="w-10 px-4 py-3"></th>
                            <th class="px-4 py-3">Surat & Tanggal</th>
                            <th class="px-4 py-3">Penerima & Instruksi</th>
                            <th class="w-44 px-4 py-3">Tenggat & Prioritas</th>
                            <th class="w-32 px-4 py-3 text-center">Status</th>
                            <th class="w-28 px-4 py-3 text-center">Aksi</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <template v-for="item in disposisiList" :key="item.id">
                            <tr
                                class="cursor-pointer align-top transition-colors hover:bg-slate-50/60"
                                :class="[
                                    isRowExpanded(item.id) ? 'bg-sky-50/40' : '',
                                    isOverdue(item.batas_waktu, item.status) ? 'bg-rose-50/40' : '',
                                ]"
                                @click="toggleRow(item.id)"
                            >
                                <td class="px-4 py-4 text-center">
                                    <span
                                        class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors"
                                        :class="isRowExpanded(item.id) ? 'bg-sky-100 text-sky-600' : 'hover:bg-slate-100'"
                                    >
                                        <Icon
                                            :name="isRowExpanded(item.id) ? 'lucide:chevron-up' : 'lucide:chevron-down'"
                                            class="h-4 w-4"
                                        />
                                    </span>
                                </td>

                                <td class="px-4 py-4">
                                    <div class="space-y-0.5">
                                        <p class="text-sm font-bold text-slate-900 line-clamp-1" :title="item.surat_masuk?.nomor_surat">
                                            {{ item.surat_masuk?.nomor_surat || '-' }}
                                        </p>
                                        <p class="text-xs text-sky-600 line-clamp-1">{{ item.surat_masuk?.asal_surat || '-' }}</p>
                                        <p class="flex items-center gap-1 text-[11px] text-slate-400">
                                            <Icon name="lucide:calendar" class="h-3 w-3" />
                                            {{ formatDate(item.tanggal_disposisi) }}
                                        </p>
                                    </div>
                                </td>

                                <td class="px-4 py-4">
                                    <div class="space-y-1.5">
                                        <div class="flex flex-wrap gap-1">
                                            <UBadge
                                                v-for="penerima in (item.penerima_disposisi || []).slice(0, 3)"
                                                :key="penerima"
                                                color="neutral"
                                                variant="subtle"
                                                size="xs"
                                            >
                                                {{ penerima }}
                                            </UBadge>
                                            <UBadge
                                                v-if="(item.penerima_disposisi || []).length > 3"
                                                color="neutral"
                                                variant="soft"
                                                size="xs"
                                            >
                                                +{{ (item.penerima_disposisi || []).length - 3 }}
                                            </UBadge>
                                        </div>
                                        <div class="flex flex-wrap gap-1">
                                            <UBadge
                                                v-for="instruksi in (item.instruksi_labels || []).slice(0, 2)"
                                                :key="instruksi"
                                                color="info"
                                                variant="subtle"
                                                size="xs"
                                            >
                                                {{ instruksi }}
                                            </UBadge>
                                            <UBadge
                                                v-if="(item.instruksi_labels || []).length > 2"
                                                color="info"
                                                variant="soft"
                                                size="xs"
                                            >
                                                +{{ (item.instruksi_labels || []).length - 2 }}
                                            </UBadge>
                                        </div>
                                    </div>
                                </td>

                                <td class="px-4 py-4">
                                    <div class="space-y-1">
                                        <p class="text-xs font-medium text-slate-700">
                                            {{ item.batas_waktu ? formatDate(item.batas_waktu) : 'Tanpa batas' }}
                                        </p>
                                        <div class="flex flex-wrap items-center gap-1">
                                            <UBadge
                                                :color="getPrioritasColor(item.prioritas)"
                                                variant="subtle"
                                                size="xs"
                                            >
                                                {{ item.prioritas_label }}
                                            </UBadge>
                                            <UBadge
                                                v-if="item.batas_waktu"
                                                :color="getDeadlineBadgeColor(item.batas_waktu, item.status)"
                                                variant="solid"
                                                size="xs"
                                            >
                                                {{ getDeadlineLabel(item.batas_waktu, item.status) }}
                                            </UBadge>
                                        </div>
                                    </div>
                                </td>

                                <td class="px-4 py-4 text-center">
                                    <UBadge
                                        :color="getStatusColor(item.status)"
                                        :variant="item.status === 'selesai' ? 'subtle' : 'solid'"
                                        size="sm"
                                    >
                                        {{ item.status_label }}
                                    </UBadge>
                                </td>

                                <td class="px-4 py-4">
                                    <div class="flex items-center justify-center gap-0.5">
                                        <UTooltip text="Detail">
                                            <UButton
                                                variant="ghost"
                                                color="neutral"
                                                size="xs"
                                                icon="lucide:eye"
                                                @click.stop="viewDetail(item)"
                                            />
                                        </UTooltip>
                                        <UTooltip text="Edit">
                                            <UButton
                                                variant="ghost"
                                                color="neutral"
                                                size="xs"
                                                icon="lucide:pencil"
                                                @click.stop="editDisposisi(item)"
                                            />
                                        </UTooltip>
                                        <UTooltip v-if="item.status !== 'selesai'" text="Tandai Selesai">
                                            <UButton
                                                variant="ghost"
                                                color="success"
                                                size="xs"
                                                icon="lucide:check-circle"
                                                @click.stop="setStatus(item, 'selesai')"
                                            />
                                        </UTooltip>
                                        <UTooltip text="Hapus">
                                            <UButton
                                                variant="ghost"
                                                color="error"
                                                size="xs"
                                                icon="lucide:trash-2"
                                                @click.stop="confirmDelete(item)"
                                            />
                                        </UTooltip>
                                    </div>
                                </td>
                            </tr>

                            <!-- Expanded Detail Content -->
                            <tr v-if="isRowExpanded(item.id)" class="bg-sky-50/30">
                                <td colspan="6" class="px-4 pb-4 pt-2">
                                    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                        <div class="grid lg:grid-cols-12">
                                            <!-- Left: Letter info -->
                                            <div class="space-y-4 border-b border-slate-100 bg-slate-50/40 p-5 lg:col-span-5 lg:border-b-0 lg:border-r">
                                                <div>
                                                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">Surat Masuk</p>
                                                    <h4 class="mt-2 text-base font-bold leading-snug text-slate-900">
                                                        {{ item.surat_masuk?.perihal || 'Tidak ada perihal' }}
                                                    </h4>
                                                </div>
                                                <div class="space-y-2 border-t border-slate-200/60 pt-3 text-xs">
                                                    <div class="flex items-center justify-between gap-2">
                                                        <span class="text-slate-500">Nomor Surat</span>
                                                        <span class="font-semibold text-slate-900">{{ item.surat_masuk?.nomor_surat || '-' }}</span>
                                                    </div>
                                                    <div class="flex items-center justify-between gap-2">
                                                        <span class="text-slate-500">Asal Surat</span>
                                                        <span class="font-semibold text-sky-700">{{ item.surat_masuk?.asal_surat || '-' }}</span>
                                                    </div>
                                                    <div class="flex items-center justify-between gap-2">
                                                        <span class="text-slate-500">Tanggal Surat</span>
                                                        <span class="font-semibold text-slate-700">{{ formatDate(item.surat_masuk?.tanggal_surat) }}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- Right: Disposition details -->
                                            <div class="space-y-4 p-5 lg:col-span-7">
                                                <div class="grid gap-4 sm:grid-cols-2">
                                                    <div>
                                                        <p class="text-[10px] font-black uppercase tracking-widest text-sky-600">Instruksi ({{ (item.instruksi_labels || []).length }})</p>
                                                        <ul class="mt-2 space-y-1.5">
                                                            <li
                                                                v-for="label in item.instruksi_labels"
                                                                :key="label"
                                                                class="flex items-center gap-2 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-900"
                                                            >
                                                                <Icon name="lucide:check-square" class="h-3.5 w-3.5 text-sky-600" />
                                                                {{ label }}
                                                            </li>
                                                        </ul>
                                                    </div>
                                                    <div>
                                                        <p class="text-[10px] font-black uppercase tracking-widest text-slate-500">Penerima ({{ (item.penerima_disposisi || []).length }})</p>
                                                        <ul class="mt-2 space-y-1.5">
                                                            <li
                                                                v-for="penerima in item.penerima_disposisi"
                                                                :key="penerima"
                                                                class="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800"
                                                            >
                                                                <Icon name="lucide:user" class="h-3.5 w-3.5 text-slate-400" />
                                                                {{ penerima }}
                                                            </li>
                                                        </ul>
                                                    </div>
                                                </div>

                                                <div class="border-t border-slate-100 pt-3">
                                                    <p class="text-[10px] font-black uppercase tracking-widest text-slate-500">Catatan</p>
                                                    <p class="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                                                        {{ item.catatan || 'Tidak ada catatan tambahan.' }}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            <div
                v-if="!loading && disposisiList.length"
                class="flex flex-col items-start gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
                <p class="text-xs text-slate-500">
                    Menampilkan
                    <strong>{{ pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1 }}</strong>
                    sampai
                    <strong>{{ Math.min(pagination.page * pagination.limit, pagination.total) }}</strong>
                    dari
                    <strong>{{ pagination.total }}</strong>
                    disposisi
                </p>
                <UPagination
                    v-model:page="pagination.page"
                    :items-per-page="pagination.limit"
                    :total="pagination.total"
                    :sibling-count="1"
                    show-edges
                    @update:page="changePage"
                />
            </div>
        </div>

        <!-- Modals -->
        <DisposisiFormModal
            v-model:open="showCreateModal"
            :is-editing="isEditing"
            :saving="saving"
            :form="form"
            :form-meta="formMeta"
            :surat-masuk-select-options="suratMasukSelectOptions"
            :management-list="managementList"
            :selected-recipient-names="selectedRecipientNames"
            :form-error="formError"
            @toggle-recipient="toggleRecipient"
            @toggle-instruksi="toggleInstruksi"
            @save="saveDisposisi"
        />

        <DisposisiDetailModal
            v-model:open="showDetailModal"
            :disposisi="selectedDisposisi"
            :format-date="formatDate"
            :get-status-color="getStatusColor"
            :get-prioritas-color="getPrioritasColor"
            @set-status="setStatus"
        />
    </div>
</template>

<script setup lang="ts">
import { useDisposisiPage } from "~/composables/tata-usaha/use-disposisi-page";
import DisposisiDetailModal from "~/components/tata-usaha/disposisi/DisposisiDetailModal.vue";
import DisposisiFormModal from "~/components/tata-usaha/disposisi/DisposisiFormModal.vue";

definePageMeta({ layout: "tata-usaha" });

const SEARCH_DEBOUNCE_MS = 400;

const {
    loading,
    saving,
    showCreateModal,
    showDetailModal,
    isEditing,
    selectedDisposisi,
    managementList,
    disposisiList,
    pagination,
    filters,
    form,
    formError,
    formMeta,
    statusFilterOptions,
    prioritasFilterOptions,
    suratMasukSelectOptions,
    selectedRecipientNames,
    statusSummary,
    formatDate,
    getStatusColor,
    getPrioritasColor,
    openCreateModal,
    toggleRecipient,
    toggleInstruksi,
    applyFilters,
    resetFilters,
    viewDetail,
    editDisposisi,
    saveDisposisi,
    setStatus,
    confirmDelete,
    changePage,
} = useDisposisiPage();

// =====================
// Stat cards
// =====================
const statCards = computed(() => [
    {
        key: "total",
        label: "Total Disposisi",
        value: statusSummary.value.total,
        hint: "Seluruh data",
        icon: "lucide:files",
        iconClass: "bg-blue-50 text-blue-600",
        filterStatus: "",
    },
    {
        key: "aktif",
        label: "Sedang Diproses",
        value: statusSummary.value.aktif,
        hint: "Menunggu tindak lanjut",
        icon: "lucide:loader",
        iconClass: "bg-amber-50 text-amber-600",
        filterStatus: "sedang_diproses",
    },
    {
        key: "deadline",
        label: "Mendekati Deadline",
        value: statusSummary.value.deadline,
        hint: "≤ 3 hari ke depan",
        icon: "lucide:alarm-clock",
        iconClass: "bg-rose-50 text-rose-600",
        filterStatus: "sedang_diproses",
    },
    {
        key: "selesai",
        label: "Selesai",
        value: statusSummary.value.selesai,
        hint: "Tindak lanjut tuntas",
        icon: "lucide:circle-check",
        iconClass: "bg-emerald-50 text-emerald-600",
        filterStatus: "selesai",
    },
]);

// =====================
// Filter helpers
// =====================
const pageSizeOptions = [
    { label: "10", value: 10 },
    { label: "25", value: 25 },
    { label: "50", value: 50 },
    { label: "100", value: 100 },
];

const hasActiveFilters = computed(() => {
    return Boolean(filters.value.search) || filters.value.status !== "" || filters.value.prioritas !== "";
});

const activeFilterLabel = computed(() => {
    const parts: string[] = [];
    if (filters.value.search) parts.push(`Kata kunci: "${filters.value.search}"`);
    if (filters.value.status) {
        const s = statusFilterOptions.value.find((o) => o.value === filters.value.status);
        if (s) parts.push(`Status: ${s.label}`);
    }
    if (filters.value.prioritas) {
        const p = prioritasFilterOptions.value.find((o) => o.value === filters.value.prioritas);
        if (p) parts.push(`Prioritas: ${p.label}`);
    }
    return parts.length ? parts.join(" • ") : "Tidak ada filter aktif";
});

function setStatusFilter(status: string) {
    filters.value.status = status;
    applyFilters();
}

// Debounced search
let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(
    () => filters.value.search,
    () => {
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(() => applyFilters(), SEARCH_DEBOUNCE_MS);
    },
);

// =====================
// Deadline helpers
// =====================
function getRemainingDays(endDate?: string | Date | null): number | null {
    if (!endDate) return null;
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    const now = new Date();
    return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getDeadlineLabel(batas?: string | Date, status?: string): string {
    if (!batas || status === "selesai" || status === "dibatalkan") return "";
    const days = getRemainingDays(batas);
    if (days === null) return "";
    if (days < 0) return `Lewat ${Math.abs(days)} hari`;
    if (days === 0) return "Hari ini";
    if (days === 1) return "Besok";
    if (days <= 7) return `${days} hari lagi`;
    return "";
}

function getDeadlineBadgeColor(batas?: string | Date, status?: string): "error" | "warning" | "neutral" {
    if (!batas || status === "selesai") return "neutral";
    const days = getRemainingDays(batas);
    if (days === null) return "neutral";
    if (days <= 1) return "error";
    if (days <= 3) return "warning";
    return "neutral";
}

function isOverdue(batas?: string | Date, status?: string): boolean {
    if (!batas || status === "selesai" || status === "dibatalkan") return false;
    const days = getRemainingDays(batas);
    return days !== null && days < 0;
}

// =====================
// Row expand
// =====================
const expandedRows = ref<Set<string>>(new Set());

function toggleRow(id: string) {
    if (expandedRows.value.has(id)) {
        expandedRows.value.delete(id);
    } else {
        expandedRows.value.add(id);
    }
}

function isRowExpanded(id: string): boolean {
    return expandedRows.value.has(id);
}

useHead({ title: "Disposisi | Tata Usaha" });
</script>
