"use client";

import { FileSpreadsheet, Printer } from "lucide-react";
import { useEffect, useRef, useState, type FC } from "react";
import { Button } from "@/components/ui/button";
import { getMessages } from "@/lib/i18n/messages";
import {
  schoolRosterFilename,
  schoolRosterPrintHtml,
  schoolRosterSpreadsheet,
} from "@/lib/schools/roster-export";
import type { AdminSchool, SchoolAccount } from "@/lib/schools/schemas";

export const SchoolExports: FC<{
  school: AdminSchool;
  role: SchoolAccount["role"];
  appUrl?: string;
}> = ({ school, role, appUrl }) => {
  const messages = getMessages().admin;
  const [error, setError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const printFrame = useRef<HTMLIFrameElement | null>(null);
  const downloadUrl = useRef<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      printFrame.current?.remove();
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    };
  }, []);

  const download = async () => {
    setError(false);
    setDownloading(true);
    try {
      const workbook = await schoolRosterSpreadsheet(school, role);
      if (!mounted.current) return;
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      downloadUrl.current = URL.createObjectURL(workbook);
      const link = document.createElement("a");
      link.href = downloadUrl.current;
      link.download = schoolRosterFilename(school, role);
      link.click();
    } catch {
      if (mounted.current) setError(true);
    } finally {
      if (mounted.current) setDownloading(false);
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
      frame.srcdoc = schoolRosterPrintHtml(
        school,
        role,
        appUrl ?? window.location.origin,
      );
      printFrame.current = frame;
      document.body.append(frame);
    } catch {
      setError(true);
    }
  };

  return (
    <div className="ms-auto flex flex-col gap-control">
      <div className="flex flex-wrap justify-end gap-control">
        <Button
          type="button"
          variant="ghost"
          disabled={downloading}
          onClick={() => void download()}
        >
          <FileSpreadsheet aria-hidden="true" />
          <bdi>{messages.exportSpreadsheet}</bdi>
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
