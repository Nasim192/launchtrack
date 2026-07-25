import type { Metadata } from "next";
import { ImplementationDetailsContent } from "./implementation-details-content";

export const metadata: Metadata = { title: "Implementation Details" };

export default async function ClientImplementationDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ImplementationDetailsContent implementationId={id} />;
}
