"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  setRiskIssueArchived,
  type RiskIssueRecord,
} from "@/lib/risks-issues";

type RiskIssueArchiveAction = "archive" | "restore";

export function RiskIssueArchiveModal({
  action,
  record,
  onClose,
}: {
  action: RiskIssueArchiveAction;
  record: RiskIssueRecord;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const isArchiving = action === "archive";
  const title = isArchiving
    ? "Archive Risk or Issue"
    : "Restore Risk or Issue";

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
      setRiskIssueArchived(record.id, isArchiving);
      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError(
        `The record could not be ${isArchiving ? "archived" : "restored"}. Please try again.`,
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-issue-archive-title"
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
              id="risk-issue-archive-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              {title}
            </h2>
            {isArchiving ? (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Are you sure you want to archive {record.title}?
                <br />
                It will be removed from active risk and issue views but can be
                restored later.
              </p>
            ) : (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Restore {record.title} to active risks and issues?
              </p>
            )}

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
              className={`h-10 rounded-lg px-4 text-sm font-semibold text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                isArchiving
                  ? "bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600"
                  : "bg-brand-600 hover:bg-brand-700 focus-visible:outline-brand-600"
              }`}
            >
              {isSubmitting
                ? isArchiving
                  ? "Archiving..."
                  : "Restoring..."
                : isArchiving
                  ? "Archive Record"
                  : "Restore Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
