import { useLayoutEffect, useRef, useState } from "react";
import { volumes } from "./data";
import "./books.css";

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
  const pages = single
    ? entries
    : entries.length === 2
      ? [title, entries[0], entries[1][0], entries[1]]
      : [title, ...entries];
  useLayoutEffect(() => {
    const book = stage.current!;
    // A horizontal page turn must not also trigger browser history navigation.
    function guardSwipe(event: TouchEvent) {
      const from = touch.current;
      if (!from || event.touches.length !== 1 || !event.cancelable) return;
      const to = event.touches[0];
      if (
        Math.abs(from.clientX - to.clientX) >
        Math.abs(from.clientY - to.clientY) * 1.5
      )
        event.preventDefault();
    }
    book.addEventListener("touchmove", guardSwipe, { passive: false });
    const small = matchMedia("(max-width:720px)");
    function resize() {
      setSingle(small.matches);
      setPrevious(null);
      setPage(0);
    }
    resize();
    const motion = matchMedia("(prefers-reduced-motion:reduce)");
    const finishTurn = () => setPrevious(null);
    small.addEventListener("change", resize);
    motion.addEventListener("change", finishTurn);
    return () => {
      book.removeEventListener("touchmove", guardSwipe);
      small.removeEventListener("change", resize);
      motion.removeEventListener("change", finishTurn);
    };
  }, []);
  async function move(closing = false) {
    const dialog = reader.current!,
      book = stage.current!,
      lid = cover.current!,
      button = trigger.current!;
    if (dialog.classList.contains("moving")) return;
    if (closing) setPrevious(null);
    const spine = button.querySelector(".spine")!;
    const source = spine.getBoundingClientRect();
    if (!closing) {
      dialog.showModal();
      button.style.opacity = "0";
    }
    dialog.classList.add("moving");
    if (!reduced()) {
      // Both the spine and cover pivot around the same vertical hinge.
      const face = lid.getBoundingClientRect();
      const scale = source.height / face.height;
      const side = book.querySelector<HTMLElement>(".flyingSpine")!;
      side.style.width = source.width / scale + "px";
      side.style.fontSize =
        parseFloat(getComputedStyle(spine).fontSize) / scale + "px";
      const x = source.right - face.left,
        y = source.top - face.top;
      const pose = (dx: number, dy: number, s: number) =>
        `translate(${dx}px,${dy}px) scale(${s})`;
      const options: KeyframeAnimationOptions = {
        duration: 1380,
        direction: closing ? "reverse" : "normal",
        easing: "cubic-bezier(.38,.02,.26,1)",
      };
      const spread = book.querySelector(".spread")!;
      const animations = [
        book.animate(
          [
            { transform: pose(x, y, scale) },
            { transform: pose(x, y - 14, scale * 1.04), offset: 0.16 },
            {
              transform: pose(
                single ? 0 : -face.width * 0.21,
                y * 0.2,
                scale * 0.3 + 0.7,
              ),
              offset: 0.53,
            },
            { transform: "none", offset: 0.9 },
            { transform: "none" },
          ],
          options,
        ),
        side.animate(
          [
            { transform: "rotateY(0deg)", opacity: 1 },
            { transform: "rotateY(0deg)", opacity: 1, offset: 0.16 },
            { transform: "rotateY(-90deg)", opacity: 1, offset: 0.53 },
            { transform: "rotateY(-90deg)", opacity: 0, offset: 0.56 },
            { opacity: 0, transform: "rotateY(-90deg)" },
          ],
          options,
        ),
        lid.animate(
          [
            { transform: "rotateY(90deg)" },
            { transform: "rotateY(90deg)", offset: 0.16 },
            { transform: "rotateY(0deg)", offset: 0.53 },
            { transform: "rotateY(0deg)", offset: 0.59 },
            { transform: "rotateY(-90deg)", offset: 0.795 },
            { transform: "rotateY(-180deg)" },
          ],
          options,
        ),
        spread.animate(
          [
            { opacity: 0 },
            { opacity: 0, offset: 0.52 },
            { opacity: 1, offset: 0.59 },
            { opacity: 1 },
          ],
          options,
        ),
        dialog.animate(
          [
            { backgroundColor: "transparent" },
            { backgroundColor: "rgba(12,10,9,.8)", offset: 0.65 },
            { backgroundColor: "rgba(12,10,9,.8)" },
          ],
          options,
        ),
      ];
      if (!single)
        animations.push(
          spread
            .querySelector(".leaf")!
            .animate(
              [
                { transform: "rotateY(90deg)" },
                { transform: "rotateY(90deg)", offset: 0.795 },
                { transform: "rotateY(0deg)" },
              ],
              options,
            ),
        );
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
    if (previous !== null || reader.current!.classList.contains("moving"))
      return;
    if (page === 0 && dir < 0) return void move(true);
    const next = page + step * dir;
    if (next >= pages.length) return;
    if (!reduced()) setPrevious(page);
    setPage(next);
  }
  function renderPages(start: number) {
    return pages.slice(start, start + step).map((item, i) => (
      <div className="leaf" key={i}>
        {typeof item === "string" ? (
          <div className="frontispiece">{item}</div>
        ) : (
          <>
            {single && start === 0 ? (
              <div className="mobileTitle">{title}</div>
            ) : (
              <small>{title}</small>
            )}
            <div className="entry">
              {(single || entries.length !== 2 || start === 0) && (
                <em>{item[0]}</em>
              )}
              <h3>{item[1]}</h3>
              {item[2] && <p>{item[2]}</p>}
            </div>
          </>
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
        <span className="spine">{title}</span>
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
          if (e.repeat) return;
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
          onTouchStart={(e) =>
            (touch.current = e.touches.length === 1 ? e.touches[0] : null)
          }
          onTouchCancel={() => (touch.current = null)}
          onTouchEnd={(e) => {
            const from = touch.current,
              to = e.changedTouches[0];
            touch.current = null;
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
            <div
              className={
                "sheets current" +
                (page > 0 ? " canBack" : "") +
                (page + step < pages.length ? " canNext" : "")
              }
              key={page}
              onClick={(e) => {
                if (window.getSelection()?.toString()) return;
                const box = e.currentTarget.getBoundingClientRect();
                turn(e.clientX < box.left + box.width / 2 ? -1 : 1);
              }}
            >
              {renderPages(page)}
            </div>
            {previous !== null && (
              <div
                key={previous}
                aria-hidden="true"
                className={
                  "sheets turning " + (previous < page ? "forward" : "backward")
                }
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) setPrevious(null);
                }}
              >
                {renderPages(previous)}
              </div>
            )}
          </div>
          <span className="spine flyingSpine" aria-hidden="true">
            {title}
          </span>
          <div className="lid" aria-hidden="true" ref={cover}>
            {title}
          </div>
        </div>
        <div className="pagination">
          <button
            aria-label={page ? "Previous page" : "Return to shelf"}
            onClick={() => turn(-1)}
          >
            ←
          </button>
          <span aria-live="polite">{page / step + 1}</span>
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
