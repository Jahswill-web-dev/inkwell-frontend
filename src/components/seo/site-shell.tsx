"use client";

import Image from "next/image";
import Link from "next/link";
import { SignOut } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useSignOut } from "@/components/auth/use-sign-out";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import type { AuthIdentity } from "@/lib/auth/identity";
import styles from "./site-shell.module.css";

export function SiteShell({
  user,
  children,
}: {
  user: AuthIdentity;
  children: ReactNode;
}) {
  const { isSigningOut, signOut } = useSignOut();
  return (
    <div className={styles.shell}>
      <DashboardSidebar activeHref="/dashboard" identity={user} />
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <Link
            className={styles.mobileLogo}
            href="/dashboard"
            aria-label="Inkwell websites"
          >
            <Image
              src="/images/inkwell.png"
              alt="Inkwell"
              width={874}
              height={512}
              priority
            />
          </Link>
          <span className={styles.topbarLabel}>Workspace / Websites</span>
          <button
            type="button"
            className={styles.mobileSignOut}
            onClick={signOut}
            disabled={isSigningOut}
          >
            <SignOut size={18} aria-hidden />
            <span>{isSigningOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
