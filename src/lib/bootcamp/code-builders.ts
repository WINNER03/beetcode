import type { Program, RelatedLink } from "./types";

// Code Builders Bootcamp. Edit the text here; the page at /bootcamp/code-builders updates.
// Every text has an English (en) and a French (fr) version.

const lesson = (slug: string, en: string, fr: string): RelatedLink => ({ href: `/learn/${slug}`, label: { en, fr } });
const practice = (topic: string, en: string, fr: string): RelatedLink => ({ href: `/problems?topic=${topic}`, label: { en, fr } });

export const codeBuilders: Program = {
  slug: "code-builders",
  title: {
    en: "Code Builders Bootcamp: Coding Interviews and AI-Assisted Coding",
    fr: "Bootcamp Code Builders : entretiens techniques et codage assisté par l'IA",
  },
  tagline: {
    en: "Three days to get interview-ready and to build real software with AI, without losing control of your code.",
    fr: "Trois jours pour être prêt pour l'entretien et construire de vrais logiciels avec l'IA, sans perdre le contrôle de votre code.",
  },
  summary: {
    en: "Day 1 builds a solid interview method with no AI at all. Day 2 teaches you to plan, write, test and debug with AI tools and to check every line you keep. Day 3 puts it all together in a hackathon and live mock interviews with mentors.",
    fr: "Le jour 1 pose une méthode d'entretien solide, sans aucune IA. Le jour 2 vous apprend à planifier, écrire, tester et déboguer avec des outils d'IA, en vérifiant chaque ligne que vous gardez. Le jour 3 réunit le tout dans un hackathon et des entretiens blancs en direct avec des mentors.",
  },
  days: 3,
  hoursPerDay: 7,
  preWork: { en: "2–3 hour online module before day 1", fr: "Module en ligne de 2 à 3 heures avant le jour 1" },
  location: {
    en: "American Corner, University of Abomey-Calavi, Benin",
    fr: "American Corner, Université d'Abomey-Calavi, Bénin",
  },
  dates: null,
  participants: {
    en: "30–40 student developers, junior engineers and career switchers from Benin and Togo",
    fr: "30 à 40 étudiants développeurs, ingénieurs juniors et personnes en reconversion, du Bénin et du Togo",
  },
  prerequisites: [
    { en: "You can write a basic program in Python or JavaScript.", fr: "Vous savez écrire un programme simple en Python ou en JavaScript." },
    { en: "You bring a laptop.", fr: "Vous apportez un ordinateur portable." },
  ],
  outcomes: [
    {
      en: "Solve interview problems out loud with a repeatable method.",
      fr: "Résoudre des problèmes d'entretien à voix haute avec une méthode reproductible.",
    },
    { en: "Explain the time and space cost of your solution.", fr: "Expliquer le coût en temps et en mémoire de votre solution." },
    {
      en: "Use AI to plan, write, test and debug code, and check every line you keep.",
      fr: "Utiliser l'IA pour planifier, écrire, tester et déboguer du code, en vérifiant chaque ligne que vous gardez.",
    },
    {
      en: "Build and demo a small app with AI help (vibe coding), and explain how it works.",
      fr: "Construire et présenter une petite application avec l'aide de l'IA (vibe coding), et expliquer comment elle fonctionne.",
    },
    {
      en: "Answer behavioral and system design questions in clear technical English.",
      fr: "Répondre aux questions comportementales et de conception de systèmes dans un anglais technique clair.",
    },
  ],
  preWorkChecklist: [
    { id: "editor", label: { en: "Install a code editor", fr: "Installer un éditeur de code" } },
    { id: "github", label: { en: "Create a GitHub account", fr: "Créer un compte GitHub" } },
    { id: "ai-assistant", label: { en: "Set up one free AI coding assistant", fr: "Configurer un assistant de code IA gratuit" } },
    {
      id: "warmup",
      label: { en: "Solve 5 warm-up problems on Beetcode", fr: "Résoudre 5 problèmes d'échauffement sur Beetcode" },
    },
    {
      id: "intro-video",
      label: {
        en: "Record a 60-second self-introduction in English",
        fr: "Enregistrer une présentation de vous-même de 60 secondes en anglais",
      },
    },
  ],
  schedule: [
    {
      title: { en: "Coding interview foundations", fr: "Les bases de l'entretien technique" },
      noAi: true,
      sessions: [
        {
          start: "08:30", end: "09:00",
          title: { en: "Welcome; how tech hiring works", fr: "Accueil ; comment se passe le recrutement tech" },
          format: { en: "Talk", fr: "Présentation" },
        },
        {
          start: "09:00", end: "10:15",
          title: {
            en: "The 5-step method: clarify, examples, brute force, optimize, test",
            fr: "La méthode en 5 étapes : clarifier, exemples, force brute, optimiser, tester",
          },
          format: { en: "Talk + live demo", fr: "Présentation + démo en direct" },
        },
        {
          start: "10:30", end: "12:00",
          title: {
            en: "Patterns: arrays and hashing, two pointers, sliding window",
            fr: "Patterns : tableaux et hachage, deux pointeurs, fenêtre glissante",
          },
          format: { en: "Pair practice", fr: "Pratique en binôme" },
          related: [
            lesson("hashmap", "Hash map", "Table de hachage"),
            lesson("two-pointers", "Two pointers", "Deux pointeurs"),
            lesson("sliding-window", "Sliding window", "Fenêtre glissante"),
            practice("two-pointers", "Practice: two pointers", "S'entraîner : deux pointeurs"),
          ],
        },
        {
          start: "13:00", end: "14:15",
          title: { en: "Big-O in plain words", fr: "Le Big-O en mots simples" },
          format: { en: "Workshop", fr: "Atelier" },
          related: [lesson("big-o", "Complexity cheat sheet", "Aide-mémoire complexité")],
        },
        {
          start: "14:15", end: "15:30",
          title: {
            en: "Patterns: stacks, queues, trees, BFS/DFS, recursion",
            fr: "Patterns : piles, files, arbres, BFS/DFS, récursion",
          },
          format: { en: "Pair practice", fr: "Pratique en binôme" },
          related: [
            lesson("stack", "Stack", "Pile"),
            lesson("queue", "Queue", "File"),
            lesson("tree", "Tree", "Arbre"),
            lesson("bfs", "BFS", "BFS"),
            lesson("dfs", "DFS", "DFS"),
            lesson("recursion", "Recursion", "Récursion"),
          ],
        },
        {
          start: "15:45", end: "16:45",
          title: { en: "Thinking aloud in English", fr: "Penser à voix haute en anglais" },
          format: { en: "Technical English lab", fr: "Atelier d'anglais technique" },
        },
        {
          start: "16:45", end: "17:15",
          title: { en: "Peer mock round, 20 min each", fr: "Entretien blanc entre pairs, 20 min chacun" },
          format: { en: "Pairs", fr: "Binômes" },
        },
      ],
      takeHome: {
        en: "Solve 3 problems and write a Big-O note for each.",
        fr: "Résoudre 3 problèmes et écrire une note Big-O pour chacun.",
      },
    },
    {
      title: { en: "Coding with AI and vibe coding", fr: "Coder avec l'IA et vibe coding" },
      sessions: [
        {
          start: "08:30", end: "09:15",
          title: {
            en: "What AI coding tools do well and where they fail",
            fr: "Ce que les outils de code IA font bien, et là où ils échouent",
          },
          format: { en: "Talk", fr: "Présentation" },
        },
        {
          start: "09:15", end: "10:30",
          title: {
            en: "Prompting for code: context, constraints, plan before code, small steps",
            fr: "Bien demander du code : contexte, contraintes, plan avant le code, petites étapes",
          },
          format: { en: "Demo + exercises", fr: "Démo + exercices" },
        },
        {
          start: "10:45", end: "12:00",
          title: { en: "Reviewing AI code line by line", fr: "Relire le code de l'IA ligne par ligne" },
          format: { en: "Review drill", fr: "Exercice de relecture" },
        },
        {
          start: "13:00", end: "14:00",
          title: { en: "AI for testing and debugging", fr: "L'IA pour tester et déboguer" },
          format: { en: "Workshop", fr: "Atelier" },
        },
        {
          start: "14:00", end: "15:30",
          title: {
            en: "Vibe coding lab: a small app from a one-paragraph spec",
            fr: "Labo vibe coding : une petite application à partir d'un cahier des charges d'un paragraphe",
          },
          format: { en: "Pairs", fr: "Binômes" },
        },
        {
          start: "15:45", end: "16:30",
          title: {
            en: "Safe habits: no secrets or private data, licenses, Git to undo",
            fr: "Bonnes pratiques : pas de secrets ni de données privées, licences, Git pour annuler",
          },
          format: { en: "Talk + checklist", fr: "Présentation + checklist" },
        },
        {
          start: "16:30", end: "17:15",
          title: {
            en: "AI as an interview coach, and the line with cheating",
            fr: "L'IA comme coach d'entretien, et la limite avec la triche",
          },
          format: { en: "Demo + discussion", fr: "Démo + discussion" },
        },
      ],
      notes: [
        {
          title: { en: "The vibe-coding loop", fr: "La boucle du vibe coding" },
          ordered: true,
          items: [
            { en: "Write a short spec.", fr: "Écrire un court cahier des charges." },
            { en: "Ask the AI for a plan, and fix it.", fr: "Demander un plan à l'IA, puis le corriger." },
            { en: "Build one piece at a time and run it.", fr: "Construire une partie à la fois et l'exécuter." },
            { en: "Commit after each working step.", fr: "Faire un commit après chaque étape qui fonctionne." },
            { en: "Read and understand each change.", fr: "Lire et comprendre chaque modification." },
            {
              en: "Get tests and edge cases from the AI, and run them.",
              fr: "Obtenir des tests et des cas limites de l'IA, et les exécuter.",
            },
            { en: "Refactor, and write the README yourself.", fr: "Refactoriser, et écrire le README vous-même." },
          ],
        },
      ],
      rule: {
        en: "If you can't explain a line of code, you don't keep it.",
        fr: "Si vous ne pouvez pas expliquer une ligne de code, vous ne la gardez pas.",
      },
    },
    {
      title: { en: "Hackathon and mock interviews", fr: "Hackathon et entretiens blancs" },
      sessions: [
        {
          start: "08:30", end: "09:00",
          title: { en: "Hackathon briefing", fr: "Briefing du hackathon" },
          format: { en: "Talk", fr: "Présentation" },
        },
        {
          start: "09:00", end: "12:30",
          title: { en: "Hackathon build, teams of 3–4", fr: "Développement du hackathon, équipes de 3 à 4" },
          format: { en: "Teams", fr: "Équipes" },
        },
        {
          start: "09:30", end: "12:30",
          title: {
            en: "Mock interviews in parallel, 30 min each, with written feedback",
            fr: "Entretiens blancs en parallèle, 30 min chacun, avec retour écrit",
          },
          format: { en: "1:1 with mentors", fr: "En tête-à-tête avec un mentor" },
          related: [{ href: "/problems", label: { en: "Warm up on problems", fr: "S'échauffer sur les problèmes" } }],
        },
        {
          start: "13:30", end: "15:30",
          title: { en: "Demos: 5 min + 3 min of questions per team", fr: "Démos : 5 min + 3 min de questions par équipe" },
          format: { en: "Demos", fr: "Démos" },
        },
        {
          start: "15:30", end: "16:00",
          title: {
            en: "Judging; career session on CVs, GitHub and remote jobs",
            fr: "Délibération ; session carrière sur les CV, GitHub et le travail à distance",
          },
          format: { en: "Panel", fr: "Table ronde" },
        },
        {
          start: "16:00", end: "16:30",
          title: { en: "Awards and closing", fr: "Remise des prix et clôture" },
          format: { en: "Ceremony", fr: "Cérémonie" },
        },
      ],
    },
  ],
  finalActivity: {
    en: "A half-day hackathon with AI tools, plus live mock interviews",
    fr: "Un hackathon d'une demi-journée avec des outils d'IA, et des entretiens blancs en direct",
  },
  hackathon: {
    theme: { en: "Build a tool for a real local problem.", fr: "Construire un outil pour un vrai problème local." },
    examples: [
      { en: "Market prices", fr: "Prix sur les marchés" },
      { en: "School timetables", fr: "Emplois du temps scolaires" },
      { en: "Clinic queues", fr: "Files d'attente dans les centres de santé" },
      { en: "Fon / Yoruba / French translation", fr: "Traduction fon / yoruba / français" },
    ],
    rules: [
      { en: "Any AI tool is allowed, and must be listed.", fr: "Tout outil d'IA est autorisé, et doit être déclaré." },
      { en: "Public GitHub repo with a README.", fr: "Dépôt GitHub public avec un README." },
      {
        en: "Any team member may be asked to explain any part of the code.",
        fr: "N'importe quel membre de l'équipe peut être interrogé sur n'importe quelle partie du code.",
      },
    ],
    judging: [
      { id: "works", weight: 30, label: { en: "Works in the live demo", fr: "Fonctionne pendant la démo en direct" } },
      { id: "explain", weight: 30, label: { en: "Can explain the code and choices", fr: "Sait expliquer le code et les choix" } },
      { id: "local", weight: 20, label: { en: "Local usefulness", fr: "Utilité locale" } },
      { id: "quality", weight: 10, label: { en: "Code quality, tests, README", fr: "Qualité du code, tests, README" } },
      { id: "english", weight: 10, label: { en: "Presentation in English", fr: "Présentation en anglais" } },
    ],
  },
  certificate: [
    { id: "prework", label: { en: "Completed the pre-work", fr: "Terminé le travail préparatoire" } },
    { id: "attendance", label: { en: "Attended all 3 days", fr: "Assisté aux 3 jours" } },
    { id: "hackathon", label: { en: "Presented at the hackathon", fr: "Présenté au hackathon" } },
    { id: "mock-interview", label: { en: "Completed a mock interview", fr: "Passé un entretien blanc" } },
  ],
  // Add partners as { name, logo: "/partners/file.png", href }. Put the logo files in public/partners/.
  partners: [],
};
