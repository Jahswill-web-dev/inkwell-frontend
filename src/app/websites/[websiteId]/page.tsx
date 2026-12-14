import type { Metadata } from "next";
import { WebsiteView } from "@/components/seo/website-view";
import { requireUser } from "@/lib/auth/session";
import { toAuthIdentity } from "@/lib/auth/identity";

export const metadata: Metadata = { title: "Website overview" };

export default async function WebsitePage({
  params,
}: {
  params: Promise<{ websiteId: string }>;
}) {
  const { websiteId } = await params;
  const user = await requireUser(`/websites/${websiteId}`);
  return <WebsiteView user={toAuthIdentity(user)} websiteId={websiteId} />;
}
