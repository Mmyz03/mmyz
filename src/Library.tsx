import {
  memo,
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  special,
  pokemonSubtitle,
  summary,
  type Game,
  type Profile,
} from "./games";

type State = { journey: number; regions?: boolean; game?: string };
const read = (): State | null => history.state;
// Keep the current modal mounted and its parent locked until both the
// panel and backdrop finish leaving, including on browser Back.
export function useJourneyState() {
  const [visible, setVisible] = useState(read);
  useLayoutEffect(() => {
    let revision = 0;
    async function update() {
      const next = read();
      const ticket = ++revision;
      const layers =
        document.querySelectorAll<HTMLDialogElement>(".gameLayer[open]");
      const pending: Promise<Animation>[] = [];
      for (const layer of layers) {
        const leaving = layer.classList.contains("detail")
          ? !next?.game
          : !next?.regions;
        layer.classList.toggle("leaving", leaving);
        if (leaving) {
          for (const animation of layer.getAnimations({ subtree: true })) {
            if (
              animation instanceof CSSTransition &&
              animation.transitionProperty === "opacity"
            )
              pending.push(animation.finished);
          }
        }
      }
      if (pending.length) await Promise.allSettled(pending);
      if (revision === ticket) setVisible(next);
    }
    window.addEventListener("popstate", update);
    window.addEventListener("journeychange", update);
    return () => {
      revision++;
      window.removeEventListener("popstate", update);
      window.removeEventListener("journeychange", update);
    };
  }, []);
  return visible;
}
function select(entry: Game | typeof special, button: HTMLButtonElement) {
  positions.delete("collection" in entry ? "regions" : entry.title);
  button.focus({ preventScroll: true });
  history.pushState(
    {
      ...read(),
      ...("collection" in entry ? { regions: true } : { game: entry.title }),
    },
    "",
  );
  window.dispatchEvent(new Event("journeychange"));
}
function Cover({ entry }: { entry: Game | typeof special }) {
  return entry.art ? (
    <span className="gameArt">
      <img src={entry.art.file} alt="" loading="lazy" decoding="async" />
    </span>
  ) : null;
}
function Status({ entry }: { entry: Game | typeof special }) {
  if ("collection" in entry)
    return (
      <small>
        {pokemonSubtitle}
        <br />
        {summary}
      </small>
    );
  if ("region" in entry)
    return (
      <small>
        {entry.platform} · {entry.year}
      </small>
    );
  return (
    <small>
      {entry.status === "Currently Playing" ? "● " : "✓ "}
      {entry.status}
    </small>
  );
}
export const Shelf = memo(function Shelf({
  title,
  entries,
  accent,
}: {
  title: string;
  entries: (Game | typeof special)[];
  accent?: string;
}) {
  return (
    <div className="shelf">
      <div className="collectionHeading">
        <h3 style={{ color: accent }}>{title}</h3>
        <span>
          {entries.length}{" "}
          {accent ? "titles" : entries.length === 1 ? "collection" : "games"}
        </span>
      </div>
      <ul className="covers">
        {entries.map((entry, i) => (
          <li key={entry.title}>
            <button
              className={
                "collection" in entry ? "gameChoice favourite" : "gameChoice"
              }
              aria-haspopup="dialog"
              onClick={(e) => select(entry, e.currentTarget)}
            >
              <Cover entry={entry} />
              {!entry.art && (
                <span className="folio" style={{ color: accent }}>
                  {String(i + 1).padStart(2, "0")}{" "}
                </span>
              )}
              <span className="gameInfo">
                <span className="gameTitle">{entry.title}</span>
                {!entry.art && "genre" in entry && (
                  <span className="gameMeta">
                    {entry.year} · {entry.genre}
                  </span>
                )}
                {!("genre" in entry) && <Status entry={entry} />}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
});
const positions = new Map<string, number>();
export function Layer({
  name,
  label,
  children,
}: {
  name: "regions" | "detail";
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!,
      parent = d.parentElement!.closest("dialog")!;
    const previous = document.activeElement,
      top = parent.scrollTop;
    const key = read()?.game ?? name;
    d.showModal();
    d.scrollTop = positions.get(key) ?? 0;
    return () => {
      positions.set(key, d.scrollTop);
      d.close();
      if (previous instanceof HTMLElement)
        previous.focus({ preventScroll: true });
      parent.scrollTop = top;
    };
  }, []);
  function back() {
    if (!ref.current?.classList.contains("leaving")) history.back();
  }
  return (
    <dialog
      ref={ref}
      className={"gameLayer " + name}
      aria-labelledby={label}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        back();
      }}
    >
      <div className="caseBar">
        <div className="wrap">
          <small>
            {name === "regions" ? "Beyond Code & Reality" : "Game details"}
          </small>
          <button onClick={back}>
            {name === "regions" ? "Back" : "Close ×"}
          </button>
        </div>
      </div>
      {children}
    </dialog>
  );
}
function GamingProfile({ profile }: { profile: Profile }) {
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 3000);
    return () => window.clearTimeout(timer);
  }, [feedback]);
  const identifier = useRef<HTMLSpanElement>(null);
  async function copy() {
    try {
      if (window.isSecureContext && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.id);
      } else {
        // Keep selection inside the active modal. Outside elements are inert.
        const selection = window.getSelection();
        if (!selection) throw new Error();
        const range = document.createRange();
        range.selectNodeContents(identifier.current!);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
          if (!document.execCommand("copy")) throw new Error();
        } finally {
          selection.removeAllRanges();
        }
      }
      setFeedback("Copied!");
    } catch {
      setFeedback("Select the ID to copy it manually.");
    }
  }
  return (
    <div className="gamingProfile">
      <h3>My Gaming Profile</h3>
      <dl>
        <dt>Name</dt>
        <dd>{profile.name}</dd>
        <dt>{profile.label}</dt>
        <dd>
          <span ref={identifier}>{profile.id}</span>
          <button
            type="button"
            onClick={copy}
            aria-label={"Copy " + profile.label}
            title={"Copy " + profile.label}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <rect x="8" y="8" width="13" height="13" rx="2" />
              <path d="M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1" />
            </svg>
          </button>
        </dd>
        {profile.server && (
          <>
            <dt>Server</dt>
            <dd>{profile.server}</dd>
          </>
        )}
      </dl>
      <small role="status">{feedback}</small>
      {profile.achievement && (
        <div className="rank">
          <span>{profile.achievement.title}</span>{" "}
          {profile.achievement.description}
        </div>
      )}
    </div>
  );
}
export function Detail({ game }: { game: Game }) {
  return (
    <Layer name="detail" label="gameName">
      <div className="detailBody">
        <Cover entry={game} />
        <div>
          <small>
            {"region" in game
              ? game.region + " · Generation " + game.generation
              : game.genre}
          </small>
          <h2 id="gameName">{game.title}</h2>
          {"region" in game ? (
            <Status entry={game} />
          ) : (
            <small>
              {game.year} · <Status entry={game} />
            </small>
          )}
          <p>{game.description}</p>
          {"profile" in game && game.profile && (
            <GamingProfile profile={game.profile} />
          )}
          {"remark" in game && game.remark && (
            <p className="gameRemark">{game.remark}</p>
          )}
          {game.art?.credit && <small>Artwork © {game.art.credit}</small>}
        </div>
      </div>
    </Layer>
  );
}
