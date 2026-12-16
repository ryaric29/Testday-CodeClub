const fs = require("fs");
const path = require("path");

const calendarPath = path.join(__dirname, "..", "basic.ics");
const calendar = fs.readFileSync(calendarPath, "utf8");
const SCHOOL_TIME_ZONE = "America/New_York";

// Official class names and common ways teachers write them in calendar titles.
const classes = [
    { name: "AP Physics 2", matches: ["AP Physics 2", "AP 2", "AP2"] },
    {
        name: "AP Physics C Mechanics",
        matches: [
            "AP Physics C Mechanics", "AP Physics C Mechanics", "AP Physics C - Mechanics",
            "AP Physics C Mech", "AP Physics C MECH", "APC Mech", "AP C Mech"
        ]
    },
    {
        name: "AP Physics C Electricity and Magnetism",
        matches: [
            "AP Physics C Electricity and Magnetism", "AP Physics C: Electricity and Magnetism",
            "AP Physics C Electromagnetism", "AP Physics C E&M", "AP Physics C EM",
            "AP Physics C - EM", "AP C Electromagnetism"
        ]
    },
    { name: "AP Psychology", matches: ["AP Psychology"] },
    { name: "AP Microeconomics", matches: ["AP Micro", "AP Microeconomics"] },
    {
        name: "AP English Literature & Composition",
        matches: [
            "AP Lit", "AP Literature",
            "AP English Literature and Composition",
            "AP English Literature & Composition"
        ]
    },
    {
        name: "AP English Language & Composition",
        matches: [
            "AP Lang", "APLang", "P Lang&Comp",
            "AP English Language and Composition",
            "AP English Language & Composition"
        ]
    },
    {
        name: "AP Calculus BC",
        matches: ["AP Calculus BC", "AP Calc BC", "AB Calc BC"]
    },
    {
        name: "AP Calculus AB",
        matches: ["AP Calculus AB", "AP Calc AB", "P Calc AB", "AP Calc-AB"]
    },
    {
        name: "Calculus Honors",
        matches: ["Calc H", "Calc Honors", "Calculus H", "Calculus Honors", "Honors Calculus"]
    },
    { name: "MAT 397: Calculus III", matches: ["Calc III", "Calculus III", "MAT 397"] },
    { name: "Pre-Calculus Honors", matches: ["Pre-Calc", "Pre Calc", "Pre-Calculus", "Pre-Calculus Honors"] },
    {
        name: "Algebra I Honors",
        matches: [
            "Algebra 1 Honors", "Algebra I Honors", "Alg 1 Honors",
            "Grade 9 Algebra", "Algebra I", "Algebra 1", "Alg I", "Alg 1"
        ]
    },
    { name: "Algebra II/Trigonometry Honors", matches: ["Algebra 2", "Algebra II", "Algebra II Trigonometry Honors", "Alg 2"] },
    { name: "Math Analysis I Honors", matches: ["Math Analysis I", "Math Analysis I Honors", "MA1", "MA 1", "MA I"] },
    { name: "Math Analysis II Honors", matches: ["Math Analysis II", "Math Analysis II Honors", "MAII", "MA II", "MA2", "MA 2"] },
    { name: "Geometry Honors", matches: ["Geometry Honors", "Geometry"] },
    { name: "AP Statistics", matches: ["AP Statistics", "AP Stats"] },
    {
        name: "Chemistry Honors",
        matches: [
            "Chemistry Quiz Honors", "Honors Chem", "Chem H", "Chem Honors",
            "Chemistry Honors", "Sophomore Honors Chemistry", "Chemistry"
        ]
    },
    { name: "AP Chemistry", matches: ["AP Chemistry", "AP Chem"] },
    { name: "Organic Chemistry", matches: ["Organic Chemistry", "Organic Chem"] },
    {
        name: "Physics Honors",
        matches: [
            "Physics Honors", "Honors Physics", "Physics H", "H Physics",
            "9th Grade Physics", "Honors Gravitation"
        ]
    },
    { name: "AP Biology", matches: ["AP Biology", "AP Bio"] },
    { name: "Biology Honors", matches: ["Biology Honors", "Bio H", "Bio Honors"] },
    {
        name: "Anatomy & Physiology",
        matches: ["Anatomy and Physiology", "Anatomy & Physiology", "A&P"]
    },
    {
        name: "AP Human Geography",
        matches: ["AP Human Geography", "APHG", "APHuG", "AP HUG"]
    },
    { name: "AP Macroeconomics", matches: ["AP Macro", "AP Macroeconomics"] },
    {
        name: "AP US Government and Politics",
        matches: ["AP Gov", "AP United States Government and Politics", "AP US Government", "AP US Government and Politics"]
    },
    {
        name: "AP United States History",
        matches: ["APUSH", "AP US History", "AP United States History"]
    },
    { name: "Global Studies Honors", matches: ["Global Studies", "Global Studies Honors"] },
    {
        name: "Intro to Research & Financial Literacy",
        matches: ["Intro to Research", "Introduction to Research", "Research and Financial Literacy", "Intro to Research and Financial Literacy"]
    },
    {
        name: "AP Computer Science Principles",
        matches: ["AP Computer Science Principles", "AP CSP"]
    },
    {
        name: "AP Computer Science",
        matches: ["AP Computer Science Test", "AP CS Test"],
        includeInCatalog: false
    },
    { name: "AP Seminar", matches: ["AP Seminar"] },
    { name: "AP Research", matches: ["AP Research"] },
    { name: "American Film /Financial Literacy", matches: ["American Film", "American Film Financial Literacy"] },
    { name: "SOC 101: Introduction to Sociology", matches: ["SOC 101", "SOC101", "Introduction to Sociology"] },
    { name: "The Global Challenge", matches: ["The Global Challenge", "Global Challenge"] },
    { name: "WGS 101: Women’s and Gender Studies", matches: ["WGS 101", "WGS101", "Women’s and Gender Studies"] },
    {
        name: "U.S. History I Honors",
        matches: ["U.S. History I Honors", "US History I Honors", "US History I H", "US I H", "US1 H", "US I History IH"]
    },
    {
        name: "U.S. History I Honors",
        matches: ["U.S. History I", "US History I", "USI", "US1", "US I", "United States History I"]
    },
    {
        name: "U.S. History II Honors",
        matches: ["U.S. History II Honors", "US History II Honors", "US 2 Honors", "USII H"]
    },
    { name: "U.S. History II Honors", matches: ["U.S. History II", "US History II", "US II", "USII", "US2"] },
    {
        name: "English I Honors",
        matches: ["English I H", "English I Hon", "English 1 Honors", "English I Honors", "ELA I H", "ELA IH"]
    },
    {
        name: "English II Honors",
        matches: [
            "English IIH", "English II H", "English 2 Honors", "English II Honors",
            "English 10H", "English 10 Honors", "ELA II H"
        ]
    },
    { name: "English II Honors", matches: ["English IIH", "English II H", "English 2 Honors", "English II Honors",
            "English 10H", "English 10 Honors", "ELA II H",
            "TEWWG", "Their Eyes Were Watching God"] },
    
    {
        name: "English III Honors",
        matches: ["English III H", "English 3 Honors", "ELA III H"]
    },
    { name: "English III Honors", matches: ["English III", "English 3"] },
    {
        name: "English IV Honors",
        matches: ["English IV H", "English 4 Honors", "ELA IV H"]
    },
    { name: "English IV Honors", matches: ["English IV", "English 4"] },
    {
        name: "WRT 105: Practices of Academic Writing",
        matches: ["WRT 105", "WRT105", "Practices of Academic Writing"]
    },
    { name: "Spanish I", matches: ["Spanish 1", "Spanish I"] },
    { name: "Spanish II", matches: ["Spanish 2", "Spanish II", "SP2"] },
    { name: "Spanish III Honors", matches: ["Spanish 3", "Spanish III", "Spanish 3 Honors", "Spanish III Honors", "Spanish 3H", "Spanish III H"] },
    { name: "Spanish III Honors", matches: ["Spanish 3", "Spanish III"] },
    {
        name: "Spanish Conversation & Culture",
        matches: [
            "SP Conv & Culture", "Spanish conv & culture", "Spanish Conversation",
            "Spanish C&C", "Spanish C& C", "SPC&C", "SpC&C",
            "Spanish III Conversation and Culture"
        ]
    },
    { name: "SPA 201: Intermediate Spanish", matches: ["SPA201", "SP201", "SPA 201", "Intermediate Spanish"] },
    { name: "French I", matches: ["French I"] },
    { name: "French II", matches: ["French II"] },
    { name: "French III Honors", matches: ["French III", "French III Honors"] },
    { name: "French 201: Intermediate French", matches: ["FRE 201", "French 201", "Intermediate French"] },
    { name: "Mandarin I", matches: ["Mandarin I", "Mandarin 1"] },
    { name: "Mandarin II", matches: ["Mandarin II", "Mandarin 2"] },
    { name: "Mandarin III Honors", matches: ["Mandarin III", "Mandarin III Honors", "Mandarin 3 Honors"] },
    { name: "AP Chinese Language & Culture", matches: ["AP Chinese Language", "AP Chinese Language and Culture", "AP Chinese"] },
    { name: "AP Spanish Language & Culture", matches: ["AP Spanish Language", "AP Spanish Language and Culture", "AP Spanish"] },
    { name: "Intro to Digital Media", matches: ["Digital Media", "Introduction to Digital Media", "Intro to Digital Media"] },
    { name: "Digital Electronics", matches: ["Digital Electronics"] },
    { name: "Adobe Illustrator", matches: ["Adobe Illustrator"], includeInCatalog: false },
    { name: "Logic Pro", matches: ["Logic Pro"], includeInCatalog: false },
    { name: "Foundations in Fashion Design", matches: ["Fashion Design", "Foundations in Fashion Design"] },
    { name: "Apparel Design I", matches: ["Apparel Design"] },
    { name: "Nutrition Food and Health", matches: ["Nutrition", "Nutrition Food and Health"] },
    { name: "Health and Wellness", matches: ["Health", "Health and Wellness"] },
    { name: "ECS 102", matches: ["ECS 102", "ECS-102"] },
    { name: "CHE 113: Forensic Science", matches: ["Forensic Science", "CHE 113"] },
    { name: "Introduction to Law & Justice", matches: ["Intro to Law and Justice", "Introduction to Law and Justice"] },
    {
        name: "Introduction to Business Management",
        matches: ["Intro to Business", "Intro to Bus", "Introduction to Business Management"]
    },
    {
        name: "FIN 218: Financial Markets and Institutions",
        matches: [
            "FMFI", "FMAI", "Financial Markets and Institutions",
            "Financial Markets and Financial Institutions",
            "FIN 218 Financial Markets and Institutions"
        ]
    },
    {
        name: "ACC 151: Introduction to Financial Accounting",
        matches: ["Financial Accounting", "Accounting", "ACC 151 Introduction to Financial Accounting"]
    },
    {
        name: "MGMT 116: Quantitative Analysis with Application for Business",
        matches: [
            "Business Analytics",
            "MGMT 116 Quantitative Analysis with Application for Business"
        ]
    },
    { name: "Roadmap to Computing", matches: ["Roadmap to Computing", "CS 100 Roadmap to Computing"] }
];

// Additional 2026-27 catalog courses. Their official names are recognized
// directly in calendar titles, so students can select them as the school adds tests.
const additionalCatalogCourses = [
    "Physical Education",
    "Social Issues",
    "First Aid",
    "Family Living",
    "AP 2-D Art and Design",
    "Art of Gaming",
    "Drawing Fundamentals",
    "Painting",
    "Band",
    "Band 2",
    "Music Appreciation",
    "Chorus",
    "Introduction to Aerospace Engineering",
    "Aerospace Engineering Principals",
    "Applied Aerospace Engineering",
    "Aerospace Engineering Seminar",
    "Space Systems",
    "Introduction to Engineering Design",
    "Engineering Design Lab",
    "Introduction to Automotive Technology",
    "Systems Analysis",
    "Senior Capstone",
    "Fundamentals of 2D Design & Drawing",
    "Foundations of Graphic Design Through Art History",
    "Graphic Design Studio I",
    "Graphic Design Studio II/Professional Practice & Design",
    "Intro to Programming",
    "An Introduction to Artificial Intelligence",
    "Game Architecture & Design",
    "Computer Science Capstone",
    "Game Modification & Development",
    "CPS 155: Intro. to Cybersecurity",
    "Introduction to Game Design",
    "Culinary Essentials I",
    "Introduction to Culinology",
    "Chemistry of Food",
    "Nutrition Food and Health",
    "Culinary Essentials II",
    "Advanced Culinology",
    "Microbiology of Food",
    "Intro to Broadcast Media",
    "Graphics & Animation",
    "Advanced Video and Audio Production",
    "Capstone in Broadcast Media",
    "Apparel Design I",
    "Fashion Art & Design I",
    "Apparel Design II",
    "Fashion Art & Design II",
    "Fashion Art & Design III",
    "Apparel Design III",
    "Entrepreneurship",
    "Constitutional Law",
    "Intro. to the Analysis of Public Policy",
    "Criminology",
    "Senior Seminar in Law/Financial Literacy"
];

for (const name of new Set(additionalCatalogCourses)) {
    if (!classes.some(classInfo => classInfo.name === name)) {
        classes.push({ name, matches: [name] });
    }
}
function decodeCalendarText(value) {
    return String(value ?? "")
        .replace(/\\n/gi, " ")
        .replace(/\\,/g, ",")
        .replace(/\\;/g, ";")
        .replace(/\\\\/g, "\\")
        .replace(/&quot\\?;/gi, '"')
        .replace(/&amp\\?;/gi, "&")
        .replace(/&lt\\?;/gi, "<")
        .replace(/&gt\\?;/gi, ">");
}

function normalizeText(value) {
    return decodeCalendarText(value)
        .toLowerCase()
        .replace(/([a-z])(\d)/g, "$1 $2")
        .replace(/(\d)(?!th\b)([a-z])/g, "$1 $2")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\s+/g, " ");
}

function isExcludedEvent(summary) {
    const text = ` ${normalizeText(summary)} `;

    const containsSam =
        /(?:^|[^a-z0-9])s[.\s]+a[.\s]+m\.?(?=$|[^a-z0-9])/i.test(summary) ||
        /(?:^|[^a-z0-9])SAM(?=$|[^a-z0-9])/.test(summary);

    const excludedPhrases = [
        "ap exam",
        "njsla",
        "start strong",
        "placement test",
        "certiport",
        "olympiad",
        "servsafe",
        "sat act prep",
        "private prep",
        "sponsored event"
    ];

    return containsSam || excludedPhrases.some(phrase =>
        text.includes(` ${normalizeText(phrase)} `)
    );
}

function findClassMatch(summaryText) {
    const normalized = normalizeText(summaryText);
    const paddedSummary = ` ${normalized} `;

    // First trust explicit course names and established course abbreviations.
    // Prefer the most specific whole-phrase match, but never break a tie by array order.
    const possibleMatches = [];

    for (const classInfo of classes) {
        for (const alias of classInfo.matches) {
            const normalizedAlias = normalizeText(alias);

            if (normalizedAlias && paddedSummary.includes(` ${normalizedAlias} `)) {
                possibleMatches.push({
                    className: classInfo.name,
                    alias,
                    aliasLength: normalizedAlias.length
                });
            }
        }
    }

    if (possibleMatches.length > 0) {
        const longestAliasLength = Math.max(
            ...possibleMatches.map(match => match.aliasLength)
        );

        const bestMatches = possibleMatches.filter(
            match => match.aliasLength === longestAliasLength
        );

        const bestClassNames = [...new Set(
            bestMatches.map(match => match.className)
        )];

        if (bestClassNames.length > 1) {
            return {
                matchedClass: null,
                ambiguous: true,
                matchedBy: "conflicting-course-aliases"
            };
        }

        const matchedClass = classes.find(
            item => item.name === bestClassNames[0]
        ) ?? null;

        // Physics C is calculus-based in the catalog. An explicit Physics C
        // alias plus "algebra-based" in the same title is a conflict, not a match.
        const physicsCNames = new Set([
            "AP Physics C Mechanics",
            "AP Physics C Electricity and Magnetism"
        ]);
        if (
            matchedClass &&
            physicsCNames.has(matchedClass.name) &&
            /\balgebra based\b|\bnon calculus\b|\bnoncalculus\b/.test(normalized)
        ) {
            return {
                matchedClass: null,
                ambiguous: true,
                matchedBy: "conflicting-course-details"
            };
        }

        return {
            matchedClass,
            ambiguous: false,
            matchedBy: "course-alias",
            matchedAlias: bestMatches[0].alias
        };
    }

    // Generic Algebra unit/assessment titles belong to Algebra 1 Honors at this
    // school, where Algebra I is offered only as an honors course. Explicit
    // Algebra 2 titles have already been handled by the course-alias pass above.
    const genericAlgebraAssessment =
        /\balgebra\s+(?:unit|assessment|quiz|test)\b/.test(normalized) ||
        /\balgebra\s+\d+\s+\d+\s+(?:quiz|test|assessment)\b/.test(normalized);

    if (genericAlgebraAssessment) {
        return {
            matchedClass: classes.find(
                item => item.name === "Algebra I Honors"
            ) ?? null,
            ambiguous: false,
            matchedBy: "school-rule-generic-algebra-assessment"
        };
    }

    // AP Physics C course topics are grouped by curriculum area instead of adding
    // a separate alias for every test title or chapter.
    const mentionsAPPhysicsC = /\bap physics c\b|\bapc\b/.test(normalized);

    if (mentionsAPPhysicsC) {
        // The catalog describes Physics C as calculus-based. A title that calls it
        // algebra-based conflicts with that course identity, so do not force a match.
        if (/\balgebra based\b|\bnon calculus\b|\bnoncalculus\b/.test(normalized)) {
            return {
                matchedClass: null,
                ambiguous: true,
                matchedBy: "conflicting-course-details"
            };
        }

        const emTopics = [
            /\bgauss s law\b/,
            /\bcoulomb s law\b/,
            /\belectric current\b/,
            /\belectric potential\b/,
            /\belectric force and (?:field|filed)\b/,
            /\belectric charge and (?:field|filed)\b/,
            /\belectric fields?\b/,
            /\bmagnetic (?:field|filed)\b/,
            /\bsources of magnetic (?:field|filed)\b/,
            /\bem induction\b/,
            /\binductance\b/,
            /\belectromagnetism\b/,
            /\belectricity and magnetism\b/
        ];

        const mechanicsTopics = [
            /\bmechanics\b/,
            /\bkinematics\b/,
            /\bdynamics\b/,
            /\bmomentum\b/,
            /\bwork and energy\b/,
            /\benergy\b/,
            /\brotational\b/,
            /\bvectors?\b/,
            /\bsimple harmonic motion\b/,
            /\b(universal )?gravity\b/,
            /\boscillations?\b/,
            /\btorque\b/
        ];

        const matchesEM = emTopics.some(pattern => pattern.test(normalized));
        const matchesMechanics = mechanicsTopics.some(pattern => pattern.test(normalized));

        if (matchesEM && matchesMechanics) {
            return {
                matchedClass: null,
                ambiguous: true,
                matchedBy: "conflicting-physics-topics"
            };
        }

        if (matchesEM) {
            return {
                matchedClass: classes.find(
                    item => item.name === "AP Physics C Electricity and Magnetism"
                ) ?? null,
                ambiguous: false,
                matchedBy: "ap-physics-c-topic"
            };
        }

        if (matchesMechanics) {
            return {
                matchedClass: classes.find(
                    item => item.name === "AP Physics C Mechanics"
                ) ?? null,
                ambiguous: false,
                matchedBy: "ap-physics-c-topic"
            };
        }
    }

    // Grade-based rules are used only when no explicit course alias matched.
    // Do not infer one class from a title that lists several grade levels.
    const listsMultipleGrades =
        /\bgrades?\s+(?:9|10|11|12)\s+(?:(?:and|or)\s+)?(?:9|10|11|12)\b/.test(normalized) ||
        /\b(?:9th|10th|11th|12th)\s+(?:and|or)\s+(?:9th|10th|11th|12th)\s+graders?\b/.test(normalized);

    const singleGrade9 = !listsMultipleGrades && (
        /\b(?:9th grade|9th graders?|grade 9|ninth grade)\b/.test(normalized)
    );

    const grade10Honors =
        /\bgrade 10 h\b/.test(normalized) ||
        /\b(?:10th grade|grade 10|tenth grade) honors\b/.test(normalized) ||
        /\b(?:english|ela) (?:ii|2|10)h\b/.test(normalized);

    const singleGrade10 = !listsMultipleGrades && (
        /\b(?:10th grade|10th graders?|grade 10|tenth grade)\b/.test(normalized)
    );

    const mentionsEnglish = /\benglish\b|\bela\b/.test(normalized);
    const mentionsPhysics = /\bphysics\b/.test(normalized);
    const mentionsAPPhysics = /\bap physics\b/.test(normalized);
    const mentionsAlgebra = /\balgebra\b/.test(normalized);

    // Algebra I is offered as Algebra I Honors at this school. Generic Algebra
    // assessments explicitly for ninth graders therefore map to Algebra 1 Honors.
    if (singleGrade9 && mentionsAlgebra) {
        return {
            matchedClass: classes.find(
                item => item.name === "Algebra I Honors"
            ) ?? null,
            ambiguous: false,
            matchedBy: "school-rule-grade-9-algebra"
        };
    }

    if (singleGrade9 && mentionsPhysics && !mentionsAPPhysics) {
        return {
            matchedClass: classes.find(
                item => item.name === "Physics Honors"
            ) ?? null,
            ambiguous: false,
            matchedBy: "school-rule-grade-9-physics"
        };
    }

    if (mentionsEnglish && grade10Honors) {
        return {
            matchedClass: classes.find(
                item => item.name === "English II Honors"
            ) ?? null,
            ambiguous: false,
            matchedBy: "school-rule-grade-10-honors-english"
        };
    }

    if (mentionsEnglish && singleGrade10) {
        const explicitlyHonors = /\b(?:honors|hon)\b/.test(normalized);

        if (!explicitlyHonors) {
            return {
                matchedClass: classes.find(
                    item => item.name === "English II Honors"
                ) ?? null,
                ambiguous: false,
                matchedBy: "school-rule-grade-10-english"
            };
        }
    }

    // In the current catalog, AP Calculus AB is open to Grade 10, unlike BC.
    // Only use that clue when the event names Grade 10 alone, not grades 10-12.
    const mentionsAPCalculus = /\bap calculus\b|\bap calc\b/.test(normalized);
    const explicitlyNamesCalculusLevel = /\b(?:ab|bc)\b/.test(normalized);

    if (
        mentionsAPCalculus &&
        singleGrade10 &&
        !explicitlyNamesCalculusLevel
    ) {
        return {
            matchedClass: classes.find(
                item => item.name === "AP Calculus AB"
            ) ?? null,
            ambiguous: false,
            matchedBy: "catalog-rule-grade-10-ap-calculus"
        };
    }

    return {
        matchedClass: null,
        ambiguous: false,
        matchedBy: "unresolved"
    };
}

function getEventValue(eventText, propertyName) {
    const expression = new RegExp(`^${propertyName}(?:;[^:]*)?:(.*)$`, "m");
    const match = eventText.match(expression);
    return match ? match[1].trim() : null;
}

function getDateKeyInSchoolTimeZone(date) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: SCHOOL_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const dateParts = {};

    for (const part of parts) {
        dateParts[part.type] = part.value;
    }

    return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
}

function getAssessmentDateKey(startRaw) {
    const match = String(startRaw ?? "").trim().match(
        /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/i
    );

    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4] ?? 0);
    const minute = Number(match[5] ?? 0);
    const second = Number(match[6] ?? 0);
    const validationDate = new Date(Date.UTC(year, month - 1, day));

    if (
        validationDate.getUTCFullYear() !== year ||
        validationDate.getUTCMonth() !== month - 1 ||
        validationDate.getUTCDate() !== day
    ) {
        return null;
    }

    // UTC timestamps must be converted to the school's local date.
    if (match[7]) {
        return getDateKeyInSchoolTimeZone(
            new Date(Date.UTC(year, month - 1, day, hour, minute, second))
        );
    }

    // Date-only values and local calendar times already use the event's date.
    return `${match[1]}-${match[2]}-${match[3]}`;
}

const todayDateKey = getDateKeyInSchoolTimeZone(new Date());
const events = calendar.split("BEGIN:VEVENT").slice(1);

const classCounts = {};
const unknownSummaries = new Set();
const ambiguousSummaries = new Set();
const assessmentEvents = [];

let assessmentCount = 0;
let pastAssessmentCount = 0;
let unreadableDateAssessmentCount = 0;
let excludedEventCount = 0;
const unreadableDateSummaries = new Set();

for (const event of events) {
    // ICS continuation lines start with a space or tab and belong to the prior line.
    const fixedEvent = event.replace(/\r?\n[ \t]/g, "");
    const rawSummary = getEventValue(fixedEvent, "SUMMARY");
    const summaryText = rawSummary ? decodeCalendarText(rawSummary) : "";

    if (!summaryText) {
        continue;
    }

    if (isExcludedEvent(summaryText)) {
        excludedEventCount++;
        continue;
    }

    const normalizedSummary = normalizeText(summaryText);
    let type = null;

    if (/\bquiz\b/.test(normalizedSummary)) {
        type = "QUIZ";
    } else if (/\bexam\b/.test(normalizedSummary)) {
        type = "EXAM";
    } else if (/\btest\b/.test(normalizedSummary)) {
        type = "TEST";
    } else if (/\bassessment\b/.test(normalizedSummary)) {
        type = "ASSESSMENT";
    }

    if (!type) {
        continue;
    }

    assessmentCount++;

    const uid = getEventValue(fixedEvent, "UID");
    const startRaw = getEventValue(fixedEvent, "DTSTART");
    const startDate = getAssessmentDateKey(startRaw);

    // Old assessments stay in basic.ics, but do not need class matching or reminders.
    if (!startDate) {
        unreadableDateAssessmentCount++;
        unreadableDateSummaries.add(summaryText);
        continue;
    }

    if (startDate < todayDateKey) {
        pastAssessmentCount++;
        continue;
    }

    const result = findClassMatch(summaryText);
    const matchedClass = result.matchedClass;

    const assessment = {
        uid: uid ? decodeCalendarText(uid) : null,
        title: summaryText,
        startRaw,
        startDate,
        type,
        className: matchedClass ? matchedClass.name : null,
        matchedBy: result.matchedBy,
        matchedAlias: result.matchedAlias ?? null,
        matchStatus: matchedClass
            ? "matched"
            : result.ambiguous
                ? "ambiguous"
                : "unknown"
    };

    assessmentEvents.push(assessment);

    if (result.ambiguous) {
        ambiguousSummaries.add(summaryText);
    } else if (!matchedClass) {
        unknownSummaries.add(summaryText);
    } else {
        classCounts[matchedClass.name] = (classCounts[matchedClass.name] || 0) + 1;
    }
}

console.log("\nASSESSMENTS BY CLASS:");

for (const className of Object.keys(classCounts).sort()) {
    console.log(`${className}: ${classCounts[className]}`);
}

console.log("\nUNKNOWN ASSESSMENTS:");

for (const summary of [...unknownSummaries].sort()) {
    console.log(summary);
    console.log("----------------");
}

console.log("\nAMBIGUOUS ASSESSMENTS:");

for (const summary of [...ambiguousSummaries].sort()) {
    console.log(summary);
    console.log("----------------");
}

if (unreadableDateSummaries.size > 0) {
    console.log("\nASSESSMENTS WITH UNREADABLE DATES:");

    for (const summary of [...unreadableDateSummaries].sort()) {
        console.log(summary);
        console.log("----------------");
    }
}

console.log("\nSCHOOL DATE:", todayDateKey);
console.log("TOTAL CALENDAR EVENTS:", events.length);
console.log("EXCLUDED EVENTS:", excludedEventCount);
console.log("TOTAL ASSESSMENTS IN CALENDAR:", assessmentCount);
console.log("PAST ASSESSMENTS IGNORED:", pastAssessmentCount);
console.log("ASSESSMENTS WITH UNREADABLE DATES:", unreadableDateAssessmentCount);
console.log("UPCOMING/TODAY ASSESSMENTS:", assessmentEvents.length);

console.log(
    "MATCHED UPCOMING ASSESSMENT EVENTS:",
    assessmentEvents.filter(event => event.matchStatus === "matched").length
);

console.log(
    "UNRESOLVED UPCOMING ASSESSMENT EVENTS:",
    assessmentEvents.filter(event => event.matchStatus !== "matched").length
);

console.log("UNIQUE UNKNOWN UPCOMING TITLES:", unknownSummaries.size);
console.log("UNIQUE AMBIGUOUS UPCOMING TITLES:", ambiguousSummaries.size);

const outputPath = path.join(__dirname, "assessments.json");

fs.writeFileSync(
    outputPath,
    JSON.stringify(assessmentEvents, null, 2)
);

console.log("\nAssessment data saved to assessments.json");

const coursesPath = path.join(__dirname, "courses.json");
fs.writeFileSync(
    coursesPath,
    JSON.stringify([...new Set(classes.filter(classInfo => classInfo.includeInCatalog !== false).map(classInfo => classInfo.name))].sort((a, b) => a.localeCompare(b)), null, 2)
);
console.log("Course catalog saved to courses.json");
