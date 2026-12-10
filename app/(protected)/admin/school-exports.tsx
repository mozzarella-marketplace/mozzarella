"use client";

import { FileSpreadsheet, ImageDown, Printer } from "lucide-react";
import { useEffect, useRef, useState, type FC } from "react";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import {
  schoolRosterCsv,
  schoolRosterPrintHtml,
  schoolRosterSvg,
} from "@/lib/schools/roster-export";
import type { AdminSchool, SchoolAccount } from "@/lib/schools/schemas";

export const SchoolExports: FC<{
  school: AdminSchool;
  role: SchoolAccount["role"];
}> = ({ school, role }) => {
  const messages = getMessages().admin;
  const [error, setError] = useState(false);
  const printFrame = useRef<HTMLIFrameElement | null>(null);
  const downloadUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      printFrame.current?.remove();
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    },
    [],
  );

  const download = (format: "csv" | "svg") => {
    setError(false);
    try {
      const contents =
        format === "csv"
          ? schoolRosterCsv(school, role)
          : schoolRosterSvg(school, role);
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      downloadUrl.current = URL.createObjectURL(
        new Blob([contents], {
          type:
            format === "csv"
              ? "text/csv;charset=utf-8"
              : "image/svg+xml;charset=utf-8",
        }),
      );
      const link = document.createElement("a");
      link.href = downloadUrl.current;
      link.download = `school-${school.schoolCode}-${role}.${format}`;
      link.click();
    } catch {
      setError(true);
    }
  };

  const print = () => {
    setError(false);
    try {
      printFrame.current?.remove();
      const frame = document.createElement("iframe");
      frame.hidden = true;
      frame.title = messages.exportPdf;
      frame.onload = () => {
        try {
          if (!frame.contentWindow) throw new Error("Print frame unavailable");
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {
          setError(true);
        }
      };
      frame.srcdoc = schoolRosterPrintHtml(school, role);
      printFrame.current = frame;
      document.body.append(frame);
    } catch {
      setError(true);
    }
  };

  return (
    <div className="ms-auto flex flex-col gap-control">
      <div className="flex flex-wrap justify-end gap-control">
        <Button type="button" variant="ghost" onClick={() => download("csv")}>
          <FileSpreadsheet aria-hidden="true" />
          {messages.exportCsv}
        </Button>
        <Button type="button" variant="ghost" onClick={() => download("svg")}>
          <ImageDown aria-hidden="true" />
          {messages.exportImage}
        </Button>
        <Button type="button" variant="ghost" onClick={print}>
          <Printer aria-hidden="true" />
          {messages.exportPdf}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {messages.exportFailed}
        </p>
      )}
    </div>
  );
};
