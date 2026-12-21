export const LISTING_PAGE_SIZE = 6;

export type ListingQueryValue = string | number | undefined | null;

export function parsePageNumber(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 1_000_000) : 1;
}

export function getPageNumbers(
  page: number,
  pageCount: number,
): Array<number | "gap"> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }
  const numbers = [...new Set([1, 2, page - 1, page, page + 1, pageCount - 1, pageCount])]
    .filter((number) => number >= 1 && number <= pageCount)
    .sort((first, second) => first - second);
  const result: Array<number | "gap"> = [];
  numbers.forEach((number, index) => {
    if (index > 0 && number - numbers[index - 1] > 1) result.push("gap");
    result.push(number);
  });
  return result;
}

/** Slices an in-memory list for one page, clamping `page` into range. */
export function paginate<T>(items: readonly T[], page: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const start = (currentPage - 1) * pageSize;
  return {
    rows: items.slice(start, start + pageSize),
    page: currentPage,
    pageCount,
    /** 1-based position of the first/last row shown, for "Showing a–b of n". */
    from: items.length === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, items.length),
  };
}

export function buildListingHref(
  path: string,
  params: Record<string, ListingQueryValue>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function postgrestContains(column: string, value: string): string {
  const escaped = value.replace(/[\\"]/g, "\\$&").replace(/[%_]/g, "\\$&");
  return `${column}.ilike."%${escaped}%"`;
}

export function postgrestOr(filters: string[]): string {
  return filters.join(",");
}
