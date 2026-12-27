import { SectionTitle } from "./sections";
import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { projects, type ProjectName } from "./data";
import "./selected.css";

const loadDetails = () => import("./Showcase");
const Showcase = lazy(loadDetails);
const motion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SelectedWork() {
  const [current, setCurrent] = useState<ProjectName>();
  const dialog = useRef<HTMLDialogElement>(null);
  const source = useRef<HTMLButtonElement | null>(null);
  const position = useRef(0);
  const closing = useRef(false);

  // Keep one same-document history entry per visit. A refresh starts a new session.
  const session = performance.timeOrigin;
  useLayoutEffect(() => {
    const panel = dialog.current!;
    function restore() {
      panel.close();
      source.current?.focus({ preventScroll: true });
      window.scrollTo({ top: position.current, behavior: "instant" });
      closing.current = false;
      setCurrent(undefined);
    }
    function navigate(event: PopStateEvent) {
      const name =
        event.state?.workSession === session ? event.state.project : undefined;
      if (projects.includes(name)) {
        panel.getAnimations().forEach((animation) => animation.cancel());
        closing.current = false;
        if (!panel.open && !document.querySelector("dialog[open]")) {
          source.current = document.getElementById(
            name.replaceAll(" ", "-"),
          ) as HTMLButtonElement;
          position.current = window.scrollY;
          setCurrent(name);
        }
      } else if (panel.open && !closing.current) {
        closing.current = true;
        if (!motion()) return restore();
        const from = getComputedStyle(panel).transform;
        panel.getAnimations().forEach((animation) => animation.cancel());
        const exit = panel.animate(
          [{ transform: from }, { transform: "translateY(100%)" }],
          {
            duration: 440,
            easing: "cubic-bezier(.6,.02,.35,1)",
            fill: "forwards",
          },
        );
        exit.onfinish = () => {
          exit.cancel();
          restore();
        };
      }
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, [session]);

  useLayoutEffect(() => {
    if (!current) return;
    const panel = dialog.current!;
    panel.showModal();
    panel.scrollTop = 0;
    if (motion())
      panel.animate(
        [{ transform: "translateY(100%)" }, { opacity: 1, transform: "none" }],
        { duration: 550, easing: "cubic-bezier(.18,.76,.24,1)" },
      );
  }, [current]);

  function open(name: ProjectName, button: HTMLButtonElement) {
    if (current || document.querySelector("dialog[open]")) return;
    source.current = button;
    position.current = window.scrollY;
    window.history.pushState({ workSession: session, project: name }, "");
    setCurrent(name);
  }
  function back() {
    if (!closing.current && window.history.state?.workSession === session) {
      window.history.back();
    }
  }
  return (
    <div className="paper">
      <section className="wrap" id="projects" aria-labelledby="workHeading">
        <h2 id="workHeading">
          <SectionTitle section="projects" />
        </h2>
        <ol className="workList">
          {projects.map((name) => (
            <li key={name}>
              <button
                type="button"
                id={name.replaceAll(" ", "-")}
                aria-haspopup="dialog"
                onFocus={() => void loadDetails()}
                onPointerEnter={() => void loadDetails()}
                onClick={(e) => open(name, e.currentTarget)}
              >
                <span>{name}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 32 32"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M5 27 26 6M6 6h20v20" />
                </svg>
              </button>
            </li>
          ))}
        </ol>
      </section>
      <dialog
        className="showcase"
        aria-labelledby="caseTitle"
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          back();
        }}
      >
        {current && (
          <>
            <div className="caseBar">
              <div className="wrap">
                <small>
                  Selected Work　/　0{projects.indexOf(current) + 1}
                </small>
                <button
                  type="button"
                  onClick={back}
                  aria-label="Close and return to Selected Work"
                >
                  Close <span aria-hidden="true">×</span>
                </button>
              </div>
            </div>
            <div className="wrap caseBody">
              <h2 id="caseTitle">{current}</h2>
              <Suspense fallback={null}>
                <Showcase name={current} />
              </Suspense>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
