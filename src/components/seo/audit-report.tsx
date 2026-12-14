"use client";

import Link from "next/link";
import { ArrowLeft, CaretDown } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import type { AuthIdentity } from "@/lib/auth/identity";
import { getAudit, listWebsites } from "@/lib/seo/client";
import type { AuditDetail, Finding } from "@/lib/seo/schema";
import { SiteShell } from "./site-shell";
import styles from "./seo.module.css";

const severities = ["high", "medium", "low", "info"] as const;
const labels: Record<string, string> = {
  page_unchecked: "Pages that could not be checked",
  http_error: "HTTP errors",
  redirect: "Redirects",
  missing_title: "Missing page titles",
  missing_description: "Missing descriptions",
  missing_h1: "Missing H1 headings",
  noindex: "Pages marked noindex",
  canonical_target: "Canonical URLs to review",
  sitemap_redirect: "Sitemap URLs that redirect",
  duplicate_title: "Duplicate page titles",
  duplicate_description: "Duplicate descriptions",
};

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function groupedFindings(findings: Finding[]) {
  const groups = new Map<string, Finding[]>();
  for (const severity of severities) {
    for (const finding of findings) {
      if (finding.severity !== severity) continue;
      const group = groups.get(finding.rule_id) ?? [];
      group.push(finding);
      groups.set(finding.rule_id, group);
    }
  }
  return [...groups.entries()];
}

export function AuditReport({
  user,
  websiteId,
  runId,
}: {
  user: AuthIdentity;
  websiteId: string;
  runId: string;
}) {
  const [detail, setDetail] = useState<AuditDetail | null>(null);
  const [hostname, setHostname] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const result = await getAudit(runId);
        if (!active) return;
        if (result.run.website_id !== websiteId) {
          setError("This audit does not belong to the selected website.");
          return;
        }
        setDetail(result);
        setError("");
        if (result.run.status === "queued" || result.run.status === "running") {
          timer = setTimeout(() => void load(), 3000);
        }
      } catch (cause) {
        if (active)
          setError(
            cause instanceof Error ? cause.message : "Couldn’t load the audit.",
          );
      }
    };
    void load();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [runId, websiteId, refreshKey]);

  useEffect(() => {
    let active = true;
    listWebsites()
      .then((sites) => {
        if (active)
          setHostname(
            sites.find((site) => site.id === websiteId)?.hostname ?? "",
          );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [websiteId]);

  const groups = useMemo(
    () => groupedFindings(detail?.findings ?? []),
    [detail],
  );
  const counts = useMemo(
    () =>
      Object.fromEntries(
        severities.map((severity) => [
          severity,
          detail?.findings.filter((item) => item.severity === severity)
            .length ?? 0,
        ]),
      ) as Record<(typeof severities)[number], number>,
    [detail],
  );

  return (
    <SiteShell user={user}>
      <Link href={`/websites/${websiteId}`} className={styles.backLink}>
        <ArrowLeft size={17} aria-hidden />
        Back to website
      </Link>
      <div className={styles.pageHeading}>
        <p className={styles.eyebrow}>
          SEO audit {hostname ? ` / ${hostname}` : ""}
        </p>
        <h1>Audit results</h1>
        {detail ? <p>{displayDate(detail.run.created_at)}</p> : null}
      </div>
      {error ? (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={styles.textButton}
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      ) : null}
      {!detail && !error ? (
        <p className={styles.muted} role="status">
          Loading audit…
        </p>
      ) : null}
      {detail ? (
        <>
          <div className={styles.runSummary} role="status">
            <span className={styles.status} data-status={detail.run.status}>
              {detail.run.status}
            </span>
            <strong>
              {detail.run.pages_crawled} of {detail.run.max_pages} pages checked
            </strong>
            {detail.run.status === "queued" ||
            detail.run.status === "running" ? (
              <span>Results update as pages are checked.</span>
            ) : null}
          </div>
          {detail.run.status === "failed" ? (
            <p className={styles.error}>
              {detail.run.failure_reason ?? "The audit could not be completed."}
            </p>
          ) : null}
          <section aria-label="Finding summary" className={styles.summaryGrid}>
            {severities.map((severity) => (
              <div
                className={styles.summaryItem}
                key={severity}
                data-severity={severity}
              >
                <strong>{counts[severity]}</strong>
                <span>
                  {severity === "info" ? "To review" : severity} findings
                </span>
              </div>
            ))}
          </section>
          <section
            className={styles.listSection}
            aria-labelledby="findings-heading"
          >
            <div className={styles.sectionHeading}>
              <div>
                <h2 id="findings-heading">Findings</h2>
                <p>Observed issues and signals from the pages checked.</p>
              </div>
              <span>{detail.findings.length} total</span>
            </div>
            {groups.length === 0 ? (
              <div className={styles.emptyState}>
                <p>
                  {detail.run.status === "completed"
                    ? "No findings on the pages checked."
                    : "Findings will appear here as the audit runs."}
                </p>
              </div>
            ) : null}
            <div className={styles.findingList}>
              {groups.map(([rule, findings]) => (
                <details className={styles.findingGroup} key={rule}>
                  <summary>
                    <span
                      className={styles.severityMark}
                      data-severity={findings[0].severity}
                    />
                    <span className={styles.findingTitle}>
                      {labels[rule] ?? rule.replaceAll("_", " ")}
                      <small>
                        {findings.length}{" "}
                        {findings.length === 1 ? "page" : "pages"}
                      </small>
                    </span>
                    <span className={styles.severityText}>
                      {findings[0].severity}
                    </span>
                    <CaretDown size={18} aria-hidden />
                  </summary>
                  <div className={styles.findingItems}>
                    {findings.map((finding) => (
                      <article className={styles.findingItem} key={finding.id}>
                        <p>{finding.message}</p>
                        <a href={finding.url} target="_blank" rel="noreferrer">
                          {finding.url} ↗
                        </a>
                        {Object.keys(finding.evidence).length ? (
                          <dl className={styles.evidence}>
                            {Object.entries(finding.evidence).map(
                              ([key, value]) => (
                                <div key={key}>
                                  <dt>{key.replaceAll("_", " ")}</dt>
                                  <dd>{value == null ? "—" : String(value)}</dd>
                                </div>
                              ),
                            )}
                          </dl>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
          <section
            className={styles.listSection}
            aria-labelledby="pages-heading"
          >
            <div className={styles.sectionHeading}>
              <div>
                <h2 id="pages-heading">Pages checked</h2>
                <p>Source observations behind this audit.</p>
              </div>
              <span>{detail.pages.length}</span>
            </div>
            <div className={styles.websiteList}>
              {detail.pages.map((page) => (
                <details className={styles.pageRow} key={page.id}>
                  <summary>
                    <span className={styles.pageUrl}>{page.requested_url}</span>
                    <span>{page.status_code ?? "Unchecked"}</span>
                    <CaretDown size={17} aria-hidden />
                  </summary>
                  <dl className={styles.pageFacts}>
                    <div>
                      <dt>Title</dt>
                      <dd>{page.title ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Description</dt>
                      <dd>{page.description ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Canonical</dt>
                      <dd>{page.canonical ?? "—"}</dd>
                    </div>
                    <div>
                      <dt>Robots</dt>
                      <dd>{page.robots_directive ?? "—"}</dd>
                    </div>
                    {page.error ? (
                      <div>
                        <dt>Could not check</dt>
                        <dd>{page.error}</dd>
                      </div>
                    ) : null}
                  </dl>
                </details>
              ))}
            </div>
          </section>
          {detail.run.status === "completed" ? (
            <p className={styles.auditNote}>
              This audit reports observations from public pages. It has not made
              changes to the site or confirmed search engine indexing.
            </p>
          ) : null}
        </>
      ) : null}
    </SiteShell>
  );
}
