"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  issueStatuses,
  riskIssuePriorities,
  riskIssueTypes,
  riskStatuses,
  updateRiskIssueRecord,
  type RiskIssuePriority,
  type RiskIssueRecord,
  type RiskIssueStatus,
  type RiskIssueType,
} from "@/lib/risks-issues";

type FormState = {
  title: string;
  type: RiskIssueType;
  priority: RiskIssuePriority;
  owner: string;
  status: RiskIssueStatus;
  mitigationPlan: string;
};

type ValidationErrors = Partial<
  Record<"title" | "owner" | "mitigationPlan", string>
>;

function isStatusValidForType(
  type: RiskIssueType,
  status: RiskIssueStatus,
) {
  return type === "Risk"
    ? riskStatuses.some((riskStatus) => riskStatus === status)
    : issueStatuses.some((issueStatus) => issueStatus === status);
}

export function EditRiskIssueModal({
  record,
  onClose,
}: {
  record: RiskIssueRecord;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [formState, setFormState] = useState<FormState>(() => ({
    title: record.title,
    type: record.type,
    priority: record.priority,
    owner: record.owner,
    status: isStatusValidForType(record.type, record.status)
      ? record.status
      : record.type === "Risk"
        ? "Monitoring"
        : "Open",
    mitigationPlan: record.mitigationPlan,
  }));
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const availableStatuses =
    formState.type === "Risk" ? riskStatuses : issueStatuses;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const clearFieldError = (field: keyof ValidationErrors) => {
    setErrors((currentErrors) => {
      if (!currentErrors[field]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
  };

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

    const nextErrors: ValidationErrors = {};

    if (!formState.title.trim()) {
      nextErrors.title = "Title is required.";
    }

    if (!formState.owner.trim()) {
      nextErrors.owner = "Owner is required.";
    }

    if (!formState.mitigationPlan.trim()) {
      nextErrors.mitigationPlan =
        "A mitigation or resolution plan is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmissionError("");

    await Promise.resolve();

    try {
      updateRiskIssueRecord(record.id, {
        title: formState.title.trim(),
        type: formState.type,
        priority: formState.priority,
        owner: formState.owner.trim(),
        status: formState.status,
        mitigationPlan: formState.mitigationPlan.trim(),
      });
      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError("The record could not be updated. Please try again.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-risk-issue-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          handleCancel();
        }
      }}
    >
      <div className="flex min-h-full items-center justify-center">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20"
        >
          <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
            <h2
              id="edit-risk-issue-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              Edit Risk or Issue
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update this project risk or issue.
            </p>
          </div>

          <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Title <span className="text-rose-600">*</span>
              </span>
              <input
                autoFocus
                type="text"
                required
                value={formState.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={
                  errors.title ? "edit-risk-issue-title-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    title: event.target.value,
                  }));
                  clearFieldError("title");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:ring-3 ${
                  errors.title
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.title ? (
                <span
                  id="edit-risk-issue-title-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.title}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Type <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.type}
                onChange={(event) => {
                  const nextType = event.target.value as RiskIssueType;

                  setFormState((currentState) => ({
                    ...currentState,
                    type: nextType,
                    status: isStatusValidForType(
                      nextType,
                      currentState.status,
                    )
                      ? currentState.status
                      : nextType === "Risk"
                        ? "Monitoring"
                        : "Open",
                  }));
                }}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {riskIssueTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Priority <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.priority}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    priority: event.target.value as RiskIssuePriority,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {riskIssuePriorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Owner <span className="text-rose-600">*</span>
              </span>
              <input
                type="text"
                required
                value={formState.owner}
                aria-invalid={Boolean(errors.owner)}
                aria-describedby={
                  errors.owner ? "edit-risk-issue-owner-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    owner: event.target.value,
                  }));
                  clearFieldError("owner");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:ring-3 ${
                  errors.owner
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.owner ? (
                <span
                  id="edit-risk-issue-owner-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.owner}
                </span>
              ) : null}
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Status <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.status}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    status: event.target.value as RiskIssueStatus,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {availableStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Mitigation or Resolution Plan{" "}
                <span className="text-rose-600">*</span>
              </span>
              <textarea
                required
                rows={4}
                value={formState.mitigationPlan}
                aria-invalid={Boolean(errors.mitigationPlan)}
                aria-describedby={
                  errors.mitigationPlan
                    ? "edit-risk-issue-plan-error"
                    : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    mitigationPlan: event.target.value,
                  }));
                  clearFieldError("mitigationPlan");
                }}
                className={`w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-sm leading-6 text-slate-800 outline-none transition focus:ring-3 ${
                  errors.mitigationPlan
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.mitigationPlan ? (
                <span
                  id="edit-risk-issue-plan-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.mitigationPlan}
                </span>
              ) : null}
            </label>

            {submissionError ? (
              <p
                className="rounded-lg bg-rose-50 px-3.5 py-3 text-sm font-medium text-rose-700 sm:col-span-2"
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
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
