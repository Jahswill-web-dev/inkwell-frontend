import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { LandingNavigation } from "./landing-navigation";
import styles from "./consultant-landing.module.css";

export function ConsultantLanding() {
  return (
    <div className={styles.page} id="home">
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>
      <LandingNavigation />
      <main id="main-content">
        <section className={styles["hero"]} aria-labelledby="landing-title">
          <div className={styles["wrap"] + " " + styles["split"]}>
            <div>
              <div className={styles["eyebrow"]}>
                {"AI voice interviews for consultants"}
              </div>
              <h1 id="landing-title">
                {"Talk through your ideas."}
                <br />
                <em>{"Turn them into articles that sound like you."}</em>
              </h1>
              <p className={styles["lead"]}>
                {
                  "Inkwell’s AI interviews you by voice about what you know, shapes your spoken answers into a structured article draft, and gives you the final say before you share it."
                }
              </p>
              <div className={styles["actions"]}>
                <a className={styles["btn"]} href="/signup">
                  <span className={styles["cta-desktop"]}>
                    {"Start my first article"}
                  </span>
                  <span className={styles["cta-mobile"]}>
                    {"Start an article"}
                  </span>
                  <ArrowRight
                    className={styles.buttonArrow}
                    size={18}
                    aria-hidden
                  />
                </a>
                <a href="#example" className={styles["textlink"]}>
                  {"See an example ↓"}
                </a>
              </div>
              <p className={styles["micro"]}>
                {"Speak naturally. Inkwell asks the follow-up questions."}
              </p>
            </div>
            <div className={styles["heroart"]}>
              <div className={styles["panel"]}>
                <div className={styles["panelbar"]}>
                  <span>{"YOUR VOICE INTERVIEW"}</span>
                  <span>
                    <i className={styles["dot"]}></i>
                    {"Listening"}
                  </span>
                </div>
                <div className={styles["voice"]}>
                  <Image
                    src="/images/consultant/voice-orb.png"
                    alt="Inkwell voice interview orb"
                    width={310}
                    height={310}
                    sizes="(max-width: 760px) 180px, 210px"
                  />
                  <p className={styles["question"]}>
                    {"“What do your clients often get wrong about this?”"}
                  </p>
                  <p style={{ fontSize: "10px" }}>
                    {"Take your time. Tell it like you would to a client."}
                  </p>
                  <div className={styles["pills"]}>
                    <span className={styles["pill"]}>{"Ⅱ Pause"}</span>
                    <span className={styles["pill"]}>{"■ Finish"}</span>
                  </div>
                </div>
              </div>
              <div className={styles["notecard"]}>
                {"The article is already in your head. Let’s get it out. ↙"}
              </div>
              <div className={styles["panel"] + " " + styles["draftcard"]}>
                <div className={styles["panelbar"]}>
                  <span>{"FROM YOUR VOICE INTERVIEW"}</span>
                  <span>{"Draft"}</span>
                </div>
                <div className={styles["draft"]}>
                  <div className={styles["eyebrow"]}>
                    {"Your ideas, taking shape"}
                  </div>
                  <h3>
                    {"Better questions."}
                    <br />
                    {"Better client decisions."}
                  </h3>
                  <p>
                    {"Most clients don’t need another dashboard. They need "}
                    <mark>{"a clearer question to answer."}</mark>
                  </p>
                  <p>
                    {
                      "In my work with leadership teams, the real breakthrough starts when we agree on the decision we’re trying to make."
                    }
                  </p>
                  <span className={styles["tag"]}>
                    {"Ready for your review"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <div className={styles["labelstrip"]}>
          <div className={styles["wrap"]}>
            <span>{"Built around your expertise"}</span>
            <span>{"Speak naturally"}</span>
            <span>{"Review every word"}</span>
            <span>{"Publish on your terms"}</span>
          </div>
        </div>
        <section
          className={styles["section"]}
          id="why"
          aria-labelledby="landing-section-1"
        >
          <div className={styles["wrap"]}>
            <div className={styles["sectionhead"]}>
              <div className={styles["eyebrow"]}>{"Sound familiar?"}</div>
              <h2 id="landing-section-1">
                {"Plenty to say."}
                <br />
                {"Nothing ready to share."}
              </h2>
              <p>
                {
                  "You don’t lack ideas. Getting them onto the page is where they get stuck."
                }
              </p>
            </div>
            <div className={styles["three"]}>
              <article className={styles["benefit"]}>
                <span className={styles["num"]}>
                  {"01 / THE BLANK DOCUMENT"}
                </span>
                <h3>{"“I’ll write it this weekend.”"}</h3>
                <p>
                  {
                    "Client work fills the week. Your best ideas sit in notes, waiting for a clear afternoon that never comes."
                  }
                </p>
              </article>
              <article className={styles["benefit"]}>
                <span className={styles["num"]}>
                  {"02 / THE LOST POINT OF VIEW"}
                </span>
                <h3>{"“This doesn’t sound like me.”"}</h3>
                <p>
                  {
                    "You try an AI draft, then spend your writing time putting your experience and personality back in."
                  }
                </p>
              </article>
              <article className={styles["benefit"]}>
                <span className={styles["num"]}>
                  {"03 / THE INVISIBLE EXPERTISE"}
                </span>
                <h3>{"“I explain this every day.”"}</h3>
                <p>
                  {
                    "Your clients hear your best thinking. The people who haven’t worked with you yet don’t get to see it."
                  }
                </p>
              </article>
            </div>
          </div>
        </section>
        <section className={styles["navy"]} aria-labelledby="landing-section-2">
          <div className={styles["wrap"]}>
            <h2 className={styles["bigthought"]} id="landing-section-2">
              {"What if writing an article started with"}
              <br />
              <em>{"the thing you already do well?"}</em>
              <br />
              {"A conversation."}
            </h2>
          </div>
        </section>
        <section
          className={styles["section"]}
          id="how-it-works"
          aria-labelledby="landing-section-3"
        >
          <div className={styles["wrap"] + " " + styles["split"]}>
            <div>
              <div className={styles["eyebrow"]}>{"How Inkwell works"}</div>
              <h2 id="landing-section-3">
                {"Speak about what you know."}
                <br />
                {"Review the article it becomes."}
              </h2>
              <div className={styles["steps"]}>
                <div className={styles["step"]}>
                  <b>{"01"}</b>
                  <div>
                    <h3>{"Bring an idea, not an outline."}</h3>
                    <p>
                      {
                        "Choose something you know well: a client lesson, a strong opinion, or a question you keep answering."
                      }
                    </p>
                  </div>
                </div>
                <div className={styles["step"]}>
                  <b>{"02"}</b>
                  <div>
                    <h3>{"Talk it through."}</h3>
                    <p>
                      {
                        "Speak naturally about your work, your point of view, and the moments that shaped it. Inkwell’s AI asks focused follow-up questions to draw out your examples and experience."
                      }
                    </p>
                  </div>
                </div>
                <div className={styles["step"]}>
                  <b>{"03"}</b>
                  <div>
                    <h3>{"Make the draft yours."}</h3>
                    <p>
                      {
                        "Your spoken answers become a structured article draft. Edit directly or ask AI for a focused change, then preview and accept or reject the suggestion. Copy or export the article when you’re happy with it."
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles["panel"]}>
              <div className={styles["panelbar"]}>
                <span>{"YOUR VOICE INTERVIEW"}</span>
                <span>
                  <i className={styles["dot"]}></i>
                  {"Listening"}
                </span>
              </div>
              <div className={styles["voice"]}>
                <Image
                  src="/images/consultant/voice-orb.png"
                  alt="Inkwell voice interview orb"
                  width={310}
                  height={310}
                  sizes="(max-width: 760px) 180px, 210px"
                />
                <p className={styles["question"]}>
                  {"“What do your clients often get wrong about this?”"}
                </p>
                <p style={{ fontSize: "10px" }}>
                  {"Take your time. Tell it like you would to a client."}
                </p>
                <div className={styles["pills"]}>
                  <span className={styles["pill"]}>{"Ⅱ Pause"}</span>
                  <span className={styles["pill"]}>{"■ Finish"}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section
          className={styles["section"] + " " + styles["soft"]}
          id="example"
          aria-labelledby="landing-section-4"
        >
          <div className={styles["wrap"]}>
            <div className={styles["sectionhead"] + " " + styles["center"]}>
              <div className={styles["eyebrow"]}>{"Show, don’t just tell"}</div>
              <h2 id="landing-section-4">
                {"From “here’s what I’ve learned”"}
                <br />
                {"to something worth sharing."}
              </h2>
              <p>
                {
                  "An illustrative example of spoken interview answers becoming a structured article draft."
                }
              </p>
            </div>
            <div className={styles["demo"]}>
              <div className={styles["panel"] + " " + styles["draft"]}>
                <div className={styles["eyebrow"]}>{"What you say"}</div>
                <p className={styles["quote"]}>
                  {
                    "“Everyone asks me which dashboard to buy. But the real problem is that nobody has agreed on what decision they’re trying to make.”"
                  }
                </p>
                <div className={styles["caption"]}>
                  {"Your experience, in your own words"}
                </div>
              </div>
              <div className={styles["panel"] + " " + styles["draftcard"]}>
                <div className={styles["panelbar"]}>
                  <span>{"FROM YOUR VOICE INTERVIEW"}</span>
                  <span>{"Draft"}</span>
                </div>
                <div className={styles["draft"]}>
                  <div className={styles["eyebrow"]}>
                    {"Your ideas, taking shape"}
                  </div>
                  <h3>
                    {"Better questions."}
                    <br />
                    {"Better client decisions."}
                  </h3>
                  <p>
                    {"Most clients don’t need another dashboard. They need "}
                    <mark>{"a clearer question to answer."}</mark>
                  </p>
                  <p>
                    {
                      "In my work with leadership teams, the real breakthrough starts when we agree on the decision we’re trying to make."
                    }
                  </p>
                  <span className={styles["tag"]}>
                    {"Ready for your review"}
                  </span>
                </div>
              </div>
            </div>
            <div className={styles["checks"]}>
              <span>{"Your point of view at the center"}</span>
              <span>{"Your examples, given structure"}</span>
              <span>{"Every word yours to review"}</span>
            </div>
          </div>
        </section>
        <section
          className={styles["section"] + " " + styles["rule"]}
          id="faq"
          aria-labelledby="landing-section-5"
        >
          <div className={styles["wrap"] + " " + styles["faq"]}>
            <div className={styles["eyebrow"]}>
              {"A few things you might be wondering"}
            </div>
            <h2 id="landing-section-5">{"Before your first conversation."}</h2>
            <details open>
              <summary>{"Will the article actually sound like me?"}</summary>
              <p>
                {
                  "The draft starts with your interview: your examples, opinions, and explanations. You can edit every section and preview suggested revisions before accepting them."
                }
              </p>
            </details>
            <details>
              <summary>{"What if I don’t know what to write about?"}</summary>
              <p>
                {
                  "Start with a question a client asked recently, a lesson from your work, or an opinion you can explain. Bring that topic to the interview; a finished outline isn’t required."
                }
              </p>
            </details>
            <details>
              <summary>{"How does the voice interview work?"}</summary>
              <p>
                {
                  "Inkwell’s AI asks you questions aloud, and you speak your answers using your microphone. It asks follow-up questions about your experience, then turns your spoken answers into an article draft for you to review."
                }
              </p>
            </details>
            <details>
              <summary>{"Can I change the draft before sharing it?"}</summary>
              <p>
                {
                  "Yes. Edit directly, ask for a focused revision, and accept or reject the suggestion. You decide what stays."
                }
              </p>
            </details>
            <details>
              <summary>{"Where can I publish the article?"}</summary>
              <p>
                {
                  "Copy your accepted draft or download Markdown or HTML, then publish it wherever you choose. Inkwell doesn’t publish on your behalf."
                }
              </p>
            </details>
          </div>
        </section>
        <section
          className={styles["final"]}
          aria-labelledby="landing-section-6"
        >
          <div className={styles["eyebrow"]}>
            {"Make room for your next idea"}
          </div>
          <h2 id="landing-section-6">
            {"Your next article is already"}
            <br />
            {"in your head."}
          </h2>
          <p>
            {
              "Talk through your idea in a voice interview. Inkwell turns your answers into an article draft you can review, refine, and share."
            }
          </p>
          <a className={styles["btn"]} href="/signup">
            <span className={styles["cta-desktop"]}>
              {"Start my first article"}
            </span>
            <span className={styles["cta-mobile"]}>{"Start an article"}</span>
            <ArrowRight className={styles.buttonArrow} size={18} aria-hidden />
          </a>
          <p className={styles["micro"]}>
            {"A voice interview. An article draft. Your final say."}
          </p>
        </section>
      </main>
      <footer className={styles["wrap"] + " " + styles["footer"]}>
        <div>
          <Image
            src="/images/inkwell.png"
            className={styles["brand"]}
            alt="Inkwell"
            width={200}
            height={75}
          />
          <p>{"Your expertise. In your words."}</p>
        </div>
        <div className={styles["footerlinks"]}>
          <a href="#how-it-works">{"How it works"}</a>
          <a href="#faq">{"Questions?"}</a>
          <a href="#top">{"Back to top ↑"}</a>
        </div>
        <p>© {new Date().getFullYear()} Inkwell</p>
      </footer>
    </div>
  );
}
