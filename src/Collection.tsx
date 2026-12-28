import { lazy, Suspense } from "react";
import { playing, completedGames } from "./games";
import { navigateSection } from "./sections";
import { Shelf, Detail, useJourneyState } from "./Library";
import "./library.css";
const Regions = lazy(() => import("./Regions"));
export default function Collection() {
  const state = useJourneyState();
  const game = [...playing, ...completedGames].find(
    (g) => g.title === state?.game,
  );
  return (
    <div className="wrap journeyBody">
      <Shelf number={1} title="Currently Playing" entries={playing} />
      <Shelf number={2} title="Completed Games" entries={completedGames} />
      {state?.regions ? (
        <Suspense fallback={<p role="status">Opening Pokémon…</p>}>
          <Regions />
        </Suspense>
      ) : game && "year" in game ? (
        <Detail game={game} />
      ) : null}
      <details className="credits">
        <summary>Artwork credits</summary>
        <p>
          My Gaming Journey was created under Riot Games’ “Legal Jibber Jabber”
          policy using assets owned by Riot Games. Riot Games does not endorse
          or sponsor this project.
        </p>
        <p>
          Clash of Clans — This material is unofficial and is not endorsed by
          Supercell. For more information see Supercell’s Fan Content Policy at
          www.supercell.com/fan-content-policy.
        </p>
        <p>
          Rockstar Games covers © Take-Two Interactive. This personal archive is
          unofficial.
        </p>
      </details>
      <div className="invitation">
        <div>
          <h3>What should I play next?</h3>
          <p>Have a game you love? Recommend it beneath the Whisper Tree.</p>
        </div>
        <a
          className="pill"
          href="#tree"
          onClick={(e) => void navigateSection(e, "tree")}
        >
          Recommend a Game ↗
        </a>
      </div>
    </div>
  );
}
