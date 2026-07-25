"use client";

import { useSyncExternalStore } from "react";

export const implementationStages = [
  "Kickoff",
  "Requirements",
  "Configuration",
  "Data Migration",
  "Testing",
  "Training",
  "Go-Live",
] as const;

export const implementationHealthStatuses = [
  "On Track",
  "At Risk",
  "Delayed",
] as const;

export type ImplementationStage = (typeof implementationStages)[number];
export type ImplementationHealth =
  (typeof implementationHealthStatuses)[number];

export type Implementation = {
  id: string;
  client: string;
  manager: string;
  stage: ImplementationStage;
  health: ImplementationHealth;
  targetGoLive: string;
  progress: number;
  archived?: boolean;
};

export type StoredImplementation = Implementation;

export type ImplementationUpdates = Pick<
  Implementation,
  "manager" | "stage" | "health" | "targetGoLive" | "progress"
>;

export const mockImplementations: readonly Implementation[] = [
  {
    id: "mock-greentech",
    client: "GreenTech",
    manager: "Nasim",
    stage: "Testing",
    health: "At Risk",
    targetGoLive: "2026-09-15",
    progress: 72,
  },
  {
    id: "mock-brightcare",
    client: "BrightCare",
    manager: "Alex",
    stage: "Configuration",
    health: "On Track",
    targetGoLive: "2026-10-03",
    progress: 45,
  },
  {
    id: "mock-nova-financial",
    client: "Nova Financial",
    manager: "Jordan",
    stage: "Training",
    health: "Delayed",
    targetGoLive: "2026-08-28",
    progress: 81,
  },
];

const targetDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

export function formatTargetGoLive(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return targetDateFormatter.format(new Date(year, month - 1, day));
}

export function getClientInitials(clientName: string) {
  const words = clientName.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return "--";
  }

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

const storageKey = "launchtrack.implementations";
const updateEvent = "launchtrack:implementations-updated";
const emptySnapshot: readonly StoredImplementation[] = [];

let cachedRawValue: string | null | undefined;
let cachedSnapshot: readonly StoredImplementation[] = emptySnapshot;
let cachedMergedStoredSnapshot: readonly StoredImplementation[] = emptySnapshot;
let cachedMergedSnapshot: readonly Implementation[] = mockImplementations;

function isStage(value: unknown): value is ImplementationStage {
  return implementationStages.includes(value as ImplementationStage);
}

function isHealth(value: unknown): value is ImplementationHealth {
  return implementationHealthStatuses.includes(value as ImplementationHealth);
}

function isStoredImplementation(value: unknown): value is StoredImplementation {
  if (!value || typeof value !== "object") {
    return false;
  }

  const implementation = value as Record<string, unknown>;

  return (
    typeof implementation.id === "string" &&
    typeof implementation.client === "string" &&
    implementation.client.trim().length > 0 &&
    typeof implementation.manager === "string" &&
    implementation.manager.trim().length > 0 &&
    isStage(implementation.stage) &&
    isHealth(implementation.health) &&
    typeof implementation.targetGoLive === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(implementation.targetGoLive) &&
    typeof implementation.progress === "number" &&
    implementation.progress >= 0 &&
    implementation.progress <= 100 &&
    (implementation.archived === undefined ||
      typeof implementation.archived === "boolean")
  );
}

function parseStoredImplementations(rawValue: string | null) {
  if (!rawValue) {
    return emptySnapshot;
  }

  try {
    const parsed: unknown = JSON.parse(rawValue);

    if (!Array.isArray(parsed)) {
      return emptySnapshot;
    }

    return parsed.filter(isStoredImplementation);
  } catch {
    return emptySnapshot;
  }
}

export function getStoredImplementationsSnapshot(): readonly StoredImplementation[] {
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
  cachedSnapshot = parseStoredImplementations(rawValue);

  return cachedSnapshot;
}

export function getStoredImplementationsServerSnapshot(): readonly StoredImplementation[] {
  return emptySnapshot;
}

export function getImplementationsSnapshot(): readonly Implementation[] {
  const storedImplementations = getStoredImplementationsSnapshot();

  if (storedImplementations === cachedMergedStoredSnapshot) {
    return cachedMergedSnapshot;
  }

  cachedMergedStoredSnapshot = storedImplementations;
  const implementationsById = new Map<string, Implementation>();

  for (const implementation of mockImplementations) {
    implementationsById.set(implementation.id, implementation);
  }

  for (const implementation of storedImplementations) {
    implementationsById.set(implementation.id, implementation);
  }

  cachedMergedSnapshot = Array.from(implementationsById.values());

  return cachedMergedSnapshot;
}

export function getImplementationsServerSnapshot(): readonly Implementation[] {
  return mockImplementations;
}

export function subscribeToStoredImplementations(
  onStoreChange: () => void,
) {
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

function writeStoredImplementations(
  implementations: readonly StoredImplementation[],
) {
  window.localStorage.setItem(storageKey, JSON.stringify(implementations));
  cachedRawValue = undefined;
  window.dispatchEvent(new Event(updateEvent));
}

function writeImplementationOverride(implementation: StoredImplementation) {
  const storedImplementationsById = new Map(
    getStoredImplementationsSnapshot().map((storedImplementation) => [
      storedImplementation.id,
      storedImplementation,
    ]),
  );

  storedImplementationsById.set(implementation.id, implementation);
  writeStoredImplementations(Array.from(storedImplementationsById.values()));
}

export function saveImplementation(implementation: StoredImplementation) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const existingImplementations = getStoredImplementationsSnapshot();

  if (
    getImplementationsSnapshot().some(
      (existingImplementation) =>
        existingImplementation.id === implementation.id,
    )
  ) {
    return;
  }

  writeStoredImplementations([...existingImplementations, implementation]);
}

export function updateImplementation(
  implementationId: string,
  updates: ImplementationUpdates,
) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const currentImplementation = getImplementationsSnapshot().find(
    (implementation) => implementation.id === implementationId,
  );

  if (!currentImplementation) {
    throw new Error("Implementation not found.");
  }

  const updatedImplementation: StoredImplementation = {
    ...currentImplementation,
    ...updates,
    id: currentImplementation.id,
    client: currentImplementation.client,
  };
  writeImplementationOverride(updatedImplementation);
}

export function setImplementationArchived(
  implementationId: string,
  archived: boolean,
) {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  const currentImplementation = getImplementationsSnapshot().find(
    (implementation) => implementation.id === implementationId,
  );

  if (!currentImplementation) {
    throw new Error("Implementation not found.");
  }

  const updatedImplementation: StoredImplementation = {
    ...currentImplementation,
    id: currentImplementation.id,
    client: currentImplementation.client,
  };

  if (archived) {
    updatedImplementation.archived = true;
  } else {
    delete updatedImplementation.archived;
  }

  writeImplementationOverride(updatedImplementation);
}

export function useImplementations() {
  return useSyncExternalStore(
    subscribeToStoredImplementations,
    getImplementationsSnapshot,
    getImplementationsServerSnapshot,
  );
}
