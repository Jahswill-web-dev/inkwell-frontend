# Tokens
Navy #07194f; deep navy #030b24; crimson #c50032; crimson hover #a70029; paper #fffdfa; white #ffffff; muted #59627a; borders #e4e1dd. Newsreader editorial headings, Manrope UI. Heading size 48–94px, body 16–19px. 54px buttons, radius 9px, card radius 18–22px. Max content width 1250–1320px. Responsive at 1000, 800, 700, 430px. Product shadows 0 24px 64px rgba(7,25,79,.13).

## src/app/globals.css
```css
@import "tailwindcss";

@theme inline {
  --color-ink-navy: #07194f;  /*Primary color*/
  --color-ink-navy-deep: #030b24; /*Dark Primary color*/
  --color-ink-crimson: #c50032; /*Secondary color*/
  --color-ink-crimson-dark: #a70029; /*Dark Secondary*/
  --color-ink-paper: #fffdfa; /*Warm page background*/
  --color-ink-surface: #ffffff; /*Cards, inputs, and elevated surfaces*/
  --color-ink-muted: #59627a; /*Secondary text and placeholders*/
  --color-ink-line: #e4e1dd; /*Subtle borders and section dividers*/
  --color-ink-blue-soft: #eaf1ff; /*Soft hover and selected backgrounds*/
  --color-ink-green: #35a45f; /*Success and completed states*/
  --color-ink-orange: #f0a000; /*Warning and attention states*/
  --font-sans: var(--font-manrope), "Segoe UI", sans-serif; /*Body and UI text*/
  --font-display: var(--font-newsreader), Georgia, serif; /*Editorial headings*/
  --shadow-product: 0 24px 64px rgba(7, 25, 79, 0.13); /*Product screenshots and previews*/
}

@layer base {
  /*Smooth scrolling for in-page navigation links*/
  html {
    scroll-behavior: smooth;
  }

  /*Shared page background, body typography, and default text color*/
  body {
    @apply m-0 overflow-x-hidden bg-ink-paper font-sans leading-[1.6] text-ink-navy antialiased;
    text-rendering: optimizeLegibility;
  }

  /*Removes the default mobile tap highlight from interactive elements*/
  button,
  a {
    -webkit-tap-highlight-color: transparent;
  }

  /*Visible keyboard-focus indicator for accessible navigation*/
  :focus-visible {
    outline: 3px solid #f06789;
    outline-offset: 4px;
  }
}

/*Reduces animation when a user enables reduced-motion preferences*/
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }

  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
  }
}

```

## src/components/landing/consultant-landing.module.css
```css
.page {
  overflow: hidden;
  background: #fffdfa;
}

.eyebrow {
  margin: 0;
  color: #c50032;
  font-size: 0.73rem;
  font-weight: 800;
  letter-spacing: 0.17em;
  line-height: 1.5;
}

.primaryButton {
  display: inline-flex;
  min-height: 54px;
  align-items: center;
  justify-content: center;
  gap: 13px;
  padding: 14px 26px;
  border-radius: 9px;
  background: #c50032;
  box-shadow: 0 12px 24px rgba(197, 0, 50, 0.13);
  color: white;
  font-size: 0.95rem;
  font-weight: 800;
  line-height: 1.2;
  text-decoration: none;
  transition: background 150ms ease, transform 150ms ease;
}

.primaryButton:hover {
  background: #a70029;
  transform: translateY(-2px);
}

.hero {
  border-bottom: 1px solid #ebe5df;
}

.heroInner {
  display: grid;
  width: min(100% - 80px, 1320px);
  min-height: 720px;
  grid-template-columns: minmax(0, 0.91fr) minmax(0, 1.09fr);
  align-items: center;
  gap: 38px;
  margin: 0 auto;
  padding: 96px 0 126px;
}

.heroCopy {
  position: relative;
  z-index: 2;
  max-width: 610px;
}

.heroCopy h1 {
  margin: 17px 0 24px;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: clamp(3.5rem, 5.3vw, 5.9rem);
  font-weight: 500;
  letter-spacing: -0.043em;
  line-height: 0.99;
}

.heroDescription {
  max-width: 530px;
  margin: 0 0 32px;
  color: #374563;
  font-size: clamp(1.02rem, 1.3vw, 1.16rem);
  line-height: 1.72;
}

.heroVisual {
  position: relative;
  display: flex;
  min-height: 570px;
  align-items: center;
  justify-content: center;
  padding: 20px 0;
}

.heroInterview,
.heroDraft {
  position: absolute;
  width: min(49%, 340px);
}

.heroInterview {
  z-index: 2;
  left: 0;
  top: 4%;
  transform: rotate(-2deg);
}

.heroDraft {
  right: 0;
  bottom: 3%;
  transform: rotate(3deg);
}

.interviewPreview,
.draftPreview,
.editorPreview,
.exportVisual {
  border: 1px solid #eae6e3;
  background: #fff;
  box-shadow: 0 26px 60px rgba(7, 25, 79, 0.10);
}

.interviewPreview {
  width: min(100%, 420px);
  min-height: 490px;
  padding: 24px 28px 26px;
  border-radius: 22px;
  text-align: center;
}

.previewTopline,
.editorTopline {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.previewBrand {
  font-size: 1.06rem;
  font-weight: 900;
  letter-spacing: -0.055em;
}

.previewState {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border: 1px solid #efe9e7;
  border-radius: 999px;
  color: #59627a;
  font-size: 0.69rem;
  font-weight: 700;
}

.previewState span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #c50032;
}

.orbArea {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: -6px 0 16px;
}

.orbImage {
  display: block;
  width: min(100%, 260px);
  height: auto;
  filter: drop-shadow(0 12px 26px rgba(197, 0, 50, 0.09));
}

.listening {
  margin-top: -17px;
  font-size: 0.73rem;
  font-weight: 700;
}

.soundBars {
  margin-top: 8px;
  color: #d80844;
}

.question {
  margin: 12px 0 18px;
  padding: 17px 19px;
  border: 1px solid #eeebea;
  border-radius: 12px;
  color: #122b5c;
  font-size: 0.86rem;
  line-height: 1.5;
  text-align: left;
}

.voiceControls {
  display: flex;
  justify-content: center;
  gap: 13px;
}

.voiceControls span {
  display: flex;
  width: 42px;
  height: 42px;
  align-items: center;
  justify-content: center;
  border: 1px solid #e9e5e1;
  border-radius: 50%;
  background: white;
}

.voiceControls span:last-child {
  border-color: #c50032;
  background: #c50032;
  color: white;
}

.interviewCompact {
  min-height: 456px;
  padding: 22px;
}

.interviewCompact .orbImage {
  width: min(100%, 245px);
}

.interviewCompact .question {
  font-size: 0.78rem;
}

.draftPreview {
  width: min(100%, 470px);
  min-height: 450px;
  padding: 30px 37px 36px;
  border-radius: 18px;
}

.draftEyebrow {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #243764;
  font-size: 0.78rem;
  font-weight: 800;
}

.draftPreview h3,
.editorBody h3 {
  margin: 26px 0 16px;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: 2.2rem;
  font-weight: 500;
  letter-spacing: -0.025em;
  line-height: 1.04;
}

.draftPreview p,
.draftPreview blockquote,
.editorBody p {
  color: #25375e;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: 1.01rem;
  line-height: 1.55;
}

.draftPreview blockquote {
  margin: 22px 0;
  padding: 12px 16px;
  border-left: 3px solid #c50032;
  background: #fff5f5;
}

.draftCompact {
  min-height: 435px;
  padding: 27px;
}

.draftCompact h3 {
  font-size: 1.9rem;
}

.draftCompact p,
.draftCompact blockquote {
  font-size: 0.87rem;
}

.workSection {
  scroll-margin-top: 40px;
}

.sectionIntro {
  width: min(100% - 48px, 900px);
  margin: 0 auto;
  padding: 150px 0 55px;
  text-align: center;
}

.sectionIntro h2,
.finalCta h2 {
  margin: 16px auto 15px;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: clamp(2.6rem, 4.6vw, 4.8rem);
  font-weight: 500;
  letter-spacing: -0.033em;
  line-height: 1.05;
}

.sectionIntro > p:last-child {
  margin: 0;
  color: #59627a;
  font-size: 1.06rem;
}

.chapters {
  width: min(100% - 80px, 1250px);
  margin: 0 auto;
}

.chapter {
  display: grid;
  min-height: 640px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(48px, 8vw, 130px);
  padding: 105px 18px;
  border-bottom: 1px solid #e9e3df;
}

.chapterCopy {
  max-width: 495px;
}

.chapterCopy h3,
.exportCopy h2 {
  margin: 16px 0 18px;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: clamp(2.9rem, 4.4vw, 4.6rem);
  font-weight: 500;
  letter-spacing: -0.038em;
  line-height: 1.03;
}

.chapterCopy > p:last-child,
.exportCopy > p:last-child {
  margin: 0;
  color: #465371;
  font-size: clamp(1rem, 1.25vw, 1.16rem);
  line-height: 1.78;
}

.chapterVisual {
  display: flex;
  justify-content: center;
}

.chapterDraft .chapterVisual {
  grid-column: 1;
  grid-row: 1;
}

.chapterDraft .chapterCopy {
  grid-column: 2;
  grid-row: 1;
}

.chapterInterview .interviewPreview {
  transform: rotate(1.5deg);
}

.chapterDraft .draftPreview {
  transform: rotate(-1deg);
}

.editorPreview {
  width: min(100%, 500px);
  min-height: 550px;
  padding: 22px;
  border-radius: 18px;
}

.editorTopline {
  padding-bottom: 16px;
  border-bottom: 1px solid #eae6e3;
  font-size: 0.76rem;
  font-weight: 800;
}

.editorTopline span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.editorTopline span:last-child {
  color: #64718a;
  font-size: 0.69rem;
}

.editorToolbar {
  display: flex;
  gap: 22px;
  padding: 13px 8px;
  border-bottom: 1px solid #eae6e3;
  font-family: Georgia, serif;
  font-size: 0.88rem;
}

.toolbarSmall {
  font-size: 0.62rem;
}

.editorBody {
  padding: 6px 9px 14px;
}

.editorBody h3 {
  max-width: 360px;
  font-size: 2.05rem;
}

.editorBody p {
  margin-bottom: 8px;
}

.editorBody mark {
  background: #e2ebff;
  color: inherit;
}

.proposal {
  margin: 0 4px;
  padding: 17px 19px;
  border: 1px solid #ead9df;
  border-radius: 12px;
  background: #fffaf9;
}

.proposalTitle {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.77rem;
  font-weight: 800;
}

.proposal p {
  margin: 12px 0 15px;
  color: #3e4d6e;
  font-size: 0.82rem;
  line-height: 1.6;
}

.proposalActions {
  display: flex;
  gap: 9px;
  font-size: 0.68rem;
  font-weight: 800;
}

.proposalActions span {
  display: inline-flex;
  min-height: 34px;
  align-items: center;
  justify-content: center;
  padding: 7px 13px;
  border: 1px solid #e6dde0;
  border-radius: 6px;
  background: white;
}

.proposalActions span:first-child {
  border-color: #c50032;
  background: #c50032;
  color: white;
}

.exportSection {
  scroll-margin-top: 30px;
}

.exportInner {
  display: grid;
  width: min(100% - 80px, 1250px);
  min-height: 530px;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(48px, 8vw, 130px);
  margin: 0 auto;
  padding: 110px 18px;
}

.exportVisual {
  width: min(100%, 460px);
  padding: 25px;
  border-radius: 17px;
}

.exportHeading {
  display: flex;
  align-items: center;
  gap: 11px;
  padding-bottom: 18px;
  border-bottom: 1px solid #ebe7e3;
  font-family: var(--font-newsreader), Georgia, serif;
  font-size: 1.45rem;
  font-weight: 600;
}

.exportOptions {
  display: grid;
  gap: 5px;
  padding-top: 14px;
}

.exportOptions span {
  display: flex;
  min-height: 51px;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  border-radius: 7px;
  font-size: 0.84rem;
  font-weight: 750;
}

.exportOptions span:first-child {
  background: #fff1f3;
  color: #9d0027;
}

.finalCta {
  padding: 150px 24px 165px;
  border-top: 1px solid #e9e3df;
  text-align: center;
}

.finalCta h2 {
  max-width: 750px;
  margin-bottom: 30px;
}

@media (max-width: 1000px) {
  .heroInner {
    width: min(100% - 48px, 800px);
    grid-template-columns: 1fr;
    gap: 30px;
    padding: 80px 0 90px;
  }

  .heroCopy {
    max-width: 740px;
  }

  .heroVisual {
    width: min(100%, 700px);
    margin: 0 auto;
  }

  .chapters,
  .exportInner {
    width: min(100% - 48px, 850px);
  }

  .chapter,
  .exportInner {
    gap: 45px;
  }
}

@media (max-width: 700px) {
  .heroInner {
    width: min(100% - 36px, 540px);
    gap: 18px;
    padding: 58px 0 78px;
  }

  .heroCopy h1 {
    font-size: clamp(3rem, 11vw, 4.2rem);
  }

  .heroDescription {
    font-size: 0.98rem;
  }

  .heroVisual {
    display: grid;
    min-height: 0;
    gap: 0;
    padding: 0 0 20px;
  }

  .heroInterview {
    position: relative;
    left: auto;
    top: auto;
    width: min(82%, 340px);
    justify-self: start;
  }

  .heroDraft {
    position: relative;
    right: auto;
    bottom: auto;
    width: min(82%, 340px);
    justify-self: end;
    margin-top: -16px;
  }

  .interviewCompact {
    min-height: 0;
    padding: 13px;
  }

  .interviewCompact .orbImage {
    width: 150px;
  }

  .interviewCompact .question {
    margin: 10px 0;
    padding: 9px;
    font-size: 0.6rem;
  }

  .interviewCompact .voiceControls span {
    width: 29px;
    height: 29px;
  }

  .draftCompact {
    min-height: 0;
    padding: 17px;
  }

  .draftCompact h3 {
    margin: 13px 0 9px;
    font-size: 1.4rem;
  }

  .draftCompact p,
  .draftCompact blockquote {
    font-size: 0.65rem;
  }

  .draftCompact blockquote {
    margin: 10px 0;
    padding: 7px;
  }

  .sectionIntro {
    padding: 90px 0 20px;
  }

  .sectionIntro h2 {
    font-size: clamp(2.4rem, 9vw, 3.4rem);
  }

  .chapters,
  .exportInner {
    width: min(100% - 36px, 540px);
  }

  .chapter,
  .exportInner {
    min-height: 0;
    grid-template-columns: 1fr;
    gap: 36px;
    padding: 76px 0;
  }

  .chapterDraft .chapterCopy,
  .chapterDraft .chapterVisual {
    grid-column: auto;
    grid-row: auto;
  }

  .chapterCopy h3,
  .exportCopy h2 {
    font-size: clamp(2.7rem, 10vw, 3.7rem);
  }

  .chapterCopy > p:last-child,
  .exportCopy > p:last-child {
    font-size: 1rem;
  }

  .chapterVisual {
    justify-content: center;
  }

  .interviewPreview,
  .draftPreview,
  .editorPreview {
    max-width: 440px;
  }

  .exportInner {
    gap: 40px;
  }

  .exportCopy {
    grid-row: 1;
  }

  .finalCta {
    padding: 100px 22px 110px;
  }
}

@media (max-width: 430px) {
  .interviewCompact .orbImage {
    width: 120px;
  }

  .interviewCompact .question,
  .draftCompact p:last-child {
    display: none;
  }

  .previewBrand,
  .draftEyebrow {
    font-size: 0.64rem;
  }

  .previewState,
  .listening {
    font-size: 0.56rem;
  }
}

```
