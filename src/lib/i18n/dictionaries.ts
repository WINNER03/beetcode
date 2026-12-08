import type { Locale } from "./config";

// Every UI string on the site. `en` defines the shape; `fr` must match it (TypeScript checks).
// Problem statements and Learn lessons are content, not UI, and are still English-only.

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// "two-pointers" -> "Two Pointers", "dfs" -> "DFS"
const ACRONYMS = new Set(["dfs", "bfs"]);
export const englishTopic = (tag: string) =>
  tag.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(" ");

const FR_TOPICS: Record<string, string> = {
  array: "Tableaux", string: "Chaînes", tree: "Arbres", "two-pointers": "Deux pointeurs", "hash-map": "Table de hachage",
  matrix: "Matrices", "linked-list": "Liste chaînée", stack: "Pile", heap: "Tas", graph: "Graphes", sorting: "Tri",
  design: "Conception", "binary-search": "Recherche binaire", backtracking: "Retour sur trace",
  "sliding-window": "Fenêtre glissante", "dynamic-programming": "Programmation dynamique", "union-find": "Union-Find",
  intervals: "Intervalles", "hash-set": "Ensemble haché", "binary-search-tree": "Arbre binaire de recherche",
  "topological-sort": "Tri topologique", math: "Maths", "divide-and-conquer": "Diviser pour régner", trie: "Trie",
  "shortest-path": "Plus court chemin", queue: "File", "prefix-sum": "Sommes préfixes", "monotonic-stack": "Pile monotone",
  greedy: "Glouton", "bit-manipulation": "Manipulation de bits", simulation: "Simulation", recursion: "Récursion",
  quickselect: "Quickselect", "monotonic-queue": "File monotone", dijkstra: "Dijkstra", "data-stream": "Flux de données",
  "bucket-sort": "Tri par paquets", "bellman-ford": "Bellman-Ford", other: "Autres",
};

const en = {
  nav: { problems: "Problems", learn: "Learn", systemDesign: "System Design", bootcamp: "Bootcamp", signIn: "Sign in", signOut: "Sign out", language: "Language" },
  footer: { tagline: "Practice, learn and get interview-ready.", follow: "Follow Beetcode", rights: "All rights reserved." },
  difficulty: { easy: "Easy", medium: "Medium", hard: "Hard" },
  topic: (tag: string) => englishTopic(tag),
  continueTo: (title: string) => `Continue: ${title} →`,

  home: {
    stats: (total: number, easy: number, medium: number, hard: number) =>
      `${total} problems · ${easy} easy · ${medium} medium · ${hard} hard`,
    heroTop: "My own",
    heroBottom: "Battle",
    intro: "A hand-picked set of interview problems, grouped by topic.",
    introSignedIn: "Your code saves as you type, so you can pick up right where you left off.",
    introSignedOut: "Sign in and your code saves as you type.",
    allProblems: "All problems",
    start: "Start solving →",
  },

  board: {
    blurb: { easy: "Warm up on the fundamentals", medium: "The core of every interview", hard: "For when you want a real fight" },
    menu: "Menu", hideMenu: "Hide menu", showMenu: "Show menu",
    problems: "Problems", allProblems: "All problems", topics: "Topics",
    showFewer: "Show fewer", showAllTopics: (n: number) => `Show all ${n} topics`,
    diffProblems: (label: string) => `${label} problems`,
    heading: "Battle Ground",
    filtered: (shown: number, total: number) => `${shown} of your ${total} hand-picked problems.`,
    unfiltered: (total: number) => `${total} hand-picked problems. Write the function, run it, submit it.`,
    solved: "Solved", attempted: "Attempted", toGo: "To go", notStarted: "Not started",
    byTopic: "By topic", inOrder: "In order", clearFilters: "Clear filters ✕",
    search: "Search problems", random: "Pick a random problem",
    colStatus: "Status", colProblem: "Problem", colAcceptance: "Acceptance", colDifficulty: "Difficulty",
    acceptanceRate: "Acceptance rate", noMatch: "No problems match.",
  },

  progress: {
    title: "Your progress", solved: "Solved", signIn: "Sign in to track progress",
    empty: "No problems yet. Run the migrations and seed in Supabase (see README).",
  },

  calendar: {
    prev: "Previous month", next: "Next month",
    day: (n: number) => `Day ${n}`,
    activeDays: (n: number) => `${n} active ${plural(n, "day", "days")}`,
    signIn: "Sign in to track",
    weekdays: ["S", "M", "T", "W", "T", "F", "S"],
    solvedOn: "Solved a problem",
    current: "Current streak", best: "Best streak",
    days: (n: number) => `${n} ${plural(n, "day", "days")}`,
  },

  topicMap: { label: "Topic map", solved: (label: string, s: number, t: number) => `${label}: ${s} / ${t} solved` },

  learn: {
    eyebrow: "Crash course",
    title: "Everything you need for the coding interview",
    intro: (n: number) =>
      `${n} short lessons. Each one explains how it works, when to reach for it, what it costs, and gives a working implementation in Python and JavaScript. Then jump straight into matching problems.`,
    contentNote: "",
    order: "Best → worst:", cheatSheet: "Complexity cheat sheet →", mustKnowTopics: "Must-know topics", mustKnow: "Must know",
    howItWorks: "How it works", whenToUse: "When to use it", complexity: "Complexity",
    operation: "Operation", time: "Time", space: "Space",
    implementation: "Implementation", runnable: "Runnable as-is: each sample ends with a small demo and its expected output.",
    pitfalls: "Common pitfalls", practice: "Practice", practiceLink: (topic: string) => `${topic} problems →`,
    previous: "← Previous", next: "Next →",
    copy: "Copy", copied: "Copied",
    videoWalkthrough: "Video walkthrough", videoBadge: "Video",
    chart: {
      title: "How fast each complexity grows",
      xAxis: "Input size (n)", yAxis: "Operations",
      excellent: "Excellent", good: "Good", fair: "Fair", bad: "Bad",
    },
    sorting: {
      title: "Sorting algorithms at a glance",
      algorithm: "Algorithm", time: "Time complexity", space: "Space",
      best: "Best", average: "Average", worst: "Worst", stable: "Stable", yes: "Yes", no: "No",
      note: "k is the range of key values (counting, bucket sort) or the number of digits (radix sort). Space is the extra memory used. Stable means equal values keep their original order. In an interview, reach for your language's built-in sort (Timsort in Python, Java objects and modern JavaScript engines) unless asked to implement one.",
    },
  },

  systemDesign: {
    eyebrow: "System design",
    title: "Design systems that scale",
    intro: "How to tackle the system design round: a game plan for the interview, the numbers to know, and full walkthroughs of classic questions with requirements, estimates, architecture and deep dives.",
    fundamentals: "Fundamentals", caseStudies: "Case studies", caseStudy: "Case study", mustKnow: "Must know",
    overview: "The problem", requirements: "Requirements", functional: "Functional", nonFunctional: "Non-functional", outOfScope: "Out of scope",
    estimates: "Capacity estimates", quantity: "Quantity", value: "Value", how: "How we got it",
    architecture: "High-level architecture", components: "Components", flows: "How it works", dataModel: "Data model",
    entity: "Table", store: "Store", key: "Key", fields: "Fields",
    api: "API", method: "Method", endpoint: "Call", purpose: "Purpose",
    deepDives: "Deep dives", tradeoffs: "Trade-offs", pitfalls: "Common mistakes", followUps: "Follow-up questions to prepare",
    diagram: { title: "Architecture", messages: "Messages", media: "Media" },
    previous: "← Previous", next: "Next →",
  },

  problem: {
    example: (n: number) => `Example ${n}`, input: "Input", output: "Output",
    statementNote: "",
    back: "☰ Problems", previous: "Previous", next: "Next",
    run: "Run", submit: "Submit", runTitle: "Run (Ctrl/Cmd + ')", submitTitle: "Submit (Ctrl/Cmd + Enter)",
    save: { saved: "Saved", saving: "Saving…", unsaved: "Unsaved", local: "Saved on this device" },
    tabs: { description: "Description", submissions: "Submissions", result: "Result", testcase: "Testcase", testResult: "Test Result" },
    solved: "✓ Solved", code: "Code", reset: "Reset to default code",
    resetConfirm: "Reset to the default code? Your current code for this language will be replaced.",
    status: {
      accepted: "Accepted", wrong_answer: "Wrong Answer", runtime_error: "Runtime Error", compile_error: "Compile Error",
      time_limit: "Time Limit Exceeded", invalid_testcase: "Invalid Testcase",
    } as Record<string, string>,
    case: (n: number) => `Case ${n}`, addCase: "Add a case", removeCase: "Remove case", resetCases: "Reset to examples",
    notJson: (v: string) => `Not valid JSON: ${v}`, empty: "(empty)",
    caseError: (n: number, e: string) => `Case ${n}: ${e}`,
    stdout: "Stdout", expected: "Expected", noOutput: "(no output)", lastInput: "Last executed input",
    running: "Running…", runHint: "Run your code (Ctrl/Cmd + ') to see results here.",
    runtimeMs: (ms: number) => `Runtime: ${ms} ms`, judging: "Judging against all test cases…",
    passed: (p: number, t: number) => `${p} / ${t} testcases passed`,
    runtime: "Runtime", memory: "Memory", language: "Language",
    signInPrefix: "Sign in", signInSuffix: " to see your submissions.",
    loading: "Loading…", noSubmissions: "No submissions yet. Submit your code (Ctrl/Cmd + Enter) when you are ready.",
    allSubmissions: "← All submissions", loadIntoEditor: "Load into editor", na: "N/A",
    ago: { s: (n: number) => `${n}s ago`, m: (n: number) => `${n}m ago`, h: (n: number) => `${n}h ago` },
    somethingWrong: "Something went wrong",
  },

  login: {
    welcome: "Welcome back", create: "Create your account", email: "Email", password: "Password",
    signIn: "Sign in", signUp: "Sign up", github: "Continue with GitHub",
    newHere: "New here? ", haveAccount: "Already have an account? ", createAccount: "Create an account",
    checkEmail: "Check your email",
    checkEmailBody: (email: string) => `We sent a confirmation link to ${email}. Click it to finish creating your account.`,
    checkSpam: "Nothing after a few minutes? Look in your spam folder.",
    backToSignIn: "← Back to sign in",
    // Supabase Auth error codes -> our wording
    errors: {
      invalid_credentials: "Wrong email or password.",
      email_not_confirmed: "Please confirm your email first: click the link we sent you (check spam too).",
      user_already_exists: "An account with this email already exists. Sign in instead.",
      email_exists: "An account with this email already exists. Sign in instead.",
      weak_password: "That password is too weak. Use at least 6 characters.",
      email_address_invalid: "That email address doesn't look right.",
      over_email_send_rate_limit: "Too many sign-ups right now. Please wait a few minutes and try again.",
      over_request_rate_limit: "Too many attempts. Please wait a minute and try again.",
      signup_disabled: "Sign-ups are closed for now.",
      default: "Something went wrong. Please try again.",
    } as Record<string, string>,
  },

  account: {
    menu: "Account menu", settings: "Account settings",
    title: "Account settings", photo: "Profile picture",
    photoHelp: "JPG, PNG, WebP or GIF, up to 5 MB. We crop it to a square.",
    upload: "Upload a photo", change: "Change photo", remove: "Remove photo", uploading: "Uploading…",
    saved: "Profile picture updated.", removed: "Profile picture removed.",
    notImage: "Please choose an image file.", tooBig: "That image is larger than 5 MB.",
    failed: (msg: string) => `Upload failed: ${msg}`,
    email: "Email", memberSince: "Member since",
  },

  bootcamp: {
    eyebrow: "Bootcamp",
    indexTitle: "In-person programs",
    indexIntro: "Intensive, hands-on programs that take you from practice problems to real interviews and real projects.",
    viewProgram: "View the program →",
    format: (days: number, hours: number) => `${days} days in person · about ${hours} h a day`,
    formatLabel: "Format", preWork: "Pre-work", location: "Location", dates: "Dates", datesTba: "Dates to be announced",
    participants: "Participants", finalActivity: "Final activity",
    outcomes: "What you will be able to do", prerequisites: "Before you join",
    checklistTitle: "Pre-work checklist",
    checklistIntro: "Tick each item as you finish it. Pre-work is required for the certificate.",
    checklistDone: (done: number, total: number) => `${done} / ${total} done`,
    checklistSaved: "Saved to your account", checklistLocal: "Saved on this device. Sign in to keep it across devices.",
    schedule: "Schedule", day: (n: number) => `Day ${n}`, noAi: "No AI today",
    takeHome: "Take-home", related: "Related",
    hackathon: "Hackathon", theme: "Theme", rules: "Rules", judging: "Judging",
    certificate: "Certificate of completion", certificateIntro: "You receive the certificate when you have:",
    partners: "Partners", partnerPlaceholder: "Partner logo",
  },

  notFound: "Not found",
};

export type Dict = typeof en;

const fr: Dict = {
  nav: { problems: "Problèmes", learn: "Apprendre", systemDesign: "Conception de systèmes", bootcamp: "Bootcamp", signIn: "Se connecter", signOut: "Se déconnecter", language: "Langue" },
  footer: { tagline: "Pratiquez, apprenez et préparez vos entretiens.", follow: "Suivre Beetcode", rights: "Tous droits réservés." },
  difficulty: { easy: "Facile", medium: "Moyen", hard: "Difficile" },
  topic: (tag: string) => FR_TOPICS[tag] ?? englishTopic(tag),
  continueTo: (title: string) => `Reprendre : ${title} →`,

  home: {
    stats: (total, easy, medium, hard) =>
      `${total} problèmes · ${easy} faciles · ${medium} moyens · ${hard} difficiles`,
    heroTop: "Mon propre",
    heroBottom: "Combat",
    intro: "Une sélection de problèmes d'entretien, classés par thème.",
    introSignedIn: "Votre code s'enregistre pendant que vous tapez : reprenez exactement là où vous en étiez.",
    introSignedOut: "Connectez-vous et votre code s'enregistre pendant que vous tapez.",
    allProblems: "Tous les problèmes",
    start: "Commencer →",
  },

  board: {
    blurb: { easy: "Échauffez-vous sur les bases", medium: "Le cœur de chaque entretien", hard: "Pour un vrai combat" },
    menu: "Menu", hideMenu: "Masquer le menu", showMenu: "Afficher le menu",
    problems: "Problèmes", allProblems: "Tous les problèmes", topics: "Thèmes",
    showFewer: "Voir moins", showAllTopics: (n) => `Voir les ${n} thèmes`,
    diffProblems: (label) => `Problèmes ${label.toLowerCase()}s`,
    heading: "Arène",
    filtered: (shown, total) => `${shown} de vos ${total} problèmes sélectionnés.`,
    unfiltered: (total) => `${total} problèmes sélectionnés. Écrivez la fonction, exécutez-la, soumettez-la.`,
    solved: "Résolus", attempted: "Tentés", toGo: "Restants", notStarted: "Pas commencé",
    byTopic: "Par thème", inOrder: "Dans l'ordre", clearFilters: "Effacer les filtres ✕",
    search: "Rechercher un problème", random: "Choisir un problème au hasard",
    colStatus: "Statut", colProblem: "Problème", colAcceptance: "Réussite", colDifficulty: "Difficulté",
    acceptanceRate: "Taux de réussite", noMatch: "Aucun problème ne correspond.",
  },

  progress: {
    title: "Votre progression", solved: "Résolus", signIn: "Connectez-vous pour suivre votre progression",
    empty: "Aucun problème pour l'instant. Lancez les migrations et le seed dans Supabase (voir le README).",
  },

  calendar: {
    prev: "Mois précédent", next: "Mois suivant",
    day: (n) => `Jour ${n}`,
    activeDays: (n) => `${n} ${plural(n, "jour actif", "jours actifs")}`,
    signIn: "Connectez-vous pour suivre",
    weekdays: ["D", "L", "M", "M", "J", "V", "S"],
    solvedOn: "Problème résolu",
    current: "Série en cours", best: "Meilleure série",
    days: (n) => `${n} ${plural(n, "jour", "jours")}`,
  },

  topicMap: { label: "Carte des thèmes", solved: (label, s, t) => `${label} : ${s} / ${t} résolus` },

  learn: {
    eyebrow: "Cours accéléré",
    title: "Tout ce qu'il faut pour l'entretien technique",
    intro: (n) =>
      `${n} leçons courtes. Chacune explique le principe, quand l'utiliser, ce que ça coûte, et donne une implémentation en Python et en JavaScript. Ensuite, passez directement aux problèmes associés.`,
    contentNote: "Les leçons sont pour l'instant en anglais.",
    order: "Du meilleur au pire :", cheatSheet: "Aide-mémoire complexité →", mustKnowTopics: "Thèmes incontournables", mustKnow: "Incontournable",
    howItWorks: "Le principe", whenToUse: "Quand l'utiliser", complexity: "Complexité",
    operation: "Opération", time: "Temps", space: "Espace",
    implementation: "Implémentation", runnable: "Prêt à exécuter : chaque exemple se termine par une petite démo et sa sortie attendue.",
    pitfalls: "Pièges courants", practice: "S'entraîner", practiceLink: (topic) => `Problèmes : ${topic} →`,
    previous: "← Précédent", next: "Suivant →",
    copy: "Copier", copied: "Copié",
    videoWalkthrough: "Explication en vidéo", videoBadge: "Vidéo",
    chart: {
      title: "La croissance de chaque complexité",
      xAxis: "Taille de l'entrée (n)", yAxis: "Opérations",
      excellent: "Excellent", good: "Bon", fair: "Moyen", bad: "Mauvais",
    },
    sorting: {
      title: "Les algorithmes de tri en un coup d'œil",
      algorithm: "Algorithme", time: "Complexité en temps", space: "Espace",
      best: "Meilleur", average: "Moyen", worst: "Pire", stable: "Stable", yes: "Oui", no: "Non",
      note: "k est l'étendue des valeurs (tri par comptage, par paquets) ou le nombre de chiffres (tri radix). L'espace est la mémoire supplémentaire utilisée. Stable signifie que les valeurs égales gardent leur ordre d'origine. En entretien, utilisez le tri intégré de votre langage (Timsort en Python, pour les objets Java et dans les moteurs JavaScript modernes), sauf si on vous demande d'en écrire un.",
    },
  },

  systemDesign: {
    eyebrow: "Conception de systèmes",
    title: "Concevoir des systèmes qui tiennent la charge",
    intro: "Comment réussir l'entretien de conception de systèmes : une méthode pour l'entretien, les chiffres à connaître, et des études de cas complètes avec exigences, estimations, architecture et approfondissements. Contenu en anglais.",
    fundamentals: "Les bases", caseStudies: "Études de cas", caseStudy: "Étude de cas", mustKnow: "Incontournable",
    overview: "Le problème", requirements: "Exigences", functional: "Fonctionnelles", nonFunctional: "Non fonctionnelles", outOfScope: "Hors périmètre",
    estimates: "Estimation de capacité", quantity: "Grandeur", value: "Valeur", how: "Calcul",
    architecture: "Architecture générale", components: "Composants", flows: "Fonctionnement", dataModel: "Modèle de données",
    entity: "Table", store: "Stockage", key: "Clé", fields: "Champs",
    api: "API", method: "Méthode", endpoint: "Appel", purpose: "Rôle",
    deepDives: "Approfondissements", tradeoffs: "Compromis", pitfalls: "Erreurs fréquentes", followUps: "Questions de relance à préparer",
    diagram: { title: "Architecture", messages: "Messages", media: "Médias" },
    previous: "← Précédent", next: "Suivant →",
  },

  problem: {
    example: (n) => `Exemple ${n}`, input: "Entrée", output: "Sortie",
    statementNote: "L'énoncé est pour l'instant en anglais.",
    back: "☰ Problèmes", previous: "Précédent", next: "Suivant",
    run: "Exécuter", submit: "Soumettre", runTitle: "Exécuter (Ctrl/Cmd + ')", submitTitle: "Soumettre (Ctrl/Cmd + Entrée)",
    save: { saved: "Enregistré", saving: "Enregistrement…", unsaved: "Non enregistré", local: "Enregistré sur cet appareil" },
    tabs: { description: "Énoncé", submissions: "Soumissions", result: "Résultat", testcase: "Cas de test", testResult: "Résultat du test" },
    solved: "✓ Résolu", code: "Code", reset: "Revenir au code de départ",
    resetConfirm: "Revenir au code de départ ? Votre code actuel pour ce langage sera remplacé.",
    status: {
      accepted: "Accepté", wrong_answer: "Mauvaise réponse", runtime_error: "Erreur d'exécution", compile_error: "Erreur de compilation",
      time_limit: "Temps limite dépassé", invalid_testcase: "Cas de test invalide",
    },
    case: (n) => `Cas ${n}`, addCase: "Ajouter un cas", removeCase: "Supprimer le cas", resetCases: "Revenir aux exemples",
    notJson: (v) => `JSON invalide : ${v}`, empty: "(vide)",
    caseError: (n, e) => `Cas ${n} : ${e}`,
    stdout: "Stdout", expected: "Attendu", noOutput: "(aucune sortie)", lastInput: "Dernière entrée exécutée",
    running: "Exécution…", runHint: "Exécutez votre code (Ctrl/Cmd + ') pour voir les résultats ici.",
    runtimeMs: (ms) => `Durée : ${ms} ms`, judging: "Évaluation sur tous les cas de test…",
    passed: (p, t) => `${p} / ${t} cas de test réussis`,
    runtime: "Durée", memory: "Mémoire", language: "Langage",
    signInPrefix: "Connectez-vous", signInSuffix: " pour voir vos soumissions.",
    loading: "Chargement…", noSubmissions: "Aucune soumission pour l'instant. Soumettez votre code (Ctrl/Cmd + Entrée) quand vous êtes prêt.",
    allSubmissions: "← Toutes les soumissions", loadIntoEditor: "Charger dans l'éditeur", na: "N/D",
    ago: { s: (n) => `il y a ${n} s`, m: (n) => `il y a ${n} min`, h: (n) => `il y a ${n} h` },
    somethingWrong: "Une erreur s'est produite",
  },

  login: {
    welcome: "Bon retour", create: "Créez votre compte", email: "E-mail", password: "Mot de passe",
    signIn: "Se connecter", signUp: "S'inscrire", github: "Continuer avec GitHub",
    newHere: "Nouveau ici ? ", haveAccount: "Vous avez déjà un compte ? ", createAccount: "Créer un compte",
    checkEmail: "Vérifiez vos e-mails",
    checkEmailBody: (email: string) => `Nous avons envoyé un lien de confirmation à ${email}. Cliquez dessus pour terminer la création de votre compte.`,
    checkSpam: "Rien après quelques minutes ? Regardez dans vos spams.",
    backToSignIn: "← Retour à la connexion",
    errors: {
      invalid_credentials: "E-mail ou mot de passe incorrect.",
      email_not_confirmed: "Confirmez d'abord votre e-mail : cliquez sur le lien envoyé (vérifiez aussi les spams).",
      user_already_exists: "Un compte existe déjà avec cet e-mail. Connectez-vous.",
      email_exists: "Un compte existe déjà avec cet e-mail. Connectez-vous.",
      weak_password: "Mot de passe trop faible. Utilisez au moins 6 caractères.",
      email_address_invalid: "Cette adresse e-mail ne semble pas valide.",
      over_email_send_rate_limit: "Trop d'inscriptions en ce moment. Patientez quelques minutes et réessayez.",
      over_request_rate_limit: "Trop de tentatives. Patientez une minute et réessayez.",
      signup_disabled: "Les inscriptions sont fermées pour le moment.",
      default: "Une erreur s'est produite. Veuillez réessayer.",
    } as Record<string, string>,
  },

  account: {
    menu: "Menu du compte", settings: "Paramètres du compte",
    title: "Paramètres du compte", photo: "Photo de profil",
    photoHelp: "JPG, PNG, WebP ou GIF, 5 Mo maximum. Nous la recadrons en carré.",
    upload: "Ajouter une photo", change: "Changer de photo", remove: "Supprimer la photo", uploading: "Envoi…",
    saved: "Photo de profil mise à jour.", removed: "Photo de profil supprimée.",
    notImage: "Veuillez choisir une image.", tooBig: "Cette image dépasse 5 Mo.",
    failed: (msg: string) => `Échec de l'envoi : ${msg}`,
    email: "E-mail", memberSince: "Membre depuis",
  },

  bootcamp: {
    eyebrow: "Bootcamp",
    indexTitle: "Programmes en présentiel",
    indexIntro: "Des programmes intensifs et pratiques pour passer des exercices aux vrais entretiens et aux vrais projets.",
    viewProgram: "Voir le programme →",
    format: (days, hours) => `${days} jours en présentiel · environ ${hours} h par jour`,
    formatLabel: "Format", preWork: "Travail préparatoire", location: "Lieu", dates: "Dates", datesTba: "Dates à venir",
    participants: "Participants", finalActivity: "Activité finale",
    outcomes: "Ce que vous saurez faire", prerequisites: "Avant de vous inscrire",
    checklistTitle: "Liste du travail préparatoire",
    checklistIntro: "Cochez chaque point une fois terminé. Le travail préparatoire est obligatoire pour le certificat.",
    checklistDone: (done, total) => `${done} / ${total} terminés`,
    checklistSaved: "Enregistré sur votre compte", checklistLocal: "Enregistré sur cet appareil. Connectez-vous pour le retrouver partout.",
    schedule: "Programme", day: (n) => `Jour ${n}`, noAi: "Sans IA aujourd'hui",
    takeHome: "À faire à la maison", related: "Pour aller plus loin",
    hackathon: "Hackathon", theme: "Thème", rules: "Règles", judging: "Notation",
    certificate: "Certificat de réussite", certificateIntro: "Vous recevez le certificat lorsque vous avez :",
    partners: "Partenaires", partnerPlaceholder: "Logo partenaire",
  },

  notFound: "Introuvable",
};

export const dictionaries: Record<Locale, Dict> = { en, fr };
