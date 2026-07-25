"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  implementationStages,
  type ImplementationStage,
} from "@/lib/implementations";

export const taskPriorities = ["High", "Medium", "Low"] as const;
export const taskStatuses = [
  "Not Started",
  "In Progress",
  "Blocked",
  "Complete",
] as const;

export type TaskPriority = (typeof taskPriorities)[number];
export type TaskStatus = (typeof taskStatuses)[number];

export type ImplementationTask = {
  id: string;
  implementationId: string;
  title: string;
  owner: string;
  stage: ImplementationStage;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
  archived?: boolean;
};

export type TaskUpdates = Pick<
  ImplementationTask,
  "title" | "owner" | "stage" | "priority" | "dueDate" | "status"
>;

export const taskPriorityStyles = {
  High: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Medium: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Low: "bg-sky-50 text-sky-700 ring-sky-600/20",
} as const;

export const taskStatusStyles = {
  "Not Started": "bg-slate-100 text-slate-700 ring-slate-500/20",
  "In Progress": "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  Blocked: "bg-rose-100 text-rose-800 ring-rose-600/25",
  Complete: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
} as const;

const initialTasks: readonly ImplementationTask[] = [
  {
    id: "task-greentech-uat-test-cases",
    implementationId: "mock-greentech",
    title: "Prepare UAT test cases",
    owner: "Nasim",
    stage: "Testing",
    priority: "High",
    dueDate: "2026-07-18",
    status: "In Progress",
  },
  {
    id: "task-greentech-migration-results",
    implementationId: "mock-greentech",
    title: "Review migration results",
    owner: "Nasim",
    stage: "Data Migration",
    priority: "High",
    dueDate: "2026-07-14",
    status: "Blocked",
  },
  {
    id: "task-brightcare-user-permissions",
    implementationId: "mock-brightcare",
    title: "Configure user permissions",
    owner: "Nasim",
    stage: "Configuration",
    priority: "Medium",
    dueDate: "2026-07-20",
    status: "In Progress",
  },
  {
    id: "task-nova-training-attendees",
    implementationId: "mock-nova-financial",
    title: "Confirm training attendees",
    owner: "Nasim",
    stage: "Training",
    priority: "Medium",
    dueDate: "2026-07-21",
    status: "Not Started",
  },
  {
    id: "task-brightcare-kickoff-notes",
    implementationId: "mock-brightcare",
    title: "Complete kickoff notes",
    owner: "Nasim",
    stage: "Kickoff",
    priority: "Low",
    dueDate: "2026-07-10",
    status: "Complete",
  },
  {
    id: "task-nova-go-live-approval",
    implementationId: "mock-nova-financial",
    title: "Obtain go-live approval",
    owner: "Nasim",
    stage: "Go-Live",
    priority: "High",
    dueDate: "2026-07-24",
    status: "Not Started",
  },
];

const storageKey = "launchtrack.tasks";
const updateEvent = "launchtrack:tasks-updated";
const emptySnapshot: readonly ImplementationTask[] = [];
const initialTasksJson = JSON.stringify(initialTasks);
const dueDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

let cachedRawValue: string | null | undefined;
let cachedSnapshot: readonly ImplementationTask[] = initialTasks;

function isPriority(value: unknown): value is TaskPriority {
  return taskPriorities.includes(value as TaskPriority);
}

function isStatus(value: unknown): value is TaskStatus {
  return taskStatuses.includes(value as TaskStatus);
}

function isStage(value: unknown): value is ImplementationStage {
  return implementationStages.includes(value as ImplementationStage);
}

function isImplementationTask(value: unknown): value is ImplementationTask {
  if (!value || typeof value !== "object") {
    return false;
  }

  const task = value as Record<string, unknown>;

  return (
    typeof task.id === "string" &&
    task.id.length > 0 &&
    typeof task.implementationId === "string" &&
    task.implementationId.length > 0 &&
    typeof task.title === "string" &&
    task.title.trim().length > 0 &&
    typeof task.owner === "string" &&
    task.owner.trim().length > 0 &&
    isStage(task.stage) &&
    isPriority(task.priority) &&
    typeof task.dueDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) &&
    isStatus(task.status) &&
    (task.archived === undefined || typeof task.archived === "boolean")
  );
}

function parseStoredTasks(rawValue: string) {
  try {
    const parsed: unknown = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return emptySnapshot;
    }

    const tasksById = new Map<string, ImplementationTask>();

    for (const task of parsed) {
      if (isImplementationTask(task)) {
        tasksById.set(task.id, task);
      }
    }

    return Array.from(tasksById.values());
  } catch {
    return emptySnapshot;
  }
}

function getTasksSnapshot(): readonly ImplementationTask[] {
  if (typeof window === "undefined") {
    return initialTasks;
  }

  let rawValue: string | null;

  try {
    rawValue = window.localStorage.getItem(storageKey);
  } catch {
    return initialTasks;
  }

  if (rawValue === null) {
    cachedRawValue = null;
    cachedSnapshot = initialTasks;
    return cachedSnapshot;
  }

  if (rawValue === cachedRawValue) {
    return cachedSnapshot;
  }

  cachedRawValue = rawValue;
  cachedSnapshot = parseStoredTasks(rawValue);
  return cachedSnapshot;
}

function getTasksServerSnapshot(): readonly ImplementationTask[] {
  return initialTasks;
}

function subscribeToTasks(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === storageKey) {
      cachedRawValue = undefined;
      onStoreChange();
    }
  };

  const handleLocalUpdate = () => {
    cachedRawValue = undefined;
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(updateEvent, handleLocalUpdate);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(updateEvent, handleLocalUpdate);
  };
}

function seedTaskStorage() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (window.localStorage.getItem(storageKey) !== null) {
      return;
    }

    window.localStorage.setItem(storageKey, initialTasksJson);
    cachedRawValue = undefined;
    window.dispatchEvent(new Event(updateEvent));
  } catch {
    // The in-memory defaults remain available when browser storage is blocked.
  }
}

function writeTasks(tasks: readonly ImplementationTask[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(tasks));
  cachedRawValue = undefined;
  window.dispatchEvent(new Event(updateEvent));
}

function subscribeToBrowserDate() {
  return () => undefined;
}

function getBrowserDateSnapshot() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getBrowserDateServerSnapshot() {
  return "";
}

function isoDateToDayNumber(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function saveTask(task: ImplementationTask) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingTasks = getTasksSnapshot();

  if (existingTasks.some((existingTask) => existingTask.id === task.id)) {
    return false;
  }

  const tasksById = new Map(
    existingTasks.map((existingTask) => [existingTask.id, existingTask]),
  );

  tasksById.set(task.id, task);
  writeTasks(Array.from(tasksById.values()));
  return true;
}

export function updateTask(taskId: string, updates: TaskUpdates) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingTasks = getTasksSnapshot();
  const currentTask = existingTasks.find((task) => task.id === taskId);

  if (!currentTask) {
    throw new Error("Task not found.");
  }

  const updatedTask: ImplementationTask = {
    ...currentTask,
    ...updates,
    id: currentTask.id,
    implementationId: currentTask.implementationId,
  };
  const tasksById = new Map(
    existingTasks.map((task) => [task.id, task]),
  );

  tasksById.set(taskId, updatedTask);
  writeTasks(Array.from(tasksById.values()));
}

export function setTaskArchived(taskId: string, archived: boolean) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingTasks = getTasksSnapshot();
  const currentTask = existingTasks.find((task) => task.id === taskId);

  if (!currentTask) {
    throw new Error("Task not found.");
  }

  const updatedTask: ImplementationTask = {
    ...currentTask,
    id: currentTask.id,
    implementationId: currentTask.implementationId,
  };

  if (archived) {
    updatedTask.archived = true;
  } else {
    delete updatedTask.archived;
  }

  const tasksById = new Map(
    existingTasks.map((task) => [task.id, task]),
  );

  tasksById.set(taskId, updatedTask);
  writeTasks(Array.from(tasksById.values()));
}

export function useTasks() {
  const tasks = useSyncExternalStore(
    subscribeToTasks,
    getTasksSnapshot,
    getTasksServerSnapshot,
  );

  useEffect(seedTaskStorage, []);

  return tasks;
}

export function useBrowserTaskDate() {
  return useSyncExternalStore(
    subscribeToBrowserDate,
    getBrowserDateSnapshot,
    getBrowserDateServerSnapshot,
  );
}

export function formatTaskDueDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return dueDateFormatter.format(new Date(year, month - 1, day));
}

export function isTaskOverdue(task: ImplementationTask, currentDate: string) {
  return (
    Boolean(currentDate) &&
    task.archived !== true &&
    task.status !== "Complete" &&
    isoDateToDayNumber(task.dueDate) < isoDateToDayNumber(currentDate)
  );
}

export function isTaskDueWithinDays(
  task: ImplementationTask,
  currentDate: string,
  days: number,
) {
  if (!currentDate || task.status === "Complete") {
    return false;
  }

  const currentDay = isoDateToDayNumber(currentDate);
  const dueDay = isoDateToDayNumber(task.dueDate);

  return dueDay >= currentDay && dueDay <= currentDay + days;
}
