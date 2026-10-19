
const express = require("express");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const Database = require("better-sqlite3");
const {
  isEmailConfigured,
  sendVerificationEmail,
  startReminderScheduler
} = require("./reminders");

const app = express();
const PORT = process.env.PORT || 3000;
// Keep the existing local database location by default. A host can point this
// at durable storage with TESTDAY_DB_PATH when the app is deployed.
const dbPath = process.env.TESTDAY_DB_PATH || path.join(os.homedir(), "testday.db");
const db = new Database(dbPath);
const calendarPath = path.join(__dirname, "assessments.json");

app.use(express.json());

db.exec(`
  CREATE TABLE IF NOT EXISTS preferences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    courses TEXT NOT NULL,
    reminders TEXT NOT NULL,
    time TEXT NOT NULL,
    timezone TEXT NOT NULL,
    unsubscribe_token TEXT,
    email_verification_token TEXT,
    reminders_enabled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`);

// Add reminder fields safely to databases created by older versions.
const preferenceColumns = new Set(
  db.pragma("table_info(preferences)").map(column => column.name)
);
if (!preferenceColumns.has("unsubscribe_token")) {
  db.exec("ALTER TABLE preferences ADD COLUMN unsubscribe_token TEXT");
}
if (!preferenceColumns.has("email_verification_token")) {
  db.exec("ALTER TABLE preferences ADD COLUMN email_verification_token TEXT");
}
if (!preferenceColumns.has("reminders_enabled")) {
  db.exec("ALTER TABLE preferences ADD COLUMN reminders_enabled INTEGER NOT NULL DEFAULT 0");
}
const missingTokens = db.prepare(
  "SELECT id FROM preferences WHERE unsubscribe_token IS NULL"
).all();
const saveToken = db.prepare(
  "UPDATE preferences SET unsubscribe_token = ? WHERE id = ?"
);
for (const row of missingTokens) {
  saveToken.run(crypto.randomBytes(32).toString("hex"), row.id);
}
const unverifiedPreferences = db.prepare(`
  SELECT id FROM preferences
  WHERE email_verification_token IS NULL AND reminders_enabled = 1
`).all();
const disableUnverified = db.prepare(`
  UPDATE preferences SET reminders_enabled = 0, email_verification_token = ?
  WHERE id = ?
`);
for (const row of unverifiedPreferences) {
  disableUnverified.run(crypto.randomBytes(32).toString("hex"), row.id);
}
// Re-saving the same email replaces its old active reminder settings instead
// of causing duplicate messages from multiple setup submissions.
db.exec(`
  UPDATE preferences SET reminders_enabled = 0, email_verification_token = NULL
  WHERE id NOT IN (
    SELECT MAX(id) FROM preferences GROUP BY lower(email)
  )
`);
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS preferences_unsubscribe_token
  ON preferences (unsubscribe_token)
`);
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS preferences_email_verification_token
  ON preferences (email_verification_token)
`);
db.exec(`
  CREATE TABLE IF NOT EXISTS reminder_deliveries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    preference_id INTEGER NOT NULL REFERENCES preferences(id),
    event_key TEXT NOT NULL,
    days_before INTEGER NOT NULL,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_attempt_at TEXT,
    sent_at TEXT,
    error TEXT,
    UNIQUE (preference_id, event_key, days_before)
  )
`);

app.use(express.static(path.join(__dirname, "..")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/unsubscribe/:token", (req, res) => {
  const result = db.prepare(`
    UPDATE preferences SET reminders_enabled = 0, email_verification_token = NULL
    WHERE unsubscribe_token = ?
  `).run(req.params.token);

  if (result.changes === 0) {
    return res.status(404).send("This unsubscribe link is invalid or has already expired.");
  }

  res.set("Cache-Control", "no-store").type("html").send(`
    <!doctype html><html lang="en"><meta charset="utf-8">
    <title>Testday reminders stopped</title>
    <body style="font-family:Arial,sans-serif;max-width:36rem;margin:4rem auto;padding:1rem">
    <h1>Reminders stopped</h1><p>You will no longer receive Testday reminders for these preferences.</p>
    </body></html>
  `);
});

app.get("/api/verify/:token", (req, res) => {
  const result = db.prepare(`
    UPDATE preferences
    SET reminders_enabled = 1, email_verification_token = NULL
    WHERE email_verification_token = ?
  `).run(req.params.token);

  if (result.changes === 0) {
    return res.status(404).send("This verification link is invalid or has already been used.");
  }

  res.set("Cache-Control", "no-store").type("html").send(`
    <!doctype html><html lang="en"><meta charset="utf-8">
    <title>Testday email verified</title>
    <body style="font-family:Arial,sans-serif;max-width:36rem;margin:4rem auto;padding:1rem">
    <h1>Email verified</h1><p>Your email is verified. Testday will attempt reminders using your saved settings.</p>
    </body></html>
  `);
});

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

app.post("/api/preferences", async (req, res) => {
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
    db.prepare(`
      UPDATE preferences SET reminders_enabled = 0, email_verification_token = NULL
      WHERE lower(email) = lower(?)
    `).run(email.trim());

    const save = db.prepare(`
      INSERT INTO preferences
        (email, courses, reminders, time, timezone, unsubscribe_token, email_verification_token)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const unsubscribeToken = crypto.randomBytes(32).toString("hex");
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const result = save.run(
      email.trim(),
      JSON.stringify(courses.map(course => course.trim())),
      JSON.stringify(reminders),
      time,
      timezone,
      unsubscribeToken,
      verificationToken
    );

    let verificationSent = false;
    if (isEmailConfigured()) {
      try {
        await sendVerificationEmail({
          to: email.trim(),
          token: verificationToken,
          preferenceId: result.lastInsertRowid
        });
        verificationSent = true;
      } catch (error) {
        console.error("Could not send email verification:", error.message);
      }
    }

    res.status(201).json({
      message: verificationSent
        ? "Preferences saved. Check your email to verify your address."
        : "Preferences saved. Email reminders are not active yet.",
      verificationSent,
      id: result.lastInsertRowid
    });
  } catch {
    res.status(500).json({
      error: "Could not save preferences."
    });
  }
});

startReminderScheduler({ db, readAssessments });

app.listen(PORT, () => {
  console.log(`Testday API running at http://localhost:${PORT}`);
});
