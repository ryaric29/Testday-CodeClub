const fs = require("fs/promises");
const path = require("path");

const calendarUrl =
"https://calendar.google.com/calendar/ical/c_fskqdas4ki215ie9dl99d9ksl0@group.calendar.google.com/public/basic.ics";

const outputPath = path.join(__dirname, "..", "basic.ics");

async function fetchCalendar() {
console.log("Downloading the school calendar...");

const response = await fetch(calendarUrl);

if (!response.ok) {
throw new Error(`Calendar download failed: HTTP ${response.status}`);
}

const calendarText = await response.text();

if (!calendarText.includes("BEGIN:VCALENDAR")) {
throw new Error("The downloaded file does not look like a calendar.");
}

await fs.writeFile(outputPath, calendarText, "utf8");

console.log("School calendar updated successfully!");
console.log(`Saved to: ${outputPath}`);
}

fetchCalendar().catch(error => {
console.error("Could not update the school calendar:", error.message);
process.exitCode = 1;
});
