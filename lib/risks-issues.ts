"use client";

import { useEffect, useSyncExternalStore } from "react";

export const riskIssueTypes = ["Risk", "Issue"] as const;
export const riskIssuePriorities = ["High", "Medium", "Low"] as const;
export const riskStatuses = ["Monitoring", "Mitigating", "Closed"] as const;
export const issueStatuses = ["Open", "In Progress", "Resolved"] as const;
export const riskIssueStatuses = [...riskStatuses, ...issueStatuses] as const;

export type RiskIssueType = (typeof riskIssueTypes)[number];
export type RiskIssuePriority = (typeof riskIssuePriorities)[number];
export type RiskIssueStatus = (typeof riskIssueStatuses)[number];

export type RiskIssueRecord = {
  id: string;
  implementationId: string;
  title: string;
  type: RiskIssueType;
  priority: RiskIssuePriority;
  owner: string;
  status: RiskIssueStatus;
  mitigationPlan: string;
  archived?: boolean;
};

export const riskIssueTypeStyles = {
  Risk: "bg-violet-50 text-violet-700 ring-violet-600/20",
  Issue: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-600/20",
} as const;

export const riskIssuePriorityStyles = {
  High: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Medium: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Low: "bg-sky-50 text-sky-700 ring-sky-600/20",
} as const;

export const riskIssueStatusStyles = {
  Monitoring: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  Mitigating: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Closed: "bg-slate-100 text-slate-700 ring-slate-500/20",
  Open: "bg-orange-50 text-orange-700 ring-orange-600/20",
  "In Progress": "bg-cyan-50 text-cyan-700 ring-cyan-600/20",
  Resolved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
} as const;

const initialRecords: readonly RiskIssueRecord[] = [
  {
    id: "risk-greentech-data-migration-schedule",
    implementationId: "mock-greentech",
    title: "Data migration may exceed planned schedule",
    type: "Risk",
    priority: "High",
    owner: "Nasim",
    status: "Monitoring",
    mitigationPlan:
      "Increase migration testing and prepare weekend migration window.",
  },
  {
    id: "issue-nova-uat-approval-delayed",
    implementationId: "mock-nova-financial",
    title: "UAT approval delayed",
    type: "Issue",
    priority: "High",
    owner: "Jordan",
    status: "Open",
    mitigationPlan:
      "Escalate to executive sponsor and schedule approval meeting.",
  },
  {
    id: "risk-nova-training-attendance",
    implementationId: "mock-nova-financial",
    title: "Training attendance lower than expected",
    type: "Risk",
    priority: "Medium",
    owner: "Jordan",
    status: "Monitoring",
    mitigationPlan: "Send reminders and provide recorded training sessions.",
  },
  {
    id: "issue-brightcare-configuration-documentation",
    implementationId: "mock-brightcare",
    title: "Configuration documentation incomplete",
    type: "Issue",
    priority: "Medium",
    owner: "Alex",
    status: "In Progress",
    mitigationPlan: "Assign documentation review before deployment.",
  },
  {
    id: "risk-brightcare-api-performance",
    implementationId: "mock-brightcare",
    title: "Third-party API performance uncertainty",
    type: "Risk",
    priority: "Low",
    owner: "Alex",
    status: "Monitoring",
    mitigationPlan:
      "Continue performance monitoring and prepare fallback procedures.",
  },
];

const storageKey = "launchtrack.risks-issues";
const updateEvent = "launchtrack:risks-issues-updated";
const emptySnapshot: readonly RiskIssueRecord[] = [];
const initialRecordsJson = JSON.stringify(initialRecords);

let cachedRawValue: string | null | undefined;
let cachedSnapshot: readonly RiskIssueRecord[] = initialRecords;

function isType(value: unknown): value is RiskIssueType {
  return riskIssueTypes.includes(value as RiskIssueType);
}

function isPriority(value: unknown): value is RiskIssuePriority {
  return riskIssuePriorities.includes(value as RiskIssuePriority);
}

function isStatus(value: unknown): value is RiskIssueStatus {
  return riskIssueStatuses.includes(value as RiskIssueStatus);
}

function isRiskIssueRecord(value: unknown): value is RiskIssueRecord {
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
    record.title.trim().length > 0 &&
    isType(record.type) &&
    isPriority(record.priority) &&
    typeof record.owner === "string" &&
    record.owner.trim().length > 0 &&
    isStatus(record.status) &&
    typeof record.mitigationPlan === "string" &&
    record.mitigationPlan.trim().length > 0 &&
    (record.archived === undefined || typeof record.archived === "boolean")
  );
}

function parseStoredRecords(rawValue: string) {
  try {
    const parsed: unknown = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return emptySnapshot;
    }

    const recordsById = new Map<string, RiskIssueRecord>();

    for (const record of parsed) {
      if (isRiskIssueRecord(record)) {
        recordsById.set(record.id, record);
      }
    }

    return Array.from(recordsById.values());
  } catch {
    return emptySnapshot;
  }
}

function getRecordsSnapshot(): readonly RiskIssueRecord[] {
  if (typeof window === "undefined") {
    return initialRecords;
  }

  let rawValue: string | null;

  try {
    rawValue = window.localStorage.getItem(storageKey);
  } catch {
    return initialRecords;
  }

  if (rawValue === null) {
    cachedRawValue = null;
    cachedSnapshot = initialRecords;
    return cachedSnapshot;
  }

  if (rawValue === cachedRawValue) {
    return cachedSnapshot;
  }

  cachedRawValue = rawValue;
  cachedSnapshot = parseStoredRecords(rawValue);
  return cachedSnapshot;
}

function getRecordsServerSnapshot(): readonly RiskIssueRecord[] {
  return initialRecords;
}

function subscribeToRecords(onStoreChange: () => void) {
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

function seedRecordsStorage() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (window.localStorage.getItem(storageKey) !== null) {
      return;
    }

    window.localStorage.setItem(storageKey, initialRecordsJson);
    cachedRawValue = undefined;
    window.dispatchEvent(new Event(updateEvent));
  } catch {
    // The in-memory defaults remain available when browser storage is blocked.
  }
}

function writeRecords(records: readonly RiskIssueRecord[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(records));
  cachedRawValue = undefined;
  window.dispatchEvent(new Event(updateEvent));
}

export function saveRiskIssueRecord(record: RiskIssueRecord) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingRecords = getRecordsSnapshot();

  if (existingRecords.some((existingRecord) => existingRecord.id === record.id)) {
    return false;
  }

  const recordsById = new Map(
    existingRecords.map((existingRecord) => [existingRecord.id, existingRecord]),
  );

  recordsById.set(record.id, record);
  writeRecords(Array.from(recordsById.values()));
  return true;
}

type RiskIssueRecordChanges = Omit<
  RiskIssueRecord,
  "id" | "implementationId"
>;

export function updateRiskIssueRecord(
  recordId: string,
  changes: RiskIssueRecordChanges,
) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  let recordFound = false;
  const updatedRecords = getRecordsSnapshot().map((record) => {
    if (record.id !== recordId) {
      return record;
    }

    recordFound = true;
    return {
      ...record,
      ...changes,
      id: record.id,
      implementationId: record.implementationId,
    };
  });

  if (!recordFound) {
    throw new Error("Risk or issue record not found.");
  }

  writeRecords(updatedRecords);
}

export function setRiskIssueArchived(recordId: string, archived: boolean) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingRecords = getRecordsSnapshot();
  const currentRecord = existingRecords.find(
    (record) => record.id === recordId,
  );

  if (!currentRecord) {
    throw new Error("Risk or issue record not found.");
  }

  const updatedRecord: RiskIssueRecord = {
    ...currentRecord,
    id: currentRecord.id,
    implementationId: currentRecord.implementationId,
  };

  if (archived) {
    updatedRecord.archived = true;
  } else {
    delete updatedRecord.archived;
  }

  const recordsById = new Map(
    existingRecords.map((record) => [record.id, record]),
  );

  recordsById.set(recordId, updatedRecord);
  writeRecords(Array.from(recordsById.values()));
}

export function useRiskIssueRecords() {
  const records = useSyncExternalStore(
    subscribeToRecords,
    getRecordsSnapshot,
    getRecordsServerSnapshot,
  );

  useEffect(seedRecordsStorage, []);

  return records;
}
