import {
  contentTypeLabels,
  targetLengthLabels,
  type ArticleSetupValues,
} from "@/lib/articles/article-setup";
import { articleGoalLabels } from "@/lib/articles/article";
import styles from "./article-setup-review.module.css";

export function ArticleSetupReview({ values }: { values: ArticleSetupValues }) {
  return (
    <div className={styles.review}>
      <section>
        <p>Article</p>
        <h3>{values.workingTitle}</h3>
        <dl>
          <div>
            <dt>Client</dt>
            <dd>{values.clientName}</dd>
          </div>
          <div>
            <dt>Format</dt>
            <dd>{contentTypeLabels[values.contentType]}</dd>
          </div>
          <div>
            <dt>Audience</dt>
            <dd>{values.targetAudience}</dd>
          </div>
          <div>
            <dt>Goal</dt>
            <dd>{articleGoalLabels[values.articleGoal]}</dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd>{values.dueDate || "No due date"}</dd>
          </div>
        </dl>
      </section>
      <section>
        <p>Editorial direction</p>
        <dl>
          <div>
            <dt>Main angle</dt>
            <dd>{values.mainAngle}</dd>
          </div>
          <div>
            <dt>Key message</dt>
            <dd>{values.keyMessage}</dd>
          </div>
          <div>
            <dt>Voice</dt>
            <dd>{values.tone}</dd>
          </div>
          <div>
            <dt>Length</dt>
            <dd>{targetLengthLabels[values.targetLength]}</dd>
          </div>
        </dl>
      </section>
      <section className={styles.nextAction}>
        <p>Next action</p>
        <h3>Build the article brief</h3>
        <span>Continue directly to the article brief.</span>
      </section>
    </div>
  );
}
