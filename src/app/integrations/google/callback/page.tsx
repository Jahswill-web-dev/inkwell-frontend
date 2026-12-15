"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { searchTool } from "@/lib/seo/search";

export default function GoogleCallback() {
  const once = useRef(false);
  const [error, setError] = useState("");
  const [back, setBack] = useState("/dashboard");
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const params = new URLSearchParams(location.search);
    history.replaceState(null, "", location.pathname);
    const id = sessionStorage.getItem("gsc-site");
    const expected = sessionStorage.getItem("gsc-state");
    const state = params.get("state");
    const code = params.get("code");
    if (!id || !state || state !== expected) {
      queueMicrotask(() =>
        setError("Sign-in expired. Start again from the website overview."),
      );
      return;
    }
    sessionStorage.removeItem("gsc-state");
    sessionStorage.removeItem("gsc-site");
    const path = "/websites/" + encodeURIComponent(id);
    const showError = (message: string) => {
      setBack(path);
      setError(message);
    };
    if (!code) {
      queueMicrotask(() => showError("Google sign-in was cancelled."));
      return;
    }
    searchTool(id, "connect", { state, code })
      .then(() => location.replace(path))
      .catch((e) => showError(e.message));
  }, []);
  return (
    <main style={{ padding: "3rem" }}>
      <h1>Google Search Console</h1>
      <p role="status">{error || "Connecting your website..."}</p>
      {error && <Link href={back}>Return to Inkwell</Link>}
    </main>
  );
}
