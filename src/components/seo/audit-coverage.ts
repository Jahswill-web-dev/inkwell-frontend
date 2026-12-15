import type { AuditRun } from "@/lib/seo/schema";

export function coverageLabel(run: AuditRun) {
  const coverage = run.coverage;
  if (!coverage) {
    return run.status === "queued" || run.status === "running"
      ? `${run.pages_crawled} of ${run.max_pages} audit slots used`
      : `${run.pages_crawled} pages processed \u00b7 Total unknown`;
  }
  const { checked, known, unchecked } = coverage;
  return `${checked} of ${known.toLocaleString("en-US")} known ${known === 1 ? "page" : "pages"} checked \u00b7 ${unchecked.toLocaleString("en-US")} not checked`;
}
