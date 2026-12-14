"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe, Plus } from "@phosphor-icons/react";
import { type FormEvent, useEffect, useState } from "react";
import type { AuthIdentity } from "@/lib/auth/identity";
import { addWebsite, listWebsites } from "@/lib/seo/client";
import type { Website } from "@/lib/seo/schema";
import { SiteShell } from "./site-shell";
import styles from "./seo.module.css";

export function WebsiteDashboard({ user }: { user: AuthIdentity }) {
  const router = useRouter();
  const [websites, setWebsites] = useState<Website[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [url, setUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    listWebsites()
      .then((items) => {
        if (active) setWebsites(items);
      })
      .catch(() => {
        if (active)
          setLoadError("Websites couldn’t be loaded. Please try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!url.trim() || saving) return;
    setSaving(true);
    setFormError("");
    try {
      const website = await addWebsite(url.trim());
      router.push(`/websites/${website.id}`);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Couldn’t add website.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SiteShell user={user}>
      <div className={styles.pageHeading}>
        <p className={styles.eyebrow}>Your workspace</p>
        <h1>Website audits</h1>
        <p>
          See what search engines can find, and where your site needs attention.
        </p>
      </div>

      <section
        className={styles.addSection}
        aria-labelledby="add-website-heading"
      >
        <div>
          <h2 id="add-website-heading">Add a website</h2>
          <p>Enter the public URL of the site you’d like to check.</p>
        </div>
        <form
          className={styles.addForm}
          onSubmit={(event) => void submit(event)}
        >
          <label className={styles.srOnly} htmlFor="website-url">
            Website URL
          </label>
          <input
            id="website-url"
            type="text"
            inputMode="url"
            autoComplete="url"
            placeholder="https://example.com"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-invalid={Boolean(formError)}
            aria-describedby={formError ? "website-error" : undefined}
            required
          />
          <button type="submit" disabled={saving}>
            <Plus size={18} aria-hidden />
            {saving ? "Adding…" : "Add website"}
          </button>
        </form>
        {formError ? (
          <p className={styles.error} id="website-error" role="alert">
            {formError}
          </p>
        ) : null}
        <p className={styles.helper}>
          An audit reads public pages only. It won’t change your site.
        </p>
      </section>

      <section
        className={styles.listSection}
        aria-labelledby="your-websites-heading"
      >
        <div className={styles.sectionHeading}>
          <h2 id="your-websites-heading">Your websites</h2>
          {websites ? (
            <span>
              {websites.length} {websites.length === 1 ? "site" : "sites"}
            </span>
          ) : null}
        </div>
        {loadError ? (
          <p className={styles.error} role="alert">
            {loadError}
          </p>
        ) : null}
        {!websites && !loadError ? (
          <p className={styles.muted} role="status">
            Loading websites…
          </p>
        ) : null}
        {websites?.length === 0 ? (
          <div className={styles.emptyState}>
            <Globe size={32} aria-hidden />
            <p>Your websites will appear here after you add one.</p>
          </div>
        ) : null}
        {websites?.length ? (
          <div className={styles.websiteList}>
            {websites.map((website) => (
              <Link
                className={styles.websiteRow}
                href={`/websites/${website.id}`}
                key={website.id}
              >
                <span className={styles.websiteIcon}>
                  <Globe size={23} aria-hidden />
                </span>
                <span className={styles.websiteText}>
                  <strong>{website.hostname}</strong>
                  <small>{website.origin}</small>
                </span>
                <span className={styles.rowAction}>
                  Open site <ArrowRight size={17} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
        ) : null}
      </section>
    </SiteShell>
  );
}
