"use client";

import { useState } from "react";
import {
  formatTargetGoLive,
  implementationHealthStatuses,
  type Implementation,
  type ImplementationHealth,
} from "@/lib/implementations";
import {
  type PublishedReportCommentary,
  type PublishedReportSnapshot,
} from "@/lib/published-reports";
import {
  riskIssuePriorityStyles,
  riskIssueStatusStyles,
  riskIssueTypeStyles,
} from "@/lib/risks-issues";
import { formatTaskDueDate, taskStatusStyles } from "@/lib/tasks";

const allClientsValue = "all-clients";
const healthOptions = [
  "All Health Statuses",
  ...implementationHealthStatuses,
] as const;
const projectStatusOptions = [
  "All Projects",
  "Active Projects",
  "Archived Projects",
] as const;

type HealthFilter = (typeof healthOptions)[number];
type ProjectStatusFilter = (typeof projectStatusOptions)[number];

const healthStyles: Record<ImplementationHealth, string> = {
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "On Track": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Delayed: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const attentionReasonStyles = {
  Blocked: "bg-orange-100 text-orange-700 ring-orange-600/20",
  Overdue: "bg-amber-100 text-amber-700 ring-amber-600/20",
  "Blocked and overdue": "bg-rose-100 text-rose-700 ring-rose-600/20",
} as const;

const decisionStyles = {
  "Blocked task": "bg-orange-100 text-orange-700 ring-orange-600/20",
  "High-priority risk": "bg-violet-100 text-violet-700 ring-violet-600/20",
  "High-priority issue":
    "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-600/20",
} as const;

const longDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
});

const monthDayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function isoDateToLocalDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatReportingPeriod(startDate: string, endDate: string) {
  const start = isoDateToLocalDate(startDate);
  const end = isoDateToLocalDate(endDate);

  if (start.getFullYear() !== end.getFullYear()) {
    return `${longDateFormatter.format(start)}–${longDateFormatter.format(end)}`;
  }

  if (start.getMonth() !== end.getMonth()) {
    return `${monthDayFormatter.format(start)}–${monthDayFormatter.format(end)}, ${end.getFullYear()}`;
  }

  return `${monthFormatter.format(start)} ${start.getDate()}–${end.getDate()}, ${end.getFullYear()}`;
}

function formatSnapshotReference(snapshotId: string) {
  const compactId = snapshotId.replace(/[^a-zA-Z0-9]/g, "");
  const reference = compactId.slice(-8) || "snapshot";

  return `LT-${reference.toUpperCase()}`;
}

function getCommentarySections(commentary: PublishedReportCommentary) {
  return [
    {
      key: "executive-summary",
      title: "Executive Summary",
      content: commentary.executiveSummary,
    },
    {
      key: "progress-commentary",
      title: "Progress Commentary",
      content: commentary.progressCommentary,
    },
    {
      key: "risk-issue-commentary",
      title: "Risk and Issue Commentary",
      content: commentary.riskIssueCommentary,
    },
    {
      key: "decision-request",
      title: "Decision Request",
      content: commentary.decisionRequest,
    },
    {
      key: "next-steps-commentary",
      title: "Next Steps Commentary",
      content: commentary.nextStepsCommentary,
    },
  ].filter((section) => section.content.trim().length > 0);
}

function SnapshotTaskSection({
  title,
  tasks,
}: {
  title: string;
  tasks: PublishedReportSnapshot["completedTasks"];
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      </div>
      <div className="px-5 py-4">
        {tasks.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-5 text-slate-800">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {task.stage} · Owner: {task.owner} · Due{" "}
                    <time dateTime={task.dueDate}>
                      {formatTaskDueDate(task.dueDate)}
                    </time>
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${taskStatusStyles[task.status]}`}
                >
                  {task.status}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-medium text-slate-500">None</p>
        )}
      </div>
    </section>
  );
}

function SnapshotBlockedOverdueSection({
  items,
}: {
  items: PublishedReportSnapshot["blockedOverdueItems"];
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">
          Blocked and Overdue
        </h4>
      </div>
      <div className="px-5 py-4">
        {items.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {items.map(({ task, reason }) => (
              <li
                key={task.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-5 text-slate-800">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Owner: {task.owner} · Due{" "}
                    <time dateTime={task.dueDate}>
                      {formatTaskDueDate(task.dueDate)}
                    </time>
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${attentionReasonStyles[reason]}`}
                >
                  {reason}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-medium text-slate-500">None</p>
        )}
      </div>
    </section>
  );
}

function SnapshotRiskIssueSection({
  records,
}: {
  records: PublishedReportSnapshot["activeRiskIssues"];
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">
          Active Risks and Issues
        </h4>
      </div>
      {records.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <caption className="sr-only">
              Risks and issues stored in this published report
            </caption>
            <thead>
              <tr className="border-b border-slate-200">
                {[
                  "Title",
                  "Type",
                  "Priority",
                  "Status",
                  "Owner",
                  "Mitigation or Resolution Plan",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {records.map((record) => (
                <tr key={record.id}>
                  <th
                    scope="row"
                    className="min-w-64 px-5 py-4 text-sm font-semibold text-slate-800"
                  >
                    {record.title}
                  </th>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssueTypeStyles[record.type]}`}
                    >
                      {record.type}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssuePriorityStyles[record.priority]}`}
                    >
                      {record.priority}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${riskIssueStatusStyles[record.status]}`}
                    >
                      {record.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                    {record.owner}
                  </td>
                  <td className="min-w-80 px-5 py-4 text-sm leading-5 text-slate-600">
                    {record.mitigationPlan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 py-4 text-sm font-medium text-slate-500">None</p>
      )}
    </section>
  );
}

function SnapshotDecisionsSection({
  decisions,
}: {
  decisions: PublishedReportSnapshot["decisionsNeeded"];
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">
          Decisions Needed
        </h4>
      </div>
      <div className="px-5 py-4">
        {decisions.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {decisions.map((decision) => (
              <li
                key={decision.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-5 text-slate-800">
                    {decision.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Owner: {decision.owner}
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${decisionStyles[decision.label]}`}
                >
                  {decision.label}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm font-medium text-slate-500">None</p>
        )}
      </div>
    </section>
  );
}

function SnapshotCommentary({
  commentary,
}: {
  commentary: PublishedReportCommentary;
}) {
  const sections = getCommentarySections(commentary);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">PM Commentary</h4>
      </div>
      {sections.length > 0 ? (
        <div className="grid gap-px bg-slate-200 lg:grid-cols-2">
          {sections.map((section) => (
            <article key={section.key} className="bg-white px-5 py-4 sm:px-6">
              <h5 className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                {section.title}
              </h5>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                {section.content}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="px-5 py-4 text-sm font-medium text-slate-500">None</p>
      )}
    </section>
  );
}

function SnapshotProjectSnapshot({
  snapshot,
}: {
  snapshot: PublishedReportSnapshot;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
        <h4 className="text-sm font-semibold text-slate-800">
          Project Snapshot
        </h4>
      </div>
      <dl className="grid gap-px bg-slate-200 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Current Stage
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">
            {snapshot.stage}
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Project Health
          </dt>
          <dd className="mt-1.5">
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[snapshot.health]}`}
            >
              {snapshot.health}
            </span>
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Project Manager
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">
            {snapshot.manager}
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Target Go-Live Date
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">
            <time dateTime={snapshot.targetGoLive}>
              {formatTargetGoLive(snapshot.targetGoLive)}
            </time>
          </dd>
        </div>
        <div className="bg-white px-5 py-4 sm:col-span-2 xl:col-span-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Progress
          </dt>
          <dd className="mt-3 flex items-center gap-3">
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200"
              role="progressbar"
              aria-label={`${snapshot.clientName} progress at publication`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={snapshot.progress}
            >
              <div
                className="h-full rounded-full bg-brand-600"
                style={{ width: `${snapshot.progress}%` }}
              />
            </div>
            <span className="w-11 text-right text-sm font-semibold tabular-nums text-slate-700">
              {snapshot.progress}%
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function PublishedReportsHistory({
  implementations,
  snapshots,
  selectedSnapshotId,
  onSelectSnapshot,
}: {
  implementations: readonly Implementation[];
  snapshots: readonly PublishedReportSnapshot[];
  selectedSnapshotId: string | null;
  onSelectSnapshot: (snapshotId: string) => void;
}) {
  const [clientFilter, setClientFilter] = useState(allClientsValue);
  const [healthFilter, setHealthFilter] =
    useState<HealthFilter>("All Health Statuses");
  const [projectStatusFilter, setProjectStatusFilter] =
    useState<ProjectStatusFilter>("All Projects");
  const handlePrint = () => {
    window.print();
  };
  const implementationsById = new Map(
    implementations.map((implementation) => [
      implementation.id,
      implementation,
    ]),
  );
  const snapshotRows = snapshots
    .map((snapshot) => {
      const linkedImplementation = implementationsById.get(
        snapshot.implementationId,
      );
      const isArchived = linkedImplementation
        ? linkedImplementation.archived === true
        : snapshot.archivedAtPublication;

      return { snapshot, isArchived };
    })
    .sort((firstRow, secondRow) => {
      const periodOrder = secondRow.snapshot.reportingPeriodStart.localeCompare(
        firstRow.snapshot.reportingPeriodStart,
      );

      return periodOrder !== 0
        ? periodOrder
        : secondRow.snapshot.publishedAt.localeCompare(
            firstRow.snapshot.publishedAt,
          );
    });
  const clientOptions = Array.from(
    new Set(snapshotRows.map((row) => row.snapshot.clientName)),
  ).sort((firstClient, secondClient) =>
    firstClient.localeCompare(secondClient),
  );
  const effectiveClientFilter =
    clientFilter === allClientsValue || clientOptions.includes(clientFilter)
      ? clientFilter
      : allClientsValue;
  const filteredRows = snapshotRows.filter(({ snapshot, isArchived }) => {
    const matchesClient =
      effectiveClientFilter === allClientsValue ||
      snapshot.clientName === effectiveClientFilter;
    const matchesHealth =
      healthFilter === "All Health Statuses" ||
      snapshot.health === healthFilter;
    const matchesProjectStatus =
      projectStatusFilter === "All Projects" ||
      (projectStatusFilter === "Archived Projects" && isArchived) ||
      (projectStatusFilter === "Active Projects" && !isArchived);

    return matchesClient && matchesHealth && matchesProjectStatus;
  });
  const selectedRow =
    filteredRows.find((row) => row.snapshot.id === selectedSnapshotId) ??
    filteredRows[0] ??
    null;
  const summaryCards = [
    {
      label: "Total Reports",
      value: filteredRows.length,
      accent: "bg-brand-500",
    },
    {
      label: "At Risk or Delayed",
      value: filteredRows.filter(
        ({ snapshot }) =>
          snapshot.health === "At Risk" || snapshot.health === "Delayed",
      ).length,
      accent: "bg-rose-500",
    },
    {
      label: "Decisions Needed",
      value: filteredRows.filter(
        ({ snapshot }) => snapshot.decisionsNeeded.length > 0,
      ).length,
      accent: "bg-amber-500",
    },
  ] as const;

  return (
    <>
      <section aria-label="Published report summary">
        <div className="grid gap-4 sm:grid-cols-3">
          {summaryCards.map((card) => (
            <article
              key={card.label}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <span
                className={`absolute inset-x-0 top-0 h-1 ${card.accent}`}
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Published report filters">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Client
            </span>
            <select
              value={effectiveClientFilter}
              onChange={(event) => setClientFilter(event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              <option value={allClientsValue}>All Clients</option>
              {clientOptions.map((client) => (
                <option key={client} value={client}>
                  {client}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Project Health
            </span>
            <select
              value={healthFilter}
              onChange={(event) =>
                setHealthFilter(event.target.value as HealthFilter)
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {healthOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Project Status
            </span>
            <select
              value={projectStatusFilter}
              onChange={(event) =>
                setProjectStatusFilter(
                  event.target.value as ProjectStatusFilter,
                )
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {projectStatusOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section aria-labelledby="published-report-list-heading">
        <h3 id="published-report-list-heading" className="sr-only">
          Published weekly report history
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] table-fixed border-collapse text-left xl:min-w-0">
              <caption className="sr-only">
                Published reports matching the selected filters
              </caption>
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
                <col className="w-[17%]" />
                <col className="w-[19%]" />
              </colgroup>
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  {[
                    "Client",
                    "Reporting Period",
                    "Project Health",
                    "Current Stage",
                    "Project Manager",
                    "Published Date",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:px-4"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.length > 0 ? (
                  filteredRows.map(({ snapshot, isArchived }) => {
                    const isSelected = selectedRow?.snapshot.id === snapshot.id;

                    return (
                      <tr
                        key={snapshot.id}
                        aria-selected={isSelected}
                        className={isSelected ? "bg-brand-50/60" : "bg-white"}
                      >
                        <th scope="row" className="px-3 py-4 lg:px-4">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => onSelectSnapshot(snapshot.id)}
                            className="rounded text-left text-sm font-semibold text-slate-900 outline-none hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                          >
                            <span className="flex flex-wrap items-center gap-2">
                              <span>{snapshot.clientName}</span>
                              {isArchived ? (
                                <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                                  Archived
                                </span>
                              ) : null}
                            </span>
                          </button>
                        </th>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {formatReportingPeriod(
                            snapshot.reportingPeriodStart,
                            snapshot.reportingPeriodEnd,
                          )}
                        </td>
                        <td className="px-3 py-4 lg:px-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[snapshot.health]}`}
                          >
                            {snapshot.health}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {snapshot.stage}
                        </td>
                        <td className="break-words px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {snapshot.manager}
                        </td>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          <time dateTime={snapshot.publishedAt}>
                            {longDateFormatter.format(
                              new Date(snapshot.publishedAt),
                            )}
                          </time>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No published reports match your filters
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Published snapshots will appear here when available.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {selectedRow ? (
        <section
          aria-labelledby="published-report-preview-heading"
          className="published-report-print-root space-y-4"
        >
          <header className="published-report-print-header hidden">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-brand-700">
              LaunchTrack
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Weekly Status Report
            </h2>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-semibold text-slate-900">
                {selectedRow.snapshot.clientName}
              </h3>
              <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                Published
              </span>
              {selectedRow.isArchived ? (
                <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-500/20">
                  Archived Project
                </span>
              ) : null}
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div>
                <dt className="font-semibold text-slate-700">
                  Reporting period
                </dt>
                <dd className="text-slate-600">
                  {formatReportingPeriod(
                    selectedRow.snapshot.reportingPeriodStart,
                    selectedRow.snapshot.reportingPeriodEnd,
                  )}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Published</dt>
                <dd className="text-slate-600">
                  <time dateTime={selectedRow.snapshot.publishedAt}>
                    {dateTimeFormatter.format(
                      new Date(selectedRow.snapshot.publishedAt),
                    )}
                  </time>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-700">Published by</dt>
                <dd className="text-slate-600">
                  {selectedRow.snapshot.publishedBy}
                </dd>
              </div>
            </dl>
            <p className="mt-4 border-t border-slate-200 pt-3 text-sm font-semibold text-slate-700">
              Published historical snapshot — read-only
            </p>
          </header>

          <div className="published-report-screen-header overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                  Published Report
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3
                    id="published-report-preview-heading"
                    className="text-lg font-semibold tracking-tight text-slate-900"
                  >
                    {selectedRow.snapshot.clientName}
                  </h3>
                  <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    Published
                  </span>
                  {selectedRow.isArchived ? (
                    <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                      Archived
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {formatReportingPeriod(
                    selectedRow.snapshot.reportingPeriodStart,
                    selectedRow.snapshot.reportingPeriodEnd,
                  )}
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 sm:items-end">
                <div className="rounded-lg bg-emerald-50 px-3.5 py-3 text-xs leading-5 text-emerald-900/80 ring-1 ring-inset ring-emerald-600/15">
                  <p>
                    Published{" "}
                    <time dateTime={selectedRow.snapshot.publishedAt}>
                      {dateTimeFormatter.format(
                        new Date(selectedRow.snapshot.publishedAt),
                      )}
                    </time>
                  </p>
                  <p>Published by {selectedRow.snapshot.publishedBy}</p>
                </div>
                <button
                  type="button"
                  onClick={handlePrint}
                  aria-label={`Print or save the published ${selectedRow.snapshot.clientName} weekly status report as PDF`}
                  className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Print / Save PDF
                </button>
              </div>
            </div>
            <p className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-600 sm:px-6">
              This is a published historical snapshot and cannot be edited.
            </p>
          </div>

          <SnapshotProjectSnapshot snapshot={selectedRow.snapshot} />

          <div className="grid gap-4 lg:grid-cols-2">
            <SnapshotTaskSection
              title="Completed Tasks"
              tasks={selectedRow.snapshot.completedTasks}
            />
            <SnapshotTaskSection
              title="In Progress"
              tasks={selectedRow.snapshot.inProgressTasks}
            />
            <div className="lg:col-span-2">
              <SnapshotBlockedOverdueSection
                items={selectedRow.snapshot.blockedOverdueItems}
              />
            </div>
          </div>

          <SnapshotRiskIssueSection
            records={selectedRow.snapshot.activeRiskIssues}
          />

          <SnapshotDecisionsSection
            decisions={selectedRow.snapshot.decisionsNeeded}
          />

          <SnapshotTaskSection
            title="Next Steps"
            tasks={selectedRow.snapshot.nextSteps}
          />

          <SnapshotCommentary commentary={selectedRow.snapshot.commentary} />

          <footer className="published-report-print-footer hidden">
            <span>
              {selectedRow.snapshot.clientName} ·{" "}
              {formatReportingPeriod(
                selectedRow.snapshot.reportingPeriodStart,
                selectedRow.snapshot.reportingPeriodEnd,
              )}
            </span>
            <span>
              Published Report · Ref{" "}
              {formatSnapshotReference(selectedRow.snapshot.id)}
            </span>
          </footer>
        </section>
      ) : null}
    </>
  );
}
