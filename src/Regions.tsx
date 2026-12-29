import {
  indexByRegion,
  pokemonSubtitle,
  summary,
  type Region,
  type Game,
} from "./games";
import { Shelf, Layer, Detail, useJourneyState } from "./Library";
const details: Record<
  (typeof indexByRegion)[number]["titles"][number],
  Omit<Extract<Game, { region: string }>, "title" | "region">
> = {
  "Pokémon FireRed Version": {
    art: { file: "/games/firered.webp" },
    year: 2004,
    generation: 3,
    platform: "Game Boy Advance",
    description:
      "This remake of Red begins in Pallet Town. Collect Gym Badges across Kanto and sail to the Sevii Islands.",
  },
  "Pokémon LeafGreen Version": {
    art: { file: "/games/leafgreen.webp" },
    year: 2004,
    generation: 3,
    platform: "Game Boy Advance",
    description:
      "Green’s Kanto adventure returns with updated battles and graphics. Trade with FireRed to find species absent from LeafGreen.",
  },
  "Pokémon HeartGold Version": {
    art: { file: "/games/heartgold.webp" },
    year: 2009,
    generation: 4,
    platform: "Nintendo DS",
    description:
      "Gold’s journey through Johto returns with a partner walking behind you. Challenge Gyms and try the events at the Pokéathlon Dome.",
  },
  "Pokémon SoulSilver Version": {
    art: { file: "/games/soulsilver.webp" },
    year: 2009,
    generation: 4,
    platform: "Nintendo DS",
    description:
      "This remake of Silver takes you from New Bark Town through Johto and onward to Kanto. Explore the Whirl Islands in search of Lugia.",
  },
  "Pokémon Emerald Version": {
    art: { file: "/games/emerald.webp" },
    year: 2004,
    generation: 3,
    platform: "Game Boy Advance",
    description:
      "Both Team Aqua and Team Magma threaten Hoenn in this expanded adventure. The Battle Frontier offers unusual rules for experienced teams.",
  },
  "Pokémon Ruby Version": {
    art: { file: "/games/ruby.webp" },
    year: 2002,
    generation: 3,
    platform: "Game Boy Advance",
    description:
      "Explore Hoenn’s forests and volcanic slopes while confronting Team Magma. Double Battles bring two partners onto the field together.",
  },
  "Pokémon Omega Ruby": {
    art: { file: "/games/omega-ruby.webp" },
    year: 2014,
    generation: 6,
    platform: "Nintendo 3DS",
    description:
      "This remake of Ruby revisits Team Magma’s plans in 3D. Mega Evolution changes battles and soaring opens up a new view of Hoenn.",
  },
  "Pokémon Alpha Sapphire": {
    art: { file: "/games/alpha-sapphire.webp" },
    year: 2014,
    generation: 6,
    platform: "Nintendo 3DS",
    description:
      "Sapphire’s ocean journey returns with Team Aqua pursuing Kyogre. Dive below the waves and seek out hidden islands from the air.",
  },
  "Pokémon Diamond Version": {
    art: { file: "/games/diamond.webp" },
    year: 2006,
    generation: 4,
    platform: "Nintendo DS",
    description:
      "Travel around Mount Coronet as Team Galactic pursues the power of time. A second screen keeps the Pokétch close at hand.",
  },
  "Pokémon Pearl Version": {
    art: { file: "/games/pearl.webp" },
    year: 2006,
    generation: 4,
    platform: "Nintendo DS",
    description:
      "A journey from Twinleaf Town leads to the legendary Palkia. Dig for fossils and build a secret base in the Underground.",
  },
  "Pokémon Brilliant Diamond": {
    art: { file: "/games/bdsp.webp" },
    year: 2021,
    generation: 8,
    platform: "Nintendo Switch",
    description:
      "This Switch remake retraces Diamond’s routes through Sinnoh. The Grand Underground introduces hideaways where wild Pokémon roam.",
  },
  "Pokémon Shining Pearl": {
    art: { file: "/games/bdsp.webp" },
    year: 2021,
    generation: 8,
    platform: "Nintendo Switch",
    description:
      "Pearl returns with miniature towns and updated battles. Prepare a team for the League or perform in Super Contest Shows.",
  },
  "Pokémon Black Version": {
    art: { file: "/games/black.webp" },
    year: 2010,
    generation: 5,
    platform: "Nintendo DS",
    description:
      "Team Plasma questions the bond between people and Pokémon. Black’s version of Unova includes the urban Black City.",
  },
  "Pokémon White Version": {
    art: { file: "/games/white.webp" },
    year: 2010,
    generation: 5,
    platform: "Nintendo DS",
    description:
      "Travel across Unova and meet a new generation of Pokémon. White Forest offers a different destination from the city in Black.",
  },
  "Pokémon Black Version 2": {
    art: { file: "/games/black-2.webp" },
    year: 2012,
    generation: 5,
    platform: "Nintendo DS",
    description:
      "Two years after Black, a new trainer sets out from Aspertia City. Changed routes and a divided Team Plasma reshape the journey.",
  },
  "Pokémon White Version 2": {
    art: { file: "/games/white-2.webp" },
    year: 2012,
    generation: 5,
    platform: "Nintendo DS",
    description:
      "This sequel returns to a changed Unova and the mystery of Kyurem. Face familiar leaders at the Pokémon World Tournament.",
  },
  "Pokémon X": {
    art: { file: "/games/x.webp" },
    year: 2013,
    generation: 6,
    platform: "Nintendo 3DS",
    description:
      "Journey through Kalos and the boulevards of Lumiose City. Mega Evolution can transform a partner during battle.",
  },
  "Pokémon Y": {
    art: { file: "/games/y.webp" },
    year: 2013,
    generation: 6,
    platform: "Nintendo 3DS",
    description:
      "A group of friends sets off to explore Kalos. The story of Team Flare intersects with the legendary Yveltal.",
  },
  "Pokémon Sun": {
    art: { file: "/games/sun.webp" },
    year: 2016,
    generation: 7,
    platform: "Nintendo 3DS",
    description:
      "Island trials replace the familiar Gym circuit in tropical Alola. Z-Moves give a trainer and partner one powerful move per battle.",
  },
  "Pokémon Moon": {
    art: { file: "/games/moon.webp" },
    year: 2016,
    generation: 7,
    platform: "Nintendo 3DS",
    description:
      "Explore the islands on a clock offset by twelve hours from Sun. Alolan forms give familiar Pokémon different looks and abilities.",
  },
  "Pokémon Ultra Sun": {
    art: { file: "/games/ultra-sun.webp" },
    year: 2017,
    generation: 7,
    platform: "Nintendo 3DS",
    description:
      "This alternate Alola story brings Necrozma into focus. Ride through Ultra Wormholes to explore distant worlds.",
  },
  "Pokémon Ultra Moon": {
    art: { file: "/games/ultra-moon.webp" },
    year: 2017,
    generation: 7,
    platform: "Nintendo 3DS",
    description:
      "An alternate island challenge draws Lunala into Necrozma’s story. Travel beyond Alola to encounter Ultra Beasts.",
  },
  "Pokémon Sword": {
    art: { file: "/games/sword.webp" },
    year: 2019,
    generation: 8,
    platform: "Nintendo Switch",
    description:
      "Compete in stadium Gyms on the way to Galar’s Champion Cup. Changing weather brings different encounters to the Wild Area.",
  },
  "Pokémon Shield": {
    art: { file: "/games/shield.webp" },
    year: 2019,
    generation: 8,
    platform: "Nintendo Switch",
    description:
      "Take on Galar’s Gym Challenge with leaders that differ from Sword. Team up with other trainers in Max Raid Battles.",
  },
  "Pokémon Scarlet": {
    art: { file: "/games/scarlet.webp" },
    year: 2022,
    generation: 9,
    platform: "Nintendo Switch",
    description:
      "Naranja Academy sends students across Paldea on a treasure hunt. Ride Koraidon between three story paths in an open world.",
  },
  "Pokémon Violet": {
    art: { file: "/games/violet.webp" },
    year: 2022,
    generation: 9,
    platform: "Nintendo Switch",
    description:
      "Set out from Uva Academy with Miraidon. Choose when to face Gyms, seek out Titans or challenge Team Star.",
  },
};
const regions: Region[] = indexByRegion.map(({ name, accent, titles }) => ({
  name,
  accent,
  games: titles.map((title) => ({ title, region: name, ...details[title] })),
}));
export default function Regions() {
  const game = useJourneyState()?.game;
  const selected = regions
    .flatMap((r) => r.games)
    .find((g) => g.title === game);
  return (
    <Layer name="regions" label="regionTitle">
      <div className="wrap journeyBody">
        <div className="personal">
          <small>Where It All Began</small>
          <h2 id="regionTitle">Pokémon</h2>
          <p>
            {pokemonSubtitle}
            <br />
            {summary}
          </p>
          <p>
            Pokémon holds a special place in my gaming journey. From exploring
            Kanto in Pokémon FireRed to experiencing the open world of Paldea, I
            have journeyed through nine different regions. I have always loved
            the concept of Pokémon, its diverse creatures, fascinating lore,
            battle mechanics and the sense of adventure that connects every
            generation. It is a franchise that I know deeply and genuinely
            enjoy.
          </p>
          <small>
            These editions represent my journey by region. Paired versions are
            shown together.
          </small>
        </div>
        {regions.map((r, i) => (
          <Shelf
            key={r.name}
            number={i + 1}
            title={r.name}
            entries={r.games}
            accent={r.accent}
          />
        ))}
      </div>
      {selected && <Detail game={selected} />}
    </Layer>
  );
}
