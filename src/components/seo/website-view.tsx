"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowClockwise } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import type { AuthIdentity } from "@/lib/auth/identity";
import { listAudits, listWebsites, startAudit } from "@/lib/seo/client";
import type { AuditRun, Website } from "@/lib/seo/schema";
import { coverageLabel } from "./audit-coverage";
import { GrowthAgent } from "./growth/agent";
import { SearchTools } from "./search-tools";
import { SiteShell } from "./site-shell";
import styles from "./seo.module.css";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function WebsiteView({
  user,
  websiteId,
}: {
  user: AuthIdentity;
  websiteId: string;
}) {
  const router = useRouter();
  const [website, setWebsite] = useState<Website | null>(null);
  const [audits, setAudits] = useState<AuditRun[] | null>(null);
  const [error, setError] = useState("");
  const [connectionVersion, setConnectionVersion] = useState(0);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listWebsites(), listAudits(websiteId)])
      .then(([sites, runs]) => {
        if (!active) return;
        setWebsite(sites.find((site) => site.id === websiteId) ?? null);
        setAudits(runs);
      })
      .catch(() => {
        if (active)
          setError("This website couldn’t be loaded. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [websiteId]);

  async function runAudit() {
    if (starting) return;
    setStarting(true);
    setError("");
    try {
      const run = await startAudit(websiteId);
      router.push(`/websites/${websiteId}/audits/${run.id}`);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Couldn’t start the audit.",
      );
      setStarting(false);
    }
  }

  const activeRun = audits?.find(
    (run) => run.status === "queued" || run.status === "running",
  );
  return (
    <SiteShell user={user}>
      <Link href="/dashboard" className={styles.backLink}>
        <ArrowLeft size={17} aria-hidden />
        All websites
      </Link>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      {!audits && !error ? (
        <p className={styles.muted} role="status">
          Loading website…
        </p>
      ) : null}
      {audits && !website ? (
        <p className={styles.error}>Website not found.</p>
      ) : null}
      {website ? (
        <>
          <div className={styles.pageHeading}>
            <p className={styles.eyebrow}>Website overview</p>
            <h1>{website.hostname}</h1>
            <a
              className={styles.siteLink}
              href={website.origin}
              target="_blank"
              rel="noreferrer"
            >
              {website.origin} ↗
            </a>
          </div>
          <section className={styles.heroPanel}>
            <div>
              <h2>
                {audits?.length
                  ? "Run another audit"
                  : "Ready for your first audit?"}
              </h2>
              <p>
                Check up to 20 public pages for crawl and on-page SEO issues.
              </p>
            </div>
            {activeRun ? (
              <Link
                className={styles.primaryLink}
                href={`/websites/${websiteId}/audits/${activeRun.id}`}
              >
                View current audit <ArrowRight size={17} aria-hidden />
              </Link>
            ) : (
              <button
                className={styles.primaryButton}
                type="button"
                onClick={() => void runAudit()}
                disabled={starting}
              >
                <ArrowClockwise size={18} aria-hidden />{" "}
                {starting ? "Starting…" : "Run audit"}
              </button>
            )}
          </section>
          <GrowthAgent
            key={websiteId + connectionVersion}
            websiteId={websiteId}
          />
          <SearchTools
            key={websiteId}
            websiteId={websiteId}
            onDisconnect={() => setConnectionVersion((n) => n + 1)}
          />
          <section
            className={styles.listSection}
            aria-labelledby="history-heading"
          >
            <div className={styles.sectionHeading}>
              <h2 id="history-heading">Audit history</h2>
            </div>
            {audits?.length === 0 ? (
              <div className={styles.emptyState}>
                <p>No audits yet. Run one to see your site’s findings.</p>
              </div>
            ) : null}
            {audits?.length ? (
              <div className={styles.websiteList}>
                {audits.map((run) => (
                  <Link
                    className={styles.websiteRow}
                    href={`/websites/${websiteId}/audits/${run.id}`}
                    key={run.id}
                  >
                    <span className={styles.websiteText}>
                      <strong>{dateLabel(run.created_at)}</strong>
                      <small>{coverageLabel(run)}</small>
                    </span>
                    <span className={styles.status} data-status={run.status}>
                      {run.status}
                    </span>
                    <ArrowRight size={18} aria-hidden />
                  </Link>
                ))}
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </SiteShell>
  );
}
