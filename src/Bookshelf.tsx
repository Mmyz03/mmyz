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
  const rows = entries.map((item) => [item]);
  const pages = single
    ? rows
    : [null, ...(entries.length === 2 ? [entries] : rows)];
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
    return pages.slice(start, start + step).map((items, i) => (
      <div className="leaf" key={i}>
        {items ? (
          <>
            {single && start === 0 ? (
              <div className="mobileTitle">{title}</div>
            ) : (
              <small>{title}</small>
            )}
            {items.map((item) => (
              <div className="entry" key={item[1]}>
                <em>{item[0]}</em>
                <h3>{item[1]}</h3>
                {item[2] && <p>{item[2]}</p>}
              </div>
            ))}
          </>
        ) : (
          <div className="frontispiece">{title}</div>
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
          <span className="spine flyingSpine" aria-hidden="true">
            {title}
          </span>
          <div className="lid" aria-hidden="true" ref={cover}>
            {title}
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
