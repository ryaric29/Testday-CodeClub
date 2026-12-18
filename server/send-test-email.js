const { isEmailConfigured } = require("./reminders");

const recipient = process.env.TEST_EMAIL_TO;

if (!isEmailConfigured() || !recipient) {
  console.error(
    "Set BREVO_API_KEY, BREVO_FROM_EMAIL, PUBLIC_APP_URL, and TEST_EMAIL_TO."
  );
  process.exit(1);
}

async function main() {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.BREVO_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Testday", email: process.env.BREVO_FROM_EMAIL },
      to: [{ email: recipient }],
      subject: "Testday email delivery check",
      textContent:
        "This is a test email from Testday. Your Brevo API key and sender configuration can send email.",
      htmlContent:
        "<p>This is a test email from Testday.</p><p>Your Brevo API key and sender configuration can send email.</p>",
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Brevo returned HTTP ${response.status}: ${detail.slice(0, 300)}`);
  }

  console.log("Brevo accepted the Testday email. Check the test inbox and spam folder.");
}

main().catch((error) => {
  console.error(`Test email failed: ${error.message}`);
  process.exit(1);
});
