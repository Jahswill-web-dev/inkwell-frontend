import { articleGoalLabels, articleGoals } from "@/lib/articles/article";
import type { AgencyClient } from "@/lib/agency/agency";
import {
  contentTypeLabels,
  contentTypes,
  targetLengthLabels,
  targetLengths,
  type ArticleSetupErrors,
  type ArticleSetupField,
  type ArticleSetupValues,
} from "@/lib/articles/article-setup";
import styles from "./article-setup-step.module.css";

type StepProps = {
  values: ArticleSetupValues;
  errors: ArticleSetupErrors;
  update: <K extends ArticleSetupField>(
    field: K,
    value: ArticleSetupValues[K],
  ) => void;
};

type ClientStepProps = StepProps & {
  assigneeName: string;
  clients: readonly AgencyClient[];
  clientsError: string;
  isLoadingClients: boolean;
  onRetryClients: () => void;
};

type FieldProps = {
  children: React.ReactNode;
  error?: string;
  hint?: string;
  label: string;
};

function Field({ children, error, hint, label }: FieldProps) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
      {error ? <small className={styles.error}>{error}</small> : null}
      {!error && hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function ClientArticleStep({
  values,
  errors,
  update,
  assigneeName,
  clients,
  clientsError,
  isLoadingClients,
  onRetryClients,
}: ClientStepProps) {
  const chooseClient = (clientId: string) => {
    if (!clientId) {
      update("clientId", "");
      update("clientName", "");
      return;
    }
    const selected = clients.find((client) => client.id === clientId);
    update("clientId", clientId);
    if (selected) update("clientName", selected.name);
  };

  return (
    <div className={styles.grid}>
      <Field
        label="Client *"
        hint="Select a saved client or create one for this workspace."
      >
        <select
          autoFocus
          disabled={isLoadingClients}
          value={values.clientId}
          onChange={(event) => chooseClient(event.target.value)}
        >
          <option value="">Create a new client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
      </Field>
      {clientsError ? (
        <div role="alert">
          <small className={styles.error}>{clientsError}</small>{" "}
          <button type="button" onClick={onRetryClients}>
            Try again
          </button>
        </div>
      ) : null}
      {!values.clientId ? (
        <Field
          label="New client name *"
          error={errors.clientName}
          hint="Use the company or brand name."
        >
          <input
            aria-invalid={Boolean(errors.clientName)}
            maxLength={120}
            value={values.clientName}
            onChange={(event) => update("clientName", event.target.value)}
            placeholder="Northstar Labs"
          />
        </Field>
      ) : null}
      <Field label="Working title or topic *" error={errors.workingTitle}>
        <input
          aria-invalid={Boolean(errors.workingTitle)}
          maxLength={200}
          value={values.workingTitle}
          onChange={(event) => update("workingTitle", event.target.value)}
          placeholder="Why expert-led content earns trust"
        />
      </Field>
      <Field label="Content type *" error={errors.contentType}>
        <select
          value={values.contentType}
          onChange={(event) =>
            update(
              "contentType",
              event.target.value as ArticleSetupValues["contentType"],
            )
          }
        >
          {contentTypes.map((type) => (
            <option key={type} value={type}>
              {contentTypeLabels[type]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Target audience *" error={errors.targetAudience}>
        <input
          aria-invalid={Boolean(errors.targetAudience)}
          maxLength={500}
          value={values.targetAudience}
          onChange={(event) => update("targetAudience", event.target.value)}
          placeholder="Heads of content at B2B SaaS companies"
        />
      </Field>
      <Field label="Article goal *" error={errors.articleGoal}>
        <select
          value={values.articleGoal}
          onChange={(event) =>
            update(
              "articleGoal",
              event.target.value as ArticleSetupValues["articleGoal"],
            )
          }
        >
          {articleGoals.map((goal) => (
            <option key={goal} value={goal}>
              {articleGoalLabels[goal]}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Due date"
        error={errors.dueDate}
        hint="Optional. You can leave this unscheduled."
      >
        <input
          aria-invalid={Boolean(errors.dueDate)}
          type="date"
          value={values.dueDate}
          onChange={(event) => update("dueDate", event.target.value)}
        />
      </Field>
      <Field label="Assignee" hint="Team assignment will be added later.">
        <input value={assigneeName} readOnly />
      </Field>
    </div>
  );
}

export function EditorialDirectionStep({ values, errors, update }: StepProps) {
  return (
    <div className={styles.grid}>
      <Field
        label="Main angle or hypothesis *"
        error={errors.mainAngle}
        hint="What point of view should shape the piece?"
      >
        <textarea
          autoFocus
          aria-invalid={Boolean(errors.mainAngle)}
          maxLength={1_000}
          rows={4}
          value={values.mainAngle}
          onChange={(event) => update("mainAngle", event.target.value)}
        />
      </Field>
      <Field
        label="Key message *"
        error={errors.keyMessage}
        hint="The one idea readers should remember."
      >
        <textarea
          aria-invalid={Boolean(errors.keyMessage)}
          maxLength={1_000}
          rows={4}
          value={values.keyMessage}
          onChange={(event) => update("keyMessage", event.target.value)}
        />
      </Field>
      <Field label="Call to action" error={errors.callToAction}>
        <input
          maxLength={500}
          value={values.callToAction}
          onChange={(event) => update("callToAction", event.target.value)}
          placeholder="Book a strategy call"
        />
      </Field>
      <Field label="Tone or brand voice *" error={errors.tone}>
        <input
          aria-invalid={Boolean(errors.tone)}
          maxLength={500}
          value={values.tone}
          onChange={(event) => update("tone", event.target.value)}
        />
      </Field>
      <Field label="Target length *" error={errors.targetLength}>
        <select
          value={values.targetLength}
          onChange={(event) =>
            update(
              "targetLength",
              event.target.value as ArticleSetupValues["targetLength"],
            )
          }
        >
          {targetLengths.map((length) => (
            <option key={length} value={length}>
              {targetLengthLabels[length]}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Primary SEO keyword"
        error={errors.seoKeyword}
        hint="Optional when search is not the goal."
      >
        <input
          maxLength={200}
          value={values.seoKeyword}
          onChange={(event) => update("seoKeyword", event.target.value)}
        />
      </Field>
    </div>
  );
}

export function SourceNotesStep({ values, errors, update }: StepProps) {
  return (
    <div className={styles.sourceStep}>
      <Field label="Source notes *" error={errors.existingNotes}>
        <textarea
          autoFocus
          aria-invalid={Boolean(errors.existingNotes)}
          maxLength={20_000}
          rows={8}
          value={values.existingNotes}
          onChange={(event) => update("existingNotes", event.target.value)}
          placeholder="Paste research, quotes, or rough notes…"
        />
      </Field>
    </div>
  );
}
