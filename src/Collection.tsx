import { lazy, Suspense } from "react";
import { playing, completedGames, favourites, mainGames } from "./games";
import { navigateSection } from "./sections";
import { Shelf, Detail, useJourneyState } from "./Library";
import "./library.css";
const Regions = lazy(() => import("./Regions"));

function revealClosingLine(line: HTMLParagraphElement | null) {
  if (!line) return;
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    line.classList.add("revealed");
    observer.disconnect();
  });
  observer.observe(line);
  return () => observer.disconnect();
}

export default function Collection() {
  const state = useJourneyState();
  const game = mainGames.find((g) => g.title === state?.game);
  return (
    <div className="wrap journeyBody">
      <Shelf title="Current Rotation" entries={playing} />
      <Shelf title="Where It All Began" entries={favourites} />
      <Shelf title="Past Adventures" entries={completedGames} />
      {state?.regions ? (
        <Suspense fallback={<p role="status">Opening Pokémon…</p>}>
          <Regions game={state.game} />
        </Suspense>
      ) : game ? (
        <Detail game={game} />
      ) : null}
      <p className="adventureClosing" ref={revealClosingLine}>
        To be continued…
      </p>
      <div className="invitation">
        <div>
          <h3>Hop on, let's play together.</h3>
          <p>
            Find my gaming IDs in the Current Rotation collection. See you
            in-game!
          </p>
        </div>
        <div>
          <h3>Have a game in mind?</h3>
          <p>
            I'm always up for exploring new worlds. Leave your recommendation
            beneath the Whisper Tree.
          </p>
        </div>
        <a
          className="pill"
          href="#tree"
          onClick={(e) => void navigateSection(e, "tree")}
        >
          Recommend a Game
        </a>
      </div>
    </div>
  );
}
