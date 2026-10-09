const steps = [
  {
    title: "Where should we send reminders?",
    subtitle: "Just one email—no account or password needed.",
  },
  {
    title: "What are you studying?",
    subtitle: "Start with one class. You can always add more later.",
  },
  {
    title: "When should we remind you?",
    subtitle: "Pick the heads-up that works best for you.",
  },
];

const savedState = sessionStorage.getItem("testday-state");
sessionStorage.removeItem("testday-state");

const state = savedState ? JSON.parse(savedState) : {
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

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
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
      if (course) course.name = input.value;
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
    active
      ? dot.setAttribute("aria-current", "step")
      : dot.removeAttribute("aria-current");
    label.classList.toggle("active", active);

    if (number < 3) {
      document
        .querySelector(`[data-step-line="${number}"]`)
        .classList.toggle("complete", complete);
    }
  }
}

function renderCourses() {
  const cards = state.courses
    .map(
      (course, index) => `
        <div class="class-card">
          <div class="class-card-header">
            <p>Class ${index + 1}</p>
            ${
              state.courses.length > 1
                ? `<button class="remove-class" data-remove-course="${course.id}" type="button">Remove</button>`
                : ""
            }
          </div>
          <label class="field-label" for="name-${course.id}">Class name</label>
          <input
            class="field-input"
            data-course-id="${course.id}"
            id="name-${course.id}"
            placeholder="Biology 101"
            required
            value="${escapeHtml(course.name)}"
          />
        </div>
      `,
    )
    .join("");

  content.innerHTML = `
    <div>
      <div class="class-list">${cards}</div>
      <button class="add-class" id="add-class" type="button">+ Add another class</button>
    </div>
  `;

  document.querySelector("#add-class").addEventListener("click", () => {
    saveCurrentStep();
    state.courses.push({ id: Date.now(), name: "" });
    renderStep();
    document.querySelector(".class-card:last-child input")?.focus();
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
  continueButton.querySelector("span").textContent = isFinal
    ? "Set my reminders"
    : "Continue";
  continueButton.disabled = isFinal && state.reminders.length === 0;
}

function renderStep() {
  const activeStep = steps[state.step - 1];
  document.querySelector("#step-count").textContent = `Step ${state.step} of 3`;
  document.querySelector("#step-title").textContent = activeStep.title;
  document.querySelector("#step-subtitle").textContent = activeStep.subtitle;

  if (state.step === 1) {
    const template = document.querySelector("#email-step");
    content.replaceChildren(template.content.cloneNode(true));
    document.querySelector("#email").value = state.email;
    document.querySelector("#email").focus();
  } else if (state.step === 2) {
    renderCourses();
    document.querySelector("[data-course-id]")?.focus();
  } else {
    renderTiming();
  }

  backButton.classList.toggle("hidden", state.step === 1);
  formActions.classList.toggle("first-step", state.step === 1);
  renderProgress();
  updateFinalButton();
}

function showConfirmation() {
  app.innerHTML = `
    <div class="page-glow" aria-hidden="true"></div>
    <section class="confirmation-page">
      <div class="confirmation-card">
        <div class="confirmation-icon">
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M14.86 17.1H9.14m8.2-2.1H6.66c1.08-1.2 1.55-2.88 1.55-5.05a3.79 3.79 0 0 1 7.58 0c0 2.17.47 3.85 1.55 5.05ZM10.5 18.2a1.6 1.6 0 0 0 3 0" />
          </svg>
        </div>
        <p class="eyebrow">All done</p>
        <h1>You won’t miss a test.</h1>
        <p class="confirmation-message">
          Reminders for ${state.courses.length} ${
            state.courses.length === 1 ? "class are" : "classes are"
          } headed to <span>${escapeHtml(state.email)}</span>.
        </p>
        <button class="edit-button" id="edit-reminders" type="button">Edit my reminders</button>
      </div>
    </section>
  `;

  document.querySelector("#edit-reminders").addEventListener("click", () => {
    state.step = 1;
    sessionStorage.setItem("testday-state", JSON.stringify(state));
    window.location.reload();
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  saveCurrentStep();
  if (state.step < 3) {
    state.step += 1;
    renderStep();
  } else if (state.reminders.length > 0) {
    showConfirmation();
  }
});

backButton.addEventListener("click", () => {
  saveCurrentStep();
  state.step -= 1;
  renderStep();
});

renderStep();
