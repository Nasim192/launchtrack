import type { Metadata } from "next";
import { RisksIssuesContent } from "./risks-issues-content";

export const metadata: Metadata = { title: "Risks & Issues" };

export default function RisksIssuesPage() {
  return <RisksIssuesContent />;
}
