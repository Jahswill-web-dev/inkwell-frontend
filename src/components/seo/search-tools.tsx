"use client";
import { useEffect, useState } from "react";
import { searchTool, type SearchData } from "@/lib/seo/search";
import styles from "./seo.module.css";
import ui from "./search-tools.module.css";

export function SearchTools({
  websiteId: id,
  onDisconnect,
}: {
  websiteId: string;
  onDisconnect?: () => void;
}) {
  const [status, setStatus] = useState<SearchData<"status">>();
  const [performance, setPerformance] = useState<SearchData<"performance">>();
  const [research, setResearch] = useState<SearchData<"research">>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [market, setMarket] = useState("2840-en");
  useEffect(() => {
    let active = true;
    searchTool(id, "status")
      .then((s) => {
        if (active) setStatus(s);
      })
      .catch(() => {
        if (active)
          setError("Search connections are unavailable. Reload to try again.");
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.listSection} aria-labelledby="search-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="search-title">Search research</h2>
          <p>See how people find your site and explore related searches.</p>
        </div>
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {!status && !error && <p>Checking connections...</p>}
      {status && (
        <div className={ui.panel} aria-busy={busy}>
          <section>
            <h3>Google Search Console</h3>
            <p>
              Top query and page pairs by clicks over 28 days. Read-only access.
            </p>
            <div className={ui.actions}>
              {status.connected && (
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      setPerformance(undefined);
                      setPerformance(await searchTool(id, "performance"));
                    })
                  }
                >
                  Load search data
                </button>
              )}
              {status.google && (
                <button
                  type="button"
                  className={styles.textButton}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      const { url } = await searchTool(id, "authorize");
                      sessionStorage.setItem("gsc-site", id);
                      sessionStorage.setItem(
                        "gsc-state",
                        new URL(url).searchParams.get("state")!,
                      );
                      window.location.assign(url);
                    })
                  }
                >
                  {status.connected ? "Reconnect Google" : "Connect Google"}
                </button>
              )}
              {status.disconnectable && (
                <button
                  type="button"
                  className={styles.textButton}
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await searchTool(id, "disconnect");
                      onDisconnect?.();
                      setPerformance(undefined);
                      setStatus(await searchTool(id, "status"));
                    })
                  }
                >
                  Disconnect
                </button>
              )}
              {!status.google && !status.connected && (
                <span>Google sign-in needs server setup.</span>
              )}
            </div>
            {performance && (
              <>
                <p>
                  {performance.property} &middot; {performance.start} to{" "}
                  {performance.end}
                </p>
                {!performance.rows.length ? (
                  <p>No search data for this period.</p>
                ) : (
                  <div className={ui.scroll}>
                    <table>
                      <thead>
                        <tr>
                          {[
                            "Query and page",
                            "Clicks",
                            "Impressions",
                            "CTR",
                            "Avg. position",
                          ].map((h) => (
                            <th key={h}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {performance.rows.map((r) => (
                          <tr key={r.query + " " + r.page}>
                            <td>
                              {r.query}
                              <br />
                              <a href={r.page} target="_blank" rel="noreferrer">
                                {r.page}
                              </a>
                            </td>
                            <td>{r.clicks}</td>
                            <td>{r.impressions}</td>
                            <td>{(r.ctr * 100).toFixed(1)}%</td>
                            <td>{r.position.toFixed(1)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
          <section>
            <h3>DataForSEO</h3>
            {status.research ? (
              <>
                <p>
                  Each search sends your keyword to DataForSEO for two paid
                  lookups. Audits never trigger these requests.
                </p>
                <form
                  className={ui.actions}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const [location, language] = market.split("-");
                    void run(async () => {
                      setResearch(undefined);
                      setResearch(
                        await searchTool(id, "research", {
                          keyword: keyword.trim(),
                          location: Number(location),
                          language,
                        }),
                      );
                    });
                  }}
                >
                  <input
                    aria-label="Keyword"
                    disabled={busy}
                    required
                    maxLength={80}
                    placeholder="Enter a keyword"
                    value={keyword}
                    onChange={(e) => {
                      setKeyword(e.target.value);
                      setResearch(undefined);
                    }}
                  />
                  <select
                    aria-label="Search market"
                    disabled={busy}
                    value={market}
                    onChange={(e) => {
                      setMarket(e.target.value);
                      setResearch(undefined);
                    }}
                  >
                    <option value="2840-en">United States / English</option>
                    <option value="2826-en">United Kingdom / English</option>
                    <option value="2124-en">Canada / English</option>
                    <option value="2036-en">Australia / English</option>
                    <option value="2356-en">India / English</option>
                    <option value="2276-de">Germany / German</option>
                  </select>
                  <button
                    className={styles.primaryButton}
                    disabled={busy || !keyword.trim()}
                  >
                    Research keyword
                  </button>
                </form>
              </>
            ) : (
              <p>DataForSEO needs server setup.</p>
            )}
            {research && (
              <>
                <h4>Keyword ideas and estimated monthly searches</h4>
                {research.ideas === null ? (
                  <p>Keyword data unavailable.</p>
                ) : !research.ideas.length ? (
                  <p>No related keywords returned.</p>
                ) : (
                  <ul>
                    {research.ideas.map((i) => (
                      <li key={i.keyword}>
                        {i.keyword} &middot; {i.volume ?? "Unknown"}
                      </li>
                    ))}
                  </ul>
                )}
                <h4>Google organic results</h4>
                {research.organic === null ? (
                  <p>Organic results unavailable.</p>
                ) : !research.organic.length ? (
                  <p>No organic results returned.</p>
                ) : (
                  <ol>
                    {research.organic.map((i) => (
                      <li value={i.rank} key={i.rank}>
                        <a href={i.url} target="_blank" rel="noreferrer">
                          {i.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
        </div>
      )}
      {busy && <p role="status">Loading search data...</p>}
    </section>
  );
}
