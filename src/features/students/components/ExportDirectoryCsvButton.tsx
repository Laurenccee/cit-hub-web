"use client";

import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { exportStudentDirectoryCsvAction } from "../action";
import { downloadCsv } from "@/utils/download";

export default function ExportDirectoryCsvButton({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const csv = await exportStudentDirectoryCsvAction();
      downloadCsv("student-directory.csv", csv);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      className="gap-1.5"
      disabled={disabled || exporting}
      onClick={exportCsv}
    >
      <Download className="h-3.5 w-3.5 text-muted-foreground" />
      {exporting ? "Preparing CSV…" : "Export CSV"}
    </Button>
  );
}
