"use client";

import Link from "next/link";
import {
  formatTargetGoLive,
  getClientInitials,
  useImplementations,
  type Implementation,
} from "@/lib/implementations";
import { useRiskIssueRecords } from "@/lib/risks-issues";
import {
  formatTaskDueDate,
  isTaskOverdue,
  useBrowserTaskDate,
  useTasks,
} from "@/lib/tasks";

type AttentionReason =
  | "Blocked and overdue"
  | "Blocked"
  | "Overdue"
  | "High-priority issue"
  | "High-priority risk";

type AttentionItem = {
  id: string;
  implementationId: string;
  title: string;
  client: string;
  owner: string;
  reason: AttentionReason;
  dueDate?: string;
  sortRank: number;
  sourceOrder: number;
};

const attentionReasonStyles: Record<AttentionReason, string> = {
  "Blocked and overdue": "bg-rose-100 text-rose-700 ring-rose-600/20",
  Blocked: "bg-orange-100 text-orange-700 ring-orange-600/20",
  Overdue: "bg-amber-100 text-amber-700 ring-amber-600/20",
  "High-priority issue":
    "bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-600/20",
  "High-priority risk": "bg-violet-100 text-violet-700 ring-violet-600/20",
};

const healthStyles = {
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "On Track": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Delayed: "bg-rose-50 text-rose-700 ring-rose-600/20",
} as const;

function isoDateToDayNumber(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function countUpcomingGoLives(
  implementations: readonly Implementation[],
  currentDate: string,
) {
  if (!currentDate) {
    return 0;
  }

  const currentDay = isoDateToDayNumber(currentDate);
  const finalDay = currentDay + 90;

  return implementations.filter((implementation) => {
    const targetDay = isoDateToDayNumber(implementation.targetGoLive);
    return targetDay >= currentDay && targetDay <= finalDay;
  }).length;
}

function compareAttentionItems(
  firstItem: AttentionItem,
  secondItem: AttentionItem,
) {
  if (firstItem.sortRank !== secondItem.sortRank) {
    return firstItem.sortRank - secondItem.sortRank;
  }

  if (
    firstItem.sortRank === 2 &&
    firstItem.dueDate &&
    secondItem.dueDate
  ) {
    return firstItem.dueDate.localeCompare(secondItem.dueDate);
  }

  return firstItem.sourceOrder - secondItem.sourceOrder;
}

export function DashboardContent() {
  const implementations = useImplementations();
  const tasks = useTasks();
  const riskIssueRecords = useRiskIssueRecords();
  const activeImplementations = implementations.filter(
    (implementation) => implementation.archived !== true,
  );
  const currentDate = useBrowserTaskDate();
  const activeImplementationsById = new Map(
    activeImplementations.map((implementation) => [
      implementation.id,
      implementation,
    ]),
  );
  const activeImplementationIds = new Set(activeImplementationsById.keys());
  const overdueTaskCount = tasks.filter(
    (task) =>
      task.archived !== true &&
      activeImplementationIds.has(task.implementationId) &&
      isTaskOverdue(task, currentDate),
  ).length;
  const summaryCards = [
    {
      label: "Active Implementations",
      value: activeImplementations.length,
      accent: "bg-brand-500",
    },
    {
      label: "At Risk",
      value: activeImplementations.filter(
        (implementation) => implementation.health === "At Risk",
      ).length,
      accent: "bg-amber-500",
    },
    {
      label: "Overdue Tasks",
      value: overdueTaskCount,
      accent: "bg-rose-500",
    },
    {
      label: "Upcoming Go-Lives",
      value: countUpcomingGoLives(activeImplementations, currentDate),
      accent: "bg-brand-400",
    },
  ] as const;
  const attentionItemsById = new Map<string, AttentionItem>();
  let attentionSourceOrder = 0;

  for (const task of tasks) {
    const implementation = activeImplementationsById.get(
      task.implementationId,
    );

    if (
      !implementation ||
      task.archived === true ||
      task.status === "Complete"
    ) {
      continue;
    }

    const blocked = task.status === "Blocked";
    const overdue = isTaskOverdue(task, currentDate);

    if (!blocked && !overdue) {
      continue;
    }

    const reason: AttentionReason =
      blocked && overdue
        ? "Blocked and overdue"
        : blocked
          ? "Blocked"
          : "Overdue";
    const sortRank =
      reason === "Blocked and overdue" ? 0 : reason === "Blocked" ? 1 : 2;
    const id = `task:${task.id}`;

    if (!attentionItemsById.has(id)) {
      attentionItemsById.set(id, {
        id,
        implementationId: implementation.id,
        title: task.title,
        client: implementation.client,
        owner: task.owner,
        reason,
        dueDate: task.dueDate,
        sortRank,
        sourceOrder: attentionSourceOrder,
      });
      attentionSourceOrder += 1;
    }
  }

  for (const record of riskIssueRecords) {
    const implementation = activeImplementationsById.get(
      record.implementationId,
    );
    const isOpenRisk = record.type === "Risk" && record.status !== "Closed";
    const isActiveIssue =
      record.type === "Issue" && record.status !== "Resolved";

    if (
      !implementation ||
      record.archived === true ||
      record.priority !== "High" ||
      (!isOpenRisk && !isActiveIssue)
    ) {
      continue;
    }

    const reason: AttentionReason =
      record.type === "Issue" ? "High-priority issue" : "High-priority risk";
    const id = `risk-issue:${record.id}`;

    if (!attentionItemsById.has(id)) {
      attentionItemsById.set(id, {
        id,
        implementationId: implementation.id,
        title: record.title,
        client: implementation.client,
        owner: record.owner,
        reason,
        sortRank: record.type === "Issue" ? 3 : 4,
        sourceOrder: attentionSourceOrder,
      });
      attentionSourceOrder += 1;
    }
  }

  const attentionItems = Array.from(attentionItemsById.values()).sort(
    compareAttentionItems,
  );
  const visibleAttentionItems = attentionItems.slice(0, 6);

  return (
    <div className="space-y-8 p-4 sm:p-6 lg:p-8">
      <section aria-label="Implementation summary">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

      <section
        className="overflow-hidden rounded-xl border border-slate-200 bg-white"
        aria-labelledby="attention-heading"
      >
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <h2
            id="attention-heading"
            className="text-base font-semibold tracking-tight text-slate-900"
          >
            Attention Needed
          </h2>
        </div>
        {visibleAttentionItems.length > 0 ? (
          <>
            <ul className="divide-y divide-slate-100">
              {visibleAttentionItems.map((item) => (
                <li key={item.id} className="px-5 py-4 sm:px-6">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/clients/${encodeURIComponent(item.implementationId)}`}
                          className="rounded-sm text-sm font-semibold leading-5 text-slate-900 transition-colors hover:text-brand-700 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600"
                        >
                          {item.title}
                        </Link>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${attentionReasonStyles[item.reason]}`}
                        >
                          {item.reason}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <Link
                          href={`/clients/${encodeURIComponent(item.implementationId)}`}
                          className="font-semibold text-brand-700 hover:underline hover:underline-offset-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                        >
                          {item.client}
                        </Link>
                        <span>Owner: {item.owner}</span>
                        {item.dueDate ? (
                          <span>
                            Due:{" "}
                            <time dateTime={item.dueDate}>
                              {formatTaskDueDate(item.dueDate)}
                            </time>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {attentionItems.length > 6 ? (
              <p className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs font-medium text-slate-500 sm:px-6">
                Showing 6 of {attentionItems.length} attention items.
              </p>
            ) : null}
          </>
        ) : (
          <p className="px-5 py-10 text-center text-sm font-medium text-slate-500 sm:px-6">
            No items currently need attention.
          </p>
        )}
      </section>

      <section aria-labelledby="implementations-heading">
        <div className="mb-4">
          <h2
            id="implementations-heading"
            className="text-base font-semibold tracking-tight text-slate-900"
          >
            Active Implementations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Current delivery status across active client projects.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-[960px] w-full border-collapse text-left">
              <caption className="sr-only">
                Active client implementation status and progress
              </caption>
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  {[
                    "Client",
                    "Current Stage",
                    "Health",
                    "Project Manager",
                    "Target Go-Live",
                    "Progress",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeImplementations.map((implementation) => (
                  <tr key={implementation.id}>
                    <th
                      scope="row"
                      className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-900"
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className="grid size-9 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700"
                          aria-hidden="true"
                        >
                          {getClientInitials(implementation.client)}
                        </span>
                        <Link
                          href={`/clients/${encodeURIComponent(implementation.id)}`}
                          className="rounded-sm text-slate-900 transition-colors hover:text-brand-700 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600"
                        >
                          {implementation.client}
                        </Link>
                      </span>
                    </th>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      {implementation.stage}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[implementation.health]}`}
                      >
                        {implementation.health}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      {implementation.manager}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      <time dateTime={implementation.targetGoLive}>
                        {formatTargetGoLive(implementation.targetGoLive)}
                      </time>
                    </td>
                    <td className="w-52 px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"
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
                        <span className="w-9 text-right text-sm font-medium tabular-nums text-slate-700">
                          {implementation.progress}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
