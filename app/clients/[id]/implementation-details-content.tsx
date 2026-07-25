"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { EditImplementationModal } from "@/components/edit-implementation-modal";
import { EditRiskIssueModal } from "@/components/edit-risk-issue-modal";
import { EditTaskModal } from "@/components/edit-task-modal";
import { ImplementationArchiveModal } from "@/components/implementation-archive-modal";
import { NewRiskIssueModal } from "@/components/new-risk-issue-modal";
import { NewTaskModal } from "@/components/new-task-modal";
import { RiskIssueArchiveModal } from "@/components/risk-issue-archive-modal";
import { TaskArchiveModal } from "@/components/task-archive-modal";
import {
  formatTargetGoLive,
  implementationStages,
  useImplementations,
} from "@/lib/implementations";
import {
  riskIssuePriorityStyles,
  riskIssueStatusStyles,
  riskIssueTypeStyles,
  useRiskIssueRecords,
} from "@/lib/risks-issues";
import {
  formatTaskDueDate,
  isTaskOverdue,
  taskPriorityStyles,
  taskStatusStyles,
  useBrowserTaskDate,
  useTasks,
} from "@/lib/tasks";

const healthStyles = {
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "On Track": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Delayed: "bg-rose-50 text-rose-700 ring-rose-600/20",
} as const;

const stageStatusStyles = {
  Complete: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "In Progress": "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  "Not Started": "bg-slate-100 text-slate-600 ring-slate-500/20",
} as const;

function subscribeToHydration() {
  return () => undefined;
}

function getBrowserHydrationSnapshot() {
  return true;
}

function getServerHydrationSnapshot() {
  return false;
}

export function ImplementationDetailsContent({
  implementationId,
}: {
  implementationId: string;
}) {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingRiskIssueId, setEditingRiskIssueId] = useState<string | null>(
    null,
  );
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [includeArchivedRiskIssues, setIncludeArchivedRiskIssues] =
    useState(false);
  const [includeArchivedTasks, setIncludeArchivedTasks] = useState(false);
  const [newRiskIssueModalOpen, setNewRiskIssueModalOpen] = useState(false);
  const [newTaskModalOpen, setNewTaskModalOpen] = useState(false);
  const [taskArchiveAction, setTaskArchiveAction] = useState<{
    action: "archive" | "restore";
    taskId: string;
  } | null>(null);
  const [riskIssueArchiveAction, setRiskIssueArchiveAction] = useState<{
    action: "archive" | "restore";
    recordId: string;
  } | null>(null);
  const [archiveAction, setArchiveAction] = useState<
    "archive" | "restore" | null
  >(null);
  const implementations = useImplementations();
  const tasks = useTasks();
  const riskIssueRecords = useRiskIssueRecords();
  const currentTaskDate = useBrowserTaskDate();
  const hasLoadedBrowserData = useSyncExternalStore(
    subscribeToHydration,
    getBrowserHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const implementation = implementations.find(
    (candidate) => candidate.id === implementationId,
  );

  if (!implementation) {
    if (!hasLoadedBrowserData) {
      return (
        <div className="p-4 sm:p-6 lg:p-8">
          <section className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Loading implementation…
            </p>
          </section>
        </div>
      );
    }

    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <section className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Implementation not found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            This implementation may no longer be available, or the link may be
            incorrect.
          </p>
          <Link
            href="/clients"
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Back to Clients
          </Link>
        </section>
      </div>
    );
  }

  const currentStageIndex = implementationStages.indexOf(implementation.stage);
  const isArchived = implementation.archived === true;
  const targetGoLive = formatTargetGoLive(implementation.targetGoLive);
  const implementationTasks = tasks.filter(
    (task) => task.implementationId === implementation.id,
  );
  const implementationRiskIssues = riskIssueRecords.filter(
    (record) => record.implementationId === implementation.id,
  );
  const visibleImplementationRiskIssues = implementationRiskIssues.filter(
    (record) => includeArchivedRiskIssues || record.archived !== true,
  );
  const editingRiskIssue = editingRiskIssueId
    ? implementationRiskIssues.find(
        (record) => record.id === editingRiskIssueId,
      )
    : undefined;
  const archiveRiskIssue = riskIssueArchiveAction
    ? implementationRiskIssues.find(
        (record) => record.id === riskIssueArchiveAction.recordId,
      )
    : undefined;
  const visibleImplementationTasks = implementationTasks.filter(
    (task) => includeArchivedTasks || task.archived !== true,
  );
  const editingTask = editingTaskId
    ? implementationTasks.find((task) => task.id === editingTaskId)
    : undefined;
  const archiveTask = taskArchiveAction
    ? implementationTasks.find((task) => task.id === taskArchiveAction.taskId)
    : undefined;
  const overviewItems = [
    { label: "Client name", value: implementation.client },
    { label: "Project manager", value: implementation.manager },
    { label: "Current stage", value: implementation.stage },
    { label: "Project health", value: implementation.health },
    { label: "Target go-live date", value: targetGoLive },
    { label: "Progress", value: `${implementation.progress}%` },
  ] as const;

  const stages = implementationStages.map((stage, index) => ({
    stage,
    status:
      index < currentStageIndex
        ? ("Complete" as const)
        : index === currentStageIndex
          ? ("In Progress" as const)
          : ("Not Started" as const),
  }));

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/clients"
          className="inline-flex items-center gap-2 self-start rounded-md text-sm font-semibold text-brand-700 transition hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <span aria-hidden="true">←</span>
          Back to Clients
        </Link>
        <div className="flex flex-wrap gap-3 self-start sm:self-auto">
          {isArchived ? (
            <button
              type="button"
              onClick={() => setArchiveAction("restore")}
              className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Restore Implementation
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                Edit Implementation
              </button>
              <button
                type="button"
                onClick={() => setArchiveAction("archive")}
                className="h-10 rounded-lg border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                Archive Implementation
              </button>
            </>
          )}
        </div>
      </div>

      <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {implementation.client}
              </h2>
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[implementation.health]}`}
              >
                {implementation.health}
              </span>
              {isArchived ? (
                <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                  Archived
                </span>
              ) : null}
            </div>

            <dl className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Current stage
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {implementation.stage}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Project manager
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {implementation.manager}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Target go-live
                </dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  <time dateTime={implementation.targetGoLive}>{targetGoLive}</time>
                </dd>
              </div>
            </dl>
          </div>

          <div className="w-full rounded-lg bg-slate-50 p-4 xl:max-w-sm">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-slate-700">Progress</p>
              <p className="text-lg font-semibold tabular-nums text-slate-900">
                {implementation.progress}%
              </p>
            </div>
            <div
              className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-label={`${implementation.client} implementation progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={implementation.progress}
            >
              <div
                className="h-full rounded-full bg-brand-600"
                style={{ width: `${implementation.progress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {isArchived ? (
        <section
          className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:px-6"
          role="status"
          aria-label="Archived implementation notice"
        >
          <p className="text-sm font-semibold text-amber-900">
            This implementation is archived.
          </p>
          <p className="mt-1 text-sm leading-6 text-amber-800">
            It is hidden from active Clients and Dashboard views until it is
            restored.
          </p>
        </section>
      ) : null}

      <section
        aria-labelledby="implementation-overview-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <h3
          id="implementation-overview-heading"
          className="text-lg font-semibold tracking-tight text-slate-900"
        >
          Implementation Overview
        </h3>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {overviewItems.map((item) => (
            <div key={item.label} className="rounded-lg bg-slate-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {item.label}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-labelledby="implementation-stages-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div>
          <h3
            id="implementation-stages-heading"
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            Implementation Stages
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Stage status based on the implementation’s current position.
          </p>
        </div>

        <ol className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {stages.map((stage, index) => (
            <li
              key={stage.stage}
              className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {stage.stage}
                </span>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${stageStatusStyles[stage.status]}`}
              >
                {stage.status}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section
        aria-labelledby="implementation-tasks-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3
              id="implementation-tasks-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              Tasks
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Tasks linked to this client implementation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-slate-300">
              <input
                type="checkbox"
                checked={includeArchivedTasks}
                onChange={(event) =>
                  setIncludeArchivedTasks(event.target.checked)
                }
                className="size-4 rounded border-slate-300 accent-brand-600"
              />
              <span className="whitespace-nowrap">Include Archived</span>
            </label>
            {!isArchived ? (
              <button
                type="button"
                onClick={() => setNewTaskModalOpen(true)}
                className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                New Task
              </button>
            ) : null}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] table-fixed border-collapse text-left xl:min-w-0">
            <caption className="sr-only">
              Tasks for {implementation.client}
            </caption>
            <colgroup>
              <col className={isArchived ? "w-[28%]" : "w-[21%]"} />
              <col className={isArchived ? "w-[15%]" : "w-[12%]"} />
              <col className={isArchived ? "w-[16%]" : "w-[13%]"} />
              <col className={isArchived ? "w-[10%]" : "w-[9%]"} />
              <col className={isArchived ? "w-[17%]" : "w-[15%]"} />
              <col className={isArchived ? "w-[14%]" : "w-[13%]"} />
              {!isArchived ? <col className="w-[17%]" /> : null}
            </colgroup>
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {["Task", "Stage", "Owner", "Priority", "Due Date", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ),
                )}
                {!isArchived ? (
                  <th
                    scope="col"
                    className="px-3 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Actions
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleImplementationTasks.length > 0 ? (
                visibleImplementationTasks.map((task) => {
                  const overdue = isTaskOverdue(task, currentTaskDate);

                  return (
                    <tr
                      key={task.id}
                      className={task.status === "Blocked" ? "bg-rose-50/50" : ""}
                    >
                      <th
                        scope="row"
                        className="break-words px-3 py-4 text-sm font-semibold text-slate-900"
                      >
                        <span className="flex items-center gap-2">
                          <span>{task.title}</span>
                          {task.archived ? (
                            <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                              Archived
                            </span>
                          ) : null}
                        </span>
                      </th>
                      <td className="break-words px-3 py-4 text-sm text-slate-600">
                        {task.stage}
                      </td>
                      <td className="break-words px-3 py-4 text-sm text-slate-600">
                        {task.owner}
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${taskPriorityStyles[task.priority]}`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td
                        className={`px-3 py-4 text-sm ${overdue ? "font-semibold text-rose-700" : "text-slate-600"}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <time dateTime={task.dueDate}>
                            {formatTaskDueDate(task.dueDate)}
                          </time>
                          {overdue ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rose-700">
                              Overdue
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${taskStatusStyles[task.status]}`}
                        >
                          {task.status}
                        </span>
                      </td>
                      {!isArchived ? (
                        <td className="px-3 py-4 text-right">
                          {task.archived ? (
                            <button
                              type="button"
                              onClick={() =>
                                setTaskArchiveAction({
                                  action: "restore",
                                  taskId: task.id,
                                })
                              }
                              className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                            >
                              Restore
                            </button>
                          ) : (
                            <div className="flex flex-wrap justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setEditingTaskId(task.id)}
                                className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setTaskArchiveAction({
                                    action: "archive",
                                    taskId: task.id,
                                  })
                                }
                                className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 hover:text-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                              >
                                Archive
                              </button>
                            </div>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={isArchived ? 6 : 7} className="px-6 py-12 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      {implementationTasks.length > 0
                        ? "No active tasks"
                        : "No tasks yet"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {implementationTasks.length > 0
                        ? "Enable Include Archived to view archived tasks."
                        : "No tasks are linked to this implementation."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-labelledby="implementation-risks-issues-heading"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3
              id="implementation-risks-issues-heading"
              className="text-lg font-semibold tracking-tight text-slate-900"
            >
              Risks &amp; Issues
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Project risks, active issues, and mitigation plans.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-slate-300">
              <input
                type="checkbox"
                checked={includeArchivedRiskIssues}
                onChange={(event) =>
                  setIncludeArchivedRiskIssues(event.target.checked)
                }
                className="size-4 rounded border-slate-300 accent-brand-600"
              />
              <span className="whitespace-nowrap">Include Archived</span>
            </label>
            {!isArchived ? (
              <button
                type="button"
                onClick={() => setNewRiskIssueModalOpen(true)}
                className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                New Risk or Issue
              </button>
            ) : null}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] table-fixed border-collapse text-left xl:min-w-0">
            <caption className="sr-only">
              Risks and issues for {implementation.client}
            </caption>
            <colgroup>
              <col className={isArchived ? "w-[23%]" : "w-[18%]"} />
              <col className={isArchived ? "w-[10%]" : "w-[8%]"} />
              <col className={isArchived ? "w-[11%]" : "w-[10%]"} />
              <col className={isArchived ? "w-[13%]" : "w-[11%]"} />
              <col className={isArchived ? "w-[14%]" : "w-[12%]"} />
              <col className={isArchived ? "w-[29%]" : "w-[25%]"} />
              {!isArchived ? <col className="w-[16%]" /> : null}
            </colgroup>
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                {[
                  "Title",
                  "Type",
                  "Priority",
                  "Owner",
                  "Status",
                  "Mitigation Plan",
                  ...(!isArchived ? ["Actions"] : []),
                ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className={`px-3 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 ${heading === "Actions" ? "text-right" : ""}`}
                    >
                      {heading}
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleImplementationRiskIssues.length > 0 ? (
                visibleImplementationRiskIssues.map((record) => (
                  <tr key={record.id}>
                    <th
                      scope="row"
                      className="break-words px-3 py-4 text-sm font-semibold leading-5 text-slate-900"
                    >
                      <span className="flex items-center gap-2">
                        <span>{record.title}</span>
                        {record.archived ? (
                          <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                            Archived
                          </span>
                        ) : null}
                      </span>
                    </th>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssueTypeStyles[record.type]}`}
                      >
                        {record.type}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssuePriorityStyles[record.priority]}`}
                      >
                        {record.priority}
                      </span>
                    </td>
                    <td className="break-words px-3 py-4 text-sm text-slate-600">
                      {record.owner}
                    </td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssueStatusStyles[record.status]}`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="break-words px-3 py-4 text-sm leading-5 text-slate-600">
                      {record.mitigationPlan}
                    </td>
                    {!isArchived ? (
                      <td className="px-3 py-4 text-right">
                        {record.archived ? (
                          <button
                            type="button"
                            onClick={() =>
                              setRiskIssueArchiveAction({
                                action: "restore",
                                recordId: record.id,
                              })
                            }
                            className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                          >
                            Restore
                          </button>
                        ) : (
                          <div className="flex flex-wrap justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingRiskIssueId(record.id)}
                              className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setRiskIssueArchiveAction({
                                  action: "archive",
                                  recordId: record.id,
                                })
                              }
                              className="rounded-md px-2.5 py-1.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 hover:text-rose-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                            >
                              Archive
                            </button>
                          </div>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={isArchived ? 6 : 7}
                    className="px-6 py-12 text-center"
                  >
                    <p className="text-sm font-semibold text-slate-700">
                      {implementationRiskIssues.length > 0
                        ? "No active risks or issues"
                        : "No risks or issues yet"}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {implementationRiskIssues.length > 0
                        ? "Enable Include Archived to view archived records."
                        : "No risks or issues are linked to this implementation."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editModalOpen && !isArchived ? (
        <EditImplementationModal
          implementation={implementation}
          onClose={() => setEditModalOpen(false)}
        />
      ) : null}

      {archiveAction ? (
        <ImplementationArchiveModal
          action={archiveAction}
          implementation={implementation}
          onClose={() => setArchiveAction(null)}
        />
      ) : null}

      {newTaskModalOpen && !isArchived ? (
        <NewTaskModal
          implementation={implementation}
          onClose={() => setNewTaskModalOpen(false)}
        />
      ) : null}

      {newRiskIssueModalOpen && !isArchived ? (
        <NewRiskIssueModal
          implementation={implementation}
          onClose={() => setNewRiskIssueModalOpen(false)}
        />
      ) : null}

      {editingRiskIssue && editingRiskIssue.archived !== true && !isArchived ? (
        <EditRiskIssueModal
          record={editingRiskIssue}
          onClose={() => setEditingRiskIssueId(null)}
        />
      ) : null}

      {riskIssueArchiveAction && archiveRiskIssue && !isArchived ? (
        <RiskIssueArchiveModal
          action={riskIssueArchiveAction.action}
          record={archiveRiskIssue}
          onClose={() => setRiskIssueArchiveAction(null)}
        />
      ) : null}

      {editingTask && editingTask.archived !== true && !isArchived ? (
        <EditTaskModal
          task={editingTask}
          onClose={() => setEditingTaskId(null)}
        />
      ) : null}

      {taskArchiveAction && archiveTask && !isArchived ? (
        <TaskArchiveModal
          action={taskArchiveAction.action}
          task={archiveTask}
          onClose={() => setTaskArchiveAction(null)}
        />
      ) : null}
    </div>
  );
}
