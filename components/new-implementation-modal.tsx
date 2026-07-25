"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  implementationHealthStatuses,
  implementationStages,
  saveImplementation,
  type ImplementationHealth,
  type ImplementationStage,
} from "@/lib/implementations";

type FormState = {
  clientName: string;
  manager: string;
  stage: ImplementationStage;
  health: ImplementationHealth;
  targetGoLive: string;
};

type ValidationErrors = Partial<
  Record<"clientName" | "manager" | "targetGoLive", string>
>;

const initialFormState: FormState = {
  clientName: "",
  manager: "",
  stage: "Kickoff",
  health: "On Track",
  targetGoLive: "",
};

export function NewImplementationModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const resetModal = () => {
    setFormState(initialFormState);
    setErrors({});
    setSubmissionError("");
    setIsSubmitting(false);
    submittingRef.current = false;
  };

  const handleCancel = () => {
    if (submittingRef.current) {
      return;
    }

    resetModal();
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const nextErrors: ValidationErrors = {};

    if (!formState.clientName.trim()) {
      nextErrors.clientName = "Client name is required.";
    }

    if (!formState.manager.trim()) {
      nextErrors.manager = "Project manager is required.";
    }

    if (!formState.targetGoLive) {
      nextErrors.targetGoLive = "Target go-live date is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmissionError("");

    try {
      saveImplementation({
        id: crypto.randomUUID(),
        client: formState.clientName.trim(),
        manager: formState.manager.trim(),
        stage: formState.stage,
        health: formState.health,
        targetGoLive: formState.targetGoLive,
        progress: 0,
      });

      onClose();
      router.push("/clients");
      window.setTimeout(resetModal, 0);
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError(
        "The implementation could not be saved. Please try again.",
      );
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-implementation-title"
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
              id="new-implementation-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              New Implementation
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Create a new client implementation project.
            </p>
          </div>

          <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Client Name <span className="text-rose-600">*</span>
              </span>
              <input
                autoFocus
                type="text"
                required
                value={formState.clientName}
                aria-invalid={Boolean(errors.clientName)}
                aria-describedby={
                  errors.clientName ? "client-name-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    clientName: event.target.value,
                  }));
                  clearFieldError("clientName");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-3 ${
                  errors.clientName
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.clientName ? (
                <span
                  id="client-name-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.clientName}
                </span>
              ) : null}
            </label>

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Project Manager <span className="text-rose-600">*</span>
              </span>
              <input
                type="text"
                required
                value={formState.manager}
                aria-invalid={Boolean(errors.manager)}
                aria-describedby={
                  errors.manager ? "project-manager-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    manager: event.target.value,
                  }));
                  clearFieldError("manager");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-3 ${
                  errors.manager
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.manager ? (
                <span
                  id="project-manager-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.manager}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Current Stage
              </span>
              <select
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
                Project Health
              </span>
              <select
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

            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Target Go-Live Date <span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={formState.targetGoLive}
                aria-invalid={Boolean(errors.targetGoLive)}
                aria-describedby={
                  errors.targetGoLive ? "target-go-live-error" : undefined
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
                  id="target-go-live-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.targetGoLive}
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
              {isSubmitting ? "Creating…" : "Create Implementation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
