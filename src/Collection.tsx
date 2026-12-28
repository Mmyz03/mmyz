import { completedGames } from "./games";
import { navigateSection } from "./sections";

export default function Collection() {
  return (
    <div className="wrap journeyBody">
      <div className="collectionHeading">
        <h3>Completed Games</h3>
        {completedGames.length > 0 && (
          <span>{completedGames.length} completed</span>
        )}
      </div>
      {completedGames.length ? (
        <ul className="covers">
          {completedGames.map(({ title, cover }) => (
            <li key={title}>
              <img
                src={cover}
                alt=""
                loading="lazy"
                decoding="async"
                width={400}
                height={600}
              />
              <h4>{title}</h4>
              <span>✓ Completed</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="collectionNote">
          I haven’t shared my completed games yet.
        </p>
      )}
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
