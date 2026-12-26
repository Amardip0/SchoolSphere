// Structured Subject-Wise Syllabus Catalog (JKG to Class 12, CS7035-style)
// Brand: Chetwode Crest Academy, Dehradun · AY 2026-27
// Benchmark: CBSE + ICSE + Cambridge / IGCSE Combined

function wingOf(cls) {
  if (cls === "JKG" || cls === "SKG") return "Pre-Primary";
  const n = Number(cls);
  if (n <= 5) return "Primary";
  if (n <= 8) return "Middle";
  if (n <= 10) return "Secondary";
  return "Senior Secondary";
}

function codePrefix(subject) {
  const s = subject.toLowerCase();
  if (s.includes("english")) return "ENG";
  if (s.includes("hindi")) return "HIN";
  if (s.includes("applied math")) return "APM";
  if (s.includes("math")) return "MTH";
  if (s.includes("physics")) return "PHY";
  if (s.includes("chemistry")) return "CHM";
  if (s.includes("biology")) return "BIO";
  if (s.includes("social science") || s.includes("social studies")) return "SST";
  if (s.includes("science") && !s.includes("computer") && !s.includes("political") && !s.includes("moral")) return "SCI";
  if (s.includes("evs")) return "EVS";
  if (s.includes("computer") || s.includes("information tech")) return "CSC";
  if (s.includes("sanskrit")) return "SKT";
  if (s.includes("accountancy")) return "ACC";
  if (s.includes("business")) return "BST";
  if (s.includes("economics")) return "ECO";
  if (s.includes("history")) return "HIS";
  if (s.includes("political")) return "POL";
  if (s.includes("geography")) return "GEO";
  if (s.includes("psychology") || s.includes("sociology")) return "PSY";
  if (s.includes("art")) return "ART";
  if (s.includes("general knowledge")) return "GKM";
  return "SUB";
}

function buildEntry(cls, subject, unitDefs, opts = {}) {
  const wing = wingOf(cls);
  const courseCode = `CCA-${codePrefix(subject)}-${String(cls).padStart(2, "0")}`;
  const weights = opts.weights || [20, 20, 20, 20, 20];
  const terms = opts.terms || ["Term 1", "Term 1", "Term 1", "Term 2", "Term 2"];

  const units = unitDefs.map((u, idx) => ({
    unitNo: idx + 1,
    title: u.title,
    subtopics: u.subtopics.map((st, sIdx) => `${idx + 1}.${sIdx + 1} ${st}`),
    term: terms[idx] || (idx < 3 ? "Term 1" : "Term 2"),
    weightage: weights[idx] ?? 20,
  }));

  const outcomes = [
    { code: "CO1", statement: `Recall and explain foundational concepts, vocabulary, and principles of ${subject} for ${cls === "JKG" || cls === "SKG" ? cls : `Class ${cls}`}.` },
    { code: "CO2", statement: `Apply methods, rules, and structured reasoning to solve graded problems and real-life tasks.` },
    { code: "CO3", statement: `Analyze patterns, evidence, texts, or data critically following CBSE, ICSE, and Cambridge inquiry benchmarks.` },
    { code: "CO4", statement: `Create projects, lab records, presentations, or written solutions demonstrating accuracy and independent learning.` },
  ];

  const coMapping = units.map(u => ({
    unit: `Unit ${u.unitNo}`,
    CO1: true,
    CO2: u.unitNo >= 1,
    CO3: u.unitNo >= 2,
    CO4: u.unitNo >= 3,
  }));

  const classLabel = cls === "JKG" || cls === "SKG" ? cls : `Class ${cls}`;
  const weeklyPeriods = opts.weeklyPeriods || (
    wing === "Pre-Primary" ? { lecture: 3, tutorial: 2, practical: 1 } :
    wing === "Primary" ? { lecture: 4, tutorial: 1, practical: 1 } :
    wing === "Middle" ? { lecture: 4, tutorial: 1, practical: 1 } :
    wing === "Secondary" ? { lecture: 5, tutorial: 1, practical: 1 } :
    { lecture: 5, tutorial: 1, practical: 2 }
  );

  return {
    title: `${classLabel} ${subject} — Structured Syllabus (AY 2026–27)`,
    courseCode,
    className: String(cls),
    wing,
    academicYear: "2026-27",
    subject,
    boardReference: "Combined Best Topics",
    type: "Full Syllabus",
    weeklyPeriods,
    prerequisites: opts.prerequisites || (
      cls === "JKG" ? "No formal prerequisite; age-appropriate readiness." :
      cls === "SKG" ? "Completion of JKG foundational readiness milestones." :
      `Successful completion of the previous class curriculum in ${subject} or foundational equivalent.`
    ),
    objectives: [
      `Build deep conceptual mastery in ${subject} aligned with CBSE, ICSE, and Cambridge / IGCSE learning standards.`,
      `Develop analytical thinking, structured communication, and practical problem-solving for ${classLabel} learners.`,
      `Integrate hands-on activities, continuous formative quizzes, and Term 1 / Term 2 assessment readiness.`,
    ],
    outcomes,
    units,
    coMapping,
    labEnvironment: opts.labEnvironment || (
      wing === "Pre-Primary" ? "Activity Corner, Phonics Flashcards, Manipulatives & Tactile Play Kit" :
      wing === "Primary" ? "Smart Classroom, Math/EVS Discovery Kit & Guided Reading Corner" :
      wing === "Middle" ? "Composite Science/Math Lab, Computer Lab (Scratch/Python) & Library" :
      "CBSE/ICSE-Standard Subject Lab, Smart Board, Digital Simulation Suite & Assessment Archive"
    ),
    textbooks: opts.textbooks || [
      `Chetwode Crest Academy Prescribed Core Reader — ${subject} (${classLabel})`,
      `NCERT / CBSE Standard Textbook for ${subject} (${classLabel})`,
    ],
    references: opts.references || [
      `ICSE Concept Enrichment Companion — ${subject}`,
      `Cambridge / IGCSE Inquiry Workbook — ${wing} Level`,
    ],
    description: `Official structured ${classLabel} ${subject} syllabus (${courseCode}) for AY 2026–27 combining the strongest topics from CBSE, ICSE, and Cambridge benchmarks with Unit-to-CO mapping and 100% Term weightage breakdown.`,
    topicsCovered: units.map(u => `Unit ${u.unitNo}: ${u.title} (${u.weightage}%)`),
    fileUrl: "",
    uploadedByName: "Academic Council · Chetwode Crest Academy",
  };
}

function prePrimaryUnits(subject, cls) {
  const isJ = cls === "JKG";
  if (subject.includes("English")) return [
    { title: "Listening & Oral Readiness", subtopics: ["Greeting phrases & classroom instructions", "Picture talk and storytelling", "Listening to short rhymes"] },
    { title: "Phonics & Letter Recognition", subtopics: [isJ ? "Alphabet A–Z letter sounds" : "Blends (sh, ch, th) and vowel sounds", "Upper- and lower-case matching", "Beginning sound identification"] },
    { title: "Pre-Writing & Tracing", subtopics: ["Standing, sleeping & slanting strokes", "Pattern curves & pencil grip", isJ ? "Tracing capital letters" : "Writing simple CVC words"] },
    { title: "Vocabulary & Sight Words", subtopics: ["Family, colours & everyday objects", "Action words through play", isJ ? "Picture-word pairing" : "High-frequency sight words"] },
    { title: "Rhymes, Reading & Expression", subtopics: ["Reciting action rhymes clearly", "Sequencing 3-step picture stories", "Show-and-tell confidence"] },
  ];
  if (subject.includes("Hindi")) return [
    { title: "Sravan & Maukhik Abhyas", subtopics: ["Simple Hindi greetings & songs", "Story listening with puppets", "Naming familiar objects"] },
    { title: "Swar Parichay", subtopics: [isJ ? "Vowels अ–अः recognition" : "Revision of Swar with pictures", "Sound-to-symbol matching", "Trace-and-colour vowels"] },
    { title: "Vyanjan Foundations", subtopics: [isJ ? "First row क–ङ introduction" : "Consonants क–ह reading & tracing", "Beginning sound games", "Oral repetition drills"] },
    { title: "Two-Letter & Simple Words", subtopics: [isJ ? "Picture identification words" : "Joining two-letter words (नल, घर)", "Matching words to pictures", "Simple rhythm chants"] },
    { title: "Balgeet & Kahani", subtopics: ["Reciting short Hindi poems", "Expressive facial gestures", "Circle-time vocabulary sharing"] },
  ];
  if (subject.includes("Math")) return [
    { title: "Pre-Number Concepts", subtopics: ["Big/small, tall/short, heavy/light", "More/less and same/different", "Sorting by colour and size"] },
    { title: "Number Recognition & Counting", subtopics: [isJ ? "Numbers 1–20 oral & written" : "Numbers 1–50 counting & writing", "One-to-one object correspondence", "Missing numbers activity"] },
    { title: "Shapes & Spatial Awareness", subtopics: ["Circle, square, triangle, rectangle", "Inside/outside, over/under", "Shape collage & block play"] },
    { title: "Patterns & Comparisons", subtopics: ["AB and ABB repeating patterns", "Before, after & between numbers", "Simple pairing games"] },
    { title: "Early Grouping & Measurement", subtopics: ["Grouping objects into sets of 2 and 5", "Non-standard length comparisons", "Calendar days of the week"] },
  ];
  if (subject.includes("EVS")) return [
    { title: "Myself & My Family", subtopics: ["Name, age and body parts", "Sense organs and hygiene", "Family members & kindness"] },
    { title: "Food, Clothes & Shelter", subtopics: ["Healthy fruits and vegetables", "Seasons and clothing", "Rooms in a home"] },
    { title: "Plants & Animals", subtopics: ["Common flowers, trees and leaves", "Pet, farm & wild animals", "Caring for living things"] },
    { title: "Transport & Helpers", subtopics: ["Land, air and water transport", "Traffic light safety", "Community helpers around us"] },
    { title: "Festivals & Earth Care", subtopics: ["Major Indian festivals & sharing", "Water conservation habits", "Clean classroom pledge"] },
  ];
  return [
    { title: "Fine Motor & Scribbling", subtopics: ["Freehand crayon exploration", "Dough rolling & pinching", "Threading large beads"] },
    { title: "Colouring & Brush Control", subtopics: ["Staying inside bold outlines", "Finger and sponge painting", "Primary colour mixing"] },
    { title: "Paper Craft & Folding", subtopics: ["Tearing and pasting collages", "Simple origami folds", "Greeting card decoration"] },
    { title: "Texture, Clay & Rhythm", subtopics: ["Clay modeling fruits & shapes", "Nature leaf printing", "Rhythmic clap-and-move music"] },
    { title: "Creative Showcase Portfolio", subtopics: ["Seasonal wall display artwork", "Group mural collaboration", "Guided presentation of art"] },
  ];
}

function standardFiveUnits(subject, wing, cls) {
  const n = Number(cls) || 1;
  if (subject.includes("English")) return [
    { title: "Reading Comprehension & Literary Appreciation", subtopics: ["Prose & unseen passage analysis", "Poetry imagery, rhyme & theme", "Vocabulary in context"] },
    { title: "Grammar & Language Structures", subtopics: ["Parts of speech & tenses", n >= 6 ? "Active/passive voice & reported speech" : "Sentence types & punctuation", "Editing & error correction"] },
    { title: "Writing Skills & Composition", subtopics: [n >= 9 ? "Formal letters, reports & analytical paragraphs" : "Paragraph, story & informal letter writing", "Notice/message drafting", "Structured brainstorming"] },
    { title: "Speaking & Listening Proficiency", subtopics: ["Role-play, debate & oral presentation", "Audio comprehension drills", "Pronunciation & intonation"] },
    { title: "Integrated Literature & Project Work", subtopics: ["Core textbook chapters & character study", "Cross-curricular reading journal", "Cambridge-style reflection task"] },
  ];
  if (subject.includes("Hindi")) return [
    { title: "Apathit Bodh (Comprehension)", subtopics: ["Gadyansh reading & inference", "Padyansh central idea", "Synonym, antonym & idiom usage"] },
    { title: "Vyakaran (Grammar)", subtopics: [n >= 6 ? "Sandhi, Samas & Vakya bhed" : "Sangya, Sarvanam, Kriya & Visheshan", "Gender, number & tense harmony", "Correct spelling (Vartani)"] },
    { title: "Sahitya — Gadya Khand", subtopics: ["Core prose lessons", "Character & moral analysis", "Short & long answer framing"] },
    { title: "Sahitya — Padya Khand", subtopics: ["Poems & dohe recitation", "Poetic devices & meaning", "Cultural context discussion"] },
    { title: "Rachnatmak Lekhan", subtopics: ["Anuchchhed & Nibandh writing", "Patra lekhan (formal/informal)", "Samvad / Chitra varnan"] },
  ];
  if (subject.includes("Math")) return [
    { title: n >= 11 ? "Sets, Relations & Calculus Foundations" : n >= 9 ? "Number Systems & Algebra" : "Number Sense & Operations", subtopics: [n >= 11 ? "Functions, limits & derivatives" : "Place value, integers & rational numbers", "Polynomials, equations & identities", "Mental math & estimation"] },
    { title: n >= 11 ? "Trigonometry & Coordinate Geometry" : "Algebraic Thinking & Patterns", subtopics: ["Linear & quadratic expressions", "Graphs & coordinate plotting", "Word problem modelling"] },
    { title: "Geometry & Mensuration", subtopics: [n >= 9 ? "Congruence, similarity & circles" : "Lines, angles, triangles & polygons", "Perimeter, area & surface volume", "Geometric constructions"] },
    { title: n >= 11 ? "Vectors, Matrices & Probability" : "Ratio, Proportion & Commercial Math", subtopics: ["Percentages, profit/loss & interest", "Proportional reasoning", "Financial literacy applications"] },
    { title: "Statistics, Data Handling & Probability", subtopics: ["Mean, median, mode & dispersion", "Bar graphs, histograms & pie charts", "Empirical & theoretical probability"] },
  ];
  if (subject.includes("Physics")) return [
    { title: "Mechanics & Kinematics", subtopics: ["Units, dimensions & vector analysis", "Laws of motion & friction", "Work, energy & power"] },
    { title: "Gravitation & Properties of Matter", subtopics: ["Universal gravitation & orbits", "Elasticity, fluids & thermodynamics", "Oscillations & waves"] },
    { title: "Electricity & Magnetism", subtopics: ["Electrostatics & Gauss law", "Current electricity & Kirchhoff rules", "Magnetic effects & EMI"] },
    { title: "Optics & Wave Phenomena", subtopics: ["Ray optics & optical instruments", "Interference & diffraction", "Refraction & lens equations"] },
    { title: "Modern Physics & Semiconductors", subtopics: ["Dual nature of radiation & atoms", "Nuclear physics basics", "Diodes, logic gates & practical viva"] },
  ];
  if (subject.includes("Chemistry")) return [
    { title: "Atomic Structure & Periodicity", subtopics: ["Quantum numbers & electronic config", "Periodic trends & reactivity", "Chemical bonding & VSEPR"] },
    { title: "Stoichiometry & States of Matter", subtopics: ["Mole concept & redox balancing", "Thermodynamics & enthalpy", "Chemical equilibrium & kinetics"] },
    { title: "Solutions & Electrochemistry", subtopics: ["Colligative properties", "Nernst equation & cells", "Surface & coordination chemistry"] },
    { title: "Inorganic Chemistry Elements", subtopics: ["s-, p-, d- & f-block trends", "Qualitative salt analysis", "Industrial processes"] },
    { title: "Organic Chemistry & Biomolecules", subtopics: ["IUPAC nomenclature & isomerism", "Functional group reactions", "Polymers, biomolecules & lab prep"] },
  ];
  if (subject.includes("Biology")) return [
    { title: "Diversity & Cell Biology", subtopics: ["Classification & taxonomy", "Cell structure, organelles & mitosis", "Biomolecules & enzymes"] },
    { title: "Plant Physiology", subtopics: ["Photosynthesis & respiration", "Transport & mineral nutrition", "Plant growth regulators"] },
    { title: "Human Physiology", subtopics: ["Digestion, circulation & respiration", "Excretion & neural control", "Endocrine regulation"] },
    { title: "Genetics & Biotechnology", subtopics: ["Mendelian inheritance & DNA", "Molecular basis & gene expression", "PCR, rDNA & ethics"] },
    { title: "Ecology, Reproduction & Environment", subtopics: ["Human & plant reproduction", "Ecosystems & biodiversity", "Conservation & practical slides"] },
  ];
  if (subject.includes("Computer") || subject.includes("Information")) return [
    { title: "Computer Systems & Architecture", subtopics: ["Hardware, OS & memory hierarchy", "Data representation & logic", "Networking & cyber safety"] },
    { title: "Programming Fundamentals", subtopics: [n >= 9 ? "Python syntax, loops & functions" : "Block coding / Python basics", "Conditionals & problem decomposition", "Debugging practices"] },
    { title: "Data Structures & Databases", subtopics: [n >= 9 ? "Lists, dictionaries & SQL queries" : "Tables, spreadsheets & structured data", "Sorting & searching basics", "Data integrity & ethics"] },
    { title: "Web, AI & Digital Citizenship", subtopics: ["HTML/CSS basics & UX", "Intro to AI & responsible use", "Digital footprint & privacy"] },
    { title: "Applied Project & Lab Practicals", subtopics: ["Mini software/web project", "Flowchart & documentation", "Practical evaluation & viva"] },
  ];
  if (subject.includes("Accountancy")) return [
    { title: "Accounting Principles & Journal", subtopics: ["GAAP, Ind-AS & double entry", "Journal, ledger & trial balance", "Subsidiary books & BRS"] },
    { title: "Depreciation & Financial Statements", subtopics: ["SLM & WDV methods", "Trading, P&L & Balance Sheet", "Adjustments & errors"] },
    { title: "Partnership Accounting", subtopics: ["Goodwill, admission & retirement", "Revaluation & dissolution", "Capital accounts"] },
    { title: "Company Accounts", subtopics: ["Issue & forfeiture of shares", "Debentures & redemption", "Schedule III reporting"] },
    { title: "Ratio Analysis & Cash Flow", subtopics: ["Liquidity & profitability ratios", "Cash Flow Statement (AS-3)", "Computerised accounting project"] },
  ];
  if (subject.includes("Business")) return [
    { title: "Nature & Principles of Management", subtopics: ["Functions of management", "Fayol & Taylor principles", "Business environment"] },
    { title: "Planning, Organising & Staffing", subtopics: ["Decision making & org structures", "Delegation & decentralisation", "Recruitment & training"] },
    { title: "Directing & Controlling", subtopics: ["Motivation & leadership styles", "Communication barriers", "KPI control process"] },
    { title: "Business Finance & Markets", subtopics: ["Capital structure & working capital", "SEBI & stock exchange", "Financial planning"] },
    { title: "Marketing & Consumer Protection", subtopics: ["4Ps of marketing mix", "Branding & digital channels", "Consumer rights & case study"] },
  ];
  if (subject.includes("Economics")) return [
    { title: "Microeconomics Foundations", subtopics: ["Scarcity, PPF & opportunity cost", "Demand, supply & elasticity", "Consumer equilibrium"] },
    { title: "Production, Cost & Markets", subtopics: ["Laws of returns & cost curves", "Perfect competition & monopoly", "Revenue & firm equilibrium"] },
    { title: "National Income & Macro Policy", subtopics: ["GDP, GNP & measurement methods", "Money, banking & RBI tools", "Aggregate demand & multiplier"] },
    { title: "Government Budget & Balance of Payments", subtopics: ["Fiscal deficit & taxation", "Exchange rate mechanisms", "Open economy macroeconomics"] },
    { title: "Indian Economic Development", subtopics: ["Post-1991 reforms & GST", "Human capital & rural development", "Sustainable growth project"] },
  ];
  if (subject.includes("History")) return [
    { title: "Ancient & Early Civilisations", subtopics: ["Harappan, Mesopotamian & classical worlds", "Archaeological sources", "Trade & cultural exchange"] },
    { title: "Medieval Transitions", subtopics: ["Empires, administration & art", "Bhakti & Sufi traditions", "Agrarian society"] },
    { title: "Modern World & Industrialisation", subtopics: ["Revolutions & nation-states", "Industrial society & print culture", "Global shifts"] },
    { title: "Colonialism & Freedom Struggle", subtopics: ["1857 revolt & social reform", "Gandhian mass movements", "Constitutional evolution"] },
    { title: "Contemporary History & Source Skills", subtopics: ["Post-independence nation building", "Map work & primary sources", "Historiography project"] },
  ];
  if (subject.includes("Political")) return [
    { title: "Constitutional Foundations", subtopics: ["Making of Indian Constitution", "Fundamental rights & duties", "Preamble & DPSP"] },
    { title: "Government Organs & Federalism", subtopics: ["Legislature, executive & judiciary", "Centre-state relations", "Local self-government"] },
    { title: "Political Theory & Justice", subtopics: ["Liberty, equality & justice", "Secularism & citizenship", "Democratic debates"] },
    { title: "Indian Politics & Parties", subtopics: ["Electoral system & coalitions", "Social movements & inclusion", "Policy governance"] },
    { title: "Global Politics & International Orgs", subtopics: ["UN, WTO & regional blocs", "Security & climate diplomacy", "Case study analysis"] },
  ];
  if (subject.includes("Geography")) return [
    { title: "Geomorphology & Earth Systems", subtopics: ["Interior of Earth & plate tectonics", "Landforms & weathering", "Rock cycle"] },
    { title: "Climatology & Oceans", subtopics: ["Atmospheric circulation & monsoon", "Ocean currents & salinity", "Climate zones"] },
    { title: "Resources & Economic Geography", subtopics: ["Soil, water, forest & energy", "Agriculture & industrial belts", "Transport networks"] },
    { title: "Human & Population Geography", subtopics: ["Demographics & migration", "Urbanisation & settlements", "Human development index"] },
    { title: "Cartography, GIS & Map Work", subtopics: ["Toposheet interpretation", "Contour & thematic maps", "Field survey report"] },
  ];
  if (subject.includes("Psychology")) return [
    { title: "Foundations of Psychology", subtopics: ["Branches & research methods", "Biological basis of behaviour", "Ethics in study"] },
    { title: "Cognitive Processes", subtopics: ["Attention, perception & memory", "Learning & conditioning", "Thinking & problem solving"] },
    { title: "Motivation, Emotion & Self", subtopics: ["Human needs & emotional intelligence", "Personality theories", "Self-concept"] },
    { title: "Life Challenges & Mental Health", subtopics: ["Stress management & coping", "Psychological disorders overview", "Counselling basics"] },
    { title: "Social Psychology & Practicals", subtopics: ["Attitudes, conformity & group dynamics", "Psychometric testing", "Case profile project"] },
  ];
  if (subject.includes("Sanskrit")) return [
    { title: "Varnamala & Pronunciation", subtopics: ["Swar, vyanjan & sandhi intro", "Clear shloka recitation", "Writing Devanagari script"] },
    { title: "Shabdroop & Dhaturoop", subtopics: ["Common noun declensions", "Present, past & future verb forms", "Agreement rules"] },
    { title: "Gadya & Padya Lessons", subtopics: ["Short prose stories", "Subhashitani moral verses", "Translation practice"] },
    { title: "Comprehension & Vocabulary", subtopics: ["Unseen simple passage", "Numbers, days & daily words", "Question formation"] },
    { title: "Creative Usage & Heritage", subtopics: ["Sentence framing", "Cultural essays in brief", "Oral recital assessment"] },
  ];
  if (subject.includes("General Knowledge")) return [
    { title: "India — Heritage & Geography", subtopics: ["States, capitals & rivers", "National symbols & festivals", "Great Indian personalities"] },
    { title: "World Around Us", subtopics: ["Continents, oceans & flags", "Famous landmarks", "Global cultures"] },
    { title: "Science, Space & Nature", subtopics: ["Solar system & inventions", "Plants, animals & eco-habits", "Everyday technology"] },
    { title: "Values, Ethics & Life Skills", subtopics: ["Honesty, empathy & respect", "Road & digital safety", "Teamwork & mindfulness"] },
    { title: "Current Affairs & Quiz Club", subtopics: ["Sports & awards highlights", "Environmental awareness", "Interactive quiz rounds"] },
  ];
  if (subject.includes("Social Studies") || subject.includes("Social Science")) return [
    { title: "History — Our Past & Heritage", subtopics: [n >= 9 ? "Revolutions, nationalism & modern world" : n >= 6 ? "Early kingdoms, empires & cultural exchanges" : "My community, timelines & local heritage", "Primary sources, inscriptions & stories", "Map-based historical tracing"] },
    { title: "Geography — Earth, Resources & Climate", subtopics: ["Physical features, rivers & soils", n >= 9 ? "Drainage, monsoon & contemporary India" : "Landforms, weather & natural vegetation", "Sustainable resource management"] },
    { title: "Civics — Democracy, Rights & Governance", subtopics: [n >= 9 ? "Constitutional design & electoral politics" : "Local self-government & community rules", "Fundamental rights, duties & equality", "Role of Parliament & Judiciary"] },
    { title: "Economics & Everyday Society", subtopics: [n >= 9 ? "Development, sectors of economy & globalisation" : "Goods, services & livelihoods", "Financial awareness & cooperation", "Case studies from Uttarakhand & India"] },
    { title: "Map Work, Inquiry & Project Portfolio", subtopics: ["Political & physical map identification", "Field survey / heritage exhibition model", "Term-end analytical presentation"] },
  ];
  // Science / EVS default
  return [
    { title: "Living Systems & Environment", subtopics: ["Plants, animals & ecosystems", "Nutrition, health & adaptation", "Biodiversity stewardship"] },
    { title: "Matter, Materials & Change", subtopics: ["States of matter & separation", "Acids, bases & chemical changes", "Everyday materials"] },
    { title: "Force, Motion & Energy", subtopics: ["Light, sound & electricity", "Simple machines & gravity", "Renewable energy"] },
    { title: "Earth, Space & Sustainability", subtopics: ["Weather, soil & water cycle", "Solar system & astronomy", "Climate responsibility"] },
    { title: "Scientific Inquiry & Lab Activity", subtopics: ["Observation & hypothesis framing", "Record keeping & models", "Term-end project viva"] },
  ];
}

export function buildFullSyllabusCatalog() {
  const catalog = [];
  const plan = [
    ["JKG", ["English (Phonics & Early Literacy)", "Hindi (Akshar & Kavita)", "Mathematics (Numbers & Shapes)", "EVS / General Awareness", "Art, Craft & Motor Skills"]],
    ["SKG", ["English (Phonics & Early Literacy)", "Hindi (Akshar & Kavita)", "Mathematics (Numbers & Shapes)", "EVS / General Awareness", "Art, Craft & Motor Skills"]],
    ["1", ["English", "Hindi", "Mathematics", "Environmental Studies (EVS)", "Computer Science (Foundations)", "General Knowledge & Moral Science"]],
    ["2", ["English", "Hindi", "Mathematics", "Environmental Studies (EVS)", "Computer Science (Foundations)", "General Knowledge & Moral Science"]],
    ["3", ["English", "Hindi", "Mathematics", "Environmental Studies (EVS)", "Science", "Social Studies", "Computer Science (Foundations)", "General Knowledge & Moral Science"]],
    ["4", ["English", "Hindi", "Mathematics", "Environmental Studies (EVS)", "Science", "Social Studies", "Computer Science (Foundations)", "General Knowledge & Moral Science"]],
    ["5", ["English", "Hindi", "Mathematics", "Environmental Studies (EVS)", "Science", "Social Studies", "Computer Science (Foundations)", "General Knowledge & Moral Science"]],
    ["6", ["English", "Hindi", "Mathematics", "Science", "Social Science", "Computer Science (Coding & AI Basics)", "Sanskrit / Third Language"]],
    ["7", ["English", "Hindi", "Mathematics", "Science", "Social Science", "Computer Science (Coding & AI Basics)", "Sanskrit / Third Language"]],
    ["8", ["English", "Hindi", "Mathematics", "Science", "Social Science", "Computer Science (Coding & AI Basics)", "Sanskrit / Third Language"]],
    ["9", ["English Language & Literature", "Hindi Course A", "Mathematics (Standard)", "Science (Theory + Practical)", "Social Science", "Information Technology / Computer Applications"]],
    ["10", ["English Language & Literature", "Hindi Course A", "Mathematics (Standard)", "Science (Theory + Practical)", "Social Science", "Information Technology / Computer Applications"]],
    ["11", ["English Core", "Physics", "Chemistry", "Mathematics", "Biology", "Computer Science (Python & SQL)", "Accountancy", "Business Studies", "Economics", "Applied Maths / IP", "History", "Political Science", "Geography", "Psychology / Sociology"]],
    ["12", ["English Core", "Physics", "Chemistry", "Mathematics", "Biology", "Computer Science (Python & SQL)", "Accountancy", "Business Studies", "Economics", "Applied Maths / IP", "History", "Political Science", "Geography", "Psychology / Sociology"]],
  ];

  for (const [cls, subjects] of plan) {
    const wing = wingOf(cls);
    for (const subject of subjects) {
      const units = wing === "Pre-Primary"
        ? prePrimaryUnits(subject, cls)
        : standardFiveUnits(subject, wing, cls);
      catalog.push(buildEntry(cls, subject, units));
    }
  }
  return catalog;
}
