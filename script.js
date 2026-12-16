const steps = [
  {
    title: "Where should we send reminders?",
    subtitle: "Just one email—no account or password needed.",
  },
  {
    title: "What are you studying?",
    subtitle: "Search for your class and select it from the list.",
  },
  {
    title: "When should we remind you?",
    subtitle: "Pick the heads-up that works best for you.",
  },
];

const API_URL = "/api/preferences";
const ASSESSMENTS_URL = "/api/upcoming-assessments";
const COURSES_URL = "/api/courses";
const CONFIRMATION_STORAGE_KEY = "testday-confirmation";

const savedState = sessionStorage.getItem("testday-state");
sessionStorage.removeItem("testday-state");

const state = savedState
  ? JSON.parse(savedState)
  : {
      step: 1,
      email: "",
      courses: [{ id: 1, name: "" }],
      reminders: [7, 1],
      time: "09:00",
      timezone: "America/New_York",
    };

const app = document.querySelector("#app");
const form = document.querySelector("#setup");
const content = document.querySelector("#step-content");
const backButton = document.querySelector("#back-button");
const continueButton = document.querySelector("#continue-button");
const formActions = document.querySelector("#form-actions");

let isSubmitting = false;
let managementTokenForPage = "";
let availableCourses = [];
let coursesLoaded = false;
let coursesLoadError = "";

async function loadCourses() {
  try {
    const response = await fetch(COURSES_URL);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not load classes.");
    }

    if (!Array.isArray(result)) {
      throw new Error("The server returned an invalid class list.");
    }

    availableCourses = result;
    coursesLoaded = true;
    coursesLoadError = "";

    if (state.step === 2) {
      renderCourses();
    }
  } catch (error) {
    coursesLoaded = false;
    coursesLoadError =
      error instanceof Error
        ? error.message
        : "Could not load the class list.";

    if (state.step === 2) {
      renderCourses();
    }
  }
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = String(value ?? "");
  return element.innerHTML;
}

function showError(message) {
  let error = document.querySelector("#submit-error");

  if (!error) {
    error = document.createElement("p");
    error.id = "submit-error";
    error.setAttribute("role", "alert");
    content.insertAdjacentElement("afterend", error);
  }

  error.textContent = message;
}

function clearError() {
  document.querySelector("#submit-error")?.remove();
}

function saveCurrentStep() {
  if (state.step === 1) {
    state.email = document.querySelector("#email")?.value ?? state.email;
  }

  if (state.step === 2) {
    document.querySelectorAll("[data-course-id]").forEach((input) => {
      const course = state.courses.find(
        (item) => item.id === Number(input.dataset.courseId),
      );

      if (course) {
        course.name = input.value.trim();
      }
    });
  }

  if (state.step === 3) {
    state.time = document.querySelector("#time")?.value ?? state.time;
    state.timezone =
      document.querySelector("#timezone")?.value ?? state.timezone;
  }
}

function renderProgress() {
  for (let number = 1; number <= 3; number += 1) {
    const dot = document.querySelector(`[data-step-dot="${number}"]`);
    const label = document.querySelector(`[data-step-label="${number}"]`);
    const complete = number < state.step;
    const active = number === state.step;

    dot.classList.toggle("complete", complete);
    dot.classList.toggle("active", active);
    dot.textContent = complete ? "✓" : String(number);

    if (active) {
      dot.setAttribute("aria-current", "step");
    } else {
      dot.removeAttribute("aria-current");
    }

    label.classList.toggle("active", active);

    if (number < 3) {
      document
        .querySelector(`[data-step-line="${number}"]`)
        .classList.toggle("complete", complete);
    }
  }
}

function renderCourses() {
  if (!coursesLoaded && !coursesLoadError) {
    content.innerHTML = `
      <div>
        <p class="field-note">Loading classes...</p>
      </div>
    `;
    return;
  }

  if (coursesLoadError) {
    content.innerHTML = `
      <div>
        <p class="field-note">
          We could not load the class list.
        </p>
        <p class="field-note">${escapeHtml(coursesLoadError)}</p>
      </div>
    `;
    return;
  }

  const listId = "course-options";

  const cards = state.courses
    .map(
      (course, index) => `
        <div class="class-card">
          <div class="class-card-header">
            <p>Class ${index + 1}</p>
            ${
              state.courses.length > 1
                ? `<button
                    class="remove-class"
                    data-remove-course="${course.id}"
                    type="button"
                  >
                    Remove
                  </button>`
                : ""
            }
          </div>

          <label
            class="field-label"
            for="name-${course.id}"
          >
            Class name
          </label>

          <input
            class="field-input"
            data-course-id="${course.id}"
            id="name-${course.id}"
            list="${listId}"
            placeholder="Search for a class..."
            autocomplete="off"
            required
            value="${escapeHtml(course.name)}"
          />
        </div>
      `,
    )
    .join("");

  const options = availableCourses
    .map((course) => `<option value="${escapeHtml(course)}"></option>`)
    .join("");

  content.innerHTML = `
    <div>
      <datalist id="${listId}">
        ${options}
      </datalist>

      <div class="class-list">
        ${cards}
      </div>

      <button
        class="add-class"
        id="add-class"
        type="button"
      >
        + Add another class
      </button>
    </div>
  `;

  document.querySelector("#add-class").addEventListener("click", () => {
    saveCurrentStep();

    state.courses.push({
      id: Date.now(),
      name: "",
    });

    renderStep();

    document
      .querySelector(".class-card:last-child input")
      ?.focus();
  });

  document.querySelectorAll("[data-remove-course]").forEach((button) => {
    button.addEventListener("click", () => {
      saveCurrentStep();

      state.courses = state.courses.filter(
        (course) => course.id !== Number(button.dataset.removeCourse),
      );

      renderStep();
    });
  });
}

function renderTiming() {
  const template = document.querySelector("#timing-step");
  content.replaceChildren(template.content.cloneNode(true));

  document.querySelector("#time").value = state.time;
  document.querySelector("#timezone").value = state.timezone;

  document.querySelectorAll("[data-day]").forEach((button) => {
    const day = Number(button.dataset.day);
    const selected = state.reminders.includes(day);

    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));

    button.addEventListener("click", () => {
      if (state.reminders.includes(day)) {
        state.reminders = state.reminders.filter((item) => item !== day);
      } else {
        state.reminders.push(day);
      }

      renderTiming();
      updateFinalButton();
    });
  });

  document
    .querySelector("#reminder-error")
    .classList.toggle("visible", state.reminders.length === 0);
}

function updateFinalButton() {
  const isFinal = state.step === 3;

  continueButton.querySelector("span").textContent = isSubmitting
    ? "Saving..."
    : isFinal
      ? "Set my reminders"
      : "Continue";

  continueButton.disabled =
    isSubmitting || (isFinal && state.reminders.length === 0);
}

function renderStep() {
  clearError();

  const activeStep = steps[state.step - 1];

  document.querySelector("#step-count").textContent =
    `Step ${state.step} of 3`;

  document.querySelector("#step-title").textContent =
    activeStep.title;

  document.querySelector("#step-subtitle").textContent =
    activeStep.subtitle;

  if (state.step === 1) {
    const template = document.querySelector("#email-step");

    content.replaceChildren(template.content.cloneNode(true));

    document.querySelector("#email").value = state.email;
    document.querySelector("#email").focus();
  } else if (state.step === 2) {
    renderCourses();

    document
      .querySelector("[data-course-id]")
      ?.focus();
  } else {
    renderTiming();
  }

  backButton.classList.toggle("hidden", state.step === 1);
  formActions.classList.toggle("first-step", state.step === 1);

  renderProgress();
  updateFinalButton();
}

function formatAssessmentDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function assessmentKey(assessment) {
  return assessment.uid
    ? `${assessment.uid}|${assessment.startDate}`
    : `${assessment.startDate}|${assessment.className}|${assessment.title}|${assessment.type}`;
}

function hiddenAssessmentsStorageKey() {
  return `testday-hidden-assessments:${state.email.trim().toLowerCase()}`;
}

function readHiddenAssessmentKeys() {
  try {
    const value = JSON.parse(localStorage.getItem(hiddenAssessmentsStorageKey()) || "[]");
    return new Set(Array.isArray(value) ? value : []);
  } catch {
    return new Set();
  }
}

function countdownLabel(startDate, today) {
  const [year, month, day] = startDate.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = today.split("-").map(Number);
  const testTime = Date.UTC(year, month - 1, day);
  const todayTime = Date.UTC(todayYear, todayMonth - 1, todayDay);
  const days = Math.round((testTime - todayTime) / 86_400_000);

  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

function renderUpcomingAssessments(assessments, today, hiddenKeys = readHiddenAssessmentKeys()) {
  const upcoming = assessments.filter((assessment) => !hiddenKeys.has(assessmentKey(assessment)));
  const hidden = assessments.filter((assessment) => hiddenKeys.has(assessmentKey(assessment)));

  const renderItems = (items, action) => items.map((assessment) => `
    <li class="assessment-item">
      <div class="assessment-details">
        <div class="assessment-title-row">
          <strong>${escapeHtml(assessment.title)}</strong>
          <span class="assessment-countdown">${escapeHtml(countdownLabel(assessment.startDate, today))}</span>
        </div>
        <span class="assessment-meta">
          ${escapeHtml(assessment.className)} · ${escapeHtml(assessment.type)} · ${escapeHtml(formatAssessmentDate(assessment.startDate))}
        </span>
      </div>
      <button class="assessment-action" type="button" data-assessment-action="${action}" data-assessment-key="${escapeHtml(assessmentKey(assessment))}">
        ${action === "hide" ? "Hide" : "Restore"}
      </button>
    </li>
  `).join("");

  const list = document.querySelector("#assessment-list");
  const hiddenList = document.querySelector("#hidden-assessment-list");
  const count = document.querySelector("#upcoming-count");
  const hiddenSection = document.querySelector("#hidden-assessments");
  if (!list || !hiddenList || !count || !hiddenSection) return;

  count.textContent = `${upcoming.length} upcoming ${upcoming.length === 1 ? "test" : "tests"}`;
  list.innerHTML = upcoming.length
    ? renderItems(upcoming, "hide")
    : '<li class="assessment-empty">No tests showing. You can restore any hidden tests below.</li>';
  hiddenList.innerHTML = renderItems(hidden, "restore");
  hiddenSection.hidden = hidden.length === 0;

  document.querySelectorAll("[data-assessment-action]").forEach((button) => {
    button.addEventListener("click", async () => {
      const key = button.dataset.assessmentKey;
      const shouldHide = button.dataset.assessmentAction === "hide";
      button.disabled = true;

      try {
        if (!managementTokenForPage) {
          throw new Error("Refresh the page after setting up reminders, then try again.");
        }
        const response = await fetch(
          `/api/preferences/${encodeURIComponent(managementTokenForPage)}/excluded-assessments`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assessmentKey: key, hidden: shouldHide }),
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.error || "Could not update this test.");
        }

        if (shouldHide) hiddenKeys.add(key);
        else hiddenKeys.delete(key);
        try {
          localStorage.setItem(hiddenAssessmentsStorageKey(), JSON.stringify([...hiddenKeys]));
        } catch {
          // The reminder preference was updated even if this browser blocks storage.
        }
        renderUpcomingAssessments(assessments, today, hiddenKeys);
      } catch (error) {
        const status = document.querySelector("#assessment-status");
        if (status) {
          status.textContent = error instanceof Error
            ? error.message
            : "Could not update this test. Check your connection and try again.";
        }
        button.disabled = false;
      }
    });
  });
}

function showConfirmation(assessments, previewError = "", verificationSent = false, schoolDate = "", managementToken = "") {
  managementTokenForPage = managementToken;

  try {
    localStorage.setItem(CONFIRMATION_STORAGE_KEY, JSON.stringify({
      assessments,
      previewError,
      verificationSent,
      schoolDate,
      managementToken,
      formState: state,
    }));
  } catch {
    // The current confirmation remains usable if browser storage is unavailable.
  }

  const coursesWithTests = new Set(assessments.map(assessment => assessment.className));
  const coursesWithoutTests = [...new Set(state.courses.map(course => course.name.trim()))]
    .filter(course => course && !coursesWithTests.has(course));
  const missingCourseNote = coursesWithoutTests.length
    ? `<p class="assessment-help">No upcoming tests are currently listed for: ${coursesWithoutTests.map(escapeHtml).join(", ")}. The class is in Testday’s catalog, but the calendar may not have a future test for it yet.</p>`
    : "";

  let assessmentSection = "";

  if (previewError) {
    assessmentSection = `
      <p class="confirmation-message">
        Your preferences were saved, but the upcoming assessments
        could not be loaded.
      </p>
    `;
  } else if (assessments.length > 0) {
    assessmentSection = `
      <section class="assessment-preview">
        <div class="assessment-heading">
          <div>
            <h2>Your upcoming tests</h2>
            <p id="upcoming-count"></p>
          </div>
          <span class="assessment-calendar-note">Based on the school calendar</span>
        </div>
        <ul class="assessment-list" id="assessment-list"></ul>
        <p class="assessment-status" id="assessment-status" role="alert"></p>
        <section class="hidden-assessments" id="hidden-assessments" hidden>
          <h3>Hidden tests</h3>
          <ul class="assessment-list" id="hidden-assessment-list"></ul>
        </section>
        <p class="assessment-help">Hide a test to remove it from your list and stop future email reminders for that test. You can restore it here.</p>
        ${missingCourseNote}
      </section>
    `;
  } else {
    assessmentSection = `
      <p class="confirmation-message">
        No upcoming tests matched your selected classes in the school calendar.
        ${coursesWithoutTests.length ? `Selected classes: ${coursesWithoutTests.map(escapeHtml).join(", ")}.` : ""}
        They are in Testday’s catalog, but there may not be a future test listed yet.
      </p>
    `;
  }

  app.innerHTML = `
    <div class="page-glow" aria-hidden="true"></div>

    <section class="confirmation-page">
      <div class="confirmation-card">

        <div class="confirmation-icon">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M14.86 17.1H9.14m8.2-2.1H6.66c1.08-1.2 1.55-2.88 1.55-5.05a3.79 3.79 0 0 1 7.58 0c0 2.17.47 3.85 1.55 5.05ZM10.5 18.2a1.6 1.6 0 0 0 3 0" />
          </svg>
        </div>

        <p class="eyebrow">Preferences saved</p>

        <h1>Your preferences are saved.</h1>

        <p class="confirmation-message">
          Your preferences for ${state.courses.length}
          ${state.courses.length === 1 ? "class are" : "classes are"}
          saved for
          <span>${escapeHtml(state.email)}</span>.
          ${verificationSent
            ? "Check your inbox and verify your email to activate reminders."
            : "Email reminders are not active yet."}
        </p>

        ${assessmentSection}

        <button
          class="edit-button"
          id="edit-reminders"
          type="button"
        >
          Edit my reminders
        </button>

      </div>
    </section>
  `;

  if (!previewError && assessments.length > 0) {
    const today = /^\d{4}-\d{2}-\d{2}$/.test(schoolDate)
      ? schoolDate
      : new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/New_York",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());
    renderUpcomingAssessments(assessments, today);
  }

  document
    .querySelector("#edit-reminders")
    .addEventListener("click", () => {
      state.step = 1;

      sessionStorage.setItem(
        "testday-state",
        JSON.stringify(state),
      );
      localStorage.removeItem(CONFIRMATION_STORAGE_KEY);

      window.location.reload();
    });

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

async function submitPreferences() {
  saveCurrentStep();
  clearError();

  const courses = state.courses.map((course) =>
    course.name.trim(),
  );

  const invalidCourse = courses.some(
    (course) => !availableCourses.includes(course),
  );

  if (invalidCourse) {
    showError(
      "Please choose each class from the search suggestions.",
    );
    return;
  }

  if (courses.some((course) => !course)) {
    showError(
      "Please select a class for every class box.",
    );
    return;
  }

  if (!state.reminders.length) {
    showError(
      "Please select at least one reminder time.",
    );
    return;
  }

  isSubmitting = true;
  updateFinalButton();

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: state.email.trim(),
        courses,
        reminders: state.reminders,
        time: state.time,
        timezone: state.timezone,
        excludedAssessments: [...readHiddenAssessmentKeys()],
      }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result.error ||
          "The server could not save your preferences.",
      );
    }

    let assessments = [];
    let previewError = "";
    let schoolDate = "";

    try {
      const assessmentResponse = await fetch(
        ASSESSMENTS_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ courses }),
        },
      );

      const assessmentResult =
        await assessmentResponse.json();

      if (!assessmentResponse.ok) {
        throw new Error(
          assessmentResult.error ||
            "Could not load assessments.",
        );
      }

      assessments = assessmentResult.assessments;
      schoolDate = assessmentResult.schoolDate || "";
    } catch (error) {
      previewError =
        error instanceof Error
          ? error.message
          : "Could not load assessments.";
    }

    showConfirmation(
      assessments,
      previewError,
      result.verificationSent === true,
      schoolDate,
      result.managementToken || "",
    );
  } catch (error) {
    showError(
      error instanceof TypeError
        ? "Could not connect to Testday. Make sure the backend is running and try again."
        : error.message,
    );

    isSubmitting = false;
    updateFinalButton();
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!form.reportValidity() || isSubmitting) {
    return;
  }

  saveCurrentStep();

  if (state.step < 3) {
    state.step += 1;
    renderStep();
  } else {
    await submitPreferences();
  }
});

backButton.addEventListener("click", () => {
  if (isSubmitting) {
    return;
  }

  saveCurrentStep();

  state.step -= 1;
  renderStep();
});

let savedConfirmation = null;
try {
  savedConfirmation = JSON.parse(localStorage.getItem(CONFIRMATION_STORAGE_KEY) || "null");
} catch {
  savedConfirmation = null;
}

if (
  savedConfirmation &&
  Array.isArray(savedConfirmation.assessments) &&
  savedConfirmation.formState &&
  typeof savedConfirmation.formState.email === "string"
) {
  Object.assign(state, savedConfirmation.formState);
  showConfirmation(
    savedConfirmation.assessments,
    savedConfirmation.previewError || "",
    savedConfirmation.verificationSent === true,
    savedConfirmation.schoolDate || "",
    savedConfirmation.managementToken || "",
  );

  const savedCourses = state.courses
    .map((course) => course.name.trim())
    .filter(Boolean);

  if (savedCourses.length > 0) {
    fetch(ASSESSMENTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courses: savedCourses }),
    })
      .then((response) => response.json().then((result) => ({ response, result })))
      .then(({ response, result }) => {
        if (!response.ok || !Array.isArray(result.assessments)) {
          return;
        }
        showConfirmation(
          result.assessments,
          "",
          savedConfirmation.verificationSent === true,
          result.schoolDate || savedConfirmation.schoolDate || "",
          savedConfirmation.managementToken || "",
        );
      })
      .catch(() => {
        // Keep the saved confirmation list if the calendar cannot be refreshed.
      });
  }
} else {
  renderStep();
  loadCourses();
}
