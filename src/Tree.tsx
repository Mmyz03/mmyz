import { useState, useMemo, type ReactNode } from "react";
import { magnetic } from "./magnetic";
function canopy() {
  let seed = 77;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const wood: ReactNode[] = [],
    leaves: ReactNode[] = [],
    notes: ReactNode[] = [];
  function branch(
    x: number,
    y: number,
    len: number,
    angle: number,
    depth: number,
  ) {
    const X = x + len * Math.sin(angle),
      Y = y - len * Math.cos(angle),
      k = wood.length;
    wood.push(
      <path
        key={"w" + k}
        d={`M${x} ${y} Q${x + (X - x) * 0.24 + random() * 12 - 6} ${(Y + y) / 2} ${X} ${Y}`}
        stroke="#463932"
        strokeWidth={0.55 + depth ** 2 * 0.34}
        strokeLinecap="round"
        fill="none"
      />,
    );
    if (depth === 0) {
      for (let j = 0; j < 4; j++) {
        const u = X + random() * 46 - 23,
          v = Y + random() * 42 - 21;
        leaves.push(
          <ellipse
            key={"l" + k + "-" + j}
            cx={u}
            cy={v}
            rx={3 + random() * 6}
            ry={2 + random() * 2}
            transform={`rotate(${random() * 180} ${u} ${v})`}
            fill={["#806941", "#d29949", "#a36631", "#594c34"][j]}
            opacity={0.5 + random() * 0.5}
          />,
        );
      }
      if (k % 37 === 0)
        notes.push(
          <g
            key={k}
            className="note"
            style={{ animationDelay: -random() * 5 + "s" }}
          >
            <path stroke="#574737" d={`M${X} ${Y}v40`} />
            <rect
              x={X - 6}
              y={Y + 40}
              width="12"
              height="19"
              fill="#fff9e3"
              stroke="#a97a45"
            />
          </g>,
        );
      return;
    }
    for (const sign of [-1, 1])
      branch(
        X,
        Y,
        len * (0.68 + random() * 0.16),
        angle * 0.89 + sign * (0.23 + random() * 0.52),
        depth - 1,
      );
  }
  branch(390, 486, 112, 0, 9);
  return [...wood, ...leaves, ...notes];
}
export default function Tree() {
  const branches = useMemo(canopy, []);
  const [message, set] = useState(""),
    [status, report] = useState(""),
    [busy, wait] = useState(false),
    [sent, send] = useState(false);
  return (
    <div className="grove wrap">
      <h2>The Whisper Tree</h2>
      <p>
        Leave a thought, a wish, a suggestion, or simply a hello.
        <br />
        Some words don’t need a name.
      </p>
      <svg viewBox="0 0 780 500" aria-hidden="true">
        <ellipse
          cx="390"
          cy="486"
          rx="155"
          ry="6"
          fill="#72512a"
          opacity=".16"
        />
        <g className="branches">{branches}</g>
        {sent && (
          <rect
            className="fly"
            x="415"
            y="327"
            width="18"
            height="25"
            fill="#fff9e3"
            stroke="#92622d"
          />
        )}
      </svg>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          if (!message.trim()) {
            report("Write a message before sending.");
            return;
          }
          const website = new FormData(e.currentTarget).get("website");
          send(false);
          wait(true);
          report("Sending…");
          try {
            const r = await fetch("/api/whisper", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ message, website }),
              signal: AbortSignal.timeout(15000),
            });
            if (r.ok && (await r.json()).accepted === true) {
              set("");
              send(true);
              report("Your note was accepted for delivery.");
            } else
              report(
                r.status === 429
                  ? "Please wait before sending another note."
                  : r.status === 503
                    ? "Delivery is unavailable until email setup is complete."
                    : "Couldn’t send this note. Please try again later.",
              );
          } catch {
            report("Couldn’t confirm delivery. Please try again later.");
          } finally {
            wait(false);
          }
        }}
      >
        <input name="website" hidden tabIndex={-1} autoComplete="off" />
        <textarea
          aria-label="Anonymous message"
          disabled={busy}
          placeholder="Write an anonymous note…"
          maxLength={500}
          value={message}
          onChange={(e) => {
            set(e.target.value);
            report("");
          }}
        />
        <div className="tools">
          <span>{message.length} / 500</span>
          <button disabled={busy} className="pill magnet" {...magnetic}>
            {busy ? "Sending…" : "Send whisper ↑"}
          </button>
        </div>
        <div role="status">{status}</div>
      </form>
      <p className="privacy">
        Anonymous to me. Hosting and security services may process standard
        connection information. Please leave personal details out of your note.
      </p>
    </div>
  );
}
