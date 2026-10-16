
const express = require("express");
const fs = require("fs");
const path = require("path");
const os = require("os");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;
const db = new Database(path.join(os.homedir(), "testday.db"));
const calendarPath = path.join(__dirname, "assessments.json");

app.use(express.json());

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

db.exec(`
  CREATE TABLE IF NOT EXISTS preferences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    courses TEXT NOT NULL,
    reminders TEXT NOT NULL,
    time TEXT NOT NULL,
    timezone TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(express.static(path.join(__dirname, "..")));

function normalizeCourseName(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const courseAliases = {
  "ap lang": "ap language",
  "ap english language and composition": "ap language",
  "ap lit": "ap literature",
  "ap english literature": "ap literature",
  "ap macro": "ap macroeconomics",
  "ap micro": "ap microeconomics",
  "ap chem": "ap chemistry",
  "ap psych": "ap psychology",
  "ap gov": "ap government",
  "ap stats": "ap statistics",
  "ma1": "math analysis i",
  "ma 1": "math analysis i",
  "ma i": "math analysis i",
  "math analysis 1": "math analysis i",
  "ma2": "math analysis ii",
  "ma 2": "math analysis ii",
  "ma ii": "math analysis ii",
  "math analysis 2": "math analysis ii",
  "spanish i": "spanish 1",
  "spanish ii": "spanish 2",
  "english 2": "english ii",
  "algebra i": "algebra 1 honors",
  "algebra 1": "algebra 1 honors",
  "calculus ab": "ap calculus ab",
  "calculus bc": "ap calculus bc"
};

function canonicalCourse(value) {
  const normalized = normalizeCourseName(value);
  return courseAliases[normalized] || normalized;
}

function getSchoolDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function readAssessments() {
  if (!fs.existsSync(calendarPath)) {
    throw new Error("Assessment data not found. Run the calendar parser first.");
  }

  const data = JSON.parse(fs.readFileSync(calendarPath, "utf8"));

  if (!Array.isArray(data)) {
    throw new Error("Assessment data must be a JSON array.");
  }

  return data;
}
app.get("/api/courses", (req, res) => {
  try {
    const assessments = readAssessments();

    const courses = [
      ...new Set(
        assessments
          .map((assessment) => assessment.className)
          .filter(
            (course) =>
              typeof course === "string" && course.trim().length > 0,
          ),
      ),
    ].sort((a, b) => a.localeCompare(b));

    res.json(courses);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});
app.get("/api/assessments", (req, res) => {
  try {
    res.json(readAssessments());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/upcoming-assessments", (req, res) => {
  const { courses } = req.body || {};

  if (
    !Array.isArray(courses) ||
    courses.length === 0 ||
    courses.length > 100 ||
    !courses.every(
      course => typeof course === "string" && course.trim().length > 0
    )
  ) {
    return res.status(400).json({
      error: "Provide a list of valid class names."
    });
  }

  try {
    const today = getSchoolDate();
    const requestedCourses = courses.map(course => course.trim());
    const courseSet = new Set(requestedCourses.map(canonicalCourse));

    const matches = readAssessments()
      .filter(assessment => {
        return (
          assessment &&
          typeof assessment.className === "string" &&
          typeof assessment.startDate === "string" &&
          /^\d{4}-\d{2}-\d{2}$/.test(assessment.startDate) &&
          assessment.startDate >= today &&
          courseSet.has(canonicalCourse(assessment.className))
        );
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));

    res.json({
      schoolDate: today,
      requestedCourses,
      count: matches.length,
      assessments: matches
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/preferences", (req, res) => {
  const { email, courses, reminders, time, timezone } = req.body || {};

  let validTimezone = false;

  if (typeof timezone === "string" && timezone.length > 0) {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: timezone });
      validTimezone = true;
    } catch {
      validTimezone = false;
    }
  }

  if (
    typeof email !== "string" ||
    !email.includes("@") ||
    !Array.isArray(courses) ||
    courses.length === 0 ||
    !courses.every(
      course => typeof course === "string" && course.trim().length > 0
    ) ||
    !Array.isArray(reminders) ||
    !reminders.every(
      day => Number.isInteger(day) && day >= 0 && day <= 365
    ) ||
    reminders.length === 0 ||
    typeof time !== "string" ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    !validTimezone
  ) {
    return res.status(400).json({
      error: "Please provide a valid email, courses, reminders, time, and timezone."
    });
  }

  try {
    const save = db.prepare(`
      INSERT INTO preferences (email, courses, reminders, time, timezone)
      VALUES (?, ?, ?, ?, ?)
    `);

    const result = save.run(
      email.trim(),
      JSON.stringify(courses.map(course => course.trim())),
      JSON.stringify(reminders),
      time,
      timezone
    );

    res.status(201).json({
      message: "Preferences saved successfully",
      id: result.lastInsertRowid
    });
  } catch {
    res.status(500).json({
      error: "Could not save preferences."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Testday API running at http://localhost:${PORT}`);
});