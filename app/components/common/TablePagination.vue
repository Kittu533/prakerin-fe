<script setup lang="ts">
import {
  TABLE_PAGE_SIZE_OPTIONS,
  getTablePaginationRange,
  normalizeTableLimit,
} from "~/utils/table-pagination";

const props = withDefaults(
  defineProps<{
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
    pageSizeOptions?: readonly number[];
  }>(),
  {
    totalPages: undefined,
    pageSizeOptions: () => TABLE_PAGE_SIZE_OPTIONS,
  },
);

const emit = defineEmits<{
  "update:page": [value: number];
  "update:limit": [value: number];
}>();

const resolvedTotalPages = computed(() =>
  props.totalPages
    ? Math.max(1, props.totalPages)
    : Math.max(1, Math.ceil(props.total / normalizeTableLimit(props.limit)) || 1),
);

const range = computed(() =>
  getTablePaginationRange(props.page, props.limit, props.total),
);

const selectedLimit = computed({
  get: () => props.limit,
  set: (value: number | string) => {
    emit("update:limit", normalizeTableLimit(Number(value)));
  },
});

function updatePage(nextPage: number) {
  const clampedPage = Math.min(Math.max(1, nextPage), resolvedTotalPages.value);
  if (clampedPage === props.page) return;
  emit("update:page", clampedPage);
}
</script>

<template>
  <div
    class="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/30 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
  >
    <p class="text-xs font-medium text-slate-500 sm:text-sm">
      Menampilkan
      <span class="font-semibold text-slate-900">{{ range.start }}</span>
      sampai
      <span class="font-semibold text-slate-900">{{ range.end }}</span>
      dari
      <span class="font-semibold text-slate-900">{{ total }}</span>
      data
    </p>

    <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div class="flex items-center gap-2">
        <span class="text-xs font-medium text-slate-500 sm:text-sm">Tampilkan</span>
        <USelect
          v-model="selectedLimit"
          :items="pageSizeOptions"
          size="sm"
          class="w-24"
        />
      </div>

      <div class="flex items-center gap-2">
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-chevrons-left"
          :disabled="page <= 1"
          @click="updatePage(1)"
        />
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-chevron-left"
          :disabled="page <= 1"
          @click="updatePage(page - 1)"
        />
        <span class="min-w-24 text-center text-xs font-medium text-slate-600 sm:text-sm">
          Hal {{ page }} dari {{ resolvedTotalPages }}
        </span>
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-chevron-right"
          :disabled="page >= resolvedTotalPages"
          @click="updatePage(page + 1)"
        />
        <UButton
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-chevrons-right"
          :disabled="page >= resolvedTotalPages"
          @click="updatePage(resolvedTotalPages)"
        />
      </div>
    </div>
  </div>
</template>
