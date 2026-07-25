"use client";

import { useState } from "react";
import { EditReportDraftModal } from "@/components/edit-report-draft-modal";
import { PublishReportModal } from "@/components/publish-report-modal";
import { PublishedReportsHistory } from "@/components/published-reports-history";
import {
  formatTargetGoLive,
  implementationHealthStatuses,
  useImplementations,
  type Implementation,
  type ImplementationHealth,
} from "@/lib/implementations";
import {
  useReportNarrativeDrafts,
  type ReportNarrativeDraft,
} from "@/lib/report-drafts";
import {
  usePublishedReportSnapshots,
  type PublishedReportSnapshotInput,
} from "@/lib/published-reports";
import {
  riskIssuePriorityStyles,
  riskIssueStatusStyles,
  riskIssueTypeStyles,
  useRiskIssueRecords,
  type RiskIssueRecord,
} from "@/lib/risks-issues";
import {
  formatTaskDueDate,
  isTaskOverdue,
  taskStatusStyles,
  useBrowserTaskDate,
  useTasks,
  type ImplementationTask,
} from "@/lib/tasks";

const allClientsValue = "all-clients";
const healthOptions = [
  "All Health Statuses",
  ...implementationHealthStatuses,
] as const;

type HealthFilter = (typeof healthOptions)[number];
type ReportView = "current" | "published";
type AttentionReason = "Blocked" | "Overdue" | "Blocked and overdue";
type BlockedOverdueItem = {
  task: ImplementationTask;
  reason: AttentionReason;
};
type DecisionItem = {
  id: string;
  title: string;
  owner: string;
  label: "Blocked task" | "High-priority risk" | "High-priority issue";
};
type GeneratedReport = {
  implementation: Implementation;
  completedTasks: readonly ImplementationTask[];
  inProgressTasks: readonly ImplementationTask[];
  blockedOverdueItems: readonly BlockedOverdueItem[];
  activeRiskIssues: readonly RiskIssueRecord[];
  decisionsNeeded: readonly DecisionItem[];
  nextSteps: readonly ImplementationTask[];
};

const healthStyles: Record<ImplementationHealth, string> = {
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "On Track": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Delayed: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const attentionReasonStyles: Record<AttentionReason, string> = {
  Blocked: "bg-orange-100 text-orange-700 ring-orange-600/20",
  Overdue: "bg-amber-100 text-amber-700 ring-amber-600/20",
  "Blocked and overdue": "bg-rose-100 text-rose-700 ring-rose-600/20",
};

const decisionLabelStyles: Record<DecisionItem["label"], string> = {
  "Blocked task": "bg-orange-100 text-orange-700 ring-orange-600/20",
  "High-priority risk": "bg-violet-100 text-violet-700 ring-violet-600/20",
  "High-priority issue":
    "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-600/20",
};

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

const lastEditedFormatter = new Intl.DateTimeFormat("en-US", {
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

function localDateToIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatCurrentDate(currentDate: string) {
  return currentDate
    ? longDateFormatter.format(isoDateToLocalDate(currentDate))
    : "—";
}

function getReportingPeriod(currentDate: string) {
  if (!currentDate) {
    return {
      startDate: "",
      endDate: "",
      label: "Current reporting period",
    };
  }

  const current = isoDateToLocalDate(currentDate);
  const daysSinceMonday = (current.getDay() + 6) % 7;
  const monday = new Date(
    current.getFullYear(),
    current.getMonth(),
    current.getDate() - daysSinceMonday,
  );
  const friday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 4,
  );

  let label: string;

  if (monday.getFullYear() !== friday.getFullYear()) {
    label = `${longDateFormatter.format(monday)}–${longDateFormatter.format(friday)}`;
  } else if (monday.getMonth() !== friday.getMonth()) {
    label = `${monthDayFormatter.format(monday)}–${monthDayFormatter.format(friday)}, ${friday.getFullYear()}`;
  } else {
    label = `${monthFormatter.format(monday)} ${monday.getDate()}–${friday.getDate()}, ${friday.getFullYear()}`;
  }

  return {
    startDate: localDateToIso(monday),
    endDate: localDateToIso(friday),
    label,
  };
}

function getNarrativeSections(draft: ReportNarrativeDraft) {
  return [
    {
      key: "executive-summary",
      title: "Executive Summary",
      content: draft.executiveSummary,
    },
    {
      key: "progress-commentary",
      title: "Progress Commentary",
      content: draft.progressCommentary,
    },
    {
      key: "risk-issue-commentary",
      title: "Risk and Issue Commentary",
      content: draft.riskIssueCommentary,
    },
    {
      key: "decision-request",
      title: "Decision Request",
      content: draft.decisionRequest,
    },
    {
      key: "next-steps-commentary",
      title: "Next Steps Commentary",
      content: draft.nextStepsCommentary,
    },
  ].filter((section) => section.content.trim().length > 0);
}

function copyTaskForSnapshot(task: ImplementationTask) {
  return {
    id: task.id,
    implementationId: task.implementationId,
    title: task.title,
    owner: task.owner,
    stage: task.stage,
    priority: task.priority,
    dueDate: task.dueDate,
    status: task.status,
  };
}

function copyRiskIssueForSnapshot(record: RiskIssueRecord) {
  return {
    id: record.id,
    implementationId: record.implementationId,
    title: record.title,
    type: record.type,
    priority: record.priority,
    owner: record.owner,
    status: record.status,
    mitigationPlan: record.mitigationPlan,
  };
}

function createPublishedSnapshotInput(
  report: GeneratedReport,
  narrativeDraft: ReportNarrativeDraft | undefined,
  reportingPeriod: ReturnType<typeof getReportingPeriod>,
): PublishedReportSnapshotInput {
  const { implementation } = report;

  return {
    implementationId: implementation.id,
    clientName: implementation.client,
    reportingPeriodStart: reportingPeriod.startDate,
    reportingPeriodEnd: reportingPeriod.endDate,
    publishedBy: implementation.manager,
    stage: implementation.stage,
    health: implementation.health,
    manager: implementation.manager,
    targetGoLive: implementation.targetGoLive,
    progress: implementation.progress,
    completedTasks: report.completedTasks.map(copyTaskForSnapshot),
    inProgressTasks: report.inProgressTasks.map(copyTaskForSnapshot),
    blockedOverdueItems: report.blockedOverdueItems.map((item) => ({
      task: copyTaskForSnapshot(item.task),
      reason: item.reason,
    })),
    activeRiskIssues: report.activeRiskIssues.map(copyRiskIssueForSnapshot),
    decisionsNeeded: report.decisionsNeeded.map((decision) => ({
      ...decision,
    })),
    nextSteps: report.nextSteps.map(copyTaskForSnapshot),
    commentary: {
      executiveSummary: narrativeDraft?.executiveSummary ?? "",
      progressCommentary: narrativeDraft?.progressCommentary ?? "",
      riskIssueCommentary: narrativeDraft?.riskIssueCommentary ?? "",
      decisionRequest: narrativeDraft?.decisionRequest ?? "",
      nextStepsCommentary: narrativeDraft?.nextStepsCommentary ?? "",
    },
    archivedAtPublication: implementation.archived === true,
  };
}

function isActiveRiskIssue(record: RiskIssueRecord) {
  if (record.archived === true) {
    return false;
  }

  return record.type === "Risk"
    ? record.status !== "Closed"
    : record.status !== "Resolved";
}

function getBlockedOverdueReason(
  task: ImplementationTask,
  currentDate: string,
): AttentionReason | null {
  if (task.archived === true || task.status === "Complete") {
    return null;
  }

  const blocked = task.status === "Blocked";
  const overdue = isTaskOverdue(task, currentDate);

  if (blocked && overdue) {
    return "Blocked and overdue";
  }

  if (blocked) {
    return "Blocked";
  }

  if (overdue) {
    return "Overdue";
  }

  return null;
}

function generateReport(
  implementation: Implementation,
  tasks: readonly ImplementationTask[],
  riskIssueRecords: readonly RiskIssueRecord[],
  currentDate: string,
): GeneratedReport {
  const activeTasks = tasks.filter(
    (task) =>
      task.implementationId === implementation.id && task.archived !== true,
  );
  const activeRiskIssues = riskIssueRecords.filter(
    (record) =>
      record.implementationId === implementation.id &&
      isActiveRiskIssue(record),
  );
  const blockedOverdueByTaskId = new Map<string, BlockedOverdueItem>();

  for (const task of activeTasks) {
    const reason = getBlockedOverdueReason(task, currentDate);

    if (reason && !blockedOverdueByTaskId.has(task.id)) {
      blockedOverdueByTaskId.set(task.id, { task, reason });
    }
  }

  const decisionsById = new Map<string, DecisionItem>();

  for (const task of activeTasks) {
    if (task.status === "Blocked") {
      decisionsById.set(`task:${task.id}`, {
        id: `task:${task.id}`,
        title: task.title,
        owner: task.owner,
        label: "Blocked task",
      });
    }
  }

  for (const record of activeRiskIssues) {
    if (record.priority !== "High") {
      continue;
    }

    decisionsById.set(`risk-issue:${record.id}`, {
      id: `risk-issue:${record.id}`,
      title: record.title,
      owner: record.owner,
      label:
        record.type === "Risk"
          ? "High-priority risk"
          : "High-priority issue",
    });
  }

  return {
    implementation,
    completedTasks: activeTasks.filter((task) => task.status === "Complete"),
    inProgressTasks: activeTasks.filter(
      (task) => task.status === "In Progress",
    ),
    blockedOverdueItems: Array.from(blockedOverdueByTaskId.values()),
    activeRiskIssues,
    decisionsNeeded: Array.from(decisionsById.values()),
    nextSteps: activeTasks
      .filter(
        (task) =>
          task.status === "Not Started" ||
          task.status === "In Progress" ||
          task.status === "Blocked",
      )
      .sort((firstTask, secondTask) =>
        firstTask.dueDate.localeCompare(secondTask.dueDate),
      )
      .slice(0, 5),
  };
}

function TaskSection({
  title,
  tasks,
}: {
  title: string;
  tasks: readonly ImplementationTask[];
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

function BlockedOverdueSection({
  items,
}: {
  items: readonly BlockedOverdueItem[];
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

function RiskIssueSection({
  records,
}: {
  records: readonly RiskIssueRecord[];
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
              Active risks and issues in this generated report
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

function DecisionsSection({
  decisions,
}: {
  decisions: readonly DecisionItem[];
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
                  className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${decisionLabelStyles[decision.label]}`}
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

function ProjectSnapshot({ report }: { report: GeneratedReport }) {
  const { implementation } = report;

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
            {implementation.stage}
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Project Health
          </dt>
          <dd className="mt-1.5">
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[implementation.health]}`}
            >
              {implementation.health}
            </span>
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Project Manager
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">
            {implementation.manager}
          </dd>
        </div>
        <div className="bg-white px-5 py-4">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Target Go-Live Date
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-slate-800">
            <time dateTime={implementation.targetGoLive}>
              {formatTargetGoLive(implementation.targetGoLive)}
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
            <span className="w-11 text-right text-sm font-semibold tabular-nums text-slate-700">
              {implementation.progress}%
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function ReportsContent() {
  const [reportView, setReportView] = useState<ReportView>("current");
  const [clientFilter, setClientFilter] = useState(allClientsValue);
  const [healthFilter, setHealthFilter] =
    useState<HealthFilter>("All Health Statuses");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [editDraftOpen, setEditDraftOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [selectedImplementationId, setSelectedImplementationId] =
    useState("mock-greentech");
  const [selectedPublishedSnapshotId, setSelectedPublishedSnapshotId] =
    useState<string | null>(null);
  const implementations = useImplementations();
  const tasks = useTasks();
  const riskIssueRecords = useRiskIssueRecords();
  const reportNarrativeDrafts = useReportNarrativeDrafts();
  const publishedSnapshots = usePublishedReportSnapshots();
  const currentDate = useBrowserTaskDate();
  const reportImplementations = includeArchived
    ? implementations
    : implementations.filter(
        (implementation) => implementation.archived !== true,
      );
  const effectiveClientFilter =
    clientFilter === allClientsValue ||
    reportImplementations.some(
      (implementation) => implementation.id === clientFilter,
    )
      ? clientFilter
      : allClientsValue;
  const reportingPeriod = getReportingPeriod(currentDate);
  const lastUpdated = formatCurrentDate(currentDate);
  const generatedReports = reportImplementations.map((implementation) =>
    generateReport(implementation, tasks, riskIssueRecords, currentDate),
  );
  const filteredReports = generatedReports.filter((report) => {
    const matchesClient =
      effectiveClientFilter === allClientsValue ||
      report.implementation.id === effectiveClientFilter;
    const matchesHealth =
      healthFilter === "All Health Statuses" ||
      report.implementation.health === healthFilter;

    return matchesClient && matchesHealth;
  });
  const selectedReport =
    filteredReports.find(
      (report) => report.implementation.id === selectedImplementationId,
    ) ??
    filteredReports[0] ??
    null;
  const selectedNarrativeDraft = selectedReport
    ? reportNarrativeDrafts.find(
        (draft) =>
          draft.implementationId === selectedReport.implementation.id &&
          draft.reportingPeriodStart === reportingPeriod.startDate,
      )
    : undefined;
  const currentPublishedSnapshot = selectedReport
    ? publishedSnapshots.find(
        (snapshot) =>
          snapshot.implementationId === selectedReport.implementation.id &&
          snapshot.reportingPeriodStart === reportingPeriod.startDate,
      )
    : undefined;
  const publishedSnapshotInput =
    selectedReport && reportingPeriod.startDate
      ? createPublishedSnapshotInput(
          selectedReport,
          selectedNarrativeDraft,
          reportingPeriod,
        )
      : undefined;
  const narrativeSections = selectedNarrativeDraft
    ? getNarrativeSections(selectedNarrativeDraft)
    : [];
  const summaryCards = [
    {
      label: "Total Reports",
      value: filteredReports.length,
      accent: "bg-brand-500",
    },
    {
      label: "At Risk or Delayed",
      value: filteredReports.filter(
        (report) =>
          report.implementation.health === "At Risk" ||
          report.implementation.health === "Delayed",
      ).length,
      accent: "bg-rose-500",
    },
    {
      label: "Decisions Needed",
      value: filteredReports.filter(
        (report) => report.decisionsNeeded.length > 0,
      ).length,
      accent: "bg-amber-500",
    },
  ] as const;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Weekly Status Reports
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Review client implementation progress, risks, decisions, and next
          steps.
        </p>
      </header>

      <nav
        aria-label="Report views"
        className="inline-flex w-fit rounded-xl border border-slate-200 bg-slate-100 p-1"
      >
        {[
          { value: "current", label: "Current Drafts" },
          { value: "published", label: "Published History" },
        ].map((option) => {
          const isSelected = reportView === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setReportView(option.value as ReportView)}
              className={`h-9 rounded-lg px-3.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
                isSelected
                  ? "bg-white text-brand-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </nav>

      {reportView === "current" ? (
        <>
          <section aria-label="Report summary">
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

      <section aria-label="Report filters">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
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
              {reportImplementations.map((implementation) => (
                <option key={implementation.id} value={implementation.id}>
                  {implementation.client}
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

          <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 sm:col-span-2">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(event) => setIncludeArchived(event.target.checked)}
              className="size-4 rounded border-slate-300 accent-brand-600"
            />
            <span>Include Archived</span>
          </label>
        </div>
      </section>

      <section aria-labelledby="report-list-heading">
        <h3 id="report-list-heading" className="sr-only">
          Weekly status report list
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] table-fixed border-collapse text-left xl:min-w-0">
              <caption className="sr-only">
                Generated weekly status reports matching the selected filters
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
                    "Last Updated",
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
                {filteredReports.length > 0 ? (
                  filteredReports.map((report) => {
                    const { implementation } = report;
                    const isSelected =
                      selectedReport?.implementation.id === implementation.id;

                    return (
                      <tr
                        key={implementation.id}
                        aria-selected={isSelected}
                        className={isSelected ? "bg-brand-50/60" : "bg-white"}
                      >
                        <th scope="row" className="px-3 py-4 lg:px-4">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() =>
                              setSelectedImplementationId(implementation.id)
                            }
                            className="rounded text-left text-sm font-semibold text-slate-900 outline-none hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                          >
                            <span className="flex flex-wrap items-center gap-2">
                              <span>{implementation.client}</span>
                              {implementation.archived ? (
                                <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                                  Archived
                                </span>
                              ) : null}
                            </span>
                          </button>
                        </th>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {reportingPeriod.label}
                        </td>
                        <td className="px-3 py-4 lg:px-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[implementation.health]}`}
                          >
                            {implementation.health}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {implementation.stage}
                        </td>
                        <td className="break-words px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {implementation.manager}
                        </td>
                        <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                          {currentDate ? (
                            <time dateTime={currentDate}>{lastUpdated}</time>
                          ) : (
                            lastUpdated
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No reports match your filters
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try a different client or project health status.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {selectedReport ? (
        <section aria-labelledby="report-preview-heading" className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                  Report Preview
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h3
                    id="report-preview-heading"
                    className="text-lg font-semibold tracking-tight text-slate-900"
                  >
                    {selectedReport.implementation.client}
                  </h3>
                  {selectedReport.implementation.archived ? (
                    <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                      Archived
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {reportingPeriod.label}
                  {currentDate ? (
                    <>
                      {" "}
                      · Last updated{" "}
                      <time dateTime={currentDate}>{lastUpdated}</time>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="flex max-w-sm flex-col items-start gap-3 sm:items-end">
                <div className="rounded-lg bg-brand-50 px-3.5 py-3 ring-1 ring-inset ring-brand-600/15">
                  <span className="inline-flex rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-600/20">
                    {selectedNarrativeDraft
                      ? "Edited Draft"
                      : "Generated Draft"}
                  </span>
                  <p className="mt-2 text-xs leading-5 text-brand-900/75">
                    This draft is generated from the current implementation,
                    task, and risk data.
                  </p>
                  {selectedNarrativeDraft ? (
                    <p className="mt-1 text-xs leading-5 text-brand-900/75">
                      Project manager commentary was last edited{" "}
                      <time dateTime={selectedNarrativeDraft.lastEditedAt}>
                        {lastEditedFormatter.format(
                          new Date(selectedNarrativeDraft.lastEditedAt),
                        )}
                      </time>
                      .
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {!selectedReport.implementation.archived && currentDate ? (
                    <button
                      type="button"
                      onClick={() => setEditDraftOpen(true)}
                      className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      Edit Draft
                    </button>
                  ) : null}
                  {currentPublishedSnapshot ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPublishedSnapshotId(
                          currentPublishedSnapshot.id,
                        );
                        setReportView("published");
                      }}
                      className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      View Published Report
                    </button>
                  ) : !selectedReport.implementation.archived &&
                    publishedSnapshotInput ? (
                    <button
                      type="button"
                      onClick={() => setPublishModalOpen(true)}
                      className="h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      Publish Report
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
            {currentPublishedSnapshot ? (
              <div className="border-t border-slate-200 bg-emerald-50 px-5 py-3 sm:px-6">
                <p className="text-sm font-semibold text-emerald-800">
                  Published{" "}
                  <time dateTime={currentPublishedSnapshot.publishedAt}>
                    {lastEditedFormatter.format(
                      new Date(currentPublishedSnapshot.publishedAt),
                    )}
                  </time>
                </p>
                <p className="mt-1 text-xs leading-5 text-emerald-800/80">
                  A published snapshot already exists for this reporting period.
                  Changes made to the current draft will not alter the published
                  report.
                </p>
              </div>
            ) : null}
            {selectedReport.implementation.archived ? (
              <p className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-600 sm:px-6">
                This archived implementation report is read-only.
              </p>
            ) : null}
          </div>

          {narrativeSections.length > 0 ? (
            <section
              aria-labelledby="pm-commentary-heading"
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <h4
                  id="pm-commentary-heading"
                  className="text-sm font-semibold text-slate-800"
                >
                  PM Commentary
                </h4>
              </div>
              <div className="grid gap-px bg-slate-200 lg:grid-cols-2">
                {narrativeSections.map((section) => (
                  <article
                    key={section.key}
                    className="bg-white px-5 py-4 sm:px-6"
                  >
                    <h5 className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                      {section.title}
                    </h5>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                      {section.content}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <ProjectSnapshot report={selectedReport} />

          <div className="grid gap-4 lg:grid-cols-2">
            <TaskSection
              title="Completed Tasks"
              tasks={selectedReport.completedTasks}
            />
            <TaskSection
              title="In Progress"
              tasks={selectedReport.inProgressTasks}
            />
            <div className="lg:col-span-2">
              <BlockedOverdueSection
                items={selectedReport.blockedOverdueItems}
              />
            </div>
          </div>

          <RiskIssueSection records={selectedReport.activeRiskIssues} />

          <DecisionsSection decisions={selectedReport.decisionsNeeded} />

          <TaskSection title="Next Steps" tasks={selectedReport.nextSteps} />
        </section>
      ) : null}

          {editDraftOpen &&
          selectedReport &&
          !selectedReport.implementation.archived &&
          reportingPeriod.startDate ? (
            <EditReportDraftModal
              clientName={selectedReport.implementation.client}
              reportingPeriodLabel={reportingPeriod.label}
              reportingPeriodStart={reportingPeriod.startDate}
              reportingPeriodEnd={reportingPeriod.endDate}
              existingDraft={selectedNarrativeDraft}
              implementationId={selectedReport.implementation.id}
              onClose={() => setEditDraftOpen(false)}
            />
          ) : null}

          {publishModalOpen &&
          selectedReport &&
          publishedSnapshotInput &&
          !selectedReport.implementation.archived &&
          !currentPublishedSnapshot ? (
            <PublishReportModal
              clientName={selectedReport.implementation.client}
              reportingPeriodLabel={reportingPeriod.label}
              snapshotInput={publishedSnapshotInput}
              onClose={() => setPublishModalOpen(false)}
            />
          ) : null}
        </>
      ) : (
        <PublishedReportsHistory
          implementations={implementations}
          snapshots={publishedSnapshots}
          selectedSnapshotId={selectedPublishedSnapshotId}
          onSelectSnapshot={setSelectedPublishedSnapshotId}
        />
      )}
    </div>
  );
}
