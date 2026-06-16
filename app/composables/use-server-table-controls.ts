import {
  TABLE_PAGE_SIZE_OPTIONS,
  getTablePaginationRange,
  normalizeTableLimit,
  type TablePageSize,
} from "~/utils/table-pagination";

interface ServerTableControlOptions {
  initialPage?: number;
  initialLimit?: number;
  initialSearch?: string;
  initialTotal?: number;
  debounceMs?: number;
  onChange?: (state: {
    page: number;
    limit: TablePageSize;
    search: string;
  }) => void | Promise<void>;
}

export function useServerTableControls(options: ServerTableControlOptions = {}) {
  const page = ref(Math.max(1, options.initialPage ?? 1));
  const limit = ref<TablePageSize>(normalizeTableLimit(options.initialLimit ?? 10));
  const search = ref(options.initialSearch ?? "");
  const debouncedSearch = ref(search.value);
  const total = ref(Math.max(0, options.initialTotal ?? 0));
  const debounceMs = options.debounceMs ?? 300;

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const totalPages = computed(() =>
    Math.max(1, Math.ceil(total.value / limit.value) || 1),
  );

  const range = computed(() =>
    getTablePaginationRange(page.value, limit.value, total.value),
  );

  function clampPage(nextPage: number) {
    if (total.value === 0) return 1;
    return Math.min(Math.max(1, nextPage), totalPages.value);
  }

  async function triggerChange() {
    await options.onChange?.({
      page: page.value,
      limit: limit.value,
      search: debouncedSearch.value.trim(),
    });
  }

  async function changePage(nextPage: number) {
    const clamped = clampPage(nextPage);
    if (clamped === page.value) return;
    page.value = clamped;
    await triggerChange();
  }

  async function changeLimit(nextLimit: number) {
    const normalizedLimit = normalizeTableLimit(nextLimit);
    if (normalizedLimit === limit.value) return;
    limit.value = normalizedLimit;
    page.value = 1;
    await triggerChange();
  }

  function resetPage() {
    page.value = 1;
  }

  function setSearch(value: string) {
    search.value = value;
  }

  function setTotal(value: number) {
    total.value = Math.max(0, Number(value) || 0);
    page.value = clampPage(page.value);
  }

  watch(search, (value) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      debouncedSearch.value = value;
      page.value = 1;
      await triggerChange();
    }, debounceMs);
  });

  onBeforeUnmount(() => {
    if (debounceTimer) clearTimeout(debounceTimer);
  });

  return {
    page,
    limit,
    search,
    debouncedSearch,
    total,
    totalPages,
    range,
    pageSizeOptions: TABLE_PAGE_SIZE_OPTIONS,
    changePage,
    changeLimit,
    resetPage,
    setSearch,
    setTotal,
    triggerChange,
  };
}
