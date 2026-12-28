import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import "./journey.css";

const Collection = lazy(() => import("./Collection"));
const title = "My Gaming Journey";
const subtitle = "A collection of worlds I have explored.";
const motion = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Journey() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDialogElement>(null);
  const galleryTop = useRef(0);
  const position = useRef(0);
  const session = performance.timeOrigin;
  useLayoutEffect(() => {
    function navigate(event: PopStateEvent) {
      const dialog = panel.current;
      if (event.state?.journey === session) {
        if (dialog?.open) {
          dialog.getAnimations().forEach((a) => a.cancel());
          return;
        }
        if (document.querySelector("dialog[open]")) return;
        position.current = scrollY;
        setOpen(true);
      } else if (dialog?.open) {
        galleryTop.current = dialog.scrollTop;
        const restore = () => {
          dialog.close();
          trigger.current?.focus({ preventScroll: true });
          window.scrollTo({ top: position.current, behavior: "instant" });
        };
        if (!motion()) return restore();
        const from = getComputedStyle(dialog).transform;
        dialog.getAnimations().forEach((a) => a.cancel());
        const exit = dialog.animate(
          [{ transform: from }, { transform: "translateY(100%)" }],
          {
            duration: 440,
            easing: "cubic-bezier(.6,.02,.35,1)",
            fill: "forwards",
          },
        );
        exit.onfinish = restore;
      }
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, [session]);
  useLayoutEffect(() => {
    if (!open) return;
    const dialog = panel.current!;
    dialog.showModal();
    dialog.scrollTop = galleryTop.current;
    if (motion())
      dialog.animate(
        [{ transform: "translateY(100%)" }, { transform: "none" }],
        { duration: 550, easing: "cubic-bezier(.18,.76,.24,1)" },
      );
  }, [open]);
  function show() {
    if (open || document.querySelector("dialog[open]")) return;
    position.current = scrollY;
    galleryTop.current = 0;
    window.history.pushState({ journey: session }, "");
    setOpen(true);
  }
  function back() {
    if (window.history.state?.journey === session) window.history.back();
  }
  return (
    <>
      <button
        type="button"
        className="journeyCard"
        ref={trigger}
        onClick={show}
        aria-haspopup="dialog"
      >
        <img
          src="/journey.webp"
          width="1860"
          height="846"
          alt=""
          loading="lazy"
          decoding="async"
        />
        <span className="journeyCopy">
          <span>{title}</span>
          {subtitle}
        </span>
        <span className="journeyArrow" aria-hidden="true">
          ↗
        </span>
      </button>
      {open && (
        <dialog
          className="showcase journeyDialog"
          ref={panel}
          aria-labelledby="journeyTitle"
          onClose={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          onCancel={(event) => {
            event.preventDefault();
            back();
          }}
        >
          <div className="caseBar">
            <div className="wrap">
              <small>Interactive Playground</small>
              <button onClick={back}>
                Close <span aria-hidden="true">×</span>
              </button>
            </div>
          </div>
          <div className="journeyBanner">
            <div className="wrap">
              <h2 id="journeyTitle">{title}</h2>
              <p>{subtitle}</p>
            </div>
          </div>
          <Suspense fallback={null}>
            <Collection />
          </Suspense>
        </dialog>
      )}
    </>
  );
}
