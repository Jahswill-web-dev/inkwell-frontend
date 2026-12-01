"use client";

import { ArrowRight, List, X } from "@phosphor-icons/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./consultant-landing.module.css";

const links = [
  { label: "Why Inkwell", href: "#why" },
  { label: "How it works", href: "#how-it-works" },
  { label: "FAQs", href: "#faq" },
];

export function LandingNavigation() {
  const [isOpen, setIsOpen] = useState(false);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    firstLink.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggle.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 760) setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [isOpen]);

  return (
    <header className={`${styles.wrap} ${styles.nav}`} id="top">
      <a href="#home" aria-label="Inkwell home">
        <Image
          className={styles.brand}
          src="/images/inkwell.png"
          alt="Inkwell"
          width={200}
          height={75}
          priority
        />
      </a>
      <div className={styles.navActions}>
        <nav className={styles.navlinks} aria-label="Primary navigation">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
          <a href="/login?next=%2Fconsultant">Sign in</a>
          <a className={styles.btn} href="/signup">
            <span className={styles["cta-desktop"]}>
              Start my first article
            </span>
            <span className={styles["cta-mobile"]}>Start an article</span>
            <ArrowRight className={styles.buttonArrow} size={18} aria-hidden />
          </a>
        </nav>
        <button
          className={styles.menuToggle}
          type="button"
          ref={toggle}
          aria-label={isOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isOpen}
          aria-controls="landing-mobile-navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? (
            <X size={22} aria-hidden />
          ) : (
            <List size={22} aria-hidden />
          )}
        </button>
      </div>
      <nav
        className={styles.mobileNavigation}
        id="landing-mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!isOpen}
      >
        {links.map((link, index) => (
          <a
            key={link.href}
            ref={index === 0 ? firstLink : undefined}
            href={link.href}
            onClick={() => setIsOpen(false)}
          >
            {link.label}
          </a>
        ))}
        <a href="/login?next=%2Fconsultant">Sign in</a>
      </nav>
    </header>
  );
}
