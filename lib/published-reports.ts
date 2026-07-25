"use client";

import { useSyncExternalStore } from "react";
import {
  implementationHealthStatuses,
  implementationStages,
  type ImplementationHealth,
  type ImplementationStage,
} from "@/lib/implementations";
import {
  riskIssuePriorities,
  riskIssueStatuses,
  riskIssueTypes,
  type RiskIssuePriority,
  type RiskIssueStatus,
  type RiskIssueType,
} from "@/lib/risks-issues";
import {
  taskPriorities,
  taskStatuses,
  type ImplementationTask,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks";

export type PublishedTaskItem = Omit<ImplementationTask, "archived">;

export type PublishedRiskIssueItem = {
  id: string;
  implementationId: string;
  title: string;
  type: RiskIssueType;
  priority: RiskIssuePriority;
  owner: string;
  status: RiskIssueStatus;
  mitigationPlan: string;
};

export type PublishedBlockedOverdueItem = {
  task: PublishedTaskItem;
  reason: "Blocked" | "Overdue" | "Blocked and overdue";
};

export type PublishedDecisionItem = {
  id: string;
  title: string;
  owner: string;
  label: "Blocked task" | "High-priority risk" | "High-priority issue";
};

export type PublishedReportCommentary = {
  executiveSummary: string;
  progressCommentary: string;
  riskIssueCommentary: string;
  decisionRequest: string;
  nextStepsCommentary: string;
};

export type PublishedReportSnapshot = {
  id: string;
  implementationId: string;
  clientName: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  publishedAt: string;
  publishedBy: string;
  stage: ImplementationStage;
  health: ImplementationHealth;
  manager: string;
  targetGoLive: string;
  progress: number;
  completedTasks: PublishedTaskItem[];
  inProgressTasks: PublishedTaskItem[];
  blockedOverdueItems: PublishedBlockedOverdueItem[];
  activeRiskIssues: PublishedRiskIssueItem[];
  decisionsNeeded: PublishedDecisionItem[];
  nextSteps: PublishedTaskItem[];
  commentary: PublishedReportCommentary;
  archivedAtPublication: boolean;
};

export type PublishedReportSnapshotInput = Omit<
  PublishedReportSnapshot,
  "id" | "publishedAt"
>;

const storageKey = "launchtrack.published-report-snapshots";
const updateEvent = "launchtrack:published-report-snapshots-updated";
const emptySnapshot: readonly PublishedReportSnapshot[] = [];

let cachedRawValue: string | null | undefined;
let cachedSnapshot: readonly PublishedReportSnapshot[] = emptySnapshot;

function getSnapshotKey(
  implementationId: string,
  reportingPeriodStart: string,
) {
  return `${implementationId}::${reportingPeriodStart}`;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isStage(value: unknown): value is ImplementationStage {
  return implementationStages.includes(value as ImplementationStage);
}

function isHealth(value: unknown): value is ImplementationHealth {
  return implementationHealthStatuses.includes(value as ImplementationHealth);
}

function isTaskPriority(value: unknown): value is TaskPriority {
  return taskPriorities.includes(value as TaskPriority);
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return taskStatuses.includes(value as TaskStatus);
}

function isRiskIssueType(value: unknown): value is RiskIssueType {
  return riskIssueTypes.includes(value as RiskIssueType);
}

function isRiskIssuePriority(value: unknown): value is RiskIssuePriority {
  return riskIssuePriorities.includes(value as RiskIssuePriority);
}

function isRiskIssueStatus(value: unknown): value is RiskIssueStatus {
  return riskIssueStatuses.includes(value as RiskIssueStatus);
}

function isPublishedTaskItem(value: unknown): value is PublishedTaskItem {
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
    typeof task.owner === "string" &&
    isStage(task.stage) &&
    isTaskPriority(task.priority) &&
    isIsoDate(task.dueDate) &&
    isTaskStatus(task.status)
  );
}

function isPublishedRiskIssueItem(
  value: unknown,
): value is PublishedRiskIssueItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    typeof record.implementationId === "string" &&
    record.implementationId.length > 0 &&
    typeof record.title === "string" &&
    isRiskIssueType(record.type) &&
    isRiskIssuePriority(record.priority) &&
    typeof record.owner === "string" &&
    isRiskIssueStatus(record.status) &&
    typeof record.mitigationPlan === "string"
  );
}

function isBlockedOverdueItem(
  value: unknown,
): value is PublishedBlockedOverdueItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    isPublishedTaskItem(item.task) &&
    (item.reason === "Blocked" ||
      item.reason === "Overdue" ||
      item.reason === "Blocked and overdue")
  );
}

function isDecisionItem(value: unknown): value is PublishedDecisionItem {
  if (!value || typeof value !== "object") {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    typeof item.title === "string" &&
    typeof item.owner === "string" &&
    (item.label === "Blocked task" ||
      item.label === "High-priority risk" ||
      item.label === "High-priority issue")
  );
}

function isCommentary(value: unknown): value is PublishedReportCommentary {
  if (!value || typeof value !== "object") {
    return false;
  }

  const commentary = value as Record<string, unknown>;

  return (
    typeof commentary.executiveSummary === "string" &&
    typeof commentary.progressCommentary === "string" &&
    typeof commentary.riskIssueCommentary === "string" &&
    typeof commentary.decisionRequest === "string" &&
    typeof commentary.nextStepsCommentary === "string"
  );
}

function isPublishedReportSnapshot(
  value: unknown,
): value is PublishedReportSnapshot {
  if (!value || typeof value !== "object") {
    return false;
  }

  const snapshot = value as Record<string, unknown>;

  return (
    typeof snapshot.id === "string" &&
    snapshot.id.length > 0 &&
    typeof snapshot.implementationId === "string" &&
    snapshot.implementationId.length > 0 &&
    typeof snapshot.clientName === "string" &&
    snapshot.clientName.length > 0 &&
    isIsoDate(snapshot.reportingPeriodStart) &&
    isIsoDate(snapshot.reportingPeriodEnd) &&
    typeof snapshot.publishedAt === "string" &&
    Number.isFinite(Date.parse(snapshot.publishedAt)) &&
    typeof snapshot.publishedBy === "string" &&
    isStage(snapshot.stage) &&
    isHealth(snapshot.health) &&
    typeof snapshot.manager === "string" &&
    isIsoDate(snapshot.targetGoLive) &&
    typeof snapshot.progress === "number" &&
    snapshot.progress >= 0 &&
    snapshot.progress <= 100 &&
    Array.isArray(snapshot.completedTasks) &&
    snapshot.completedTasks.every(isPublishedTaskItem) &&
    Array.isArray(snapshot.inProgressTasks) &&
    snapshot.inProgressTasks.every(isPublishedTaskItem) &&
    Array.isArray(snapshot.blockedOverdueItems) &&
    snapshot.blockedOverdueItems.every(isBlockedOverdueItem) &&
    Array.isArray(snapshot.activeRiskIssues) &&
    snapshot.activeRiskIssues.every(isPublishedRiskIssueItem) &&
    Array.isArray(snapshot.decisionsNeeded) &&
    snapshot.decisionsNeeded.every(isDecisionItem) &&
    Array.isArray(snapshot.nextSteps) &&
    snapshot.nextSteps.every(isPublishedTaskItem) &&
    isCommentary(snapshot.commentary) &&
    typeof snapshot.archivedAtPublication === "boolean"
  );
}

function parseStoredSnapshots(rawValue: string) {
  try {
    const parsed: unknown = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return emptySnapshot;
    }

    const snapshotsByKey = new Map<string, PublishedReportSnapshot>();

    for (const snapshot of parsed) {
      if (!isPublishedReportSnapshot(snapshot)) {
        continue;
      }

      const snapshotKey = getSnapshotKey(
        snapshot.implementationId,
        snapshot.reportingPeriodStart,
      );

      if (!snapshotsByKey.has(snapshotKey)) {
        snapshotsByKey.set(snapshotKey, snapshot);
      }
    }

    return Array.from(snapshotsByKey.values());
  } catch {
    return emptySnapshot;
  }
}

function getSnapshotsSnapshot(): readonly PublishedReportSnapshot[] {
  if (typeof window === "undefined") {
    return emptySnapshot;
  }

  let rawValue: string | null;

  try {
    rawValue = window.localStorage.getItem(storageKey);
  } catch {
    return emptySnapshot;
  }

  if (rawValue === cachedRawValue) {
    return cachedSnapshot;
  }

  cachedRawValue = rawValue;
  cachedSnapshot = rawValue ? parseStoredSnapshots(rawValue) : emptySnapshot;
  return cachedSnapshot;
}

function getSnapshotsServerSnapshot(): readonly PublishedReportSnapshot[] {
  return emptySnapshot;
}

function subscribeToSnapshots(onStoreChange: () => void) {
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

function writeSnapshots(snapshots: readonly PublishedReportSnapshot[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(snapshots));
  cachedRawValue = undefined;
  window.dispatchEvent(new Event(updateEvent));
}

export function publishReportSnapshot(input: PublishedReportSnapshotInput) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingSnapshots = getSnapshotsSnapshot();
  const snapshotKey = getSnapshotKey(
    input.implementationId,
    input.reportingPeriodStart,
  );
  const existingSnapshot = existingSnapshots.find(
    (snapshot) =>
      getSnapshotKey(
        snapshot.implementationId,
        snapshot.reportingPeriodStart,
      ) === snapshotKey,
  );

  if (existingSnapshot) {
    return { created: false, snapshot: existingSnapshot } as const;
  }

  const snapshot: PublishedReportSnapshot = {
    ...input,
    id: crypto.randomUUID(),
    publishedAt: new Date().toISOString(),
  };

  writeSnapshots([...existingSnapshots, snapshot]);
  return { created: true, snapshot } as const;
}

export function usePublishedReportSnapshots() {
  return useSyncExternalStore(
    subscribeToSnapshots,
    getSnapshotsSnapshot,
    getSnapshotsServerSnapshot,
  );
}
