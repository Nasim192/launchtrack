"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  implementationHealthStatuses,
  implementationStages,
  updateImplementation,
  type Implementation,
  type ImplementationHealth,
  type ImplementationStage,
} from "@/lib/implementations";

type FormState = {
  manager: string;
  stage: ImplementationStage;
  health: ImplementationHealth;
  targetGoLive: string;
  progress: string;
};

type ValidationErrors = Partial<
  Record<"manager" | "targetGoLive" | "progress", string>
>;

export function EditImplementationModal({
  implementation,
  onClose,
}: {
  implementation: Implementation;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [formState, setFormState] = useState<FormState>(() => ({
    manager: implementation.manager,
    stage: implementation.stage,
    health: implementation.health,
    targetGoLive: implementation.targetGoLive,
    progress: String(implementation.progress),
  }));
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    const normalizedProgress = formState.progress.trim();
    const progress = Number(normalizedProgress);

    if (!formState.manager.trim()) {
      nextErrors.manager = "Project manager is required.";
    }

    if (!formState.targetGoLive) {
      nextErrors.targetGoLive = "Target go-live date is required.";
    }

    if (!normalizedProgress) {
      nextErrors.progress = "Progress is required.";
    } else if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      nextErrors.progress = "Progress must be between 0 and 100.";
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
      updateImplementation(implementation.id, {
        manager: formState.manager.trim(),
        stage: formState.stage,
        health: formState.health,
        targetGoLive: formState.targetGoLive,
        progress,
      });
      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError(
        "The implementation could not be updated. Please try again.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-implementation-title"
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
              id="edit-implementation-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              Edit Implementation
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Update project details for {implementation.client}.
            </p>
          </div>

          <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Project Manager <span className="text-rose-600">*</span>
              </span>
              <input
                autoFocus
                type="text"
                required
                value={formState.manager}
                aria-invalid={Boolean(errors.manager)}
                aria-describedby={
                  errors.manager ? "edit-project-manager-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    manager: event.target.value,
                  }));
                  clearFieldError("manager");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:ring-3 ${
                  errors.manager
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.manager ? (
                <span
                  id="edit-project-manager-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.manager}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Current Stage <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.stage}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    stage: event.target.value as ImplementationStage,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {implementationStages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Project Health <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.health}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    health: event.target.value as ImplementationHealth,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {implementationHealthStatuses.map((health) => (
                  <option key={health} value={health}>
                    {health}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Target Go-Live Date <span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={formState.targetGoLive}
                aria-invalid={Boolean(errors.targetGoLive)}
                aria-describedby={
                  errors.targetGoLive ? "edit-target-go-live-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    targetGoLive: event.target.value,
                  }));
                  clearFieldError("targetGoLive");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:ring-3 ${
                  errors.targetGoLive
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.targetGoLive ? (
                <span
                  id="edit-target-go-live-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.targetGoLive}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Progress <span className="text-rose-600">*</span>
              </span>
              <div className="relative">
                <input
                  type="number"
                  required
                  min={0}
                  max={100}
                  step={1}
                  value={formState.progress}
                  aria-invalid={Boolean(errors.progress)}
                  aria-describedby={
                    errors.progress ? "edit-progress-error" : undefined
                  }
                  onChange={(event) => {
                    setFormState((currentState) => ({
                      ...currentState,
                      progress: event.target.value,
                    }));
                    clearFieldError("progress");
                  }}
                  className={`h-11 w-full rounded-lg border bg-white px-3.5 pr-9 text-sm text-slate-700 outline-none transition focus:ring-3 ${
                    errors.progress
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                      : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                  }`}
                />
                <span
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400"
                  aria-hidden="true"
                >
                  %
                </span>
              </div>
              {errors.progress ? (
                <span
                  id="edit-progress-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.progress}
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
