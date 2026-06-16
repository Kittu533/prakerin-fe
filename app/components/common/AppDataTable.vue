<script setup lang="ts">
import {
  FlexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  useVueTable,
} from "@tanstack/vue-table";
import { computed, h, ref, watch } from "vue";
import TablePagination from "~/components/common/TablePagination.vue";
import { formatDateTime } from "~/utils/format-date";
import {
  getTablePaginationRange,
  normalizeTableLimit,
} from "~/utils/table-pagination";

type T = any;

const props = withDefaults(
  defineProps<{
    data: T[];
    columns: ColumnDef<T, any>[];
    title?: string;
    description?: string;
    mode?: "client" | "server";
    pageSize?: number;
    page?: number;
    limit?: number;
    total?: number;
    search?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    loading?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyIcon?: string;
    withTime?: boolean;
  }>(),
  {
    mode: "client",
    pageSize: 10,
    page: 1,
    limit: 10,
    total: 0,
    search: "",
    searchable: true,
    searchPlaceholder: "Cari data...",
    loading: false,
    emptyTitle: "Tidak ada data",
    emptyDescription: "Belum ada data yang tersedia",
    emptyIcon: "lucide:inbox",
    withTime: false,
  },
);

const emit = defineEmits<{
  "update:page": [value: number];
  "update:limit": [value: number];
  "update:search": [value: string];
}>();

const isServerMode = computed(() => props.mode === "server");
const sorting = ref<SortingState>([]);
const clientPage = ref(1);
const internalSearch = ref(props.search);
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => props.search,
  (value) => {
    if (value !== internalSearch.value) {
      internalSearch.value = value;
    }
  },
);

watch(internalSearch, (value) => {
  if (!isServerMode.value) {
    clientPage.value = 1;
    return;
  }

  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    emit("update:search", value);
    emit("update:page", 1);
  }, 300);
});

onBeforeUnmount(() => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
});

const effectiveColumns = computed(() => {
  if (!props.withTime) return props.columns;

  const cols = [...props.columns];
  const actionIndex = cols.findIndex((c) => c.id === "aksi" || c.id === "actions");

  const timeCols: ColumnDef<T, any>[] = [
    {
      id: "created_at",
      header: "Dibuat",
      cell: ({ row }) =>
        h("span", { class: "text-xs text-slate-500" }, formatDateTime(row.original.created_at)),
    },
    {
      id: "updated_at",
      header: "Diperbarui",
      cell: ({ row }) =>
        h("span", { class: "text-xs text-slate-500" }, formatDateTime(row.original.updated_at)),
    },
  ];

  if (actionIndex !== -1) {
    cols.splice(actionIndex, 0, ...timeCols);
  } else {
    cols.push(...timeCols);
  }

  return cols;
});

const table = useVueTable({
  get data() {
    return props.data;
  },
  get columns() {
    return effectiveColumns.value;
  },
  getCoreRowModel: getCoreRowModel(),
  getPaginationRowModel: getPaginationRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  getSortedRowModel: getSortedRowModel(),
  state: {
    get pagination() {
      return {
        pageIndex: clientPage.value - 1,
        pageSize: normalizeTableLimit(props.pageSize),
      };
    },
    get sorting() {
      return sorting.value;
    },
    get globalFilter() {
      return isServerMode.value ? "" : internalSearch.value;
    },
  },
  onSortingChange: (updaterOrValue) => {
    sorting.value =
      typeof updaterOrValue === "function"
        ? updaterOrValue(sorting.value)
        : updaterOrValue;
  },
  onPaginationChange: (updaterOrValue) => {
    if (isServerMode.value) return;
    clientPage.value =
      typeof updaterOrValue === "function"
        ? updaterOrValue({
            pageIndex: clientPage.value - 1,
            pageSize: normalizeTableLimit(props.pageSize),
          }).pageIndex + 1
        : updaterOrValue.pageIndex + 1;
  },
});

const clientRows = computed(() => table.getRowModel().rows);
const serverRows = computed(() => table.getSortedRowModel().rows);
const visibleRows = computed(() => (isServerMode.value ? serverRows.value : clientRows.value));

const clientTotalItems = computed(() => table.getFilteredRowModel().rows.length);
const totalItems = computed(() => (isServerMode.value ? props.total : clientTotalItems.value));

const clientTotalPages = computed(() => table.getPageCount());
const totalPages = computed(() =>
  isServerMode.value
    ? Math.max(1, Math.ceil((props.total || 0) / normalizeTableLimit(props.limit)) || 1)
    : clientTotalPages.value,
);

const currentPage = computed(() => (isServerMode.value ? props.page : clientPage.value));
const currentLimit = computed(() =>
  isServerMode.value ? normalizeTableLimit(props.limit) : normalizeTableLimit(props.pageSize),
);

const range = computed(() =>
  getTablePaginationRange(currentPage.value, currentLimit.value, totalItems.value),
);

function toggleSort(columnId: string) {
  const currentSort = sorting.value.find((s) => s.id === columnId);
  if (currentSort) {
    if (currentSort.desc) {
      sorting.value = sorting.value.filter((s) => s.id !== columnId);
    } else {
      sorting.value = sorting.value.map((s) =>
        s.id === columnId ? { ...s, desc: true } : s,
      );
    }
  } else {
    sorting.value = [...sorting.value, { id: columnId, desc: false }];
  }
}

function getSortIndicator(columnId: string) {
  const sort = sorting.value.find((s) => s.id === columnId);
  if (!sort) return null;
  return sort.desc ? "desc" : "asc";
}

function handlePageChange(nextPage: number) {
  if (isServerMode.value) {
    emit("update:page", nextPage);
    return;
  }
  clientPage.value = nextPage;
}

function handleLimitChange(nextLimit: number) {
  if (isServerMode.value) {
    emit("update:limit", nextLimit);
    return;
  }
  table.setPageSize(nextLimit);
  clientPage.value = 1;
}
</script>

<template>
  <section class="space-y-4">
    <div
      v-if="title || $slots['toolbar-right']"
      class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
    >
      <div v-if="title" class="space-y-1">
        <h2 class="text-base font-semibold text-gray-900 sm:text-lg">
          {{ title }}
        </h2>
        <p v-if="description" class="text-xs text-gray-500 sm:text-sm">
          {{ description }}
        </p>
      </div>

      <div class="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
        <UInput
          v-if="searchable"
          v-model="internalSearch"
          size="sm"
          class="w-full sm:w-56 md:w-64"
          icon="i-lucide-search"
          :placeholder="searchPlaceholder"
        />
        <slot name="toolbar-right" />
      </div>
    </div>

    <div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm sm:rounded-xl">
      <div class="relative overflow-x-auto">
        <div v-if="loading" class="space-y-3 p-4">
          <div
            v-for="i in 5"
            :key="i"
            class="h-16 animate-pulse rounded-lg bg-gray-100"
          />
        </div>

        <template v-else>
          <div v-if="visibleRows.length === 0" class="px-4 py-12 text-center sm:py-16">
            <div
              class="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 sm:h-20 sm:w-20"
            >
              <Icon :name="emptyIcon" class="h-8 w-8 text-gray-400 sm:h-10 sm:w-10" />
            </div>
            <h3 class="mb-1 text-base font-semibold text-gray-700 sm:text-lg">
              {{ emptyTitle }}
            </h3>
            <p class="mx-auto max-w-sm text-sm text-gray-500">
              {{ emptyDescription }}
            </p>
          </div>

          <table v-else class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr
                v-for="headerGroup in table.getHeaderGroups()"
                :key="headerGroup.id"
              >
                <th
                  v-for="header in headerGroup.headers"
                  :key="header.id"
                  :colspan="header.colSpan"
                  :class="[
                    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-700',
                    header.column.getCanSort() && 'cursor-pointer select-none hover:bg-gray-100 transition-colors',
                    (header.id === 'aksi' || header.id === 'actions') &&
                      'sticky right-0 z-30 border-l border-gray-200 bg-gray-50 shadow-[-4px_0_12px_rgba(0,0,0,0.08)] sm:static sm:right-auto sm:z-0 sm:border-l-0 sm:shadow-none',
                  ]"
                  @click="header.column.getCanSort() ? toggleSort(header.id) : null"
                >
                  <div class="flex items-center gap-2">
                    <FlexRender
                      v-if="!header.isPlaceholder"
                      :render="header.column.columnDef.header"
                      :props="header.getContext()"
                    />
                    <span v-if="header.column.getCanSort()" class="flex items-center">
                      <Icon
                        v-if="getSortIndicator(header.id) === 'asc'"
                        name="i-lucide-arrow-up"
                        class="h-3 w-3 text-gray-500"
                      />
                      <Icon
                        v-else-if="getSortIndicator(header.id) === 'desc'"
                        name="i-lucide-arrow-down"
                        class="h-3 w-3 text-gray-500"
                      />
                      <Icon
                        v-else
                        name="i-lucide-arrow-up-down"
                        class="h-3 w-3 text-gray-400"
                      />
                    </span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 bg-white">
              <tr
                v-for="row in visibleRows"
                :key="row.id"
                class="transition-colors hover:bg-gray-50/50"
              >
                <td
                  v-for="cell in row.getVisibleCells()"
                  :key="cell.id"
                  :class="[
                    'whitespace-nowrap px-4 py-3 align-middle text-sm text-gray-700',
                    (cell.column.id === 'aksi' || cell.column.id === 'actions') &&
                      'sticky right-0 z-20 border-l border-gray-100 bg-white shadow-[-4px_0_12px_rgba(0,0,0,0.08)] sm:static sm:right-auto sm:z-0 sm:border-l-0 sm:shadow-none',
                  ]"
                >
                  <FlexRender
                    :render="cell.column.columnDef.cell"
                    :props="cell.getContext()"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </template>
      </div>

      <TablePagination
        v-if="!loading && data.length > 0"
        :page="currentPage"
        :limit="currentLimit"
        :total="totalItems"
        :total-pages="totalPages"
        @update:page="handlePageChange"
        @update:limit="handleLimitChange"
      />
    </div>

    <p v-if="!loading && data.length > 0" class="text-xs text-gray-600 sm:text-sm">
      Menampilkan
      <span class="font-semibold text-gray-900">{{ range.start }}</span>
      sampai
      <span class="font-semibold text-gray-900">{{ range.end }}</span>
      dari
      <span class="font-semibold text-gray-900">{{ totalItems }}</span>
      entri
    </p>
  </section>
</template>

<style scoped>
@media (max-width: 639px) {
  :deep(.sticky) {
    position: sticky !important;
    right: 0 !important;
  }

  :deep(thead th.sticky) {
    z-index: 30 !important;
  }

  :deep(tbody td.sticky) {
    z-index: 20 !important;
  }

  :deep(table) {
    border-collapse: separate;
    border-spacing: 0;
  }
}

:deep(th),
:deep(td) {
  transition:
    box-shadow 0.2s ease-in-out,
    background-color 0.2s ease-in-out;
}
</style>
