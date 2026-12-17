// Due reminder checker for GitHub Actions (hourly)
// Checks upcoming assessments and sends emails via Brevo API

const crypto = require("node:crypto");
const fs = require("fs");

// Read upcoming assessments from the cached calendar data
let assessments = [];
try {
  const data = JSON.parse(fs.readFileSync("assessments.json", "utf8"));
  assessments = data.filter((a) => a && a.matchStatus === "matched");
} catch {
  console.log("No assessments.json found");
  process.exit(0);
}

// Helper: compute event key
function eventKeyFor(assessment, index) {
  const identity = assessment.uid
    ? `${assessment.uid}|${assessment.startDate}`
    : `${assessment.startDate}|${assessment.className}|${String(
        assessment.title ?? ""
      )}|${index}`;
  return crypto.createHash("sha256").update(identity).digest("hex");
}

// Send email via Brevo API
async function sendBrevoEmail(to, subject, text, html) {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.BREVO_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Testday", email: process.env.BREVO_FROM_EMAIL },
      to: [{ email: to }],
      subject: subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "unknown error");
    console.error(
      `Brevo error: HTTP ${response.status} - ${errorBody.slice(0, 200)}`
    );
    return false;
  }
  console.log(`Brevo email sent to ${to}`);
  return true;
}

// Test preference (adapt with real user preferences from your SQLite)
const testPreference = {
  email: "student@example.test",
  courses: ["AP Language"],
  reminders: [7, 1, 0], // 7 days, 1 day, 0 days (today)
  time: "09:00",
  timezone: "America/New_York",
  unsubscribeToken: "test-unsubscribe",
};

// Process each reminder day
async function processReminders() {
  const now = new Date();
  const local = new Intl.DateTimeFormat("en-US", {
    timeZone: testPreference.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(now);
  const today = `${local.year}-${local.month}-${local.day}`;

  console.log(`Reminder check at ${today} for ${testPreference.email}`);

  for (const daysBefore of testPreference.reminders) {
    if (daysBefore < 0 || daysBefore > 365) continue;

    // Find matching assessments for this preference's courses
    const matching = assessments.filter((a) =>
      testPreference.courses.some((c) =>
        a.className.includes(c.replace(/ /g, ""))
      )
    );

    if (matching.length === 0) {
      await sendBrevoEmail(
        testPreference.email,
        "Testday Reminder Check",
        `Hi,\n\nThis is a test reminder check from Testday.\n\nNo upcoming assessments found for your selected classes (${testPreference.courses.join(
          ", "
        )}).\n\nSchool today: ${today}\n\n---\nTestday Team`
      );
    } else {
      const dueMsg =
        daysBefore === 0
          ? "Your assessment is today!"
          : `Your assessment is in ${daysBefore} day${
              daysBefore === 1 ? "" : "s"
            }.`;

      for (const assessment of matching.slice(0, 3)) {
        const emailText = `${dueMsg}\n\n${assessment.className}: ${assessment.title}\nDate: ${assessment.startDate}\n\nUnsubscribe: ${process.env.PUBLIC_APP_URL}/api/unsubscribe/${testPreference.unsubscribeToken}`;
        const emailHtml = `<p>${dueMsg}</p><p><strong>${assessment.className}</strong>: ${assessment.title}<br>Date: ${assessment.startDate}</p><p><a href="${process.env.PUBLIC_APP_URL}/api/unsubscribe/${testPreference.unsubscribeToken}">Unsubscribe from Testday reminders</a></p>`;

        await sendBrevoEmail(
          testPreference.email,
          `Testday reminder: ${assessment.className}`,
          emailText,
          emailHtml
        );
      }

      if (matching.length > 3) {
        console.log(`Sent first 3 of ${matching.length} matching assessments`);
      }
    }
  }

  console.log(`Reminder check completed at ${new Date().toISOString()}`);
}

processReminders().catch((err) => {
  console.error("Reminder check failed:", err.message);
  process.exit(1);
});
