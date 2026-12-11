import Link from "next/link";
import { FileText } from "@phosphor-icons/react";
import type { ArticleWorkspaceViewModel } from "@/lib/articles/article-workspace";
import styles from "./article-workspace-overview.module.css";

export function ArticleWorkspaceOverview({
  workspace,
}: {
  workspace: ArticleWorkspaceViewModel;
}) {
  return (
    <div className={styles.layout}>
      <div className={styles.mainColumn}>
        <section className={styles.panel} aria-labelledby="source-title">
          <header>
            <div>
              <p>Source material</p>
              <h2 id="source-title">Collected context</h2>
            </div>
            <FileText size={23} aria-hidden />
          </header>
          <div className={styles.sourceList}>
            <article className={styles.sourceItem}>
              <div className={styles.sourceHeading}>
                <strong>Article setup</strong>
                <span>Setup notes</span>
              </div>
              <p>{workspace.article.notes}</p>
              <small>{workspace.sourceSummary}</small>
            </article>
          </div>
        </section>
      </div>

      <aside className={styles.sideColumn} aria-label="Article details">
        <section className={styles.panel}>
          <h2>Continue writing</h2>
          <p>
            Build or review the brief, then continue to the outline and draft.
          </p>
          <Link
            href={`/articles/new/brief?articleId=${encodeURIComponent(workspace.article.id)}`}
          >
            Open article brief
          </Link>
        </section>
        <section className={styles.panel}>
          <header>
            <div>
              <p>Planning</p>
              <h2>Article brief</h2>
            </div>
          </header>
          <dl className={styles.articleFacts}>
            <div>
              <dt>Audience</dt>
              <dd>{workspace.article.target_audience.join(", ")}</dd>
            </div>
            <div>
              <dt>Assignee</dt>
              <dd>{workspace.assignee}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  );
}
