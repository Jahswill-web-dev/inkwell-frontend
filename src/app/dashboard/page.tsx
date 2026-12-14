import type { Metadata } from "next";
import { WebsiteDashboard } from "@/components/seo/website-dashboard";
import { requireUser } from "@/lib/auth/session";
import { toAuthIdentity } from "@/lib/auth/identity";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Manage your websites and SEO audits.",
};

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  return <WebsiteDashboard user={toAuthIdentity(user)} />;
}
