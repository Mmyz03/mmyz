import { useLayoutEffect, useRef, useState } from "react";
import { volumes } from "./data";
import "./books.css";

const insignia = [
  "M12 26h40v26H12z M24 26v-7h16v7 M12 31q20 12 40 0 M29 35h6v6h-6z",
  "M32 5l5 22 22 5-22 5-5 22-5-22-22-5 22-5z M32 5v54M5 32h54 M16 16l7 7m18 18 7 7m0-32-7 7M23 41l-7 7",
  "M5 27l27-13 27 13-27 13z M16 33v12q16 10 32 0V33 M55 29v15l-2 5h4l-2-5",
  "M32 10l5 4 7 1 1 6 4 6-4 6-1 6-7 1-5 4-5-4-7-1-1-6-4-6 4-6 1-6 7-1z M24 40l-5 16 9-5 4 6 5-16 6 15-2-17 M25 27l5 5 9-10",
];
function Seal({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 84 84"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <circle cx="42" cy="42" r="40" strokeDasharray="1 3" />
      <circle cx="42" cy="42" r="36" />
      <path
        d={insignia[index]}
        transform="translate(10 10)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Cover({ index }: { index: number }) {
  return (
    <span className="binding">
      <span className="gilt">
        <Seal index={index} />
        <span>{volumes[index][0]}</span>
        <i aria-hidden="true">✦</i>
      </span>
    </span>
  );
}
const reduced = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
function Volume({ index }: { index: number }) {
  const [title, ...entries] = volumes[index];
  const trigger = useRef<HTMLButtonElement>(null);
  const reader = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const touch = useRef<React.Touch | null>(null);
  const [previous, setPrevious] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [single, setSingle] = useState(false);
  const step = single ? 1 : 2;
  const pages = !single && entries.length % 2 ? [null, ...entries] : entries;
  useLayoutEffect(() => {
    const small = matchMedia("(max-width:720px)");
    function resize() {
      setSingle(small.matches);
      setPrevious(null);
      setPage(0);
    }
    resize();
    small.addEventListener("change", resize);
    return () => small.removeEventListener("change", resize);
  }, []);
  async function move(closing = false) {
    const dialog = reader.current!,
      book = stage.current!,
      lid = cover.current!,
      button = trigger.current!;
    if (dialog.classList.contains("moving")) return;
    if (!closing) {
      dialog.showModal();
      button.style.opacity = "0";
    }
    dialog.classList.add("moving");
    if (!reduced()) {
      const a = button.getBoundingClientRect(),
        b = lid.getBoundingClientRect();
      const start =
        "translate(" +
        (a.x - b.x) +
        "px," +
        (a.y - b.y) +
        "px) scale(" +
        a.width / b.width +
        "," +
        a.height / b.height +
        ")";
      const options: KeyframeAnimationOptions = {
        duration: 850,
        easing: "cubic-bezier(.32,.02,.24,1)",
        direction: closing ? "reverse" : "normal",
      };
      const animations = [
        book.animate(
          [
            { transform: start },
            { transform: "none", offset: 0.73 },
            { transform: "none" },
          ],
          options,
        ),
        lid.animate(
          [
            { transform: "rotateY(0deg)", opacity: 1, offset: 0 },
            { transform: "rotateY(0deg)", opacity: 1, offset: 0.45 },
            { transform: "rotateY(-168deg)", opacity: 1, offset: 0.92 },
            { transform: "rotateY(-180deg)", opacity: 0 },
          ],
          options,
        ),
        book
          .querySelector(".spread")!
          .animate(
            [
              { opacity: 0 },
              { opacity: 0, offset: 0.4 },
              { opacity: 1, offset: 0.64 },
              { opacity: 1 },
            ],
            options,
          ),
        dialog.animate(
          [
            { backgroundColor: "transparent" },
            { backgroundColor: "rgba(12,10,9,.8)" },
          ],
          options,
        ),
      ];
      await Promise.allSettled(animations.map((a) => a.finished));
    }
    dialog.classList.remove("moving");
    if (closing) {
      dialog.close();
      setPrevious(null);
      button.style.opacity = "";
      button.focus({ preventScroll: true });
      setPage(0);
    }
  }
  function turn(dir: number) {
    const next = page + step * dir;
    if (
      next < 0 ||
      next >= pages.length ||
      reader.current!.classList.contains("moving")
    )
      return;
    if (previous !== null) return;
    if (!reduced()) setPrevious(page);
    setPage(next);
  }
  function renderPages(start: number) {
    return pages.slice(start, start + step).map((item, i) => (
      <div className="leaf" key={i}>
        {item ? (
          <>
            <small>{title}</small>
            <div className="entry">
              <em>{item[0]}</em>
              <h3>{item[1]}</h3>
              {item[2] && <p>{item[2]}</p>}
            </div>
            <span>{start + i + 1}</span>
          </>
        ) : (
          <div className="frontispiece">
            <Seal index={index} />
            {title}
          </div>
        )}
      </div>
    ));
  }
  return (
    <div className={"tome tome" + index}>
      <button
        className="volume"
        ref={trigger}
        aria-haspopup="dialog"
        onClick={() => move()}
      >
        <Cover index={index} />
      </button>
      <dialog
        ref={reader}
        className="reader"
        aria-label={title}
        onCancel={(e) => {
          e.preventDefault();
          move(true);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) move(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") turn(1);
          if (e.key === "ArrowLeft") turn(-1);
        }}
      >
        <button
          className="shut"
          aria-label="Close book"
          onClick={() => move(true)}
        >
          ×
        </button>
        <div
          className="bookStage"
          ref={stage}
          onTouchStart={(e) => (touch.current = e.touches[0])}
          onTouchEnd={(e) => {
            const from = touch.current,
              to = e.changedTouches[0];
            if (!from) return;
            const dx = from.clientX - to.clientX;
            if (
              Math.abs(dx) >
              Math.max(45, Math.abs(from.clientY - to.clientY) * 1.5)
            )
              turn(dx > 0 ? 1 : -1);
          }}
        >
          <div aria-live="polite" className="spread">
            <div className="sheets" key={page}>
              {renderPages(page)}
            </div>
            {previous !== null && (
              <div
                aria-hidden="true"
                className={
                  "sheets turning " + (previous < page ? "forward" : "backward")
                }
                onAnimationEnd={() => setPrevious(null)}
              >
                {renderPages(previous)}
              </div>
            )}
          </div>
          <div className="lid" aria-hidden="true" ref={cover}>
            <Cover index={index} />
          </div>
        </div>
        <div className="pagination">
          <button
            aria-label="Previous page"
            aria-disabled={!page}
            onClick={() => turn(-1)}
          >
            ←
          </button>
          <span>
            {page + 1}
            {!single && " – " + (page + 2)} / {pages.length}
          </span>
          <button
            aria-label="Next page"
            aria-disabled={page + step >= pages.length}
            onClick={() => turn(1)}
          >
            →
          </button>
        </div>
      </dialog>
    </div>
  );
}
export default function Bookshelf() {
  return (
    <div className="wrap" id="experience">
      <section>
        <h2>Experience</h2>
        <div className="bookcase">
          {volumes.map(([title], i) => (
            <Volume index={i} key={title} />
          ))}
        </div>
      </section>
    </div>
  );
}
