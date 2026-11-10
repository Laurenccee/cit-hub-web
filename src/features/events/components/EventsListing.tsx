"use client";

import { useState } from "react";
import { LISTING_PAGE_SIZE, paginate } from "@/utils/listing";
import type { EventCategory, EventItem } from "../types";
import EventCard from "./EventCard";
import CreateEventButton from "./CreateEventButton";
import {
  filterAndSortEvents,
  type EventsSortOrder as SortOrder,
  type EventsTab as Tab,
} from "../lib/listing";

interface EventsListingProps {
  events: EventItem[];
  categories?: EventCategory[];
}

const tabs: { label: string; value: Tab }[] = [
  { label: "ALL WIRES", value: "all" },
  { label: "UPCOMING", value: "upcoming" },
  { label: "THIS WEEK", value: "week" },
  { label: "THIS MONTH", value: "month" },
  { label: "ACADEMIC", value: "academic" },
  { label: "STUDENT LIFE", value: "student-life" },
];

const chronologyItems: { label: string; value: Tab }[] = [
  { label: "CURRENT FORTNIGHT", value: "week" },
  { label: "NOVEMBER SITTINGS", value: "month" },
  { label: "WINTER COMMENCEMENT", value: "upcoming" },
  { label: "SPRING TERM", value: "all" },
];

export default function EventsListing({ events, categories = [] }: EventsListingProps) {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("soonest");
  const [currentPage, setCurrentPage] = useState(1);

  const selectTab = (tab: Tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const filteredEvents = filterAndSortEvents(
    events,
    activeTab,
    searchTerm,
    sortOrder,
    new Date(),
  );

  const { pageItems, pageCount } = paginate(
    filteredEvents,
    currentPage,
    LISTING_PAGE_SIZE,
  );

  const clearFilters = () => {
    setSearchTerm("");
    setActiveTab("all");
    setSortOrder("soonest");
    setCurrentPage(1);
  };

  return (
    <section className="space-y-6 pt-2">
      {/* SECTION HEADLINE WITH HEAVY RULES */}
      <div className="border-b-4 border-foreground pb-3">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="font-[family-name:var(--font-teletype)] text-xs font-bold uppercase tracking-widest text-primary block mb-0.5">
              SCHEDULE OF PROCEEDINGS &amp; DISPATCHES
            </span>
            <h3 className="text-3xl sm:text-4xl md:text-5xl font-[family-name:var(--font-grotesque)] font-bold uppercase tracking-tight text-foreground leading-none">
              CAMPUS REPERTORY &amp; ASSEMBLY CALENDAR
            </h3>
          </div>

          {/* QUERY DESK FILTER TAPE */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px]">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="SEARCH DISPATCH DESK..."
                className="w-full font-[family-name:var(--font-teletype)] text-xs bg-card border-2 border-foreground px-3 py-1.5 focus:border-primary focus:outline-none uppercase tracking-wider placeholder:text-muted-foreground/60"
              />
            </div>
            {/* Filter buttons */}
            <div className="flex border-2 border-foreground font-[family-name:var(--font-teletype)] text-xs uppercase bg-card overflow-x-auto">
              {tabs.map((tab, idx) => (
                <button
                  key={tab.value}
                  onClick={() => selectTab(tab.value)}
                  className={`px-3 py-1 font-bold transition-colors whitespace-nowrap ${
                    idx > 0 ? "border-l border-foreground" : ""
                  } ${
                    activeTab === tab.value
                      ? "bg-foreground text-background"
                      : "hover:bg-primary hover:text-primary-foreground text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Create event notice action */}
            {categories.length > 0 && <CreateEventButton categories={categories} />}
          </div>
        </div>

        {/* CHRONOLOGY TICKER */}
        <div className="flex flex-wrap items-center gap-4 mt-3 pt-2 border-t border-foreground text-xs font-[family-name:var(--font-teletype)] uppercase text-muted-foreground">
          <span className="text-foreground font-bold">CHRONOLOGY TICKER:</span>
          {chronologyItems.map((c) => (
            <button
              key={c.label}
              onClick={() => selectTab(c.value)}
              className={`transition-colors font-semibold ${
                activeTab === c.value
                  ? "bg-foreground text-background px-2 py-0.5 font-bold"
                  : "hover:text-primary"
              }`}
            >
              {c.label}
            </button>
          ))}
          <span className="ml-auto italic text-[11px] font-[family-name:var(--font-press-serif)] text-muted-foreground">
            {filteredEvents.length} Modular Dispatches in Folio
          </span>
        </div>
      </div>

      {/* 3-COLUMN MODULAR CARD GRID */}
      {pageItems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pageItems.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="border-2 border-dashed border-foreground p-10 text-center bg-card">
          <div className="inline-block border border-foreground px-3 py-0.5 font-[family-name:var(--font-teletype)] text-[10px] font-bold uppercase tracking-widest text-primary mb-3">
            NO DISPATCHES FILED
          </div>
          <p className="font-[family-name:var(--font-press-serif)] italic text-sm text-muted-foreground leading-snug mb-4">
            No events match these inquiry parameters. Adjust the wire filters or search criteria.
          </p>
          <button
            onClick={clearFilters}
            className="border-2 border-foreground hover:bg-foreground hover:text-background font-[family-name:var(--font-teletype)] text-xs uppercase font-bold tracking-widest px-4 py-1.5 transition-colors"
          >
            RESET DESK QUERY
          </button>
        </div>
      )}

      {/* PRESS FOLIO PAGINATION */}
      {pageCount > 1 && (
        <div className="border-t-4 border-b-2 border-foreground py-3 mt-8 flex flex-wrap items-center justify-between gap-4 font-[family-name:var(--font-teletype)] text-xs uppercase">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">SECTION FOLIO:</span>
            <span className="font-bold text-foreground">
              SECTION B • SHEET {currentPage} OF {pageCount}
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
                className={`px-3 py-1 font-bold transition-colors ${
                  page === currentPage
                    ? "bg-primary text-primary-foreground"
                    : "border-2 border-foreground hover:bg-foreground hover:text-background"
                }`}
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
            PRESS ROOM TELETYPE OPERATOR: STN-9
          </div>
        </div>
      )}
    </section>
  );
}
