"use client";

import { SearchX } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { ListingHeader } from "@/components/shared/listing/ListingHeader";
import { SearchForm } from "@/components/shared/listing/SearchForm";
import { buildListingHref } from "@/utils/listing";
import type { StudentDirectoryProps } from "../types";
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
  directory,
  courses,
  majors,
}: StudentDirectoryProps) {
  const router = useRouter();
  const { search, year, rfid, major } = directory.filters;
  const isEmptyRegistry = directory.counts.ALL === 0;
  const isFiltered =
    search.trim().length > 0 ||
    year !== "all" ||
    rfid !== "all" ||
    major !== "ALL";
  const showingFrom =
    directory.total === 0
      ? 0
      : (directory.page - 1) * directory.pageSize + 1;
  const showingTo = Math.min(
    directory.page * directory.pageSize,
    directory.total,
  );

  const navigate = (changes: Record<string, string | number | undefined>) => {
    router.push(
      buildListingHref("/student", {
        q: search || undefined,
        year: year === "all" ? undefined : year,
        rfid: rfid === "all" ? undefined : rfid,
        major: major === "ALL" ? undefined : major,
        page: 1,
        ...changes,
      }),
    );
  };

  const setPage = (page: number) => navigate({ page });
  const clearAll = () => router.push("/student");

  return (
    <section className="space-y-6">
      <ListingHeader
        eyebrow="Registry of Enrolled Students &amp; Pioneer Corps"
        title="Student Registry &amp; Enrollment Directory"
        actions={
          <>
            <SearchForm
              action="/student"
              search={search}
              placeholder="SEARCH STUDENT OR PROGRAM..."
              ariaLabel="Search the student registry"
              hiddenFields={{
                year: year === "all" ? undefined : year,
                rfid: rfid === "all" ? undefined : rfid,
                major: major === "ALL" ? undefined : major,
              }}
              onClear={() => navigate({ q: undefined })}
              className="min-w-[220px] flex-1 md:flex-none"
            />
            <ExportDirectoryCsvButton disabled={isEmptyRegistry} />
            <RegisterStudentButton />
          </>
        }
      >
        <DirectoryFilters
          majors={majors}
          major={major}
          onMajorChange={(value) =>
            navigate({ major: value === "ALL" ? undefined : value })
          }
          counts={directory.counts}
          yearFilter={year}
          onYearFilterChange={(value) =>
            navigate({ year: value === "all" ? undefined : value })
          }
          yearCounts={directory.yearCounts}
          rfidFilter={rfid}
          onRfidFilterChange={(value) =>
            navigate({ rfid: value === "all" ? undefined : value })
          }
          rfidCounts={directory.rfidCounts}
          onResetPage={() => undefined}
        />
      </ListingHeader>

      {/* REGISTRY TABLE */}
      <Card className="gap-0 py-0 press-shadow shrink-0">
        <PanelHeader
          title="Student Directory"
          subtitle={`${directory.total.toLocaleString()} on register • ${(directory.rfidCounts.linked ?? 0).toLocaleString()} credentials linked`}
          actions={
            <Badge
              variant="outline"
              size="sm"
              className="border-background/50 bg-transparent text-background"
            >
              Sheet {directory.page} of {directory.pageCount}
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
                {directory.students.map((s) => (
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

          {directory.students.length === 0 && (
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
              action={
                isFiltered ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAll}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          )}
        </CardContent>

        {directory.students.length > 0 && (
          <div className="border-t-2 border-foreground">
            <DirectoryPagination
              showingFrom={showingFrom}
              showingTo={showingTo}
              total={directory.total}
              page={directory.page}
              pageCount={directory.pageCount}
              onPageChange={setPage}
            />
          </div>
        )}
      </Card>
    </section>
  );
}
