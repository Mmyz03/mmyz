import type { ProjectName } from "./data";
type Visual = [
  file: string,
  caption: string,
  width: number,
  height: number,
  previewWidth?: number,
];
type Project = {
  category: string;
  intro: string;
  overview: string;
  features: [string, string][];
  tools: Record<string, string>;
  visuals: [Visual] | [Visual, Visual];
  repo: string;
  live?: string;
};
export const work: Record<ProjectName, Project> = {
  "I-HEART": {
    category: "Final-year project / Healthcare AI",
    intro:
      "One patient profile, two separate risk estimates for type 2 diabetes and cardiovascular disease.",
    overview:
      "Entering the same measurements twice makes it harder to compare results. I-HEART explores a single intake workflow for students and researchers. Each model receives the fields it needs, and a shared dashboard puts both estimates in context. This academic prototype has no clinical validation and cannot diagnose disease.",
    features: [
      [
        "Shared intake",
        "The form calculates BMI and checks measurements before the API prepares each model’s inputs.",
      ],
      [
        "Explaining an estimate",
        "The dashboard translates factors such as blood pressure and glucose into plain language alongside the risk estimates.",
      ],
      [
        "Simulated records",
        "A mock electronic medical record workflow demonstrates how an assessment could fit into an existing record. Automated tests exercise the prediction and validation paths.",
      ],
    ],
    tools: {
      Interface: "HTML, CSS, JavaScript",
      API: "Python, FastAPI, Pydantic",
      "Models and data": "Scikit-learn, Pandas, NumPy",
    },
    visuals: [
      ["heart", "I-HEART home and assessment preview", 1400, 900],
      ["assessment", "Unified patient intake form", 1600, 1000],
    ],
    repo: "Mmyz03/I-HEART",
    live: "https://iheart.onrender.com/",
  },
  "Maison Aura": {
    category: "E-commerce / Frontend development",
    intro:
      "A perfume storefront where shoppers can explore a collection by scent, examine each bottle and build a shopping bag.",
    overview:
      "A fragrance is hard to judge through a screen. Maison Aura pairs editorial photography with scent families and product details to help shoppers narrow their choices. I used the storefront to demonstrate how a luxury retail site can move from browsing to checkout on a phone or desktop.",
    features: [
      [
        "Collection browsing",
        "Shoppers can filter fragrances by family and change how the collection is sorted.",
      ],
      [
        "Product inspection",
        "Close-up photography and fragrance notes give each perfume a distinct presentation.",
      ],
      [
        "Shopping flow",
        "Visitors can manage a bag and explore sign-in, registration and checkout screens. Checkout is a demonstration and processes no commercial payments.",
      ],
    ],
    tools: { Interface: "HTML, CSS, JavaScript", Hosting: "Vercel" },
    visuals: [
      ["aura", "Maison Aura campaign page", 1400, 900],
      ["editions", "Fragrance collection and scent filters", 1600, 1000],
    ],
    repo: "Mmyz03/premium-ecommerce-demo",
    live: "https://storecraft-fawn.vercel.app/",
  },
  BLACKOUT: {
    category: "Multiplayer game / Social deduction",
    intro:
      "Seven crew members, one hidden impostor and a research facility on the edge of meltdown.",
    overview:
      "At the Asterion Research Facility, players have to keep systems running while deciding whom to trust. BLACKOUT is a collaborative, top-down Godot game. As lead backend and network engineer, I worked on room management and server-side validation. The match design combines maintenance, investigation and recovery. The engineering challenge is keeping eight players in sync without giving clients control of the rules.",
    features: [
      [
        "Rooms and roles",
        "The server manages the lobby and assigns crew and impostor roles as the match begins.",
      ],
      [
        "Blackout and investigation",
        "The game design uses power loss, missing research files and damaged equipment as opportunities for sabotage. Players compare observations and vote in meetings.",
      ],
      [
        "Recovery under pressure",
        "The planned match finale asks the crew to repair critical systems during a meltdown. The project is a game in development.",
      ],
    ],
    tools: {
      Engine: "Godot Engine",
      "Game logic": "GDScript",
      Networking: "Multiplayer RPCs, server-authoritative state",
    },
    visuals: [
      [
        "blackout-corridor",
        "BLACKOUT hospital corridor · Concept artwork",
        2048,
        1152,
        768,
      ],
    ],
    repo: "ABUBAK3R-K/Blackout",
  },
  HisabKitab: {
    category: "Nexathon 2026 / Voice-assisted billing",
    intro:
      "A spoken order becomes a draft bill that a shopkeeper can check before recording the sale.",
    overview:
      "During a busy sale, searching a catalogue by hand can slow down the counter. Our Nexathon 2026 team built HisabKitab for small Indian shops. The browser captures a spoken order, then the backend identifies the products, quantities and prices for review.",
    features: [
      [
        "From speech to items",
        "Whisper transcribes the order. A language model extracts billing instructions and matches them against the catalogue.",
      ],
      [
        "A check before payment",
        "Fuzzy matching helps with unexpected spellings. The shopkeeper can clarify an uncertain item, confirm the bill or cancel it.",
      ],
      [
        "Stock and sales",
        "Confirming a bill records the sale and updates inventory together. Daily summaries show sales totals and popular items.",
      ],
    ],
    tools: {
      Browser: "JavaScript, MediaRecorder, speech synthesis",
      Backend: "Python, FastAPI, SQLite",
      "Voice and matching": "OpenAI Whisper API, GPT-4o-mini, RapidFuzz",
    },
    visuals: [
      ["billing", "Voice entry with Kannada selected", 1280, 450],
      ["hisabkitab-waveform", "Voice input waveform · Illustration", 740, 370],
    ],
    repo: "M-shahzan/HisabKitab",
  },
  LORE: {
    category: "Generative AI / Storytelling",
    intro:
      "Start with a genre or a single idea, then read or listen to an original short story.",
    overview:
      "LORE gives readers and writers a way past the blank page. Someone with only a mood in mind can choose a preset, while a writer with a particular scene can describe the characters and setting. The result opens in a dedicated reader.",
    features: [
      [
        "Two starting points",
        "Genre presets offer a quick prompt. Custom instructions give the writer more control over the premise.",
      ],
      [
        "Length and variation",
        "Choose the story length or generate another version to explore a different direction from the same idea.",
      ],
      [
        "Reading and listening",
        "A responsive dark reader keeps the story in focus and offers text-to-speech narration.",
      ],
    ],
    tools: {
      Interface: "HTML, CSS, JavaScript",
      Generation: "Python, Flask, OpenAI API, GPT-4o-mini",
      Deployment: "Vercel",
    },
    visuals: [
      ["lore", "LORE genre presets and custom story prompt", 1600, 1000],
    ],
    repo: "Mmyz03/LORE",
    live: "https://lore-lac.vercel.app/",
  },
  FixIt: {
    category: "Campus services / Frontend prototype",
    intro:
      "A shared place for students to report a campus problem and follow the repair.",
    overview:
      "When a broken fixture comes up in several conversations, it can be hard to tell whether anyone has taken responsibility. FixIt brings location, evidence and progress into a single issue record. I worked on the React frontend, which shows the process from a student’s first report to a review of the repair.",
    features: [
      [
        "Report a problem",
        "Choose a category and location, describe the issue and attach supporting evidence.",
      ],
      [
        "Follow the work",
        "Students can browse campus issues or filter their own reports by status. An administrative view groups issues for review.",
      ],
      [
        "Verify a repair",
        "Students can weigh in on whether the work resolved the issue. The interface demonstrates this flow with sample data.",
      ],
    ],
    tools: { Interface: "React, TypeScript, CSS", Build: "Vite" },
    visuals: [
      [
        "fixit",
        "Student dashboard with sample reports and notifications",
        1600,
        1000,
      ],
    ],
    repo: "Mmyz03/fixitt",
  },
  "Smart Attendance": {
    category: "Computer vision / Classroom attendance",
    intro:
      "An attendance prototype that pairs face recognition with separate views for students and teachers.",
    overview:
      "Manual roll calls take class time, and a register alone gives students little visibility into their records. This collaborative project explores how a camera-based match could feed attendance records while giving teachers and students different ways to review them. I built early student and teacher screens using mock data.",
    features: [
      [
        "Recognition workflow",
        "The recognition module prepares a camera frame and compares detected faces with stored encodings to find a match.",
      ],
      [
        "Class sessions",
        "The data model connects subjects, class sessions and attendance entries. The teacher interface includes class controls, attendance tables and reports.",
      ],
      [
        "Student records",
        "Dashboard charts, attendance history and notifications show students how to review their own records. The frontend includes mock data.",
      ],
    ],
    tools: {
      Interface: "React, JavaScript, Vite",
      Recognition: "Python, OpenCV, face_recognition, NumPy",
      "API and records": "FastAPI, SQLAlchemy",
    },
    visuals: [
      [
        "attendance-recognition",
        "Facial recognition mesh · Illustration",
        1200,
        675,
        768,
      ],
    ],
    repo: "ismailqamri/smartattendance_facerecognition",
  },
  "Restaurant Management": {
    category: "Restaurant operations / Web application",
    intro:
      "A Django application for the daily work of managing menus, taking orders and organising reservations.",
    overview:
      "Restaurant staff need to know what guests can order, which tables are booked and how each order is progressing. This system brings those tasks into one application. Guests can make a reservation and leave feedback, while staff can review bookings and manage service.",
    features: [
      [
        "Menu maintenance",
        "Staff can add or remove dishes to keep the available menu up to date.",
      ],
      [
        "Order handling",
        "The order workflow groups individual menu items under one order. Staff can review details and change the order status.",
      ],
      [
        "Reservations and feedback",
        "Table and booking views help staff manage reservations. Guests can submit feedback for the team to review.",
      ],
    ],
    tools: {
      Application: "Python, Django",
      Interface: "Django templates, HTML, CSS, JavaScript",
    },
    visuals: [
      [
        "restaurant-pos",
        "Restaurant point of sale · PosBytz reference image",
        1536,
        1024,
        768,
      ],
    ],
    repo: "M-shahzan/Restraunt-management-system",
  },
};
