"use client";

import { useState } from "react";
import { useImplementations } from "@/lib/implementations";
import {
  riskIssuePriorities,
  riskIssuePriorityStyles,
  riskIssueTypes,
  riskIssueStatusStyles,
  riskIssueTypeStyles,
  useRiskIssueRecords,
} from "@/lib/risks-issues";

const typeOptions = ["All", ...riskIssueTypes] as const;
const priorityOptions = ["All Priorities", ...riskIssuePriorities] as const;

export function RisksIssuesContent() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<(typeof typeOptions)[number]>("All");
  const [priority, setPriority] =
    useState<(typeof priorityOptions)[number]>("All Priorities");
  const records = useRiskIssueRecords();
  const implementations = useImplementations();
  const implementationsById = new Map(
    implementations.map((implementation) => [
      implementation.id,
      implementation,
    ]),
  );
  const activeRecords = records.filter(
    (record) =>
      record.archived !== true &&
      implementationsById.get(record.implementationId)?.archived !== true,
  );
  const recordRows = activeRecords.map((record) => ({
    ...record,
    client:
      implementationsById.get(record.implementationId)?.client ??
      "Unknown implementation",
  }));

  const normalizedSearch = search.trim().toLowerCase();
  const hasActiveFilters =
    normalizedSearch.length > 0 ||
    type !== "All" ||
    priority !== "All Priorities";
  const filteredRecords = recordRows.filter((record) => {
    const matchesSearch =
      record.title.toLowerCase().includes(normalizedSearch) ||
      record.client.toLowerCase().includes(normalizedSearch);
    const matchesType = type === "All" || record.type === type;
    const matchesPriority =
      priority === "All Priorities" || record.priority === priority;

    return matchesSearch && matchesType && matchesPriority;
  });
  const summaryCards = [
    {
      label: "Open Risks",
      value: filteredRecords.filter((record) => record.type === "Risk").length,
      accent: "bg-violet-500",
    },
    {
      label: "Active Issues",
      value: filteredRecords.filter((record) => record.type === "Issue").length,
      accent: "bg-fuchsia-500",
    },
    {
      label: "High Priority Items",
      value: filteredRecords.filter((record) => record.priority === "High")
        .length,
      accent: "bg-rose-500",
    },
  ] as const;

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Risks &amp; Issues
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-500">
          Monitor project risks, active issues, and mitigation plans across all
          client implementations.
        </p>
      </header>

      <section aria-label="Risk and issue summary">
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
        <p className="mt-2 text-xs text-slate-500" aria-live="polite">
          {hasActiveFilters
            ? "Showing totals for the current filters."
            : "Showing totals for all active records."}
        </p>
      </section>

      <section aria-label="Risk and issue filters">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
          <label className="block md:col-span-2 lg:col-span-1">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Search risks and issues
            </span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title or client"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Type
            </span>
            <select
              value={type}
              onChange={(event) =>
                setType(event.target.value as (typeof typeOptions)[number])
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {typeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Priority
            </span>
            <select
              value={priority}
              onChange={(event) =>
                setPriority(
                  event.target.value as (typeof priorityOptions)[number],
                )
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {priorityOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section aria-labelledby="risk-table-heading">
        <h3 id="risk-table-heading" className="sr-only">
          Project risks and issues
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] table-fixed border-collapse text-left xl:min-w-0">
              <caption className="sr-only">
                Risks and issues matching the selected filters
              </caption>
              <colgroup>
                <col className="w-[20%]" />
                <col className="w-[12%]" />
                <col className="w-[8%]" />
                <col className="w-[10%]" />
                <col className="w-[11%]" />
                <col className="w-[11%]" />
                <col className="w-[28%]" />
              </colgroup>
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  {[
                    "Title",
                    "Client",
                    "Type",
                    "Priority",
                    "Owner",
                    "Status",
                    "Mitigation Plan",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.length > 0 ? (
                  filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <th
                        scope="row"
                        className="break-words px-3 py-4 text-sm font-semibold leading-5 text-slate-900"
                      >
                        {record.title}
                      </th>
                      <td className="break-words px-3 py-4 text-sm text-slate-600">
                        {record.client}
                      </td>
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
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No risks or issues match your filters
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try a different title, client, type, or priority.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
