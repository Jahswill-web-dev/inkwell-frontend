import { topics, type GrowthReport } from "@/lib/seo/growth";
import styles from "../seo.module.css";
import ui from "./growth.module.css";

export function Report({ report }: { report: GrowthReport }) {
  return (
    <div className={ui.results}>
      <p>
        {report.pages} {report.pages === 1 ? "page" : "pages"} analyzed &middot;{" "}
        {report.inspected} of {report.signals} leads inspected
      </p>
      <p className={styles.muted}>
        {report.sources.join(" / ")} &middot; {report.model}
      </p>
      {report.research && (
        <p>
          <strong>Research topic</strong> &middot; {report.research.keyword}
          <br />
          {report.research.reason}{" "}
          <a href={report.research.page} target="_blank" rel="noreferrer">
            View source page
          </a>
        </p>
      )}
      {report.notes.map((note) => (
        <p className={ui.notice} key={note}>
          {note}
        </p>
      ))}
      {!report.recommendations.length && (
        <p>No actionable improvements found in this sample.</p>
      )}
      <div className={styles.recommendationList}>
        {report.recommendations.map((item) => (
          <article key={item.evidence_id} className={styles.recommendationCard}>
            <div className={styles.recommendationHeader}>
              <span className={ui.topic}>{topics[item.topic]}</span>
              <span
                className={styles.recommendationSeverity}
                data-severity={item.priority}
              >
                {item.priority} priority
              </span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.action}</p>
            <div className={ui.links}>
              {item.pages.map((url, i) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {item.topic === "internal_link"
                    ? i === 0
                      ? "From "
                      : "To "
                    : item.topic === "commercial_page"
                      ? "Site "
                      : ""}
                  {url}
                </a>
              ))}
            </div>
            <details className={styles.reviewDetails}>
              <summary>Why this matters and how to verify</summary>
              <dl>
                {[
                  [item.source, item.observation],
                  ["Why it matters", item.reason],
                  ["How to verify", item.verify],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </article>
        ))}
      </div>
    </div>
  );
}
