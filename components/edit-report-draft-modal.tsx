"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  saveReportNarrativeDraft,
  type ReportNarrativeDraft,
  type ReportNarrativeDraftInput,
} from "@/lib/report-drafts";

type NarrativeField = Pick<
  ReportNarrativeDraftInput,
  | "executiveSummary"
  | "progressCommentary"
  | "riskIssueCommentary"
  | "decisionRequest"
  | "nextStepsCommentary"
>;

const narrativeFieldConfig: readonly {
  field: keyof NarrativeField;
  label: string;
  description: string;
}[] = [
  {
    field: "executiveSummary",
    label: "Executive Summary",
    description: "A concise stakeholder-facing project summary.",
  },
  {
    field: "progressCommentary",
    label: "Progress Commentary",
    description: "Explain accomplishments, progress, or schedule context.",
  },
  {
    field: "riskIssueCommentary",
    label: "Risk and Issue Commentary",
    description:
      "Provide context beyond the generated risk and issue records.",
  },
  {
    field: "decisionRequest",
    label: "Decision Request",
    description: "Explain what decision or support is required.",
  },
  {
    field: "nextStepsCommentary",
    label: "Next Steps Commentary",
    description: "Clarify priorities for the upcoming reporting period.",
  },
];

export function EditReportDraftModal({
  clientName,
  reportingPeriodLabel,
  reportingPeriodStart,
  reportingPeriodEnd,
  existingDraft,
  implementationId,
  onClose,
}: {
  clientName: string;
  reportingPeriodLabel: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  existingDraft?: ReportNarrativeDraft;
  implementationId: string;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [formState, setFormState] = useState<NarrativeField>(() => ({
    executiveSummary: existingDraft?.executiveSummary ?? "",
    progressCommentary: existingDraft?.progressCommentary ?? "",
    riskIssueCommentary: existingDraft?.riskIssueCommentary ?? "",
    decisionRequest: existingDraft?.decisionRequest ?? "",
    nextStepsCommentary: existingDraft?.nextStepsCommentary ?? "",
  }));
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
      saveReportNarrativeDraft({
        implementationId,
        reportingPeriodStart,
        reportingPeriodEnd,
        executiveSummary: formState.executiveSummary.trim(),
        progressCommentary: formState.progressCommentary.trim(),
        riskIssueCommentary: formState.riskIssueCommentary.trim(),
        decisionRequest: formState.decisionRequest.trim(),
        nextStepsCommentary: formState.nextStepsCommentary.trim(),
      });
      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError(
        "The narrative draft could not be saved. Please try again.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-report-draft-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          handleCancel();
        }
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
        >
          <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <h2
              id="edit-report-draft-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              Edit Draft
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Add project manager commentary for {clientName} ·{" "}
              {reportingPeriodLabel}.
            </p>
          </div>

          <div className="space-y-5 px-5 py-6 sm:px-6">
            {narrativeFieldConfig.map((config, index) => (
              <label key={config.field} className="block">
                <span className="block text-sm font-medium text-slate-700">
                  {config.label}
                </span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  {config.description}
                </span>
                <textarea
                  autoFocus={index === 0}
                  rows={4}
                  value={formState[config.field]}
                  onChange={(event) =>
                    setFormState((currentState) => ({
                      ...currentState,
                      [config.field]: event.target.value,
                    }))
                  }
                  className="mt-2 w-full resize-y rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
                />
              </label>
            ))}

            {submissionError ? (
              <p
                className="rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700"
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
              {isSubmitting ? "Saving..." : "Save Draft"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
