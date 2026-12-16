"use client";
import { useEffect, useState } from "react";
import { getGrowth, startGrowth, type Growth } from "@/lib/seo/growth";
import { Report } from "./report";
import styles from "../seo.module.css";
import ui from "./growth.module.css";

export function GrowthAgent({ websiteId: id }: { websiteId: string }) {
  const [state, setState] = useState<Growth>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  const [google, setGoogle] = useState(true);
  const [paid, setPaid] = useState(false);
  const [market, setMarket] = useState("2840-en");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const data = await getGrowth(id);
        if (!active) return;
        setState(data);
        setLoading(false);
        if (data.run?.status === "running" || data.run?.status === "queued")
          timer = setTimeout(refresh, 4000);
      } catch {
        if (active) {
          setLoading(false);
          setError(
            "Could not load the latest analysis. Refresh to check its status.",
          );
        }
      }
    }
    void refresh();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, revision]);
  const run = state?.run;
  const busy = loading || run?.status === "running" || run?.status === "queued";
  async function submit() {
    if (!state || busy) return;
    setLoading(true);
    setError("");
    const [location, language] = market.split("-");
    try {
      await startGrowth(id, {
        use_search_console: state.connected && google,
        auto_research: state.research && paid,
        location: Number(location),
        language,
      });
      setPaid(false);
      setRevision((n) => n + 1);
    } catch (e) {
      setLoading(false);
      setError(e instanceof Error ? e.message : "Unable to start analysis.");
    }
  }
  return (
    <section className={styles.listSection} aria-labelledby="growth-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="growth-title">SEO Growth Agent</h2>
          <p>
            Discover comparison pages, content gaps and internal links. Nothing
            is published or edited.
          </p>
        </div>
      </div>
      <div className={ui.panel}>
        {error && (
          <p role="alert">
            {error}{" "}
            <button
              type="button"
              className={styles.textButton}
              onClick={() => {
                setError("");
                setRevision((n) => n + 1);
              }}
            >
              Refresh
            </button>
          </p>
        )}
        {!state && !error && <p>Loading analysis...</p>}
        {state && !state.enabled && (
          <p>Growth analysis needs to be enabled on the server.</p>
        )}
        {state?.enabled && !busy && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <p>
              Analyze up to 20 public pages. The AI provider receives selected
              page excerpts and evidence from the sources you include.
            </p>
            {state.connected ? (
              <label>
                <input
                  type="checkbox"
                  checked={google}
                  onChange={(e) => setGoogle(e.target.checked)}
                />
                Include Search Console queries and compare two 28-day periods
              </label>
            ) : (
              <p className={styles.muted}>
                Connect Google below to include queries and changes in clicks.
              </p>
            )}
            {state.research && (
              <label>
                <input
                  type="checkbox"
                  checked={paid}
                  onChange={(e) => setPaid(e.target.checked)}
                />
                Include DataForSEO keyword ideas and organic results (two paid
                lookups)
              </label>
            )}
            {state.research && paid && (
              <div className={ui.market}>
                <p>
                  The agent will choose one topic from your site and any
                  included Search Console queries, then send it to DataForSEO.
                  If no topic qualifies, it skips both paid lookups.
                </p>
                <select
                  aria-label="Growth market"
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                >
                  <option value="2840-en">United States / English</option>
                  <option value="2826-en">United Kingdom / English</option>
                  <option value="2124-en">Canada / English</option>
                  <option value="2036-en">Australia / English</option>
                  <option value="2356-en">India / English</option>
                  <option value="2276-de">Germany / German</option>
                </select>
              </div>
            )}
            <div className={ui.actions}>
              <button className={styles.primaryButton}>
                {run ? "Run again" : "Analyze website"}
              </button>
              {run && (
                <small>
                  Last run {new Date(run.created_at).toLocaleString()}
                </small>
              )}
            </div>
          </form>
        )}
        {busy && (
          <p role="status">
            {run?.status === "running"
              ? "Reviewing pages and checking the evidence..."
              : "Queuing analysis..."}{" "}
            You can return to this page later.
          </p>
        )}
        {!busy && run?.error && <p role="alert">{run.error}</p>}
        {!busy && run?.report && <Report report={run.report} />}
      </div>
    </section>
  );
}
