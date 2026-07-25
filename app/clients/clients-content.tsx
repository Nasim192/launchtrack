"use client";

import Link from "next/link";
import { useState } from "react";
import {
  formatTargetGoLive,
  getClientInitials,
  implementationHealthStatuses,
  implementationStages,
  useImplementations,
} from "@/lib/implementations";

const stageOptions = [
  "All Stages",
  ...implementationStages,
] as const;

const healthOptions = [
  "All Health Statuses",
  ...implementationHealthStatuses,
] as const;

const healthStyles = {
  "At Risk": "bg-amber-50 text-amber-700 ring-amber-600/20",
  "On Track": "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Delayed: "bg-rose-50 text-rose-700 ring-rose-600/20",
} as const;

export function ClientsContent() {
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState<(typeof stageOptions)[number]>("All Stages");
  const [health, setHealth] =
    useState<(typeof healthOptions)[number]>("All Health Statuses");
  const [includeArchived, setIncludeArchived] = useState(false);
  const implementations = useImplementations();
  const clients = implementations.map((implementation) => ({
    id: implementation.id,
    client: implementation.client,
    initials: getClientInitials(implementation.client),
    stage: implementation.stage,
    health: implementation.health,
    manager: implementation.manager,
    targetGoLive: formatTargetGoLive(implementation.targetGoLive),
    dateTime: implementation.targetGoLive,
    progress: implementation.progress,
    archived: implementation.archived === true,
  }));

  const normalizedSearch = search.trim().toLowerCase();
  const filteredClients = clients.filter((client) => {
    const matchesSearch = client.client.toLowerCase().includes(normalizedSearch);
    const matchesStage = stage === "All Stages" || client.stage === stage;
    const matchesHealth =
      health === "All Health Statuses" || client.health === health;
    const matchesArchiveVisibility = includeArchived || !client.archived;

    return (
      matchesSearch && matchesStage && matchesHealth && matchesArchiveVisibility
    );
  });

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Client Implementations
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          Track and manage active client implementation projects.
        </p>
      </header>

      <section aria-label="Client filters">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_190px_190px_auto]">
          <label className="block md:col-span-2 lg:col-span-1">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Search clients
            </span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by client name"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Stage
            </span>
            <select
              value={stage}
              onChange={(event) =>
                setStage(event.target.value as (typeof stageOptions)[number])
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {stageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Health
            </span>
            <select
              value={health}
              onChange={(event) =>
                setHealth(event.target.value as (typeof healthOptions)[number])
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

          <label className="flex h-11 cursor-pointer items-center gap-3 self-end rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-slate-300">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(event) => setIncludeArchived(event.target.checked)}
              className="size-4 rounded border-slate-300 accent-brand-600"
            />
            <span className="whitespace-nowrap">Include Archived</span>
          </label>
        </div>
      </section>

      <section aria-labelledby="client-table-heading">
        <h3 id="client-table-heading" className="sr-only">
          Client implementation projects
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] table-fixed border-collapse text-left xl:min-w-0">
              <caption className="sr-only">
                Client implementations matching the selected filters
              </caption>
              <colgroup>
                <col className="w-[22%]" />
                <col className="w-[14%]" />
                <col className="w-[12%]" />
                <col className="w-[16%]" />
                <col className="w-[17%]" />
                <col className="w-[19%]" />
              </colgroup>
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
                      className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 lg:px-4"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClients.length > 0 ? (
                  filteredClients.map((client) => (
                    <tr key={client.id}>
                      <th
                        scope="row"
                        className="px-3 py-4 text-sm font-semibold text-slate-900 lg:px-4"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span
                            className="grid size-9 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700"
                            aria-hidden="true"
                          >
                            {client.initials}
                          </span>
                          <span className="flex min-w-0 flex-wrap items-center gap-2">
                            <Link
                              href={`/clients/${encodeURIComponent(client.id)}`}
                              className="rounded-sm text-slate-900 transition-colors hover:text-brand-700 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600"
                            >
                              {client.client}
                            </Link>
                            {client.archived ? (
                              <span className="inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/20">
                                Archived
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </th>
                      <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                        {client.stage}
                      </td>
                      <td className="px-3 py-4 lg:px-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${healthStyles[client.health]}`}
                        >
                          {client.health}
                        </span>
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                        {client.manager}
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-600 lg:px-4">
                        <time dateTime={client.dateTime}>{client.targetGoLive}</time>
                      </td>
                      <td className="px-3 py-4 lg:px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"
                            role="progressbar"
                            aria-label={`${client.client} implementation progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={client.progress}
                          >
                            <div
                              className="h-full rounded-full bg-brand-600"
                              style={{ width: `${client.progress}%` }}
                            />
                          </div>
                          <span className="w-9 text-right text-sm font-medium tabular-nums text-slate-700">
                            {client.progress}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No clients match your filters
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try different filters or include archived implementations.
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
