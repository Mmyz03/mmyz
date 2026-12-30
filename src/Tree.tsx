import { useEffect, useRef, useState, useMemo, type ReactNode } from "react";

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
import { request, Modal, Pager, date, type Page, type Note } from "./whisper";
function Letters() {
  const [data, setData] = useState<Page>();
  const [open, show] = useState<Note>();
  const [failed, fail] = useState<false | "lan" | "retry">(false);
  const [busy, wait] = useState(false);
  const page = useRef(1),
    version = useRef(0);
  async function load(n = page.current, id?: string) {
    const current = ++version.current;
    wait(true);
    try {
      const next = await request<Page>({ action: "public", page: n });
      if (current !== version.current) return;
      page.current = next.page;
      setData(next);
      show((old) => next.messages.find((note) => note.id === (id ?? old?.id)));
      fail(false);
    } catch (status) {
      if (current === version.current) {
        fail(status === 403 && !window.isSecureContext ? "lan" : "retry");
        show(undefined);
        setData(undefined);
      }
    } finally {
      if (current === version.current) wait(false);
    }
  }
  useEffect(() => {
    function refresh() {
      void load();
    }
    refresh();
    window.addEventListener("tree-refresh", refresh);
    return () => window.removeEventListener("tree-refresh", refresh);
  }, []);
  return (
    <div className="letters">
      {data?.messages.map((note) => (
        <button
          className="letter"
          key={note.id}
          aria-label={"Read note from " + note.name}
          onClick={() => load(data.page, note.id)}
        >
          <span className="envelope" />
          {note.name}
        </button>
      ))}
      {failed === "lan" && (
        <span>Live notes require the HTTPS site or localhost.</span>
      )}
      {failed === "retry" && (
        <span>
          Notes unavailable.{" "}
          <button onClick={() => load()} disabled={busy}>
            Retry
          </button>
        </span>
      )}
      {data && <Pager data={data} busy={busy} load={load} />}
      {open && (
        <Modal title="A whisper" close={() => show(undefined)}>
          <h3 dir="auto">{open.name}</h3>
          <small>{date(open)}</small>
          <p dir="auto">{open.message}</p>
        </Modal>
      )}
    </div>
  );
}
export default function Tree() {
  const branches = useMemo(canopy, []);
  const taps = useRef<number[]>([]);
  const [message, set] = useState(""),
    [status, report] = useState(""),
    [busy, wait] = useState(false),
    [sent, send] = useState(false);
  return (
    <div className="grove wrap">
      <h2
        onClick={() => {
          const now = Date.now();
          taps.current = [...taps.current.filter((t) => now - t < 2500), now];
          if (taps.current.length >= 5) {
            taps.current = [];
            window.dispatchEvent(new Event("tree-admin"));
          }
        }}
      >
        The Whisper Tree
      </h2>
      <p>
        Leave a thought, a wish, a suggestion, or simply a hello.
        <br />
        Some words don’t need a name.
      </p>
      <div className="boughs">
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
        </svg>
        {sent && <span aria-hidden="true" className="fly envelope" />}
      </div>
      <Letters />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          if (!window.isSecureContext)
            return report("Use the HTTPS site or localhost to send a whisper.");
          if (!message.trim()) return report("Write a message before sending.");
          const form = e.currentTarget,
            fields = new FormData(form);
          send(false);
          wait(true);
          report("Sending…");
          try {
            const result = await request<{ saved: boolean }>({
              action: "submit",
              name: fields.get("name"),
              message,
              website: fields.get("website"),
            });
            if (result.saved !== true) throw Error();
            form.reset();
            set("");
            send(true);
            report("Your whisper is saved and awaiting approval.");
          } catch (code) {
            report(
              code === 429
                ? "Please wait before sending another note."
                : code === 400
                  ? "Please check the name and message."
                  : code === 503 || code === 507
                    ? "Submissions are unavailable right now."
                    : "Couldn’t send this note. Please try again later.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        <input name="website" hidden tabIndex={-1} autoComplete="off" />
        <p id="notice">
          Your message and name may appear publicly after approval. Leave your
          name blank to appear as Anonymous.
        </p>
        <input
          className="sender"
          aria-label="Name (optional)"
          placeholder="Name (optional)"
          name="name"
          maxLength={48}
          disabled={busy}
        />
        <textarea
          aria-label="Message"
          aria-required="true"
          aria-describedby="notice"
          disabled={busy}
          placeholder="Write a note…"
          maxLength={500}
          value={message}
          onChange={(e) => {
            set(e.target.value);
            report("");
          }}
        />
        <div className="tools">
          <span>{message.length} / 500</span>
          <button disabled={busy} className="pill magnet">
            {busy ? "Sending…" : "Send Whisper"}
          </button>
        </div>
        <div role="status">{status}</div>
      </form>
      <p className="privacy">
        Please keep personal details out of your note. Hosting and security
        services may process standard connection information.
      </p>
    </div>
  );
}
