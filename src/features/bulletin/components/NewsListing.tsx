"use client";

import Link from "next/link";
import { Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import {
  FolioFooter,
  FolioPagination,
} from "@/components/shared/listing/FolioPagination";
import { LinkTabs } from "@/components/shared/listing/LinkTabs";
import { SearchForm } from "@/components/shared/listing/SearchForm";
import { buildListingHref } from "@/utils/listing";
import NewsCard from "./NewsCard";
import type { ContentType, NewsItem } from "../types";
import type { BulletinSortOrder } from "../action/queries";

interface NewsListingProps {
  news: NewsItem[];
  contentTypes: ContentType[];
  total: number;
  page: number;
  pageCount: number;
  search: string;
  contentTypeId: string;
  sortOrder: BulletinSortOrder;
}

const sortOptions: { label: string; value: BulletinSortOrder }[] = [
  { label: "Latest First", value: "latest" },
  { label: "Oldest First", value: "oldest" },
  { label: "Alphabetical", value: "alphabetical" },
];

export default function NewsListing({
  news,
  contentTypes,
  total,
  page,
  pageCount,
  search,
  contentTypeId,
  sortOrder,
}: NewsListingProps) {
  const activeType = contentTypeId || "all";
  const params = {
    q: search || undefined,
    type: contentTypeId || undefined,
    sort: sortOrder === "latest" ? undefined : sortOrder,
  };
  const listingHref = (changes: Record<string, string | number | undefined>) =>
    buildListingHref("/bulletin", { ...params, ...changes });
  const tabs = [
    { label: "ALL WIRES", value: "all" },
    ...contentTypes.map((ct) => ({
      label: ct.label.toUpperCase(),
      value: ct.id,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* ── Filter / Query Desk Bar ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b-4 border-foreground pb-4">
        {/* Category pills — press tab style */}
        <LinkTabs
          ariaLabel="Bulletin categories"
          tabs={tabs.map((tab) => ({
            label: tab.label,
            href: listingHref({
              type: tab.value === "all" ? undefined : tab.value,
              page: undefined,
            }),
            active: tab.value === activeType,
          }))}
        />

        {/* Search + Sort */}
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <SearchForm
            action="/bulletin"
            search={search}
            placeholder="SEARCH DISPATCH DESK..."
            ariaLabel="Search the dispatch desk"
            hiddenFields={{
              type: contentTypeId || undefined,
              sort: sortOrder !== "latest" ? sortOrder : undefined,
            }}
          />
          <form action="/bulletin" method="get">
            {search && <input type="hidden" name="q" value={search} />}
            {contentTypeId && (
              <input type="hidden" name="type" value={contentTypeId} />
            )}
            <Select
              name="sort"
              size="sm"
              aria-label="Sort dispatches"
              value={sortOrder}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
              className="cursor-pointer font-bold uppercase"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label.toUpperCase()}
                </option>
              ))}
            </Select>
          </form>
        </div>
      </div>

      {/* ── Dispatch Grid ── */}
      {news.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>
      ) : (
        <CardEmptyState
          icon={<Newspaper />}
          title="No wire dispatches"
          description="No announcements match these filters. Try another category or search term."
          className="bg-card py-10"
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/bulletin">Clear filters</Link>
            </Button>
          }
        />
      )}

      {/* ── Press Folio Pagination ── */}
      {pageCount > 1 && (
        <FolioFooter
          status={
            <>
              Sheet {page} of {pageCount}
            </>
          }
          summary={<>{total.toLocaleString()} dispatches in folio</>}
        >
          <FolioPagination
            page={page}
            pageCount={pageCount}
            ariaLabel="Bulletin listing sheets"
            getHref={(sheet) => listingHref({ page: sheet })}
          />
        </FolioFooter>
      )}
    </div>
  );
}
