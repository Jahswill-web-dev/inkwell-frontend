"use client";
import {
  ArrowLeft,
  CaretDown,
  CheckCircle,
  Code,
  Copy,
  DownloadSimple,
  Export,
  FileText,
  Microphone,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  consultantRequest as api,
  type Article,
  type Revision,
  type Section,
} from "@/lib/consultant/client";
import {
  escapeHtml,
  serializeConsultantArticle,
} from "@/lib/consultant/article-export";
import { DraftRichSection } from "@/components/articles/draft-editor/draft-rich-section";
import styles from "./consultant.module.css";
import workspaceStyles from "./consultant-article.module.css";
import assistantStyles from "./consultant-assistant.module.css";
import { ConsultantGeneration } from "./consultant-generation";
import { ConsultantReview } from "./consultant-review";
import { SelectionTools } from "./selection-tools";
import type { LexicalEditor } from "lexical";
function withoutHeadingNumber(title: string) {
  return title.replace(/^\s*\d+[.)]\s+/, "");
}

function normalizeArticleHeadings(article: Article): Article {
  const normalize = (section: Section) => ({
    ...section,
    title: withoutHeadingNumber(section.title).trim(),
  });
  return {
    ...article,
    sections: article.sections.map(normalize),
    revisions: article.revisions.map((revision) => ({
      ...revision,
      sections: revision.sections.map(normalize),
    })),
  };
}

export function ConsultantArticleScreen({ articleId }: { articleId: string }) {
  const router = useRouter();
  const [article, setArticle] = useState<Article | null>(null);
  const articleRef = useRef<Article | null>(null);
  useLayoutEffect(() => {
    articleRef.current = article;
  }, [article]);
  const [sections, setSections] = useState<Section[]>([]);
  const sectionsRef = useRef(sections);
  useLayoutEffect(() => {
    sectionsRef.current = sections;
  }, [sections]);
  const [articleView, setArticleView] = useState<"preview" | "markdown">(
    "preview",
  );
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const saveFlight = useRef<Promise<Article> | null>(null);
  function markDirty() {
    dirtyRef.current = true;
    setDirty(true);
    setSaveError("");
  }
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [connectionNotice, setConnectionNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailTitle, setDetailTitle] = useState("");
  const [detailDescription, setDetailDescription] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportPosition, setExportPosition] = useState<{
    top: number;
    left: number;
    maxHeight: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const assistantOpenRef = useRef(false);
  useLayoutEffect(() => {
    assistantOpenRef.current = assistantOpen;
  }, [assistantOpen]);
  const [instruction, setInstruction] = useState("");
  const assistantInputRef = useRef<HTMLTextAreaElement>(null);
  const assistantDialogRef = useRef<HTMLElement>(null);
  const assistantCloseRef = useRef<HTMLButtonElement>(null);
  const assistantTriggerRef = useRef<HTMLButtonElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportTriggerRef = useRef<HTMLButtonElement>(null);
  const exportPopoverRef = useRef<HTMLElement>(null);
  const [preview, setPreview] = useState<Revision | null>(null);
  const previewDialogRef = useRef<HTMLElement>(null);
  const previewCloseButtonRef = useRef<HTMLButtonElement>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [editors] = useState(() => new Map<string, LexicalEditor>());
  const registerEditor = useCallback(
    (id: string, editor: LexicalEditor) => {
      editors.set(id, editor);
    },
    [editors],
  );
  const pendingRequest = useRef<{
    key: string;
    instruction: string;
    version: string;
  } | null>(null);
  const reload = useCallback(async () => {
    const a = normalizeArticleHeadings(
      await api<Article>(`articles/${articleId}`),
    );
    setArticle(a);
    setConnectionNotice("");
    if (assistantOpenRef.current && a.revisions[0]) {
      setError("");
      setAssistantOpen(false);
      previewTriggerRef.current = assistantTriggerRef.current;
      setPreview(a.revisions[0]);
    }
    if (!dirtyRef.current) setSections(a.sections);
    if (
      pendingRequest.current?.key === a.job?.request_key &&
      ["queued", "running", "succeeded"].includes(a.job?.state ?? "")
    ) {
      setError("");
    }
    return a;
  }, [articleId]);
  useEffect(() => {
    let active = true;
    api<Article>(`articles/${articleId}`)
      .then((response) => {
        if (active) {
          const a = normalizeArticleHeadings(response);
          setArticle(a);
          setSections(a.sections);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [articleId]);
  useEffect(() => {
    if (!article?.job || !["queued", "running"].includes(article.job.state))
      return;
    const timer = setInterval(() => {
      void reload().catch(() =>
        setConnectionNotice(
          "Connection interrupted. Checking your AI request again…",
        ),
      );
    }, 2500);
    return () => clearInterval(timer);
  }, [article?.job, reload]);
  useEffect(() => {
    if (!exportOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) {
        setExportOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [exportOpen]);
  useLayoutEffect(() => {
    if (!exportOpen) return;

    const positionPopover = () => {
      const trigger = exportTriggerRef.current;
      const popover = exportPopoverRef.current;
      if (!trigger || !popover) return;
      const gutter = 16;
      const width = Math.min(600, window.innerWidth - gutter * 2);
      const triggerRect = trigger.getBoundingClientRect();
      const popoverHeight = popover.scrollHeight + 2;
      const left =
        window.innerWidth <= 640
          ? gutter
          : triggerRect.left + width <= window.innerWidth - gutter
            ? triggerRect.left
            : triggerRect.right - width >= gutter
              ? triggerRect.right - width
              : Math.max(
                  gutter,
                  Math.min(
                    triggerRect.left,
                    window.innerWidth - gutter - width,
                  ),
                );
      const spaceBelow = window.innerHeight - triggerRect.bottom - gutter - 12;
      const spaceAbove = triggerRect.top - gutter - 12;
      const showAbove = spaceBelow < popoverHeight && spaceAbove > spaceBelow;
      const maxHeight = Math.max(0, showAbove ? spaceAbove : spaceBelow);
      const top = showAbove
        ? triggerRect.top - 12 - Math.min(popoverHeight, maxHeight)
        : triggerRect.bottom + 12;

      setExportPosition({ top, left, maxHeight });
    };

    positionPopover();
    window.addEventListener("resize", positionPopover);
    window.addEventListener("scroll", positionPopover, true);
    return () => {
      window.removeEventListener("resize", positionPopover);
      window.removeEventListener("scroll", positionPopover, true);
    };
  }, [exportOpen]);
  useEffect(() => {
    if (!assistantOpen || preview) return;
    if (!assistantDialogRef.current?.contains(document.activeElement)) {
      (assistantInputRef.current ?? assistantCloseRef.current)?.focus();
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setAssistantOpen(false);
        assistantTriggerRef.current?.focus();
      }
      if (event.key !== "Tab") return;
      const focusable =
        assistantDialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], textarea:not([disabled]), [tabindex="0"]',
        );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!assistantDialogRef.current?.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [assistantOpen, preview, article?.job?.state]);
  useEffect(() => {
    if (!assistantOpen && !preview) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const inertElements: { element: HTMLElement; previous: boolean }[] = [];
    let activeSurface = (preview ? previewDialogRef : assistantDialogRef)
      .current?.parentElement;
    while (activeSurface && activeSurface !== document.body) {
      for (const sibling of Array.from(
        activeSurface.parentElement?.children ?? [],
      )) {
        if (
          sibling === activeSurface ||
          !(sibling instanceof HTMLElement) ||
          ["SCRIPT", "STYLE", "LINK"].includes(sibling.tagName)
        )
          continue;
        inertElements.push({ element: sibling, previous: sibling.inert });
        sibling.inert = true;
      }
      activeSurface = activeSurface.parentElement;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      for (const { element, previous } of inertElements)
        element.inert = previous;
    };
  }, [assistantOpen, preview]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  useEffect(() => {
    if (!preview) return;

    const returnTrigger = previewTriggerRef.current;
    const assistantTrigger = assistantTriggerRef.current;
    const focusFrame = window.requestAnimationFrame(() =>
      previewCloseButtonRef.current?.focus(),
    );
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setPreview(null);
        setAssistantOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = previewDialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => {
        (returnTrigger?.isConnected
          ? returnTrigger
          : assistantTrigger
        )?.focus();
      });
    };
  }, [preview]);

  function openPreview(revision: Revision, trigger: HTMLButtonElement) {
    setError("");
    setAssistantOpen(false);
    previewTriggerRef.current = trigger;
    setPreview(revision);
  }

  function closePreview() {
    setPreview(null);
    setAssistantOpen(false);
  }
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const save = useCallback((): Promise<Article> => {
    // Autosave and explicit saves (including AI preparation) share one queue.
    if (saveFlight.current) return saveFlight.current;
    setSaving(true);
    setSaveError("");
    const persist = async () => {
      let updated = articleRef.current;
      if (!updated) throw new Error("Your article is still loading.");
      do {
        const snapshot = sectionsRef.current;
        await api(
          `articles/${articleId}/draft`,
          "PUT",
          { sections: snapshot },
          { "If-Unmodified-Since": updated.draft_updated_at ?? "" },
        );
        // Keep local edits protected until both persistence and version refresh
        // finish. Typing during either request must never be overwritten.
        updated = await reload();
        articleRef.current = updated;
        const changed =
          JSON.stringify(sectionsRef.current) !== JSON.stringify(snapshot);
        dirtyRef.current = changed;
        setDirty(changed);
      } while (dirtyRef.current);
      return updated;
    };
    const flight = persist()
      .catch((reason: unknown) => {
        dirtyRef.current = true;
        setDirty(true);
        setSaveError(
          reason instanceof Error
            ? reason.message
            : "We couldn’t save your changes. Try again.",
        );
        throw reason;
      })
      .finally(() => {
        saveFlight.current = null;
        setSaving(false);
      });
    saveFlight.current = flight;
    return flight;
  }, [articleId, reload]);

  useEffect(() => {
    if (!dirty || saving || saveError || busy || preview) return;
    const timer = setTimeout(() => {
      void save().catch(() => undefined);
    }, 800);
    return () => clearTimeout(timer);
  }, [sections, dirty, saving, saveError, busy, preview, save]);

  async function requestAIChange() {
    const requestText = instruction.trim();
    if (requestText.length < 3) return;
    const current = dirty ? await save() : article;
    if (!current?.draft_updated_at) return;
    const pending =
      pendingRequest.current?.instruction === requestText &&
      pendingRequest.current.version === current.draft_updated_at
        ? pendingRequest.current
        : {
            key: crypto.randomUUID(),
            instruction: requestText,
            version: current.draft_updated_at,
          };
    pendingRequest.current = pending;
    let job: Article["job"];
    try {
      job = await api<Article["job"]>(
        `articles/${articleId}/ai-requests`,
        "POST",
        {
          instruction: requestText,
          request_key: pending.key,
        },
        { "If-Unmodified-Since": current.draft_updated_at },
      );
    } catch (reason) {
      // A transport failure may arrive after the job was committed. Reconcile
      // before showing a failure or submitting a second paid generation.
      const latest = await reload().catch(() => null);
      if (latest?.job?.request_key !== pending.key) throw reason;
      job = latest.job;
    }
    if (job) setArticle((value) => (value ? { ...value, job } : value));
    setError("");
    // Poll from the returned job even if a follow-up GET is temporarily unavailable.
    await reload().catch(() => undefined);
    setNotice("Your suggestion is being prepared.");
  }
  async function start() {
    const i = await api<{ id: string }>(
      `articles/${articleId}/interviews`,
      "POST",
    );
    router.push(`/consultant/interviews/${i.id}`);
  }
  async function exportDraft(format: "copy" | "markdown" | "html") {
    if (!article) return;
    if (dirty) await save();
    const exported = serializeConsultantArticle(article.title, sections);
    if (format === "copy") {
      let copiedAsPlainText = false;
      if (navigator.clipboard.write && typeof ClipboardItem !== "undefined") {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              "text/html": new Blob([exported.html], { type: "text/html" }),
              "text/plain": new Blob([exported.plain], {
                type: "text/plain",
              }),
            }),
          ]);
        } catch {
          await navigator.clipboard.writeText(exported.plain);
          copiedAsPlainText = true;
        }
      } else {
        await navigator.clipboard.writeText(exported.plain);
        copiedAsPlainText = true;
      }
      setCopied(true);
      setNotice(
        copiedAsPlainText
          ? "Article copied as plain text. Rich formatting is unavailable in this browser."
          : "Formatted article copied to clipboard.",
      );
      return;
    }
    const content =
      format === "markdown"
        ? exported.markdown
        : `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escapeHtml(article.title)}</title><body>${exported.html}</body></html>`;
    const url = URL.createObjectURL(
      new Blob([content], {
        type:
          format === "html"
            ? "text/html;charset=utf-8"
            : "text/markdown;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${article.title.replace(/[^a-z0-9]+/gi, "-").slice(0, 80)}.${format === "html" ? "html" : "md"}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportOpen(false);
    setNotice("Draft exported.");
  }
  if (!article)
    return (
      <p role={error ? "alert" : "status"}>
        {error || "Loading your article…"}
      </p>
    );
  const generating =
    article.job && ["queued", "running"].includes(article.job.state);
  const aiJob =
    article.job?.request_kind === "ask_ai" ||
    (article.job &&
      !article.job.request_kind &&
      !["initial", "clearer", "concise", "closer", "updated"].includes(
        article.job.instruction ?? "initial",
      ));
  const proposal = article.revisions[0];
  const generationSteps = [
    { id: "understand", label: "Understand your argument and voice" },
    { id: "write", label: "Write the article" },
    { id: "saving", label: "Save the article" },
  ];
  const activeStage = generationSteps.findIndex(
    (step) => step.id === article.job?.stage,
  );

  const savedDetailTitle = article.title;
  const savedDetailDescription = article.description;
  const detailsDirty =
    detailTitle !== savedDetailTitle ||
    detailDescription !== savedDetailDescription;
  function resetArticleDetails() {
    setDetailTitle(savedDetailTitle);
    setDetailDescription(savedDetailDescription);
  }

  if (
    !sections.length &&
    article.job &&
    !aiJob &&
    (generating || article.job.state === "failed")
  ) {
    return (
      <ConsultantGeneration
        title={article.title}
        job={article.job}
        error={error}
        busy={busy}
        onRefresh={() => void run(reload)}
        onRetry={() =>
          void run(async () => {
            await api(`jobs/${article.job!.id}/retry`, "POST");
            await reload();
          })
        }
      />
    );
  }

  const articleDetailsTrigger = (
    <button
      aria-label="Article details"
      aria-controls="article-details-panel"
      aria-expanded={detailsOpen}
      className={`${styles.articleDetailsTrigger} ${workspaceStyles.detailsTrigger}`}
      onClick={() => {
        resetArticleDetails();
        setDetailsOpen((open) => !open);
      }}
      type="button"
    >
      <FileText aria-hidden="true" size={20} />
      <span className={workspaceStyles.desktopDetails}>Article details</span>
      <span className={workspaceStyles.mobileDetails}>Details</span>
      <CaretDown
        aria-hidden="true"
        className={detailsOpen ? styles.articleDetailsCaretOpen : ""}
        size={16}
        weight="bold"
      />
    </button>
  );
  return (
    <div
      className={sections.length ? workspaceStyles.workspace : undefined}
      data-consultant-article={sections.length ? true : undefined}
    >
      {sections.length > 0 && (
        <header className={workspaceStyles.toolbar} aria-label="Article tools">
          <Link
            className={workspaceStyles.back}
            href="/consultant"
            onClick={(event) => {
              if (
                !dirtyRef.current ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey ||
                event.button !== 0
              )
                return;
              event.preventDefault();
              if (!busy)
                void run(async () => {
                  await save();
                  router.push("/consultant");
                });
            }}
          >
            <ArrowLeft aria-hidden="true" size={23} />
            My articles
          </Link>
          <div className={workspaceStyles.toolbarActions}>
            <div className={workspaceStyles.saveGroup}>
              <span className={workspaceStyles.saveStatus} role="status">
                {!dirty && !saving && (
                  <CheckCircle aria-hidden="true" size={25} weight="light" />
                )}
                {saveError
                  ? "Not saved"
                  : saving || dirty
                    ? "Saving…"
                    : "Saved"}
              </span>
              {saveError && (
                <button
                  className={workspaceStyles.saveButton}
                  disabled={busy || saving}
                  onClick={() => void save().catch(() => undefined)}
                  type="button"
                >
                  Retry save
                </button>
              )}
            </div>
            {articleDetailsTrigger}

            <button
              aria-controls={
                proposal ? "consultant-review-dialog" : "consultant-ai-dialog"
              }
              aria-haspopup="dialog"
              aria-expanded={assistantOpen || !!preview}
              className={`${styles.primary} ${styles.assistantTrigger}`}
              onClick={(event) => {
                if (proposal) openPreview(proposal, event.currentTarget);
                else {
                  setError("");
                  setAssistantOpen((open) => !open);
                }
              }}
              ref={assistantTriggerRef}
              type="button"
            >
              <Sparkle aria-hidden="true" size={18} weight="fill" />
              {proposal
                ? "Review AI suggestion"
                : generating && aiJob
                  ? "AI is working"
                  : "Ask AI"}
            </button>
            <div className={styles.exportMenu} ref={exportMenuRef}>
              <button
                aria-expanded={exportOpen}
                aria-haspopup="menu"
                className={styles.exportTrigger}
                disabled={busy}
                ref={exportTriggerRef}
                onClick={() => {
                  setCopied(false);
                  setExportOpen((open) => !open);
                }}
              >
                <Export aria-hidden="true" size={20} />
                Export
                <CaretDown
                  aria-hidden="true"
                  className={exportOpen ? styles.exportCaretOpen : ""}
                  size={16}
                />
              </button>
              {exportOpen && (
                <section
                  aria-label="Export article"
                  className={styles.exportPopover}
                  data-positioned={exportPosition !== null}
                  ref={exportPopoverRef}
                  role="menu"
                  style={exportPosition ?? undefined}
                >
                  <header className={styles.exportHeader}>
                    <h2>Export article</h2>
                    <p>Choose how you’d like to use your draft.</p>
                  </header>
                  <button
                    className={`${styles.exportOption} ${styles.exportOptionPrimary}`}
                    disabled={busy}
                    onClick={() => void run(() => exportDraft("copy"))}
                    role="menuitem"
                  >
                    <Copy aria-hidden="true" size={24} />
                    <span>
                      <strong>Copy formatted article</strong>
                      <small>Paste into Substack, Docs, or your CMS</small>
                    </span>
                    {copied && (
                      <span className={styles.exportSuccess} role="status">
                        <CheckCircle
                          aria-hidden="true"
                          size={20}
                          weight="fill"
                        />
                        Copied
                      </span>
                    )}
                  </button>
                  <button
                    className={styles.exportOption}
                    disabled={busy}
                    onClick={() => void run(() => exportDraft("markdown"))}
                    role="menuitem"
                  >
                    <DownloadSimple aria-hidden="true" size={24} />
                    <span>
                      <strong>Download Markdown</strong>
                      <small>
                        Best for writing tools and publishing workflows
                      </small>
                    </span>
                  </button>
                  <button
                    className={styles.exportOption}
                    disabled={busy}
                    onClick={() => void run(() => exportDraft("html"))}
                    role="menuitem"
                  >
                    <Code aria-hidden="true" size={24} />
                    <span>
                      <strong>Download HTML</strong>
                      <small>Ready for websites and email editors</small>
                    </span>
                  </button>
                </section>
              )}
            </div>
          </div>
        </header>
      )}
      {sections.length === 0 && (
        <>
          <p className={styles.eyebrow}>My article</p>
          <h1>{article.title}</h1>
        </>
      )}
      <div
        className={
          sections.length ? workspaceStyles.detailsPanel : styles.articleDetails
        }
      >
        {sections.length === 0 && articleDetailsTrigger}
        {detailsOpen && (
          <form
            className={styles.articleDetailsPanel}
            id="article-details-panel"
            onSubmit={(event) => {
              event.preventDefault();
              void run(async () => {
                await api(`articles/${articleId}/details`, "PUT", {
                  title: detailTitle,
                  description: detailDescription,
                });
                await reload();
                setNotice("Article details saved.");
              });
            }}
          >
            <header className={styles.articleDetailsHeader}>
              <h2>Article details</h2>
              <p>
                Set the title and short brief used when drafting and exporting.
              </p>
            </header>
            <div className={styles.articleDetailsBody}>
              <label className={styles.articleDetailsField}>
                <span className={styles.articleDetailsLabel}>
                  <span>Working title</span>
                  <span aria-hidden="true">{detailTitle.length}/200</span>
                </span>
                <input
                  aria-label="Working title"
                  name="title"
                  value={detailTitle}
                  onChange={(event) => setDetailTitle(event.target.value)}
                  required
                  maxLength={200}
                />
              </label>
              <label className={styles.articleDetailsField}>
                <span className={styles.articleDetailsLabel}>
                  <span>Article brief</span>
                  <span aria-hidden="true">
                    {detailDescription.length.toLocaleString()}/20,000
                  </span>
                </span>
                <textarea
                  aria-label="Article brief"
                  name="description"
                  value={detailDescription}
                  onChange={(event) => setDetailDescription(event.target.value)}
                  required
                  maxLength={20000}
                />
                <small>
                  A short summary to guide the drafting process and keep the
                  content focused.
                </small>
              </label>
            </div>
            <footer className={styles.articleDetailsFooter}>
              <span aria-live="polite" className={styles.articleDetailsStatus}>
                {detailsDirty ? "Unsaved changes" : ""}
              </span>
              <div className={styles.articleDetailsActions}>
                <button
                  className={styles.secondary}
                  disabled={busy}
                  onClick={() => {
                    resetArticleDetails();
                    setDetailsOpen(false);
                  }}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className={styles.primary}
                  disabled={busy || !!generating || !detailsDirty}
                  type="submit"
                >
                  Save changes
                </button>
              </div>
            </footer>
          </form>
        )}
      </div>
      {error && !assistantOpen && !preview && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {connectionNotice && <p role="status">{connectionNotice}</p>}
      {generating && !aiJob && (
        <section
          className={`${styles.card} ${styles.generationCard}`}
          aria-live="polite"
          role="status"
        >
          <div className={styles.generationHeading}>
            <span className={styles.spinner} aria-hidden="true" />
            <div>
              <p className={styles.eyebrow}>Draft in progress</p>
              <h2>
                {article.job?.state === "queued"
                  ? article.job.attempts > 0
                    ? "Your draft will retry shortly"
                    : "Your draft is waiting to begin"
                  : ({
                      understand: "Finding your argument and voice",
                      write: "Writing your article",
                      check: "Checking the draft against your interview",
                    }[article.job!.stage] ?? "Creating your draft")}
              </h2>
            </div>
          </div>
          <ol className={styles.generationSteps}>
            {generationSteps.map((step, index) => {
              const complete =
                article.job?.state === "running" && index < activeStage;
              const current =
                article.job?.state === "running" && index === activeStage;
              return (
                <li
                  key={step.id}
                  className={
                    complete
                      ? styles.stepComplete
                      : current
                        ? styles.stepCurrent
                        : styles.stepPending
                  }
                >
                  <span aria-hidden="true">{complete ? "✓" : index + 1}</span>
                  {step.label}
                </li>
              );
            })}
          </ol>
          <p>
            You can leave this page. Your interview is saved, and drafting
            continues in the background.
          </p>
        </section>
      )}
      {article.job?.state === "failed" && !aiJob && (
        <section className={styles.card} role="alert">
          <p className={styles.generationFailureText}>{article.job.error}</p>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await api(`jobs/${article.job!.id}/retry`, "POST");
                await reload();
              })
            }
          >
            Retry generation
          </button>
        </section>
      )}
      {!sections.length && !generating && !article.job && (
        <section className={styles.card}>
          <p>{article.description}</p>
          <button
            className={styles.primary}
            disabled={busy}
            onClick={() => void run(start)}
          >
            {article.interviews.length
              ? "Resume interview"
              : "Prepare my interview"}
          </button>
        </section>
      )}
      {sections.length > 0 && (
        <>
          {saveError && (
            <p role="alert" className={styles.error}>
              {saveError} Your changes are still in this editor. Retry saving
              before leaving.
            </p>
          )}
          <p className={styles.visuallyHidden}>
            {saveError
              ? "Your changes are not saved. Retry saving before leaving this page."
              : dirty
                ? "Your changes are being saved automatically. Wait for Saved before leaving this page."
                : "Your accepted draft is saved."}
          </p>
          <div
            className={workspaceStyles.viewSwitch}
            role="group"
            aria-label="Article view"
          >
            <button
              aria-pressed={articleView === "preview"}
              onClick={() => setArticleView("preview")}
              type="button"
            >
              Article
            </button>
            <button
              aria-pressed={articleView === "markdown"}
              onClick={() => setArticleView("markdown")}
              type="button"
            >
              Markdown{" "}
              <CaretDown
                aria-hidden="true"
                size={16}
                className={
                  articleView === "markdown"
                    ? workspaceStyles.sourceOpen
                    : undefined
                }
              />
            </button>
          </div>
          <div
            aria-label={
              articleView === "preview"
                ? "Article editor"
                : "Article Markdown view"
            }
            className={workspaceStyles.document}
            role="region"
          >
            {articleView === "preview" ? (
              <>
                <h1 className={workspaceStyles.title}>{article.title}</h1>
                {sections.map((s, index) => (
                  <div key={`${editorVersion}:${s.id}`}>
                    <DraftRichSection
                      key={`${editorVersion}:${s.id}`}
                      section={{
                        ...s,
                        outlineSectionId: s.outline_section_id,
                        editorState: s.editor_state,
                      }}
                      index={index}
                      onTitleChange={(id, title) => {
                        setSections((current) =>
                          current.map((section) =>
                            section.id === id
                              ? {
                                  ...section,
                                  title: withoutHeadingNumber(title),
                                }
                              : section,
                          ),
                        );
                        markDirty();
                      }}
                      showSectionNumber={false}
                      appearance="editorial"
                      onEditor={registerEditor}
                      onChange={(id, state) => {
                        setSections((current) =>
                          current.map((item) =>
                            item.id === id
                              ? { ...item, editor_state: state }
                              : item,
                          ),
                        );
                        markDirty();
                      }}
                    />
                  </div>
                ))}
              </>
            ) : (
              <section aria-label="Article Markdown source">
                <h1 className={styles.visuallyHidden}>{article.title}</h1>
                <p className={styles.markdownHint}>
                  Read-only Markdown. Switch to Article to edit your draft.
                </p>
                <pre className={styles.markdownSource}>
                  <code>
                    {
                      serializeConsultantArticle(article.title, sections)
                        .markdown
                    }
                  </code>
                </pre>
              </section>
            )}
          </div>
        </>
      )}
      <SelectionTools
        articleId={articleId}
        editors={editors}
        enabled={
          sections.length > 0 &&
          articleView === "preview" &&
          !assistantOpen &&
          !preview &&
          !busy
        }
        prepare={async () => (dirtyRef.current ? await save() : await reload())}
        onApply={async (nextSections, version, commit) => {
          const beforeSave = sectionsRef.current;
          await api(
            `articles/${articleId}/draft`,
            "PUT",
            { sections: nextSections },
            { "If-Unmodified-Since": version },
          );
          const changedDuringSave =
            JSON.stringify(sectionsRef.current) !== JSON.stringify(beforeSave);
          commit();
          dirtyRef.current = changedDuringSave;
          setDirty(changedDuringSave);
          await reload();
          setNotice("Selected text updated.");
        }}
      />
      {assistantOpen && sections.length > 0 && (
        <div className={assistantStyles.backdrop} hidden={!!preview}>
          <section
            aria-labelledby="consultant-ai-title"
            aria-describedby="consultant-ai-context"
            aria-modal="true"
            role="dialog"
            className={assistantStyles.dialog}
            id="consultant-ai-dialog"
            ref={assistantDialogRef}
          >
            <header className={assistantStyles.header}>
              <h2 id="consultant-ai-title">
                <Sparkle aria-hidden="true" size={32} weight="fill" />
                Ask AI
              </h2>
              <button
                aria-label="Close Ask AI"
                className={assistantStyles.close}
                ref={assistantCloseRef}
                onClick={() => {
                  setAssistantOpen(false);
                  assistantTriggerRef.current?.focus();
                }}
                type="button"
              >
                <X aria-hidden="true" size={24} weight="light" />
              </button>
            </header>
            <div className={assistantStyles.body}>
              {!proposal && !(generating && aiJob) && (
                <p className={assistantStyles.question}>
                  What would you like to change?
                </p>
              )}
              <p className={assistantStyles.context} id="consultant-ai-context">
                <FileText aria-hidden="true" size={22} />
                <Microphone aria-hidden="true" size={22} />
                <span>Using your draft and interview</span>
              </p>
              {error && (
                <p className={assistantStyles.error} role="alert">
                  {error}
                </p>
              )}
              {proposal ? (
                <div className={styles.assistantResult} role="status">
                  <span className={styles.assistantResultIcon}>
                    <CheckCircle size={20} weight="fill" />
                  </span>
                  <h3>Your suggestion is ready</h3>
                  <p>
                    {proposal.summary ||
                      "Review the proposed article before replacing your current draft."}
                  </p>
                  {proposal.request && (
                    <p className={styles.assistantRequest}>
                      Your request: “{proposal.request}”
                    </p>
                  )}
                  {(proposal.sources?.length ?? 0) > 0 && (
                    <div className={styles.assistantSources}>
                      <strong>Sources used</strong>
                      {proposal.sources?.map((source) => (
                        <a
                          href={source.url}
                          key={source.id}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {source.title}
                        </a>
                      ))}
                    </div>
                  )}
                  {proposal.request &&
                    /\b(source|citation|research|real.world|study|statistics?)\b/i.test(
                      proposal.request,
                    ) &&
                    !proposal.sources?.length && (
                      <p className={styles.assistantSourceNote}>
                        No verifiable public source was found. Check the full
                        proposal for any omitted examples.
                      </p>
                    )}
                  <button
                    className={styles.primary}
                    onClick={(event) =>
                      openPreview(proposal, event.currentTarget)
                    }
                    type="button"
                  >
                    Review full article
                  </button>
                </div>
              ) : generating && aiJob ? (
                <div
                  aria-live="polite"
                  className={styles.assistantProgress}
                  role="status"
                >
                  <p className={styles.assistantRequest}>
                    Your request: “{article.job?.instruction}”
                  </p>
                  <span className={styles.spinner} aria-hidden="true" />
                  <h3>Preparing your preview</h3>
                  <ol>
                    <li
                      className={
                        article.job?.stage === "plan" ? styles.stepCurrent : ""
                      }
                    >
                      Understanding the requested changes
                    </li>
                    <li
                      className={
                        article.job?.stage === "research"
                          ? styles.stepCurrent
                          : ""
                      }
                    >
                      Finding sources when needed
                    </li>
                    <li
                      className={
                        article.job?.stage === "write" ? styles.stepCurrent : ""
                      }
                    >
                      Writing the suggestion
                    </li>
                    <li
                      className={
                        article.job?.stage === "saving"
                          ? styles.stepCurrent
                          : ""
                      }
                    >
                      Preparing the preview for review
                    </li>
                  </ol>
                  <p>Your saved draft stays unchanged while this runs.</p>
                </div>
              ) : (
                <form
                  id="consultant-ai-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void run(requestAIChange);
                  }}
                >
                  {aiJob && article.job?.state === "needs_clarification" && (
                    <div
                      className={styles.assistantClarification}
                      role="status"
                    >
                      <strong>One detail before I make the change</strong>
                      <p>{article.job.clarification_question}</p>
                      <p>
                        Add the detail to your request below, then generate a
                        new preview.
                      </p>
                    </div>
                  )}
                  {aiJob && article.job?.state === "failed" && (
                    <div className={styles.assistantFailure} role="alert">
                      <strong>We couldn’t prepare the suggestion.</strong>
                      <p className={styles.generationFailureText}>
                        {article.job.error}
                      </p>
                      {!article.job.error?.startsWith(
                        "Your draft changed while this suggestion was generated.",
                      ) && (
                        <button
                          className={styles.secondary}
                          disabled={busy}
                          onClick={() =>
                            void run(async () => {
                              await api(
                                `jobs/${article.job!.id}/retry`,
                                "POST",
                              );
                              await reload();
                            })
                          }
                          type="button"
                        >
                          Retry request
                        </button>
                      )}
                    </div>
                  )}
                  <label
                    className={assistantStyles.label}
                    htmlFor="consultant-ai-instruction"
                  >
                    Your request
                  </label>
                  <textarea
                    id="consultant-ai-instruction"
                    maxLength={1200}
                    minLength={3}
                    disabled={busy || !!generating}
                    onChange={(event) => setInstruction(event.target.value)}
                    placeholder="Describe the change you’d like to see…"
                    ref={assistantInputRef}
                    required
                    value={instruction}
                  />
                  <div
                    className={assistantStyles.suggestions}
                    aria-label="Suggested requests"
                  >
                    {[
                      {
                        label: "Clearer opening",
                        request: "Make the opening clearer",
                      },
                      {
                        label: "Better structure",
                        request: "Make the article more structured",
                      },
                      {
                        label: "Add sourced examples",
                        request: "Add real-world examples with sources",
                      },
                    ].map((suggestion) => (
                      <button
                        key={suggestion.label}
                        disabled={busy || !!generating}
                        onClick={() => {
                          setInstruction(suggestion.request);
                          assistantInputRef.current?.focus();
                        }}
                        type="button"
                      >
                        {suggestion.label}
                      </button>
                    ))}
                  </div>
                </form>
              )}
            </div>
            <footer className={assistantStyles.footer}>
              <span>Your draft changes only after you approve.</span>
              {!proposal && !(generating && aiJob) && (
                <button
                  className={`${styles.primary} ${assistantStyles.submit}`}
                  disabled={
                    busy || !!generating || instruction.trim().length < 3
                  }
                  form="consultant-ai-form"
                  type="submit"
                >
                  <Sparkle aria-hidden="true" size={18} />{" "}
                  {busy ? "Submitting…" : "Generate preview"}
                </button>
              )}
            </footer>
          </section>
        </div>
      )}
      {preview && (
        <ConsultantReview
          title={article.title}
          current={sections}
          revision={preview}
          dirty={dirty}
          busy={busy}
          error={error}
          dialogRef={previewDialogRef}
          backRef={previewCloseButtonRef}
          onClose={closePreview}
          onReject={() =>
            void run(async () => {
              await api(
                `articles/${articleId}/revisions/${preview.id}`,
                "DELETE",
              );
              await reload();
              setPreview(null);
              setAssistantOpen(false);
              setInstruction("");
              pendingRequest.current = null;
              setNotice("Suggestion rejected. Your draft is unchanged.");
            })
          }
          onApply={() =>
            void run(async () => {
              await api(
                `articles/${articleId}/revisions/${preview.id}/apply`,
                "POST",
                undefined,
                {
                  "If-Unmodified-Since": article.draft_updated_at ?? "",
                },
              );
              await reload();
              setEditorVersion((v) => v + 1);
              setPreview(null);
              setAssistantOpen(false);
              setInstruction("");
              pendingRequest.current = null;
              setNotice("Draft updated with the suggested rewrite.");
            })
          }
        />
      )}
    </div>
  );
}
