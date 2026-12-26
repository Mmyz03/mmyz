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
export const projects = [
  "I-HEART",
  "Maison Aura",
  "BLACKOUT",
  "HisabKitab",
  "LORE",
  "FixIt",
  "Smart Attendance",
  "Restaurant Management",
] as const;
export type ProjectName = (typeof projects)[number];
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
      "Independent development",
      "Web Development — Personal Projects",
      "I build responsive websites and web applications with interactive, mobile-friendly interfaces. My projects include Maison Aura, a premium e-commerce demo, and LORE, where I connected the story editor to a Flask API. I deploy my work on Vercel and Render.",
    ],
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
