"use client";

import { SearchX, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { StudentDirectoryProps } from "../types";
import { useStudentDirectory } from "../hooks/useStudentDirectory";
import DirectoryFilters from "./DirectoryFilters";
import StudentTableRow from "./StudentTableRow";
import DirectoryPagination from "./DirectoryPagination";
import ExportDirectoryCsvButton from "./ExportDirectoryCsvButton";
import RegisterStudentButton from "./RegisterStudentButton";

/**
 * The student registry desk: heavy-rule section headline with the query desk,
 * the filter tape, the registry table, and press folio pagination.
 */
export default function StudentDirectory({
  students,
  courses,
  majors,
}: StudentDirectoryProps) {
  const {
    search,
    setSearch,
    yearFilter,
    setYearFilter,
    rfidFilter,
    setRfidFilter,
    major,
    setMajor,
    counts,
    yearCounts,
    rfidCounts,
    filtered,
    visible,
    showingFrom,
    showingTo,
    pageCount,
    safePage,
    clearAll,
    resetPage,
    setPage,
  } = useStudentDirectory({ students });

  const linkedCount = students.filter((s) => s.rfidStatus === "linked").length;
  const isEmptyRegistry = students.length === 0;
  const isFiltered =
    search.trim().length > 0 ||
    yearFilter !== "all" ||
    rfidFilter !== "all" ||
    major !== "ALL";

  return (
    <section className="space-y-6">
      {/* SECTION HEADLINE + QUERY DESK */}
      <div className="border-b-4 border-foreground pb-3">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="mb-0.5 block font-teletype text-xs font-bold uppercase tracking-widest text-primary">
              Registry of Enrolled Students &amp; Pioneer Corps
            </span>
            <h2 className="font-grotesque text-3xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-4xl md:text-5xl">
              Student Registry &amp; Enrollment Directory
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1 md:flex-none">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  resetPage();
                }}
                placeholder="SEARCH STUDENT OR PROGRAM..."
                aria-label="Search the student registry"
                className="w-full border-2 border-foreground bg-card px-3 py-1.5 font-teletype text-xs uppercase tracking-wider text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch("");
                    resetPage();
                  }}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 border border-foreground/40 bg-background p-0.5 text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <ExportDirectoryCsvButton students={students} />
            <RegisterStudentButton />
          </div>
        </div>

        <DirectoryFilters
          majors={majors}
          major={major}
          onMajorChange={setMajor}
          counts={counts}
          yearFilter={yearFilter}
          onYearFilterChange={setYearFilter}
          yearCounts={yearCounts}
          rfidFilter={rfidFilter}
          onRfidFilterChange={setRfidFilter}
          rfidCounts={rfidCounts}
          onResetPage={resetPage}
        />
      </div>

      {/* REGISTRY TABLE */}
      <Card className="gap-0 py-0 press-shadow shrink-0">
        <PanelHeader
          title="Student Directory"
          subtitle={`${filtered.length.toLocaleString()} on register • ${linkedCount.toLocaleString()} credentials linked`}
          actions={
            <Badge
              variant="outline"
              size="sm"
              className="border-background/50 bg-transparent text-background"
            >
              Sheet {safePage} of {pageCount}
            </Badge>
          }
        />
        <CardContent className="p-3">
          <div className="overflow-x-auto overflow-y-visible border-b border-foreground/30">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-foreground bg-secondary text-left font-teletype text-xs font-bold uppercase tracking-label-wider text-muted-foreground">
                  <th className="px-3 py-2">Student Name</th>
                  <th className="px-3 py-2">Student ID</th>
                  <th className="px-3 py-2">Degree & Major</th>
                  <th className="px-3 py-2">RFID Credential</th>
                  <th className="px-3 py-2 text-right sm:px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-border">
                {visible.map((s) => (
                  <StudentTableRow
                    key={s.id}
                    student={s}
                    courses={courses}
                    majors={majors}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {visible.length === 0 && (
            <div className="flex flex-col items-center gap-3">
              <CardEmptyState
                icon={<SearchX className="h-6 w-6" />}
                title={
                  isEmptyRegistry
                    ? "No students on record"
                    : "No students match that query"
                }
                description={
                  isEmptyRegistry
                    ? "The registrar is empty. Register a student to open the enrollment roster."
                    : "Try another name, student ID, program, or clear the desk filters."
                }
              />
              {isFiltered && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearAll}
                >
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </CardContent>

        {visible.length > 0 && (
          <div className="border-t-2 border-foreground">
            <DirectoryPagination
              showingFrom={showingFrom}
              showingTo={showingTo}
              total={filtered.length}
              page={safePage}
              pageCount={pageCount}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>
    </section>
  );
}
