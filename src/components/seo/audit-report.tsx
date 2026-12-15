"use client";

import Link from "next/link";
import { ArrowLeft, CaretDown } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import type { AuthIdentity } from "@/lib/auth/identity";
import { getAudit, listWebsites } from "@/lib/seo/client";
import type { AuditDetail, Finding } from "@/lib/seo/schema";
import { coverageLabel } from "./audit-coverage";
import { SiteShell } from "./site-shell";
import styles from "./seo.module.css";

function recommendationParts(finding: Finding) {
  const { issue, action } = finding.evidence;
  if (typeof issue === "string" && typeof action === "string") {
    return { issue, action };
  }
  const separator = finding.message.indexOf(": ");
  if (separator === -1)
    return { issue: "Suggested fix", action: finding.message };
  return {
    issue: finding.message.slice(0, separator),
    action: finding.message.slice(separator + 2),
  };
}

function displayDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function RecommendationCard({
  finding,
  sourceLabel,
}: {
  finding: Finding;
  sourceLabel?: string;
}) {
  const { issue, action } = recommendationParts(finding);
  const e = finding.evidence;
  const details = [
    ["What we observed", e.observation],
    ["Why it matters", e.explanation],
    ["Expected benefit", e.expected_benefit],
    ["Implementation example", e.implementation_example],
    ["How to verify", e.verification],
  ] as const;
  const urls =
    typeof e.affected_urls === "string"
      ? e.affected_urls.split("\n")
      : [finding.url];
  return (
    <article className={styles.recommendationCard}>
      <div className={styles.recommendationHeader}>
        <h3>{issue}</h3>
        <span
          className={styles.recommendationSeverity}
          data-severity={
            finding.rule_id === "ai_opportunity" ? "info" : finding.severity
          }
        >
          {e.impact
            ? e.impact + " impact"
            : finding.severity === "info"
              ? "To review"
              : `${finding.severity} severity`}
        </span>
      </div>
      <p>{action}</p>
      {e.effort && e.confidence ? (
        <div className={styles.reviewTags}>
          <span>{e.effort} effort</span>
          <span>{e.confidence} confidence</span>
        </div>
      ) : null}
      {e.observation ? (
        <details className={styles.reviewDetails}>
          <summary>Evidence and verification</summary>
          <dl>
            {details.map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </details>
      ) : null}
      <div className={styles.recommendationMeta}>
        {sourceLabel ? <span>Based on: {sourceLabel}</span> : null}
        {urls.map((url) =>
          /^https?:\/\//i.test(url) ? (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              {url} ↗
            </a>
          ) : (
            <span key={url}>{url}</span>
          ),
        )}
      </div>
    </article>
  );
}

function CheckCoverage({
  checks,
}: {
  checks: NonNullable<AuditDetail["checks"]>;
}) {
  const [filter, setFilter] = useState("all");
  const groups = [
    ["review", "To review"],
    ["sampled", "No issue found in sample"],
    ["unavailable", "Could not verify"],
  ];
  const measured = checks.filter((check) => check.sampled > 0).length;
  return (
    <section className={styles.listSection} aria-labelledby="coverage-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="coverage-title">Technical SEO essentials</h2>
          <p>
            {measured} of {checks.length} checks had evidence. Browser results
            reflect a limited replay of the pages checked.
          </p>
        </div>
      </div>
      <div className={styles.filters} aria-label="Filter technical checks">
        {[["all", "All checks"], ...groups].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label} (
            {key === "all"
              ? checks.length
              : checks.filter((c) => c.status === key).length}
            )
          </button>
        ))}
      </div>
      <div className={styles.findingList}>
        {groups.map(([key, label]) => {
          const rows = checks.filter((c) => c.status === key);
          if (filter !== "all" && filter !== key) return null;
          if (!rows.length)
            return filter === "all" ? null : (
              <p key={key}>No checks in this group.</p>
            );
          return (
            <details key={key} className={styles.findingGroup} open={true}>
              <summary>
                {label} ({rows.length})<CaretDown size={16} aria-hidden />
              </summary>
              {rows.map((c) => (
                <article key={c.id} className={styles.checkRow}>
                  <strong>{c.name}</strong>
                  <p>
                    {c.reason ||
                      "Evidence from " +
                        c.sampled +
                        (c.sampled === 1 ? " page" : " pages")}
                  </p>
                  {c.observations.map((o, i) => (
                    <div key={i}>
                      <span>{o.url}</span>
                      <p>{o.detail}</p>
                    </div>
                  ))}
                </article>
              ))}
            </details>
          );
        })}
      </div>
    </section>
  );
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
        if (
          result.run.status === "queued" ||
          result.run.status === "running" ||
          result.run.ai_status === "pending" ||
          result.run.ai_status === "reviewing"
        ) {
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

  const checks =
    detail?.checks?.filter((c) => /^ESS-0(?:0[1-9]|1[0-5])$/.test(c.id)) ?? [];
  const recommendations =
    detail?.findings.filter(
      (f) =>
        ["ai_recommendation", "ai_opportunity"].includes(f.rule_id) &&
        checks.some(
          (c) => c.id === f.evidence.check_id && c.status === "review",
        ),
    ) ?? [];
  const legacy =
    detail?.run.status === "completed" &&
    !checks.length &&
    detail.run.ai_status === "completed";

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
            <strong>{coverageLabel(detail.run)}</strong>
            <span>Audit limit {detail.run.max_pages} pages</span>
          </div>
          {detail.run.coverage ? (
            <div className={styles.coverage}>
              <progress
                aria-label="Known pages checked"
                value={detail.run.coverage.checked}
                max={detail.run.coverage.known || 1}
              />
              <p>
                Known pages come from the starting URL, sitemaps and internal
                links. The site may have more pages.
                {detail.run.pages_crawled > detail.run.coverage.checked
                  ? " Blocked or unreachable pages count as unchecked."
                  : null}
              </p>
            </div>
          ) : null}
          {detail.run.status === "failed" ? (
            <p className={styles.error}>
              {detail.run.failure_reason ?? "The audit could not be completed."}
            </p>
          ) : null}
          {legacy ? (
            <p className={styles.muted}>
              Run a new audit to see the 15 technical SEO essentials.
            </p>
          ) : (
            <section
              className={styles.listSection}
              aria-labelledby="recommendations-heading"
            >
              <div className={styles.sectionHeading}>
                <div>
                  <h2 id="recommendations-heading">
                    AI suggested improvements
                  </h2>
                  <p>
                    Start with these steps based on the technical checks below.
                  </p>
                </div>
                {recommendations.length > 0 ? (
                  <span>
                    {recommendations.length}{" "}
                    {recommendations.length === 1
                      ? "suggestion"
                      : "suggestions"}
                  </span>
                ) : null}
              </div>
              {recommendations.length > 0 ? (
                <div className={styles.recommendationList}>
                  {recommendations.map((finding) => (
                    <RecommendationCard
                      finding={finding}
                      key={finding.id}
                      sourceLabel={
                        checks.find((c) => c.id === finding.evidence.check_id)
                          ?.name
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState} role="status">
                  <p>
                    {detail.run.status === "failed"
                      ? "The audit could not finish, so suggested fixes are unavailable."
                      : detail.run.ai_status === "pending" ||
                          detail.run.ai_status === "reviewing"
                        ? "Suggested fixes will appear when the AI review finishes."
                        : detail.run.ai_status === "credits_required"
                          ? "The AI provider needs credits or a higher spending limit to generate fixes. Add credits, then run another audit."
                          : detail.run.ai_status === "failed"
                            ? "Suggested fixes could not be generated. The checks below are still available."
                            : detail.run.ai_status === "disabled"
                              ? "Suggested fixes were not enabled for this audit. The checks below are still available."
                              : "No improvements were suggested from the available evidence."}
                  </p>
                </div>
              )}
            </section>
          )}
          {checks.length ? <CheckCoverage checks={checks} /> : null}
          <details className={styles.listSection}>
            <summary className={styles.sectionHeading}>
              <h2>Pages checked</h2>
              <span>
                {detail.pages.filter((p) => p.status_code !== null).length}{" "}
                checked
                {detail.pages.some((p) => p.status_code === null)
                  ? ` \u00b7 ${detail.pages.filter((p) => p.status_code === null).length} unchecked`
                  : null}
              </span>
              <CaretDown size={18} aria-hidden />
            </summary>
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
          </details>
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
