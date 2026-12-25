export const person = {
  name: "Mohammed Mayiz Mohtesham",
  city: "Bhatkal, Karnataka, India",
  email: "mohammadmayiz9060@gmail.com",
  github: "https://github.com/Mmyz03",
  linkedin: "https://www.linkedin.com/in/mohammed-mayiz-mohtesham-800a6237a/",
  instagram: "https://www.instagram.com/__mmyz/",
  discord: "https://discord.com/users/817146827409326180",
  resume: "/Mayiz-Mohtesham-Resume.pdf",
};
export type Project = {
  name: string;
  repo: string;
  live?: string;
  category: string;
  description: string;
  stack: string;
  image?: string;
};
export const featured: Project[] = [
  {
    name: "I-HEART",
    repo: "Mmyz03/I-HEART",
    live: "https://iheart.onrender.com/",
    category: "Final-year project / Healthcare AI",
    image: "heart",
    description:
      "One patient profile feeds separate diabetes and cardiovascular risk models. I built the web interface and prediction backend for this academic prototype. The dashboard explains each estimate, with validated inputs, automated tests and a simulated medical record workflow.",
    stack:
      "Python · FastAPI · Scikit-learn · Pandas · NumPy · Pydantic · HTML · CSS · JavaScript",
  },
  {
    name: "Maison Aura",
    repo: "Mmyz03/premium-ecommerce-demo",
    live: "https://storecraft-fawn.vercel.app/",
    category: "Web development / E-commerce",
    image: "aura",
    description:
      "A responsive perfume storefront built around the details of each fragrance. Shoppers can explore collections, inspect a bottle up close and manage a shopping bag. The demo also includes account and checkout screens.",
    stack: "HTML · CSS · JavaScript · Vercel",
  },
  {
    name: "HisabKitab",
    repo: "M-shahzan/HisabKitab",
    category: "Nexathon 2026 / Voice AI",
    description:
      "As a hackathon collaborator, I worked on voice billing for small Indian shops. A spoken order becomes a bill through speech recognition, intent parsing and product matching. Stock updates and daily summaries keep the sales record in sync.",
    stack: "Python · FastAPI · Whisper · LLM · SQLite · RapidFuzz · JavaScript",
  },
  {
    name: "BLACKOUT",
    repo: "ABUBAK3R-K/Blackout",
    category: "Multiplayer / Network engineering",
    description:
      "Seven crew members and a hidden impostor face a facility meltdown. As Lead Backend & Network Engineer on this collaborative Godot project, I worked on room lifecycle, server-owned state, role assignment and validation of network requests.",
    stack: "Godot Engine · GDScript · Multiplayer RPCs",
  },
];
export const other: Project[] = [
  {
    name: "LORE",
    repo: "Mmyz03/LORE",
    live: "https://lore-lac.vercel.app/",
    category: "AI",
    description:
      "Turn a prompt and genre into a short story, then read it in a dedicated reader.",
    stack: "Python · Flask · OpenAI",
  },
  {
    name: "FixIt",
    repo: "Mmyz03/fixitt",
    category: "Campus",
    description: "Report campus maintenance issues and follow their status.",
    stack: "React · TypeScript · Vite",
  },
  {
    name: "Smart Attendance",
    repo: "ismailqamri/smartattendance_facerecognition",
    category: "Vision",
    description: "Record attendance using facial recognition.",
    stack: "Python · FastAPI · SQLAlchemy",
  },
  {
    name: "Restaurant Management System",
    repo: "M-shahzan/Restraunt-management-system",
    category: "Operations",
    description: "Manage menus, orders, reservations and guest feedback.",
    stack: "Python · Django",
  },
];
export const skills = [
  ["Languages", "I-HEART", "Python", "JavaScript", "TypeScript", "SQL"],
  ["Frontend", "FixIt", "HTML", "CSS", "React", "Vite"],
  ["Backend", "I-HEART", "FastAPI", "Flask", "Django", "REST APIs", "Pydantic"],
  ["Data science", "I-HEART", "Pandas", "NumPy", "Data analysis"],
  [
    "AI & ML",
    "HisabKitab",
    "Machine learning",
    "NLP",
    "Scikit-learn",
    "OpenAI API",
    "Speech recognition",
    "Computer vision",
  ],
  ["Databases", "HisabKitab", "MySQL", "MongoDB", "SQLite"],
  ["Tools", "Maison Aura", "Git", "GitHub", "Vercel", "Render"],
  [
    "Game development",
    "BLACKOUT",
    "Godot Engine",
    "GDScript",
    "Multiplayer networking",
  ],
] as const;
export const history = [
  [
    "Experience",
    [
      "Project role",
      "Lead Backend & Network Engineer",
      "BLACKOUT · Multiplayer state and server-side validation",
    ],
    [
      "Project role",
      "Full-stack development",
      "I-HEART · Model integration, API and patient interface",
    ],
  ],
  [
    "Education",
    [
      "Expected 2027",
      "Anjuman Institute of Technology and Management",
      "B.E. in Computer Science and Engineering (Data Science) · Bhatkal, Karnataka, India",
    ],
    [
      "2023",
      "Ananth Ashram Composite P.U. College",
      "Pre-University Education",
    ],
    [
      "2021",
      "Islamia Anglo Urdu High School",
      "Secondary School Education · SSLC",
    ],
  ],
  [
    "Certifications",
    ["Cisco Networking Academy", "Networking Basics"],
    ["NPTEL", "Discrete Mathematics"],
  ],
  [
    "Achievements & Leadership",
    [
      "Nexathon 2026",
      "College-Level Hackathon Participant",
      "Collaborated on HisabKitab, a voice billing and inventory app.",
    ],
    ["NOVA Forum", "Additional General Secretary", "Student forum leadership"],
    [
      "ArenaX · STEM’25",
      "Organizer",
      "Part of the organizing team for ArenaX.",
    ],
  ],
] as const;
