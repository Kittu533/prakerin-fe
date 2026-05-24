<script setup lang="ts">
import type {
    DisposisiFormMeta,
    DisposisiInstruksi,
    DisposisiPrioritas,
} from "~/composables/api/use-disposisi";

interface SuratMasukSelectOption {
    value: string;
    label: string;
    description?: string;
}

interface ManagementOption {
    id: string;
    name: string;
    role: string;
}

interface DisposisiFormModel {
    surat_masuk_id: string;
    tanggal_disposisi: string;
    penerima_disposisi_ids: string[];
    instruksi: DisposisiInstruksi[];
    instruksi_tambahan: string;
    batas_waktu: string;
    prioritas: DisposisiPrioritas;
}

const props = defineProps<{
    open: boolean;
    isEditing: boolean;
    saving: boolean;
    form: DisposisiFormModel;
    formMeta: DisposisiFormMeta;
    suratMasukSelectOptions: SuratMasukSelectOption[];
    managementList: ManagementOption[];
    selectedRecipientNames: string[];
    formError: string;
}>();

const emit = defineEmits<{
    "update:open": [value: boolean];
    toggleRecipient: [id: string];
    toggleInstruksi: [value: string];
    save: [];
}>();

const title = computed(() => (props.isEditing ? "Edit Disposisi" : "Buat Disposisi Baru"));
const description = computed(() =>
    props.isEditing
        ? "Perbarui penerima, instruksi, dan prioritas disposisi."
        : "Lengkapi form untuk meneruskan surat masuk ke pihak terkait.",
);

// =====================
// Step indicator
// =====================
const completionStatus = computed(() => {
    return {
        suratMasuk: Boolean(props.form.surat_masuk_id),
        tanggal: Boolean(props.form.tanggal_disposisi),
        penerima: props.form.penerima_disposisi_ids.length > 0,
        instruksi: props.form.instruksi.length > 0,
    };
});

const completionCount = computed(() => Object.values(completionStatus.value).filter(Boolean).length);
const completionTotal = 4;
const completionPercent = computed(() => Math.round((completionCount.value / completionTotal) * 100));
const isReadyToSubmit = computed(() => completionCount.value === completionTotal);

// =====================
// Surat preview
// =====================
const selectedSurat = computed(() =>
    props.suratMasukSelectOptions.find((s) => s.value === props.form.surat_masuk_id),
);

// =====================
// Recipient search & grouping
// =====================
const recipientSearch = ref("");

const groupedManagementList = computed(() => {
    const search = recipientSearch.value.trim().toLowerCase();
    const filtered = search
        ? props.managementList.filter(
              (s) =>
                  s.name.toLowerCase().includes(search) || s.role.toLowerCase().includes(search),
          )
        : props.managementList;

    // Group by role
    const groups: Record<string, ManagementOption[]> = {};
    for (const staff of filtered) {
        const key = staff.role || "Lainnya";
        if (!groups[key]) groups[key] = [];
        groups[key].push(staff);
    }

    return Object.entries(groups).map(([role, members]) => ({ role, members }));
});

function isRecipientSelected(id: string) {
    return props.form.penerima_disposisi_ids.includes(id);
}

function selectAll() {
    for (const staff of props.managementList) {
        if (!isRecipientSelected(staff.id)) {
            emit("toggleRecipient", staff.id);
        }
    }
}

function clearAll() {
    for (const id of [...props.form.penerima_disposisi_ids]) {
        emit("toggleRecipient", id);
    }
}

// =====================
// Instruksi presets — common combinations
// =====================
const instruksiPresets = computed(() => [
    {
        key: "untuk_diketahui",
        label: "📌 Hanya untuk diketahui",
        values: ["untuk_diketahui"] as DisposisiInstruksi[],
    },
    {
        key: "tindak_lanjut",
        label: "✅ Tindak lanjut & laporkan hasil",
        values: ["tindak_lanjuti", "laporkan_hasil"] as DisposisiInstruksi[],
    },
    {
        key: "koordinasi",
        label: "🤝 Koordinasikan & tindaklanjuti",
        values: ["koordinasikan", "tindak_lanjuti"] as DisposisiInstruksi[],
    },
]);

function applyInstruksiPreset(values: DisposisiInstruksi[]) {
    // Clear current
    for (const v of [...props.form.instruksi]) {
        emit("toggleInstruksi", v);
    }
    // Apply preset
    for (const v of values) {
        emit("toggleInstruksi", v);
    }
}

function isInstruksiSelected(value: string) {
    return props.form.instruksi.includes(value as DisposisiInstruksi);
}

// =====================
// Quick deadline shortcuts
// =====================
function setDeadline(days: number) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    props.form.batas_waktu = date.toISOString().split("T")[0];
}

const deadlineShortcuts = [
    { label: "Hari ini", days: 0 },
    { label: "+ 3 hari", days: 3 },
    { label: "+ 7 hari", days: 7 },
    { label: "+ 14 hari", days: 14 },
];
</script>

<template>
    <UModal
        :open="open"
        :title="title"
        :description="description"
        :ui="{ content: 'w-[calc(100vw-2rem)] max-w-5xl' }"
        @update:open="emit('update:open', $event)"
    >
        <template #body>
            <div class="w-full p-4 sm:p-6">
                <!-- Progress indicator -->
                <div class="mb-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                    <div class="flex items-center justify-between">
                        <div class="flex-1">
                            <p class="text-xs font-bold text-slate-700">
                                {{ completionCount }} dari {{ completionTotal }} bagian terisi
                            </p>
                            <p class="mt-0.5 text-[11px] text-slate-500">
                                Lengkapi semua bagian untuk menyimpan disposisi.
                            </p>
                        </div>
                        <div class="text-right">
                            <p class="text-2xl font-black text-sky-600">{{ completionPercent }}%</p>
                        </div>
                    </div>
                    <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div
                            class="h-full rounded-full transition-all duration-300"
                            :class="isReadyToSubmit ? 'bg-emerald-500' : 'bg-sky-500'"
                            :style="{ width: `${completionPercent}%` }"
                        ></div>
                    </div>
                    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <div
                            v-for="step in [
                                { key: 'suratMasuk', label: 'Surat Masuk' },
                                { key: 'tanggal', label: 'Tanggal' },
                                { key: 'penerima', label: 'Penerima' },
                                { key: 'instruksi', label: 'Instruksi' },
                            ]"
                            :key="step.key"
                            class="flex items-center gap-1.5 text-[11px]"
                            :class="(completionStatus as any)[step.key] ? 'text-emerald-700' : 'text-slate-400'"
                        >
                            <Icon
                                :name="(completionStatus as any)[step.key] ? 'lucide:check-circle-2' : 'lucide:circle'"
                                class="h-3.5 w-3.5"
                            />
                            <span class="font-semibold">{{ step.label }}</span>
                        </div>
                    </div>
                </div>

                <UAlert
                    v-if="formError"
                    color="error"
                    variant="soft"
                    icon="lucide:circle-alert"
                    :description="formError"
                    class="mb-5"
                />

                <div class="space-y-6">
                    <!-- ============================================================
                         SECTION 1: Surat Masuk
                    ============================================================ -->
                    <section>
                        <div class="mb-3 flex items-center gap-2">
                            <span class="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-[11px] font-bold text-sky-600">1</span>
                            <h3 class="text-sm font-bold text-slate-900">Pilih Surat Masuk</h3>
                        </div>

                        <UFormField label="Surat masuk yang akan didisposisikan" required>
                            <USelectMenu
                                v-model="form.surat_masuk_id"
                                :items="suratMasukSelectOptions"
                                value-key="value"
                                placeholder="Cari nomor atau perihal surat..."
                                size="lg"
                                class="w-full"
                                :disabled="isEditing"
                                :search-input="{ placeholder: 'Cari surat masuk...' }"
                            />
                        </UFormField>

                        <!-- Surat preview -->
                        <Transition
                            enter-active-class="transition-all duration-200"
                            enter-from-class="opacity-0 max-h-0"
                            enter-to-class="opacity-100 max-h-40"
                        >
                            <div
                                v-if="selectedSurat"
                                class="mt-3 overflow-hidden rounded-xl border border-sky-200 bg-sky-50/40 p-3"
                            >
                                <div class="flex items-start gap-3">
                                    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                                        <Icon name="lucide:mail-check" class="h-4 w-4" />
                                    </span>
                                    <div class="min-w-0 flex-1">
                                        <p class="truncate text-sm font-bold text-sky-900">{{ selectedSurat.label }}</p>
                                        <p v-if="selectedSurat.description" class="mt-0.5 line-clamp-2 text-xs text-sky-700">
                                            {{ selectedSurat.description }}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </Transition>
                    </section>

                    <!-- ============================================================
                         SECTION 2: Tanggal & Prioritas
                    ============================================================ -->
                    <section>
                        <div class="mb-3 flex items-center gap-2">
                            <span class="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-[11px] font-bold text-sky-600">2</span>
                            <h3 class="text-sm font-bold text-slate-900">Tanggal & Prioritas</h3>
                        </div>

                        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <UFormField label="Tanggal disposisi" required>
                                <UInput
                                    v-model="form.tanggal_disposisi"
                                    type="date"
                                    size="lg"
                                    class="w-full"
                                />
                            </UFormField>

                            <UFormField label="Batas waktu">
                                <UInput
                                    v-model="form.batas_waktu"
                                    type="date"
                                    size="lg"
                                    class="w-full"
                                />
                                <template #help>
                                    <div class="mt-1 flex flex-wrap gap-1">
                                        <button
                                            v-for="shortcut in deadlineShortcuts"
                                            :key="shortcut.label"
                                            type="button"
                                            class="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                                            @click="setDeadline(shortcut.days)"
                                        >
                                            {{ shortcut.label }}
                                        </button>
                                    </div>
                                </template>
                            </UFormField>

                            <UFormField label="Prioritas">
                                <USelectMenu
                                    v-model="form.prioritas"
                                    :items="formMeta.prioritas_options"
                                    value-key="value"
                                    size="lg"
                                    placeholder="Pilih prioritas"
                                    class="w-full"
                                />
                            </UFormField>
                        </div>
                    </section>

                    <!-- ============================================================
                         SECTION 3: Penerima
                    ============================================================ -->
                    <section>
                        <div class="mb-3 flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-[11px] font-bold text-sky-600">3</span>
                                <h3 class="text-sm font-bold text-slate-900">
                                    Penerima Disposisi
                                    <span class="ml-1 text-xs font-medium text-slate-500">
                                        ({{ form.penerima_disposisi_ids.length }} terpilih)
                                    </span>
                                </h3>
                            </div>
                            <div class="flex items-center gap-1">
                                <UButton
                                    v-if="form.penerima_disposisi_ids.length > 0"
                                    variant="ghost"
                                    color="neutral"
                                    size="xs"
                                    @click="clearAll"
                                >
                                    Hapus Semua
                                </UButton>
                                <UButton
                                    variant="ghost"
                                    color="primary"
                                    size="xs"
                                    @click="selectAll"
                                >
                                    Pilih Semua
                                </UButton>
                            </div>
                        </div>

                        <!-- Selected recipients chips -->
                        <div
                            v-if="selectedRecipientNames.length > 0"
                            class="mb-3 flex flex-wrap gap-1.5 rounded-xl border border-sky-200 bg-sky-50/40 p-3"
                        >
                            <UBadge
                                v-for="penerima in selectedRecipientNames"
                                :key="penerima"
                                color="primary"
                                variant="subtle"
                                size="sm"
                            >
                                {{ penerima }}
                            </UBadge>
                        </div>

                        <!-- Search input -->
                        <UInput
                            v-model="recipientSearch"
                            placeholder="Cari nama atau jabatan..."
                            icon="lucide:search"
                            size="md"
                            class="mb-3 w-full"
                        />

                        <!-- Grouped recipient list -->
                        <div class="max-h-[320px] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
                            <div v-if="!groupedManagementList.length" class="py-6 text-center">
                                <p class="text-xs text-slate-500">
                                    {{ managementList.length === 0 ? "Data manajemen belum tersedia." : "Tidak ada hasil pencarian." }}
                                </p>
                            </div>

                            <div v-for="group in groupedManagementList" :key="group.role" class="space-y-1.5">
                                <div class="flex items-center gap-2 px-1">
                                    <p class="text-[10px] font-black uppercase tracking-wider text-slate-500">
                                        {{ group.role }}
                                    </p>
                                    <span class="text-[10px] text-slate-400">({{ group.members.length }})</span>
                                </div>
                                <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                    <button
                                        v-for="staff in group.members"
                                        :key="staff.id"
                                        type="button"
                                        class="flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all"
                                        :class="
                                            isRecipientSelected(staff.id)
                                                ? 'border-sky-300 bg-sky-50 ring-1 ring-sky-200'
                                                : 'border-slate-100 bg-white hover:border-slate-300 hover:bg-slate-50'
                                        "
                                        @click="emit('toggleRecipient', staff.id)"
                                    >
                                        <span
                                            class="flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors"
                                            :class="
                                                isRecipientSelected(staff.id)
                                                    ? 'border-sky-500 bg-sky-500'
                                                    : 'border-slate-300 bg-white'
                                            "
                                        >
                                            <Icon
                                                v-if="isRecipientSelected(staff.id)"
                                                name="lucide:check"
                                                class="h-3.5 w-3.5 text-white"
                                            />
                                        </span>
                                        <div class="min-w-0 flex-1">
                                            <p class="truncate text-sm font-semibold text-slate-900">{{ staff.name }}</p>
                                            <p class="truncate text-[11px] text-slate-500">{{ staff.role }}</p>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>

                    <!-- ============================================================
                         SECTION 4: Instruksi
                    ============================================================ -->
                    <section>
                        <div class="mb-3 flex items-center gap-2">
                            <span class="flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-[11px] font-bold text-sky-600">4</span>
                            <h3 class="text-sm font-bold text-slate-900">
                                Instruksi
                                <span class="ml-1 text-xs font-medium text-slate-500">
                                    ({{ form.instruksi.length }} terpilih)
                                </span>
                            </h3>
                        </div>

                        <!-- Quick presets -->
                        <div class="mb-3">
                            <p class="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Preset Cepat</p>
                            <div class="flex flex-wrap gap-2">
                                <button
                                    v-for="preset in instruksiPresets"
                                    :key="preset.key"
                                    type="button"
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700"
                                    @click="applyInstruksiPreset(preset.values)"
                                >
                                    {{ preset.label }}
                                </button>
                            </div>
                        </div>

                        <!-- Manual selection -->
                        <p class="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">Atau pilih manual</p>
                        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <button
                                v-for="option in formMeta.instruksi_options"
                                :key="option.value"
                                type="button"
                                class="flex items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm transition-all"
                                :class="
                                    isInstruksiSelected(option.value)
                                        ? 'border-sky-300 bg-sky-50 text-sky-900 ring-1 ring-sky-200'
                                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                "
                                @click="emit('toggleInstruksi', option.value)"
                            >
                                <span class="font-medium">{{ option.label }}</span>
                                <Icon
                                    :name="isInstruksiSelected(option.value) ? 'lucide:check-circle-2' : 'lucide:circle'"
                                    class="h-4 w-4 shrink-0"
                                    :class="isInstruksiSelected(option.value) ? 'text-sky-600' : 'text-slate-300'"
                                />
                            </button>
                        </div>

                        <UFormField label="Catatan tambahan (opsional)" class="mt-4">
                            <UTextarea
                                v-model="form.instruksi_tambahan"
                                :rows="3"
                                placeholder="Tambahkan instruksi atau konteks khusus untuk penerima disposisi..."
                                class="w-full"
                            />
                        </UFormField>
                    </section>
                </div>
            </div>
        </template>

        <template #footer>
            <div class="flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p
                    class="text-xs"
                    :class="isReadyToSubmit ? 'font-semibold text-emerald-700' : 'text-slate-500'"
                >
                    <Icon
                        :name="isReadyToSubmit ? 'lucide:check-circle-2' : 'lucide:info'"
                        class="mr-1 inline h-3.5 w-3.5 align-text-top"
                    />
                    {{ isReadyToSubmit ? "Siap disimpan" : `${completionTotal - completionCount} bagian belum lengkap` }}
                </p>
                <div class="flex items-center gap-2">
                    <UButton variant="outline" color="neutral" @click="emit('update:open', false)">
                        Batal
                    </UButton>
                    <UButton
                        color="primary"
                        size="lg"
                        class="font-semibold"
                        :loading="saving"
                        :disabled="!isReadyToSubmit"
                        icon="lucide:save"
                        @click="emit('save')"
                    >
                        {{ isEditing ? "Simpan Perubahan" : "Simpan Disposisi" }}
                    </UButton>
                </div>
            </div>
        </template>
    </UModal>
</template>
