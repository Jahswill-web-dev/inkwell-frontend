# Layouts

## src/app/layout.tsx
```tsx
import type { Metadata, Viewport } from "next";
import { Manrope, Newsreader } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Inkwell — Turn your expertise into articles that sound like you",
    template: "%s | Inkwell",
  },
  description:
    "Talk through your ideas with an AI interviewer. Inkwell turns your expertise into an article draft you can review, refine, and export in your own voice.",
  keywords: [
    "consultant article writing",
    "AI interview",
    "thought leadership articles",
    "AI writing for consultants",
  ],
  icons: {
    icon: "/images/inkwell-icon.png",
  },
  openGraph: {
    title: "Inkwell — Turn your expertise into articles that sound like you",
    description:
      "Speak about what you know, then review and refine an article draft that keeps your perspective at the center.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffdfa",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${manrope.variable} ${newsreader.variable}`}>
        {children}
      </body>
    </html>
  );
}

```

## src/components/landing/navigation.tsx
```tsx
"use client";

import { List, X } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { navigationLinks } from "./content";
import { pageShellClass, primaryButtonClass } from "./ui-classes";

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const firstMobileLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    firstMobileLink.current?.focus();
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);
  const mobileLinkClass = "min-h-12 px-2 py-3 font-semibold";

  return (
    <header className="relative z-20 border-b border-transparent bg-ink-paper/95">
      <div
        className={`${pageShellClass} flex min-h-[78px] items-center justify-between max-[800px]:min-h-[70px]`}
      >
        <a
          className="inline-flex shrink-0 items-center"
          href="#home"
          aria-label="Inkwell home"
        >
          <Image
            src="/images/inkwell.png"
            alt="Inkwell"
            width={200}
            height={75}
            priority
            className="h-auto w-[124px] max-[800px]:w-[118px]"
          />
        </a>

        <nav
          className="hidden items-center gap-[34px] text-[0.86rem] font-semibold min-[801px]:flex"
          aria-label="Primary navigation"
        >
          {navigationLinks.map((link) => (
            <a
              className="transition-colors duration-150 hover:text-ink-crimson"
              key={link.href}
              href={link.href}
            >
              {link.label}
            </a>
          ))}
          <a
            className="transition-colors duration-150 hover:text-ink-crimson"
            href="/login?next=%2Fconsultant"
          >
            Sign in
          </a>
          <a className={primaryButtonClass} href="/signup">
            Start an article
          </a>
        </nav>

        <button
          className="hidden size-12 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-ink-navy max-[800px]:inline-flex"
          type="button"
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? (
            <X size={25} aria-hidden />
          ) : (
            <List size={27} aria-hidden />
          )}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className={
          isOpen
            ? "absolute right-0 left-0 grid gap-1 border-y border-ink-line bg-ink-paper px-4 pt-3 pb-5 shadow-[0_18px_30px_rgba(7,25,79,0.1)] min-[801px]:hidden"
            : "hidden"
        }
        aria-label="Mobile navigation"
      >
        {navigationLinks.map((link, index) => (
          <a
            className={mobileLinkClass}
            key={link.href}
            ref={index === 0 ? firstMobileLink : undefined}
            href={link.href}
            onClick={closeMenu}
          >
            {link.label}
          </a>
        ))}
        <a className={mobileLinkClass} href="/login?next=%2Fconsultant" onClick={closeMenu}>
          Sign in
        </a>
        <a
          className={`${primaryButtonClass} mt-2 w-full`}
          href="/signup"
          onClick={closeMenu}
        >
          Start an article
        </a>
      </nav>
    </header>
  );
}

```

## src/components/landing/footer.tsx
```tsx
import Image from "next/image";
import { navigationLinks } from "./content";
import { pageShellClass } from "./ui-classes";

const linkClass = "transition-colors hover:text-ink-crimson";

export function Footer() {
  return (
    <footer className="border-t border-ink-line pt-[26px] pb-[38px] max-[720px]:pb-[30px]">
      <div
        className={`${pageShellClass} grid grid-cols-[minmax(190px,1fr)_auto] items-center gap-x-[50px] gap-y-5 max-[720px]:grid-cols-1 max-[720px]:gap-[22px]`}
      >
        <div>
          <a className="inline-flex" href="#home" aria-label="Inkwell home">
            <Image
              src="/images/inkwell.png"
              alt="Inkwell"
              width={200}
              height={75}
              className="h-auto w-[102px]"
            />
          </a>
          <p className="mt-2 mb-0 text-[0.7rem] text-ink-muted">
            © {new Date().getFullYear()} Inkwell. All rights reserved.
          </p>
        </div>

        <nav
          className="flex gap-[34px] text-[0.78rem] font-semibold max-[720px]:grid max-[720px]:grid-cols-2 max-[720px]:gap-x-[26px] max-[720px]:gap-y-3.5"
          aria-label="Footer navigation"
        >
          {navigationLinks.map((link) => (
            <a className={linkClass} key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <a className={linkClass} href="/login?next=%2Fconsultant">
            Sign in
          </a>
        </nav>

        <div className="col-start-2 flex justify-end gap-6 text-[0.68rem] text-ink-muted max-[720px]:col-start-1 max-[720px]:justify-start">
          <a className={linkClass} href="/privacy">
            Privacy
          </a>
          <a className={linkClass} href="/terms">
            Terms
          </a>
        </div>
      </div>
    </footer>
  );
}

```

## src/components/landing/ui-classes.ts
```ts
export const pageShellClass =
  "mx-auto w-[calc(100%_-_3rem)] max-w-[1180px] max-[720px]:w-[calc(100%_-_2rem)] max-[720px]:max-w-[600px]";

export const buttonBaseClass =
  "inline-flex min-h-12 items-center justify-center rounded-md border border-transparent px-6 py-[11px] text-[0.92rem] font-bold transition-[background-color,border-color,color,transform] duration-150 hover:-translate-y-px max-[720px]:min-h-[50px]";

export const primaryButtonClass = `${buttonBaseClass} bg-ink-crimson text-white shadow-[0_8px_20px_rgba(197,0,50,0.17)] hover:bg-ink-crimson-dark`;

export const secondaryButtonClass = `${buttonBaseClass} border-ink-navy/55 bg-transparent text-ink-navy hover:border-ink-navy hover:bg-white`;

```
