import {
  Component,
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  SectionTitle,
  navigateSection,
  alignSection,
  resumePosition,
  restoreSection,
  currentSection,
} from "./sections";
import ContactTree from "./ContactTree";
import "./style.css";
import Field from "./Field";
import { installMagnetism } from "./magnetic";
import { person, skills } from "./data";
import Bookshelf from "./Bookshelf";
import SelectedWork from "./SelectedWork";
const Play = lazy(() => import("./Play"));
const Tree = lazy(() => import("./Tree"));
const links = [
  ["About", "about"],
  ["Work", "projects"],
  ["Research", "research"],
  ["Tools", "skills"],
  ["Experience", "experience"],
  ["The Fun Side", "play"],
  ["Whisper Tree", "tree"],
  ["Contact", "contact"],
] as const;
const researchPdf = "/Research_Paper.pdf";

function Out({
  className,
  url,
  children,
  label,
}: {
  className?: string;
  url: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <a
      className={className}
      href={url}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}
function ResumeLink({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href={person.resume}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
    >
      Résumé
    </a>
  );
}
function Resume() {
  return (
    <a
      className="pill magnet"

      href={person.resume}
      target="_blank"
      rel="noopener noreferrer"
    >
      View Résumé
    </a>
  );
}
const greetings = [
  ["en", "Hello"],
  ["ar", "السلام عليكم"],
  ["hi", "नमस्कार"],
  ["es", "Hola"],
  ["pt", "Olá"],
  ["fr", "Bonjour"],
  ["it", "Ciao"],
  ["de", "Hallo"],
] as const;
const helloDuration = 500,
  greetingDuration = 120;

function MenuIcon() {
  return (
    <span className="magneticDisc" aria-hidden="true">
      <i />
    </span>
  );
}

function Hero() {
  useEffect(installMagnetism, []);
  const [field] = useState(() => {
    let ready!: () => void;
    const firstFrame = new Promise<void>((resolve) => {
      ready = resolve;
    });
    return { firstFrame, ready };
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const portrait = useRef<HTMLImageElement>(null);
  const skip = useRef<() => void>(() => {});
  const [show, set] = useState(
    () =>
      !resumePosition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useLayoutEffect(() => {
    // Reserve only an actual scrollbar. Overlay scrollbars need no extra space.
    const root = document.documentElement;
    const gutter = window.innerWidth - root.clientWidth;
    root.style.setProperty("--gallery-gutter", gutter ? "stable" : "auto");
    root.style.setProperty("--scrollbar-width", gutter + "px");
    if (!show) return;
    const curtain = dialog.current!;
    const photo = portrait.current!;
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    curtain.showModal();
    let active = true;
    let requested = false;
    let skipping = false;
    let lift: Animation | undefined;
    const words = Array.from(curtain.querySelectorAll("span"));
    const sequence = words.map((word, i) =>
      word.animate(
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.92 },
          { opacity: i === words.length - 1 ? 1 : 0 },
        ],
        {
          duration: i === 0 ? helloDuration : greetingDuration,
          delay: i === 0 ? 0 : helloDuration + (i - 1) * greetingDuration,
          fill: "forwards",
        },
      ),
    );
    // Keep the final word in place until the actual responsive image is ready.
    const decoded = photo.decode().catch(async () => {
      if (!photo.complete)
        await new Promise<void>((resolve) => {
          photo.addEventListener("load", () => resolve(), { once: true });
          photo.addEventListener("error", () => resolve(), { once: true });
        });
    });
    const mask = new Image();
    mask.crossOrigin = "anonymous";
    mask.src = "/silhouette.svg";
    const prepared = Promise.all([
      decoded,
      mask.decode().catch(() => {}),
      document.fonts.ready,
      field.firstFrame,
    ]);
    const finish = () => {
      if (!active) return;
      active = false;
      curtain.close();
      set(false);
    };
    async function reveal() {
      if (requested || !active) return;
      requested = true;
      await prepared;
      if (!active) return;
      if (motion.matches || !photo.naturalWidth) {
        finish();
        return;
      }
      curtain.dispatchEvent(new Event("revealing"));
      lift = curtain.animate(
        [
          { transform: "translate3d(0,0,0)", borderRadius: "0" },
          {
            transform: "translate3d(0,-100%,0)",
            borderRadius: "0 0 50% 50% / 0 0 12% 12%",
          },
        ],
        {
          duration: skipping ? 420 : 1050,
          easing: "cubic-bezier(.76,0,.16,1)",
          fill: "forwards",
        },
      );
      lift.onfinish = finish;
    }
    sequence[sequence.length - 1].onfinish = reveal;
    skip.current = () => {
      if (lift) {
        lift.updatePlaybackRate(3);
        return;
      }
      skipping = true;
      sequence.forEach((a) => a.finish());
      void reveal();
    };
    motion.addEventListener("change", finish);
    return () => {
      active = false;
      motion.removeEventListener("change", finish);
      sequence.forEach((a) => a.cancel());
      lift?.cancel();
      curtain.close();
    };
  }, [show, field]);
  const [wave, replayWave] = useState(0);
  const navigationBar = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = navigationBar.current!;
    const trigger = bar.querySelector<HTMLButtonElement>(".menuBtn")!;
    const items = bar.querySelectorAll<HTMLElement>("a:not(.logo)");
    // Measure untransformed centers only on resize, never on scroll.
    const resize = new ResizeObserver(() => {
      const center = trigger.offsetLeft + trigger.offsetWidth / 2;
      items.forEach((link) =>
        link.style.setProperty(
          "--merge-x",
          center - link.offsetLeft - link.offsetWidth / 2 + "px",
        ),
      );
    });
    resize.observe(bar);
    const observer = new IntersectionObserver(
      ([entry]) => {
        bar.classList.toggle(
          "compact",
          entry.boundingClientRect.top < 0 && entry.intersectionRatio < 0.98,
        );
        bar.classList.toggle("pastHero", entry.intersectionRatio === 0);
      },
      // Include the full 360px minimum-height hero on short screens.
      // Its exit through the top edge still tracks the visible viewport.
      { rootMargin: "0px 0px 360px", threshold: [0.00001, 0.98] },
    );
    observer.observe(document.getElementById("top")!);
    return () => {
      observer.disconnect();
      resize.disconnect();
    };
  }, []);
  const menu = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  function openMenu() {
    const d = menu.current!;
    const active = currentSection();
    d.querySelector("[aria-current]")?.removeAttribute("aria-current");
    d.querySelector('a[href="#' + active + '"]')?.setAttribute(
      "aria-current",
      "location",
    );
    d.querySelectorAll<HTMLElement>(".panelLinks a").forEach((link, i) =>
      link.style.setProperty("--delay", 90 + 32 * i + "ms"),
    );
    setExpanded(true);
    d.showModal();
    d.querySelector(".panelBody")!.scrollTop = 0;
  }
  function close() {
    const d = menu.current!;
    if (d.classList.contains("closing")) return;
    d.classList.add("closing");
    setTimeout(
      () => {
        d.close();
        d.classList.remove("closing");
        navigationBar.current
          ?.querySelector<HTMLButtonElement>(".menuBtn")
          ?.focus({ preventScroll: true });
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 480,
    );
  }
  return (
    <>
      {show && (
        <dialog
          className={location.hash ? "intro anchored" : "intro"}
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            skip.current();
          }}
          aria-label="Greetings"
        >
          <div aria-hidden="true">
            {greetings.map(([lang, text]) => (
              <span key={lang} lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
                {text}
              </span>
            ))}
          </div>
        </dialog>
      )}
      <nav ref={navigationBar} aria-label="Main">
        <button
          className="logo"
          type="button"
          onClick={() => replayWave((n) => n + 1)}
        >
          Hey there!{" "}
          <span
            key={wave}
            className={show ? "" : "wave"}
            style={wave ? { animationDelay: "0s" } : undefined}
          >
            👋
          </span>
        </button>
        {links.map(([l, h]) =>
          h === "experience" ? null : (
            <a
              key={h}
              href={"#" + h}
              onClick={(e) => void navigateSection(e, h)}
            >
              {l}
            </a>
          ),
        )}
        <ResumeLink />
        <button
          className="menuBtn"
          aria-label="Open menu"
          aria-haspopup="dialog"
          aria-expanded={expanded}
          aria-controls="siteMenu"
          onClick={openMenu}
        >
          <MenuIcon />
        </button>
      </nav>
      <button
        type="button"
        className="backTop"
        aria-label="Back to top"
        onClick={(e) => void navigateSection(e, "top")}
      >
        <span className="magneticDisc" aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 20V4m-7 7 7-7 7 7" />
          </svg>
        </span>
      </button>
      <header id="top" tabIndex={-1}>
        <Field ready={field.ready} />
        <div className="portrait">
          <img
            ref={portrait}
            src="/intro.webp"
            srcSet="/intro-small.webp 800w, /intro.webp 1024w"
            sizes="100vw"
            alt="Illustration of Mohammed Mayiz Mohtesham wearing sunglasses and a cream suit"
            fetchPriority="high"
          />
        </div>

        <div className="wrap title">
          <div>
            <p>I am Mohammed Mayiz Mohtesham</p>
            <h1>
              Data Scientist <span>&amp; Engineer.</span>
            </h1>
          </div>
        </div>
      </header>
      <dialog className="sectionCurtain" aria-label="Section navigation">
        <div aria-hidden="true" />
        <p aria-hidden="true" />
      </dialog>
      <dialog
        ref={menu}
        id="siteMenu"
        onClose={() => setExpanded(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="menu"
        aria-label="Navigation"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <button className="menuClose" aria-label="Close menu" onClick={close}>
          <MenuIcon />
        </button>
        <div className="panelBody">
          <div className="panelLinks">
            {links.map(([l, h]) => (
              <a
                key={h}
                href={"#" + h}
                onClick={(e) => void navigateSection(e, h)}
              >
                {l}
              </a>
            ))}
            <ResumeLink onClick={close} />
          </div>
        </div>
      </dialog>
    </>
  );
}
function Constellation({
  index,
  leaving = false,
  onExit,
}: {
  index: number;
  leaving?: boolean;
  onExit?: () => void;
}) {
  const [, project, ...nodes] = skills[index];
  return (
    <div
      className={leaving ? "wheel leaving" : "wheel"}
      inert={leaving}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onExit?.();
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="36" fill="none" opacity=".6" />
        <circle cx="50" cy="50" r="23" fill="none" opacity=".35" />
        {nodes.map((n, i) => (
          <line
            key={n}
            style={{ animationDelay: 145 + i * 24 + "ms" }}
            x1="50"
            y1="50"
            x2={50 + 36 * Math.cos((i * 2 * Math.PI) / nodes.length)}
            y2={50 + 36 * Math.sin((i * 2 * Math.PI) / nodes.length)}
          />
        ))}
      </svg>
      <a href={"#" + project.replace(" ", "-")}>
        Related project
        <br />
        {project}
      </a>
      {nodes.map((n, i) => (
        <span
          key={n}
          style={{
            left: 50 + 36 * Math.cos((i * 2 * Math.PI) / nodes.length) + "%",
            top: 50 + 36 * Math.sin((i * 2 * Math.PI) / nodes.length) + "%",
            animationDelay: -i + "s," + (175 + i * 34) + "ms",
          }}
        >
          {n}
        </span>
      ))}
    </div>
  );
}
function Skills() {
  const [idx, select] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const transition = useRef<Animation[]>([]);
  function finishToggle() {
    transition.current.forEach((animation) => animation.cancel());
    transition.current = [];
    list.current?.classList.remove("unfolding");
  }
  function toggleTools() {
    setExpanded(!expanded);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (transition.current.length) {
      transition.current.forEach((animation) => animation.reverse());
      return;
    }
    // Reserve the full height once. Only the reveal and content offset animate.
    const box = list.current!;
    const height = box.firstElementChild!.getBoundingClientRect().height;
    // Transforming offscreen sections also invalidates their layout in Chrome.
    const edge = window.innerHeight + (expanded ? height : 0);
    const visible = Array.from(
      document.querySelectorAll("#skills ~ *, footer"),
    ).filter((el) => el.getBoundingClientRect().top < edge);
    box.classList.add("unfolding");
    const timing: KeyframeAnimationOptions = {
      duration: 400,
      easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      direction: expanded ? "reverse" : "normal",
      fill: "both",
    };
    const reveal = box.animate(
      [
        { clipPath: "inset(0 0 100%)", opacity: 0 },
        { clipPath: "inset(0 0 0%)", opacity: 1 },
      ],
      timing,
    );
    const shifts = visible.map((el) =>
      el.animate(
        [
          { transform: "translateY(-" + height + "px)" },
          { transform: "translateY(0)" },
        ],
        timing,
      ),
    );
    transition.current = [reveal, ...shifts];
    reveal.onfinish = () => {
      if (transition.current[0] === reveal) finishToggle();
    };
  }
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    const finish = () => {
      setPrevious(null);
      finishToggle();
    };
    motion.addEventListener("change", finish);
    return () => motion.removeEventListener("change", finish);
  }, []);
  return (
    <section className="wrap" id="skills">
      <h2>
        <SectionTitle section="skills" />
      </h2>
      <div className="network">
        <div>
          {skills.map(([label], i) => (
            <button
              key={label}
              aria-pressed={i === idx}
              onClick={() => {
                if (i === idx) return;
                setPrevious(
                  matchMedia("(prefers-reduced-motion:reduce)").matches
                    ? null
                    : idx,
                );
                select(i);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div
          className="orbit"
          onPointerMove={(e) => {
            if (
              e.pointerType !== "mouse" ||
              matchMedia("(prefers-reduced-motion: reduce)").matches
            )
              return;
            const b = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.transform =
              "perspective(800px) rotateY(" +
              ((e.clientX - b.left) / b.width - 0.5) * 12 +
              "deg) rotateX(" +
              (0.5 - (e.clientY - b.top) / b.height) * 12 +
              "deg)";
          }}
          onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
          aria-live="polite"
        >
          {previous !== null && (
            <Constellation
              key={previous}
              index={previous}
              leaving
              onExit={() => setPrevious(null)}
            />
          )}
          <Constellation key={idx} index={idx} />
        </div>
      </div>
      <button
        className="toolsToggle"
        aria-controls="toolList"
        aria-expanded={expanded}
        onClick={toggleTools}
      >
        View all tools
      </button>
      <div ref={list} id="toolList" inert={!expanded}>
        <div>
          {skills.map(([label, , ...items]) => (
            <p key={label}>
              <b>{label}</b> — {items.join(", ")}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
function Portfolio() {
  return (
    <main>
      <section className="wrap split" id="about">
        <h2>
          <SectionTitle section="about" />
        </h2>
        <div>
          <p className="bio">
            I’m Mayiz, a computer science undergraduate specializing in data
            science, based in Bhatkal, Karnataka, India.
          </p>
          <p>
            I like working on both sides of an application, from the model
            behind a prediction to the screen that explains it. My research
            interests include machine learning and natural language processing.
          </p>
        </div>
      </section>
      <SelectedWork />
      <section className="wrap split" id="research">
        <Out
          className="paperPreview"
          url={researchPdf}
          label="Open I-HEART research paper (PDF)"
        >
          <img
            loading="lazy"
            decoding="async"
            fetchPriority="low"
            src="/paper.webp"
            srcSet="/paper-400.webp 400w, /paper.webp 743w"
            sizes="(max-width: 760px) min(52.2vw, 250px), min(24.5vw, 405px)"
            onPointerMove={(e) => {
              if (
                e.pointerType !== "mouse" ||
                matchMedia("(prefers-reduced-motion: reduce)").matches
              )
                return;
              const image = e.currentTarget;
              const bounds = image.getBoundingClientRect();
              const x = (e.clientX - bounds.left) / bounds.width - 0.5;
              const y = (e.clientY - bounds.top) / bounds.height - 0.5;
              image.style.transform =
                "perspective(1100px) rotateX(" +
                -y * 8 +
                "deg) rotateY(" +
                x * 9 +
                "deg) rotate(-4deg) scale(1.06)";
            }}
            onPointerLeave={(e) =>
              e.currentTarget.style.removeProperty("transform")
            }
            onPointerCancel={(e) =>
              e.currentTarget.style.removeProperty("transform")
            }
            alt="First page of the I-HEART paper"
          />
        </Out>
        <div>
          <h2>
            <SectionTitle section="research" />
          </h2>
          <p className="bio">
            I-HEART: A Unified Machine Learning Application for Diabetes and
            Cardiovascular Disease Risk Assessment
          </p>
          <div className="actions">
            <Out className="pill" url={researchPdf}>
              View Research Paper
            </Out>
          </div>
        </div>
      </section>
      <Skills />
      <div className="paper">
        <Bookshelf />
      </div>
      <section className="wrap" id="play">
        <h2>
          <SectionTitle section="play" />
        </h2>
        <Deferred>
          <Play />
        </Deferred>
      </section>
      <section id="tree">
        <Deferred>
          <Tree />
        </Deferred>
      </section>
      <section id="contact">
        <ContactTree />
        <div className="wrap">
          <h2>Let's work together.</h2>
          <a className="email" href={"mailto:" + person.email}>
            {person.email}
          </a>
          <div className="actions">
            <Out url={person.github}>GitHub</Out>
            <Out url={person.linkedin}>LinkedIn</Out>
            <Out url={person.instagram}>Instagram</Out>
            <Out url={person.discord}>Discord</Out>
            <Resume />
          </div>
        </div>
      </section>
    </main>
  );
}
class Optional extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p>This experience could not load. Refresh to try again.</p>
    ) : (
      this.props.children
    );
  }
}
function Deferred({ children }: { children: ReactNode }) {
  const [ready, set] = useState(
      () =>
        !!resumePosition &&
        ["play", "tree", "contact"].includes(resumePosition.id),
    ),
    ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          set(true);
          io.disconnect();
        }
      },
      { rootMargin: "700px" },
    );
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="defer">
      {ready && (
        <Optional>
          <Suspense fallback="Loading…">{children}</Suspense>
        </Optional>
      )}
    </div>
  );
}
const Admin = lazy(() => import("./Admin"));
function AdminEntry() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function show() {
      if (!document.querySelector("dialog[open]")) setOpen(true);
    }
    function key(e: KeyboardEvent) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", key);
    window.addEventListener("tree-admin", show);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("tree-admin", show);
    };
  }, []);
  return open ? (
    <Suspense>
      <Admin close={() => setOpen(false)} />
    </Suspense>
  ) : null;
}
function App() {
  useLayoutEffect(() => {
    if (resumePosition) restoreSection(resumePosition);
  }, []);
  useEffect(() => {
    const io = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("reveal");
          io.unobserve(e.target);
        }
      }),
    );
    document
      .querySelectorAll("section h2,.workList li")
      .forEach((el) => io.observe(el));
    document
      .querySelectorAll<HTMLElement>("section[id],#experience")
      .forEach((el) => (el.tabIndex = -1));
    const motion = new IntersectionObserver((entries) => {
      for (const entry of entries)
        entry.target.classList.toggle("inView", entry.isIntersecting);
    });
    document
      .querySelectorAll("#skills, #tree")
      .forEach((el) => motion.observe(el));
    const destination = document.getElementById(location.hash.slice(1));
    if (!resumePosition && destination) alignSection(destination);
    return () => {
      io.disconnect();
      motion.disconnect();
    };
  }, []);
  return (
    <>
      <a href="#about" className="skip">
        Skip to content
      </a>
      <Hero />
      <Portfolio />
      <AdminEntry />
      <footer className="wrap">
        <span className="farewell">bbye-until next time</span>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
