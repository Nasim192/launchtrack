"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  publishReportSnapshot,
  type PublishedReportSnapshotInput,
} from "@/lib/published-reports";

export function PublishReportModal({
  clientName,
  reportingPeriodLabel,
  snapshotInput,
  onClose,
}: {
  clientName: string;
  reportingPeriodLabel: string;
  snapshotInput: PublishedReportSnapshotInput;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const handleCancel = () => {
    if (!submittingRef.current) {
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmissionError("");

    await Promise.resolve();

    try {
      const result = publishReportSnapshot(snapshotInput);

      if (!result.created) {
        submittingRef.current = false;
        setIsSubmitting(false);
        setSubmissionError(
          "A published snapshot already exists for this reporting period.",
        );
        return;
      }

      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError(
        "The weekly report could not be published. Please try again.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-report-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          handleCancel();
        }
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
        >
          <div className="px-5 py-6 sm:px-6">
            <h2
              id="publish-report-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              Publish Weekly Report
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Publish the {clientName} report for {reportingPeriodLabel}?
              <br />
              <br />
              This will create a read-only historical snapshot. Future project
              changes will not update the published report.
            </p>

            {submissionError ? (
              <p
                className="mt-4 rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700"
                role="alert"
              >
                {submissionError}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleCancel}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Publishing..." : "Publish Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
