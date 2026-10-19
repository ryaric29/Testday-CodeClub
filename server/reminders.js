const crypto = require("node:crypto");

function localParts(date, timeZone) {
  return Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(date).map(part => [part.type, part.value]));
}

function localDateDaysBefore(dateValue, days) {
  const date = new Date(`${dateValue}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function isEmailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY &&
    process.env.RESEND_FROM_EMAIL &&
    process.env.PUBLIC_APP_URL
  );
}

async function sendEmail({ to, subject, text, html, idempotencyKey }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey
    },
    body: JSON.stringify({ from: process.env.RESEND_FROM_EMAIL, to: [to], subject, text, html })
  });
  if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}`);
}

async function sendVerificationEmail({ to, token, preferenceId }) {
  const verifyUrl = `${process.env.PUBLIC_APP_URL.replace(/\/$/, "")}/api/verify/${encodeURIComponent(token)}`;
  await sendEmail({
    to,
    subject: "Verify your Testday reminder email",
    text: `Click this link to verify your email and activate Testday reminders: ${verifyUrl}`,
    html: `<p>Click the link below to verify your email and activate Testday reminders.</p><p><a href="${escapeHtml(verifyUrl)}">Verify my email</a></p>`,
    idempotencyKey: `testday/verify/${preferenceId}`
  });
}

function startReminderScheduler({ db, readAssessments }) {
  if (!isEmailConfigured()) {
    console.log("Email reminders are off. Configure RESEND_API_KEY, RESEND_FROM_EMAIL, and PUBLIC_APP_URL to enable them.");
    return;
  }

  let checking = false;
  async function checkDueReminders() {
    if (checking) return;
    checking = true;
    try {
      const now = new Date();
      const preferences = db.prepare(`
        SELECT id, email, courses, reminders, time, timezone, unsubscribe_token
        FROM preferences WHERE reminders_enabled = 1
      `).all();
      const assessments = readAssessments();

      for (const preference of preferences) {
        let courses;
        let daysList;
        try {
          courses = new Set(JSON.parse(preference.courses));
          daysList = JSON.parse(preference.reminders);
        } catch {
          console.error(`Invalid reminder settings for preference ${preference.id}.`);
          continue;
        }

        const local = localParts(now, preference.timezone);
        const today = `${local.year}-${local.month}-${local.day}`;
        if (`${local.hour}:${local.minute}` < preference.time) continue;

        for (const [index, assessment] of assessments.entries()) {
          if (!assessment || assessment.matchStatus !== "matched" ||
              !courses.has(assessment.className) ||
              !/^\d{4}-\d{2}-\d{2}$/.test(assessment.startDate || "")) continue;

          // UID plus date keeps separate class periods and recurring events distinct.
          // The fallback includes the data position when an event has no UID.
          const identity = assessment.uid
            ? `${assessment.uid}|${assessment.startDate}`
            : `${assessment.startDate}|${assessment.className}|${assessment.title}|${index}`;
          const eventKey = crypto.createHash("sha256").update(identity).digest("hex");

          for (const daysBefore of daysList) {
            if (!Number.isInteger(daysBefore) || daysBefore < 0 || daysBefore > 365 ||
                localDateDaysBefore(assessment.startDate, daysBefore) !== today) continue;

            const delivery = db.prepare(`
              SELECT id, status, attempts, last_attempt_at FROM reminder_deliveries
              WHERE preference_id = ? AND event_key = ? AND days_before = ?
            `).get(preference.id, eventKey, daysBefore);
            if (delivery?.status === "accepted") continue;
            if (delivery?.status === "sending" &&
                Date.now() - Date.parse(delivery.last_attempt_at) < 15 * 60 * 1000) continue;
            if (delivery && (delivery.attempts >= 3 ||
                Date.now() - Date.parse(delivery.last_attempt_at) < 15 * 60 * 1000)) continue;

            const attemptedAt = new Date().toISOString();
            if (delivery) {
              db.prepare(`UPDATE reminder_deliveries
                SET status = 'sending', attempts = attempts + 1, last_attempt_at = ?, error = NULL
                WHERE id = ?`).run(attemptedAt, delivery.id);
            } else {
              db.prepare(`INSERT INTO reminder_deliveries
                (preference_id, event_key, days_before, status, attempts, last_attempt_at)
                VALUES (?, ?, ?, 'sending', 1, ?)`)
                .run(preference.id, eventKey, daysBefore, attemptedAt);
            }

            const course = String(assessment.className || "Your class");
            const title = String(assessment.title || "Upcoming assessment");
            const unsubscribe = `${process.env.PUBLIC_APP_URL.replace(/\/$/, "")}/api/unsubscribe/${encodeURIComponent(preference.unsubscribe_token)}`;
            const notice = daysBefore === 0 ? "Your assessment is today." :
              `Your assessment is in ${daysBefore} day${daysBefore === 1 ? "" : "s"}.`;

            try {
              await sendEmail({
                to: preference.email,
                subject: `Testday reminder: ${course}`,
                text: `${notice}\n${course}: ${title}\nDate: ${assessment.startDate}\n\nUnsubscribe: ${unsubscribe}`,
                html: `<p>${escapeHtml(notice)}</p><p><strong>${escapeHtml(course)}</strong>: ${escapeHtml(title)}<br>Date: ${escapeHtml(assessment.startDate)}</p><p><a href="${escapeHtml(unsubscribe)}">Unsubscribe from Testday reminders</a></p>`,
                idempotencyKey: `testday/${preference.id}/${eventKey}/${daysBefore}`
              });
              db.prepare(`UPDATE reminder_deliveries SET status = 'accepted', sent_at = ?, error = NULL
                WHERE preference_id = ? AND event_key = ? AND days_before = ?`)
                .run(new Date().toISOString(), preference.id, eventKey, daysBefore);
              console.log(`Email service accepted reminder for preference ${preference.id}.`);
            } catch (error) {
              db.prepare(`UPDATE reminder_deliveries SET status = 'failed', error = ?
                WHERE preference_id = ? AND event_key = ? AND days_before = ?`)
                .run(String(error.message).slice(0, 250), preference.id, eventKey, daysBefore);
              console.error(`Reminder failed for preference ${preference.id}: ${error.message}`);
            }
          }
        }
      }
    } catch (error) {
      console.error("Reminder scheduler could not check assessments:", error.message);
    } finally {
      checking = false;
    }
  }

  checkDueReminders();
  setInterval(checkDueReminders, 15_000);
  console.log("Reminder scheduler started.");
}

module.exports = { isEmailConfigured, sendVerificationEmail, startReminderScheduler };
