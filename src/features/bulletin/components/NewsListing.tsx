"use client";

import { useState } from "react";
import {
  LISTING_PAGE_SIZE,
  buildSearchText,
  compareListItems,
  paginate,
} from "@/utils/listing";
import NewsCard from "./NewsCard";
import type { ContentType, NewsItem } from "../types";

type SortOrder = "latest" | "oldest" | "alphabetical";

interface NewsListingProps {
  news: NewsItem[];
  contentTypes: ContentType[];
}

const sortOptions: { label: string; value: SortOrder }[] = [
  { label: "Latest First", value: "latest" },
  { label: "Oldest First", value: "oldest" },
  { label: "Alphabetical", value: "alphabetical" },
];

export default function NewsListing({ news, contentTypes }: NewsListingProps) {
  const [activeType, setActiveType] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("latest");
  const [currentPage, setCurrentPage] = useState(1);

  const tabs = [
    { label: "ALL WIRES", value: "all" },
    ...contentTypes.map((ct) => ({
      label: ct.label.toUpperCase(),
      value: ct.label,
    })),
  ];

  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();

  const filteredNews = news
    .filter((item) => {
      if (activeType !== "all" && item.content_type?.label !== activeType) return false;
      if (!normalizedSearch) return true;
      return buildSearchText([
        item.title,
        item.description,
        item.content,
        item.content_type?.label,
      ]).includes(normalizedSearch);
    })
    .sort((a, b) =>
      compareListItems(
        a,
        b,
        (item) => item.created_at,
        sortOrder === "alphabetical",
        sortOrder === "oldest",
      ),
    );

  const { pageItems, pageCount } = paginate(filteredNews, currentPage, LISTING_PAGE_SIZE);

  const updateSearch = (value: string) => { setSearchTerm(value); setCurrentPage(1); };
  const selectType  = (value: string) => { setActiveType(value); setCurrentPage(1); };
  const selectSort  = (value: SortOrder) => { setSortOrder(value); setCurrentPage(1); };
  const clearFilters = () => {
    setSearchTerm("");
    setActiveType("all");
    setSortOrder("latest");
    setCurrentPage(1);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* ── Filter / Query Desk Bar ── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b-4 border-foreground pb-4">
        {/* Category pills — press tab style */}
        <div className="flex border-2 border-foreground font-[family-name:var(--font-teletype)] text-xs uppercase overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => selectType(tab.value)}
              className={
                tab.value === activeType
                  ? "px-3 py-1.5 bg-foreground text-background font-bold whitespace-nowrap"
                  : "px-3 py-1.5 hover:bg-primary hover:text-primary-foreground transition-colors border-l border-foreground whitespace-nowrap font-bold"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search + Sort */}
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => updateSearch(e.target.value)}
            placeholder="SEARCH DISPATCH DESK..."
            className="font-[family-name:var(--font-teletype)] text-xs bg-card border-2 border-foreground px-3 py-1.5 uppercase focus:border-primary focus:outline-none tracking-wider placeholder:text-muted-foreground/60"
          />
          <select
            value={sortOrder}
            onChange={(e) => selectSort(e.target.value as SortOrder)}
            className="font-[family-name:var(--font-teletype)] text-xs bg-card border-2 border-foreground px-3 py-1.5 uppercase font-bold focus:outline-none focus:border-primary cursor-pointer"
          >
            {sortOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Dispatch Grid ── */}
      {pageItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>
      ) : (
        /* Empty state — press notice */
        <div className="border-2 border-dashed border-foreground p-10 text-center bg-card">
          <div className="inline-block border border-foreground px-3 py-0.5 font-[family-name:var(--font-teletype)] text-[10px] font-bold uppercase tracking-widest text-primary mb-3">
            NO WIRE DISPATCHES
          </div>
          <p className="font-[family-name:var(--font-press-serif)] italic text-sm text-muted-foreground leading-snug mb-4">
            No announcements match these filters. Try another category or search term.
          </p>
          <button
            onClick={clearFilters}
            className="border-2 border-foreground hover:bg-foreground hover:text-background font-[family-name:var(--font-teletype)] text-xs uppercase font-bold tracking-widest px-4 py-1.5 transition-colors"
          >
            CLEAR FILTERS
          </button>
        </div>
      )}

      {/* ── Press Folio Pagination ── */}
      {pageCount > 1 && (
        <div className="border-t-4 border-b-2 border-foreground py-3 mt-2 flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs uppercase">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">SECTION FOLIO:</span>
            <span className="font-bold text-foreground">
              SHEET {currentPage} OF {pageCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 border-2 border-foreground font-bold hover:bg-foreground hover:text-background transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← PREV
            </button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={
                  page === currentPage
                    ? "px-3 py-1 bg-primary text-primary-foreground font-bold"
                    : "px-3 py-1 border-2 border-foreground hover:bg-foreground hover:text-background transition-colors font-bold"
                }
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
              disabled={currentPage === pageCount}
              className="px-3 py-1 border-2 border-foreground font-bold hover:bg-foreground hover:text-background transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              NEXT →
            </button>
          </div>
          <div className="text-[11px] text-muted-foreground font-bold">
            {filteredNews.length} DISPATCHES IN FOLIO
          </div>
        </div>
      )}
    </div>
  );
}
