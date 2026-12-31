const rockstarNotice =
  "Rockstar Games covers © Take-Two Interactive. This personal archive is unofficial.";

export type Profile = {
  name: string;
  label: string;
  id: string;
  server?: string;
  achievement?: { title: string; description: string };
};
export type Entry = {
  title: string;
  art?: { file: `/games/${string}.webp`; credit?: string };
};
export type Game = Entry & { year: number; description: string } & (
    | {
        genre: string;
        status: "Currently Playing" | "Completed";
        profile?: Profile;
        remark?: string;
      }
    | {
        region: string;
        generation: number;
        platform:
          | "Game Boy Advance"
          | "Nintendo DS"
          | "Nintendo 3DS"
          | "Nintendo Switch";
      }
  );
export type Region = { name: string; accent: string; games: Game[] };
export const pokemonSubtitle =
  "A journey that began in my childhood and never truly ended.";
export const special: Entry & { collection: true } = {
  title: "Pokémon",
  art: { file: "/games/pokemon.webp" },
  collection: true,
};
export const playing: Game[] = [
  {
    title: "Genshin Impact",
    art: { file: "/games/genshin.webp" },
    year: 2020,
    genre: "Open-world action RPG",
    description:
      "A traveler searches for a missing twin across Teyvat. Switching companions lets you combine elements to solve puzzles and turn battles in your favor.",
    profile: {
      name: "Muzansama",
      label: "UID",
      id: "840242766",
      server: "Asia",
    },
    status: "Currently Playing",
  },
  {
    title: "VALORANT",
    year: 2020,
    genre: "Tactical shooter",
    description:
      "Two teams of five take turns attacking and defending sites. Each agent brings a different way to gather information, block sightlines or open a route for teammates.",
    profile: { name: "Muzansama", label: "Riot ID", id: "Muzansama#911" },
    status: "Currently Playing",
    art: {
      file: "/games/valorant.webp",
      credit:
        "Beyond Code & Reality was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.",
    },
  },
  {
    title: "Clash of Clans",
    year: 2012,
    genre: "Strategy",
    description:
      "Build a village, protect its resources and train an army. Join a clan to coordinate attacks against rival villages.",
    profile: { name: "MMYZ", label: "Player Tag", id: "#9YJY2PLLP" },
    status: "Currently Playing",
    art: {
      file: "/games/clans.webp",
      credit:
        "Clash of Clans — This material is unofficial and is not endorsed by Supercell. For more information see Supercell’s Fan Content Policy at www.supercell.com/fan-content-policy.",
    },
  },
  {
    title: "Battlegrounds Mobile India (BGMI)",
    art: { file: "/games/bgmi.webp" },
    year: 2021,
    genre: "Mobile battle royale",
    description:
      "Drop into a match solo or with your squad in this battle royale for India. Gather supplies, choose a route into the shrinking safe zone and fight to be the last team standing.",
    profile: {
      name: "Mmyzzi",
      label: "Player ID",
      id: "5163558516",
      achievement: {
        title: "Season 14 Conqueror",
        description: "Achieved in PUBG Mobile.",
      },
    },
    status: "Currently Playing",
  },
];
export const completedGames: Game[] = [
  {
    title: "Red Dead Redemption 2",
    year: 2018,
    genre: "Open-world action adventure",
    description:
      "Arthur Morgan rides with the Van der Linde gang as the American frontier changes around them. Between heists, the open country leaves room for hunting, chance encounters and evenings at camp.",
    status: "Completed",
    art: { file: "/games/reddeadredemption2.webp", credit: rockstarNotice },
  },
  {
    title: "Sekiro: Shadows Die Twice",
    art: { file: "/games/sekiro.webp" },
    year: 2019,
    genre: "Action adventure",
    description:
      "A shinobi fights to protect his young lord in a reimagined Sengoku Japan. Deflecting a blade at the right instant can break an opponent’s posture and end a duel.",
    status: "Completed",
  },
  {
    title: "Elden Ring",
    art: { file: "/games/elden-ring.webp" },
    year: 2022,
    genre: "Open-world action RPG",
    description:
      "A Tarnished returns to the Lands Between to seek the Elden Ring. Follow the guidance of grace or ride toward a distant ruin and build a fighting style around what you find.",
    status: "Completed",
  },
  {
    title: "Elden Ring Nightreign",
    art: { file: "/games/nightreign.webp" },
    year: 2025,
    genre: "Cooperative action RPG",
    description:
      "The Nightfarers face a shrinking expanse of Limveld over three days and nights. Each expedition is a race to gather strength before confronting a Nightlord.",
    status: "Completed",
  },
  {
    title: "Grand Theft Auto V",
    year: 2013,
    genre: "Open-world action adventure",
    description:
      "Three criminals with very different lives plan heists across Los Santos and Blaine County. Switching perspectives lets you play different roles in the same operation.",
    status: "Completed",
    art: { file: "/games/V.webp", credit: rockstarNotice },
  },
  {
    title: "Detroit: Become Human",
    art: { file: "/games/detroit.webp" },
    year: 2018,
    genre: "Interactive drama",
    description:
      "Three androids confront questions of freedom in a near-future Detroit. Decisions made in one story can alter the paths available in another.",
    status: "Completed",
  },
  {
    title: "The Last of Us Part I",
    art: { file: "/games/last-of-us-i.webp" },
    year: 2022,
    genre: "Action adventure",
    description:
      "Joel escorts Ellie across a United States transformed by infection. This remake of their first journey pairs tense stealth with quiet stretches of exploration.",
    status: "Completed",
  },
  {
    title: "The Last of Us Part II",
    art: { file: "/games/last-of-us-ii.webp" },
    year: 2020,
    genre: "Action adventure",
    description:
      "A violent event upends Ellie’s life in Jackson and draws her to Seattle. Overgrown streets and abandoned buildings give her several ways around each encounter.",
    status: "Completed",
  },
  {
    title: "Ghost of Tsushima",
    art: { file: "/games/tsushima.webp" },
    year: 2020,
    genre: "Open-world action adventure",
    description:
      "Jin Sakai defends Tsushima during the Mongol invasion. Sword duels and stealth offer different ways to reclaim the island as the wind guides exploration.",
    status: "Completed",
  },
  {
    title: "Uncharted 4: A Thief's End",
    art: { file: "/games/uncharted-4.webp" },
    year: 2016,
    genre: "Action adventure",
    description:
      "Nathan Drake rejoins his brother Sam on the trail of a pirate fortune. Their search leads through hidden settlements, climbing routes and elaborate puzzles.",
    status: "Completed",
  },
  {
    title: "Uncharted: The Lost Legacy",
    art: { file: "/games/lost-legacy.webp" },
    year: 2017,
    genre: "Action adventure",
    description:
      "Chloe Frazer and Nadine Ross search for the Tusk of Ganesh in India’s Western Ghats. They explore ancient temples and piece together clues to the artifact’s location.",
    status: "Completed",
  },
  {
    title: "Dishonored",
    art: { file: "/games/dishonored.webp" },
    year: 2012,
    genre: "Stealth action",
    description:
      "Framed for murder, Corvo Attano returns to the plague-stricken streets of Dunwall. Supernatural powers let him cross rooftops and reach targets without ever drawing a blade.",
    status: "Completed",
  },
  {
    title: "Dishonored 2",
    art: { file: "/games/dishonored-2.webp" },
    year: 2016,
    genre: "Stealth action",
    description:
      "Play as Emily Kaldwin or Corvo Attano after a coup. Each has different powers for navigating Karnaca’s streets and intricate mechanical interiors.",
    status: "Completed",
  },
  {
    title: "Dishonored: Death of the Outsider",
    art: { file: "/games/outsider.webp" },
    year: 2017,
    genre: "Stealth action",
    description:
      "Billie Lurk reunites with her mentor Daud to hunt the Outsider. Scouting ahead and borrowing identities open unconventional routes through Karnaca.",
    status: "Completed",
  },
  {
    title: "Tomb Raider (2013)",
    art: { file: "/games/tomb-raider.webp" },
    year: 2013,
    genre: "Action adventure",
    description:
      "A shipwreck strands Lara Croft on Yamatai. She learns to survive, navigate crumbling ruins and search for the rest of her expedition.",
    status: "Completed",
  },
  {
    title: "Rise of the Tomb Raider",
    art: { file: "/games/rise.webp" },
    year: 2015,
    genre: "Action adventure",
    description:
      "Lara follows clues to the lost city of Kitezh in Siberia. Ice climbing and environmental puzzles take her deeper into the mountains.",
    status: "Completed",
  },
  {
    title: "Shadow of the Tomb Raider",
    art: { file: "/games/shadow.webp" },
    year: 2018,
    genre: "Action adventure",
    description:
      "Lara races to prevent a catastrophe in the jungles of Peru. Underwater passages and elaborate tombs test her climbing and puzzle-solving skills.",
    status: "Completed",
  },
  {
    title: "The Forest",
    art: { file: "/games/forest.webp" },
    year: 2018,
    genre: "Survival horror",
    description:
      "A plane crash leaves a father searching for his son on a wooded peninsula. Building shelter above ground is only part of surviving the dangers in the caves below.",
    status: "Completed",
  },
  {
    title: "Sons of the Forest",
    art: { file: "/games/sons.webp" },
    year: 2024,
    genre: "Survival horror",
    description:
      "A rescue mission sends you to a remote island inhabited by mutants. Build defenses, work with companions and prepare for the changing seasons.",
    status: "Completed",
  },
  {
    title: "Raft",
    art: { file: "/games/raft.webp" },
    year: 2022,
    genre: "Survival adventure",
    description:
      "A hook and a few planks are your starting tools on a flooded world. Salvage drifting debris to expand your raft and trace clues left by other survivors.",
    status: "Completed",
  },
  {
    title: "Bully",
    year: 2006,
    genre: "Action adventure",
    description:
      "Jimmy Hopkins arrives at Bullworth Academy and gets caught in rivalries between student groups. Classes, errands and mischief fill the school day.",
    status: "Completed",
    art: { file: "/games/bully.webp", credit: rockstarNotice },
  },
  {
    title: "Getting Over It with Bennett Foddy",
    art: { file: "/games/getting-over-it.webp" },
    year: 2017,
    genre: "Physics platformer",
    description:
      "A man in a cauldron climbs a mountain of discarded objects using a hammer. A small slip can undo a long ascent as Bennett Foddy reflects on frustration.",
    remark: "My most hated game, but somehow, I made it through.",
    status: "Completed",
  },
];
export const favourites = [special];
export const mainGames = [...playing, ...completedGames];
export const indexByRegion = [
  {
    name: "Kanto",
    accent: "#ec9984",
    titles: ["Pokémon FireRed Version", "Pokémon LeafGreen Version"],
  },
  {
    name: "Johto",
    accent: "#e8cd86",
    titles: ["Pokémon HeartGold Version", "Pokémon SoulSilver Version"],
  },
  {
    name: "Hoenn",
    accent: "#89c9ac",
    titles: [
      "Pokémon Emerald Version",
      "Pokémon Ruby Version",
      "Pokémon Omega Ruby",
      "Pokémon Alpha Sapphire",
    ],
  },
  {
    name: "Sinnoh",
    accent: "#add2ea",
    titles: [
      "Pokémon Diamond Version",
      "Pokémon Pearl Version",
      "Pokémon Brilliant Diamond",
      "Pokémon Shining Pearl",
    ],
  },
  {
    name: "Unova",
    accent: "#d7d1ca",
    titles: [
      "Pokémon Black Version",
      "Pokémon White Version",
      "Pokémon Black Version 2",
      "Pokémon White Version 2",
    ],
  },
  { name: "Kalos", accent: "#96adfa", titles: ["Pokémon X", "Pokémon Y"] },
  {
    name: "Alola",
    accent: "#ffbb75",
    titles: [
      "Pokémon Sun",
      "Pokémon Moon",
      "Pokémon Ultra Sun",
      "Pokémon Ultra Moon",
    ],
  },
  {
    name: "Galar",
    accent: "#f294af",
    titles: ["Pokémon Sword", "Pokémon Shield"],
  },
  {
    name: "Paldea",
    accent: "#c3a0f5",
    titles: ["Pokémon Violet", "Pokémon Scarlet"],
  },
] as const;
const regionalTitles = indexByRegion.reduce((n, r) => n + r.titles.length, 0);
export const totalTitles = mainGames.length + regionalTitles;
export const totalEntries = totalTitles + favourites.length;
export const summary =
  regionalTitles + " Game Titles · " + indexByRegion.length + " Regions";
