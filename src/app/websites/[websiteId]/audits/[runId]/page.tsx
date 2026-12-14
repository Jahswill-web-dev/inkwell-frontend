import type { Metadata } from "next";
import { AuditReport } from "@/components/seo/audit-report";
import { requireUser } from "@/lib/auth/session";
import { toAuthIdentity } from "@/lib/auth/identity";

export const metadata: Metadata = { title: "SEO audit results" };

export default async function AuditPage({
  params,
}: {
  params: Promise<{ websiteId: string; runId: string }>;
}) {
  const { websiteId, runId } = await params;
  const user = await requireUser(`/websites/${websiteId}/audits/${runId}`);
  return (
    <AuditReport
      user={toAuthIdentity(user)}
      websiteId={websiteId}
      runId={runId}
    />
  );
}
