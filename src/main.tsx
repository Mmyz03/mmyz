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
import "@fontsource-variable/inter/index.css";
import "./style.css";
import Field from "./Field";
import { magnetic } from "./magnetic";
import { featured, other, person, skills, history, type Project } from "./data";
const Play = lazy(() => import("./Play"));
const Tree = lazy(() => import("./Tree"));
const links = [
  ["About", "about"],
  ["Projects", "projects"],
  ["Research", "research"],
  ["Skills", "skills"],
  ["Experience", "experience"],
  ["Playground", "play"],
  ["Whisper Tree", "tree"],
  ["Contact", "contact"],
];
function Out({
  url,
  children,
  label,
}: {
  url: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <a href={url} aria-label={label} target="_blank" rel="noopener noreferrer">
      {children} ↗
    </a>
  );
}
function Resume() {
  return (
    <a className="pill magnet" {...magnetic} href={person.resume} download>
      Download Résumé ↓
    </a>
  );
}
function Hero() {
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
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useLayoutEffect(() => {
    if (!show) return;
    const curtain = dialog.current!;
    const photo = portrait.current!;
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    curtain.showModal();
    let active = true;
    let requested = false;
    let skipping = false;
    let lift: Animation | undefined;
    const greetings = Array.from(curtain.querySelectorAll("span"));
    const sequence = greetings.map((word, i) =>
      word.animate(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "translateY(0)", offset: 0.24 },
          { opacity: 1, transform: "translateY(0)", offset: 0.78 },
          i === greetings.length - 1
            ? { opacity: 1 }
            : { opacity: 0, transform: "translateY(-7px)" },
        ],
        { duration: 440, delay: i * 367, fill: "both", easing: "ease-in-out" },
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
  const navigationBar = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = navigationBar.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        bar.classList.toggle("compact", entry.intersectionRatio < 0.98);
      },
      { threshold: 0.98 },
    );
    observer.observe(document.getElementById("top")!);
    return () => observer.disconnect();
  }, []);
  const menu = useRef<HTMLDialogElement>(null);
  function close(hash?: string) {
    const d = menu.current!;
    d.classList.add("closing");
    setTimeout(
      () => {
        d.close();
        d.classList.remove("closing");
        if (hash) {
          location.hash = hash;
          document.getElementById(hash)?.focus({ preventScroll: true });
        }
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 240,
    );
  }
  return (
    <>
      {show && (
        <dialog
          className="intro"
          ref={dialog}
          onCancel={(e) => {
            e.preventDefault();
            skip.current();
          }}
          aria-label="Welcome"
        >
          <div aria-hidden="true">
            {["Hello", "ನಮಸ್ಕಾರ", "السلام عليكم", "नमस्ते", "Welcome"].map((g) => (
              <span key={g}>{g}</span>
            ))}
          </div>
          <button onClick={() => skip.current()}>Skip intro ↗</button>
        </dialog>
      )}
      <nav ref={navigationBar} aria-label="Main">
        <a className="logo" href="#top">
          Hey there! <span className={show ? "" : "wave"}>👋</span>
        </a>
        {[links[0], links[1], links[2], links[7]].map(([l, h]) => (
          <a key={h} href={"#" + h}>
            {l}
          </a>
        ))}
        <button className="menuBtn" onClick={() => menu.current?.showModal()}>
          Menu <i />
        </button>
      </nav>
      <header id="top" tabIndex={-1}>
        <Field ready={field.ready} />
        <div className="portrait">
          <img
            ref={portrait}
            src="/intro.webp"
            srcSet="/intro-small.webp 800w, /intro.webp 1680w"
            sizes="100vw"
            alt="Mohammed Mayiz Mohtesham in a light suit"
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
        <a
          className="scrollCue"
          href="#about"
          aria-label="Scroll down to About Me"
        >
          <span aria-hidden="true">↓</span> Scroll down
        </a>
      </header>
      <dialog
        ref={menu}
        className="menu"
        aria-label="Navigation"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
      >
        <div className="wrap">
          <button onClick={() => close()}>Close ×</button>
          {links.map(([l, h]) => (
            <a
              key={h}
              href={"#" + h}
              onClick={(e) => {
                e.preventDefault();
                close(h);
              }}
            >
              {l} ↘
            </a>
          ))}
        </div>
      </dialog>
    </>
  );
}
function Actions({ p }: { p: Project }) {
  return (
    <div className="actions">
      <Out url={"https://github.com/" + p.repo} label={p.name + " GitHub"}>
        GitHub
      </Out>
      {p.live && (
        <Out url={p.live} label={p.name + " Live Demo"}>
          Live Demo
        </Out>
      )}
    </div>
  );
}
function Artwork({ p }: { p: Project }) {
  if (p.image)
    return (
      <figure>
        <img
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          src={"/" + p.image + ".webp"}
          alt={p.name + " homepage"}
        />
      </figure>
    );
  const voice = p.name === "HisabKitab";
  return (
    <figure className={voice ? "voice" : "facility"}>
      <svg viewBox="0 0 700 450" aria-hidden="true">
        {voice
          ? Array.from({ length: 117 }, (_, i) => {
              const a =
                12 +
                Math.abs(Math.sin(i * 0.19) * Math.cos(i * 0.047)) *
                  155 *
                  Math.sin((i / 117) * Math.PI);
              return (
                <path
                  key={i}
                  d={"M" + (60 + i * 5) + " " + (225 - a) + "v" + a * 2}
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              );
            })
          : Array.from({ length: 26 }, (_, i) => (
              <path
                key={i}
                d="M150 15H550L675 140V310L550 435H150L25 310V140Z"
                fill="none"
                stroke="#f45338"
                strokeWidth={i % 5 ? 1 : 6}
                transform={
                  "translate(350 225) scale(" +
                  Math.pow(0.89, i) +
                  ") translate(-350 -225)"
                }
              />
            ))}
      </svg>
      <figcaption>
        {voice ? "Voice waveform" : "Asterion corridor"} · Illustration
      </figcaption>
    </figure>
  );
}
function Skills() {
  const [idx, select] = useState(0);
  const [category, project, ...nodes] = skills[idx];
  return (
    <section className="wrap" id="skills">
      <h2>Skills &amp; Technologies</h2>
      <div className="network">
        <div>
          {skills.map(([label], i) => (
            <button
              key={label}
              aria-pressed={i === idx}
              onClick={() => select(i)}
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
          key={category}
          aria-live="polite"
        >
          <svg aria-hidden="true" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="36" fill="none" opacity=".6" />
            <circle cx="50" cy="50" r="23" fill="none" opacity=".35" />
            {nodes.map((n, i) => (
              <line
                key={n}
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
            {project} ↗
          </a>
          {nodes.map((n, i) => (
            <span
              key={n}
              style={{
                left:
                  50 + 36 * Math.cos((i * 2 * Math.PI) / nodes.length) + "%",
                top: 50 + 36 * Math.sin((i * 2 * Math.PI) / nodes.length) + "%",
                animationDelay: -i + "s",
              }}
            >
              {n}
            </span>
          ))}
        </div>
      </div>
      <details>
        <summary>View all skills</summary>
        {skills.map(([label, , ...items]) => (
          <p key={label}>
            <b>{label}</b> — {items.join(", ")}
          </p>
        ))}
      </details>
    </section>
  );
}
function Portfolio() {
  return (
    <main>
      <section className="wrap split" id="about">
        <h2>About Me</h2>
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
          <Resume />
        </div>
      </section>
      <div className="paper">
        <section id="projects" className="wrap">
          <h2>Featured Projects</h2>
          {featured.map((p, i) => (
            <article key={p.name} id={p.name.replace(" ", "-")}>
              <Artwork p={p} />
              <div>
                <small>
                  0{i + 1} / {p.category}
                </small>
                <h3>{p.name}</h3>
                <p>{p.description}</p>
                <p className="stack">{p.stack}</p>
                <Actions p={p} />
              </div>
            </article>
          ))}
          <h2>Other Projects</h2>
          {other.map((p) => (
            <div key={p.name} className="row">
              <h3>{p.name}</h3>
              <div>
                {p.description}
                <div className="stack">{p.stack}</div>
              </div>
              <Actions p={p} />
            </div>
          ))}
        </section>
      </div>
      <section className="wrap split" id="research">
        <img
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          src="/paper.webp"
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
        <div>
          <h2>Research Paper</h2>
          <p className="bio">
            I-HEART: A Unified Machine Learning Application for Diabetes and
            Cardiovascular Disease Risk Assessment
          </p>
          <div className="actions">
            <Out url="/Research_Paper.pdf">View Paper</Out>
            <a href="/Research_Paper.pdf" download>
              Download Paper ↓
            </a>
          </div>
        </div>
      </section>
      <Skills />
      <div className="paper">
        <div className="wrap records" id="experience">
          {history.map(([title, ...items]) => (
            <section className="split" key={title}>
              <h2>{title}</h2>
              <div>
                {items.map((item) => (
                  <div key={item[1]}>
                    <small>{item[0]}</small>
                    <h3>{item[1]}</h3>
                    {item.length > 2 && <p>{item[2]}</p>}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <section className="wrap" id="play">
        <h2>Interactive Playground</h2>
        <Deferred>
          <Play />
        </Deferred>
      </section>
      <section id="tree">
        <Deferred>
          <Tree />
        </Deferred>
      </section>
      <section className="wrap" id="contact">
        <h2>Contact</h2>
        <p>Have a project, collaboration or job opportunity in mind?</p>
        <a className="email" href={"mailto:" + person.email}>
          {person.email} ↗
        </a>
        <div className="actions">
          <Out url={person.github}>GitHub</Out>
          <Out url={person.linkedin}>LinkedIn</Out>
          <Resume />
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
  const [ready, set] = useState(false),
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
function Discord() {
  const [state, set] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    if (state !== "copied") return;
    const timeout = setTimeout(() => set("idle"), 3000);
    return () => clearTimeout(timeout);
  }, [state]);
  return (
    <div
      className="discord"
      onBlur={(e) => {
        if (state === "manual" && !e.currentTarget.contains(e.relatedTarget))
          set("idle");
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.currentTarget.querySelector("button")?.focus();
          set("idle");
        }
      }}
    >
      <button
        aria-label={"Copy Discord username " + person.discord}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(person.discord);
            set("copied");
          } catch {
            set("manual");
          }
        }}
      >
        Discord
      </button>
      <div role="status">
        {state === "copied" && "Discord username copied"}
        {state === "manual" && (
          <label>
            Copy username{" "}
            <input
              aria-label="Discord username"
              value={person.discord}
              readOnly
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
            />
          </label>
        )}
      </div>
    </div>
  );
}
function App() {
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
      .querySelectorAll("article,section h2,.row,.records section")
      .forEach((el) => io.observe(el));
    document
      .querySelectorAll<HTMLElement>("section[id],#experience")
      .forEach((el) => (el.tabIndex = -1));
    if (location.hash)
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    return () => {
      io.disconnect();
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
        <b className="logo">bbye-until next time</b>
        <span>
          © {new Date().getFullYear()} {person.name}
        </span>
        <Out url={person.github}>GitHub</Out>
        <Out url={person.linkedin}>LinkedIn</Out>
        <Out url={person.instagram} label="Instagram @__mmyz">
          Instagram
        </Out>
        <Discord />
        <a href="#top">Back to top ↑</a>
      </footer>
    </>
  );
}
// A refresh starts a new entrance, even when an in-page link left a hash.
// Run before mounting so browser restoration cannot move the opening frame.
const navigation = performance.getEntriesByType("navigation")[0] as
  PerformanceNavigationTiming | undefined;
if (navigation?.type === "reload") {
  window.history.scrollRestoration = "manual";
  if (location.hash) {
    window.history.replaceState(
      window.history.state,
      "",
      location.pathname + location.search,
    );
  }
  window.scrollTo({ top: 0, behavior: "instant" });
  window.addEventListener(
    "pageshow",
    () => {
      window.history.scrollRestoration = "auto";
    },
    { once: true },
  );
}
createRoot(document.getElementById("root")!).render(<App />);
