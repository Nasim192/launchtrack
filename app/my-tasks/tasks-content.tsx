"use client";

import { useState } from "react";
import { useImplementations } from "@/lib/implementations";
import {
  formatTaskDueDate,
  isTaskDueWithinDays,
  isTaskOverdue,
  taskPriorities,
  taskPriorityStyles,
  taskStatuses,
  taskStatusStyles,
  useBrowserTaskDate,
  useTasks,
} from "@/lib/tasks";

const statusOptions = ["All Statuses", ...taskStatuses] as const;
const priorityOptions = ["All Priorities", ...taskPriorities] as const;

export function TasksContent() {
  const [search, setSearch] = useState("");
  const [status, setStatus] =
    useState<(typeof statusOptions)[number]>("All Statuses");
  const [priority, setPriority] =
    useState<(typeof priorityOptions)[number]>("All Priorities");
  const tasks = useTasks();
  const implementations = useImplementations();
  const currentDate = useBrowserTaskDate();
  const implementationsById = new Map(
    implementations.map((implementation) => [
      implementation.id,
      implementation,
    ]),
  );
  const activeTasks = tasks.filter(
    (task) =>
      task.archived !== true &&
      implementationsById.get(task.implementationId)?.archived !== true,
  );
  const taskRows = activeTasks.map((task) => ({
    ...task,
    client:
      implementationsById.get(task.implementationId)?.client ??
      "Unknown implementation",
    dueDateLabel: formatTaskDueDate(task.dueDate),
    overdue: isTaskOverdue(task, currentDate),
  }));
  const summaryCards = [
    {
      label: "Total Tasks",
      value: activeTasks.length,
      accent: "bg-brand-500",
    },
    {
      label: "Due This Week",
      value: activeTasks.filter((task) =>
        isTaskDueWithinDays(task, currentDate, 6),
      ).length,
      accent: "bg-brand-400",
    },
    {
      label: "Overdue",
      value: activeTasks.filter((task) => isTaskOverdue(task, currentDate))
        .length,
      accent: "bg-rose-500",
    },
  ] as const;

  const normalizedSearch = search.trim().toLowerCase();
  const filteredTasks = taskRows.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(normalizedSearch) ||
      task.client.toLowerCase().includes(normalizedSearch);
    const matchesStatus = status === "All Statuses" || task.status === status;
    const matchesPriority =
      priority === "All Priorities" || task.priority === priority;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          My Tasks
        </h2>
        <p className="mt-1.5 text-sm text-slate-500">
          View and track tasks assigned to you across client implementations.
        </p>
      </header>

      <section aria-label="Task summary">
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

      <section aria-label="Task filters">
        <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
          <label className="block md:col-span-2 lg:col-span-1">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Search tasks
            </span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by task or client"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Status
            </span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as (typeof statusOptions)[number])
              }
              className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-100"
            >
              {statusOptions.map((option) => (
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

      <section aria-labelledby="task-table-heading">
        <h3 id="task-table-heading" className="sr-only">
          Assigned implementation tasks
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] table-fixed border-collapse text-left xl:min-w-0">
              <caption className="sr-only">
                Assigned tasks matching the selected filters
              </caption>
              <colgroup>
                <col className="w-[25%]" />
                <col className="w-[14%]" />
                <col className="w-[15%]" />
                <col className="w-[10%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200">
                  {[
                    "Task",
                    "Client",
                    "Implementation Stage",
                    "Priority",
                    "Due Date",
                    "Status",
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
                {filteredTasks.length > 0 ? (
                  filteredTasks.map((task) => (
                    <tr
                      key={task.id}
                      className={task.status === "Blocked" ? "bg-rose-50/50" : ""}
                    >
                      <th
                        scope="row"
                        className="break-words px-3 py-4 text-sm font-semibold text-slate-900 lg:px-4"
                      >
                        {task.title}
                      </th>
                      <td className="break-words px-3 py-4 text-sm text-slate-600 lg:px-4">
                        {task.client}
                      </td>
                      <td className="break-words px-3 py-4 text-sm text-slate-600 lg:px-4">
                        {task.stage}
                      </td>
                      <td className="px-3 py-4 lg:px-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${taskPriorityStyles[task.priority]}`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td
                        className={`px-3 py-4 text-sm lg:px-4 ${task.overdue ? "font-semibold text-rose-700" : "text-slate-600"}`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <time dateTime={task.dueDate}>{task.dueDateLabel}</time>
                          {task.overdue ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rose-700">
                              Overdue
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-3 py-4 lg:px-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${taskStatusStyles[task.status]}`}
                        >
                          {task.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-14 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No tasks match your filters
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try a different task, client, status, or priority.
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
