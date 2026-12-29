import { lazy, Suspense } from "react";
import { playing, completedGames, favourites, mainGames } from "./games";
import { navigateSection } from "./sections";
import { Shelf, Detail, useJourneyState } from "./Library";
import "./library.css";
const Regions = lazy(() => import("./Regions"));
export default function Collection() {
  const state = useJourneyState();
  const game = mainGames.find((g) => g.title === state?.game);
  return (
    <div className="wrap journeyBody">
      <Shelf number={1} title="Current Rotation" entries={playing} />
      <Shelf number={2} title="Past Adventures" entries={completedGames} />
      <Shelf number={3} title="Where It All Began" entries={favourites} />
      {state?.regions ? (
        <Suspense fallback={<p role="status">Opening Pokémon…</p>}>
          <Regions />
        </Suspense>
      ) : game ? (
        <Detail game={game} />
      ) : null}
      <details className="credits">
        <summary>Artwork credits</summary>
        <p>
          Beyond Code &amp; Reality was created under Riot Games’ “Legal Jibber
          Jabber” policy using assets owned by Riot Games. Riot Games does not
          endorse or sponsor this project.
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
          Recommend a Game ↗
        </a>
      </div>
    </div>
  );
}
