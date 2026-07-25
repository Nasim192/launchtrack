"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  implementationStages,
  type Implementation,
  type ImplementationStage,
} from "@/lib/implementations";
import {
  saveTask,
  taskPriorities,
  taskStatuses,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks";

type FormState = {
  title: string;
  owner: string;
  stage: ImplementationStage;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
};

type ValidationErrors = Partial<Record<"title" | "owner" | "dueDate", string>>;

export function NewTaskModal({
  implementation,
  onClose,
}: {
  implementation: Implementation;
  onClose: () => void;
}) {
  const submittingRef = useRef(false);
  const [formState, setFormState] = useState<FormState>(() => ({
    title: "",
    owner: implementation.manager,
    stage: implementation.stage,
    priority: "Medium",
    dueDate: "",
    status: "Not Started",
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

    if (!formState.title.trim()) {
      nextErrors.title = "Task title is required.";
    }

    if (!formState.owner.trim()) {
      nextErrors.owner = "Owner is required.";
    }

    if (!formState.dueDate) {
      nextErrors.dueDate = "Due date is required.";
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
      const saved = saveTask({
        id: crypto.randomUUID(),
        implementationId: implementation.id,
        title: formState.title.trim(),
        owner: formState.owner.trim(),
        stage: formState.stage,
        priority: formState.priority,
        dueDate: formState.dueDate,
        status: formState.status,
      });

      if (!saved) {
        throw new Error("Duplicate task identifier.");
      }

      onClose();
    } catch {
      submittingRef.current = false;
      setIsSubmitting(false);
      setSubmissionError("The task could not be created. Please try again.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-task-title"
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
              id="new-task-title"
              className="text-xl font-semibold tracking-tight text-slate-900"
            >
              New Task
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Create a task for {implementation.client}.
            </p>
          </div>

          <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-6">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Task Title <span className="text-rose-600">*</span>
              </span>
              <input
                autoFocus
                type="text"
                required
                value={formState.title}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "new-task-title-error" : undefined}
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
                  id="new-task-title-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.title}
                </span>
              ) : null}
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
                aria-describedby={errors.owner ? "new-task-owner-error" : undefined}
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
                  id="new-task-owner-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.owner}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Implementation Stage <span className="text-rose-600">*</span>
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
                Priority <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.priority}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    priority: event.target.value as TaskPriority,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {taskPriorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Due Date <span className="text-rose-600">*</span>
              </span>
              <input
                type="date"
                required
                value={formState.dueDate}
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={
                  errors.dueDate ? "new-task-due-date-error" : undefined
                }
                onChange={(event) => {
                  setFormState((currentState) => ({
                    ...currentState,
                    dueDate: event.target.value,
                  }));
                  clearFieldError("dueDate");
                }}
                className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:ring-3 ${
                  errors.dueDate
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                    : "border-slate-200 focus:border-brand-500 focus:ring-brand-100"
                }`}
              />
              {errors.dueDate ? (
                <span
                  id="new-task-due-date-error"
                  className="mt-1.5 block text-xs font-medium text-rose-600"
                >
                  {errors.dueDate}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">
                Status <span className="text-rose-600">*</span>
              </span>
              <select
                required
                value={formState.status}
                onChange={(event) =>
                  setFormState((currentState) => ({
                    ...currentState,
                    status: event.target.value as TaskStatus,
                  }))
                }
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
              >
                {taskStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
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
              {isSubmitting ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
