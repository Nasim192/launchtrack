"use client";

import { useSyncExternalStore } from "react";

export type ReportNarrativeDraft = {
  id: string;
  implementationId: string;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  executiveSummary: string;
  progressCommentary: string;
  riskIssueCommentary: string;
  decisionRequest: string;
  nextStepsCommentary: string;
  lastEditedAt: string;
};

export type ReportNarrativeDraftInput = Omit<
  ReportNarrativeDraft,
  "id" | "lastEditedAt"
>;

const storageKey = "launchtrack.report-narrative-drafts";
const updateEvent = "launchtrack:report-narrative-drafts-updated";
const emptySnapshot: readonly ReportNarrativeDraft[] = [];

let cachedRawValue: string | null | undefined;
let cachedSnapshot: readonly ReportNarrativeDraft[] = emptySnapshot;

function getDraftKey(implementationId: string, reportingPeriodStart: string) {
  return `${implementationId}::${reportingPeriodStart}`;
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isReportNarrativeDraft(
  value: unknown,
): value is ReportNarrativeDraft {
  if (!value || typeof value !== "object") {
    return false;
  }

  const draft = value as Record<string, unknown>;

  return (
    typeof draft.id === "string" &&
    draft.id.length > 0 &&
    typeof draft.implementationId === "string" &&
    draft.implementationId.length > 0 &&
    isIsoDate(draft.reportingPeriodStart) &&
    isIsoDate(draft.reportingPeriodEnd) &&
    typeof draft.executiveSummary === "string" &&
    typeof draft.progressCommentary === "string" &&
    typeof draft.riskIssueCommentary === "string" &&
    typeof draft.decisionRequest === "string" &&
    typeof draft.nextStepsCommentary === "string" &&
    typeof draft.lastEditedAt === "string" &&
    Number.isFinite(Date.parse(draft.lastEditedAt))
  );
}

function parseStoredDrafts(rawValue: string) {
  try {
    const parsed: unknown = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return emptySnapshot;
    }

    const draftsByKey = new Map<string, ReportNarrativeDraft>();

    for (const draft of parsed) {
      if (isReportNarrativeDraft(draft)) {
        draftsByKey.set(
          getDraftKey(draft.implementationId, draft.reportingPeriodStart),
          draft,
        );
      }
    }

    return Array.from(draftsByKey.values());
  } catch {
    return emptySnapshot;
  }
}

function getDraftsSnapshot(): readonly ReportNarrativeDraft[] {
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
  cachedSnapshot = rawValue ? parseStoredDrafts(rawValue) : emptySnapshot;
  return cachedSnapshot;
}

function getDraftsServerSnapshot(): readonly ReportNarrativeDraft[] {
  return emptySnapshot;
}

function subscribeToDrafts(onStoreChange: () => void) {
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

function writeDrafts(drafts: readonly ReportNarrativeDraft[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(drafts));
  cachedRawValue = undefined;
  window.dispatchEvent(new Event(updateEvent));
}

export function saveReportNarrativeDraft(
  input: ReportNarrativeDraftInput,
) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingDrafts = getDraftsSnapshot();
  const draftKey = getDraftKey(
    input.implementationId,
    input.reportingPeriodStart,
  );
  const existingDraft = existingDrafts.find(
    (draft) =>
      getDraftKey(draft.implementationId, draft.reportingPeriodStart) ===
      draftKey,
  );
  const savedDraft: ReportNarrativeDraft = {
    ...input,
    id: existingDraft?.id ?? crypto.randomUUID(),
    lastEditedAt: new Date().toISOString(),
  };
  const draftsByKey = new Map(
    existingDrafts.map((draft) => [
      getDraftKey(draft.implementationId, draft.reportingPeriodStart),
      draft,
    ]),
  );

  draftsByKey.set(draftKey, savedDraft);
  writeDrafts(Array.from(draftsByKey.values()));
  return savedDraft;
}

export function useReportNarrativeDrafts() {
  return useSyncExternalStore(
    subscribeToDrafts,
    getDraftsSnapshot,
    getDraftsServerSnapshot,
  );
}
