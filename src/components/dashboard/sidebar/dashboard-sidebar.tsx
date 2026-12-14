import { Globe } from "@phosphor-icons/react";
import { Sidebar } from "./sidebar";
import { DEFAULT_AUTH_IDENTITY, type AuthIdentity } from "@/lib/auth/identity";

const dashboardNavigation = [
  { label: "Websites", icon: Globe, href: "/dashboard" },
] as const;

export function DashboardSidebar({
  activeHref,
  identity = DEFAULT_AUTH_IDENTITY,
}: {
  activeHref: string;
  identity?: AuthIdentity;
  showSettings?: boolean;
}) {
  return (
    <Sidebar
      items={dashboardNavigation}
      activeHref={activeHref}
      user={{ name: identity.username, initials: identity.initials }}
    />
  );
}
