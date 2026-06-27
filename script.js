/* ==========================================================================
   Advanced User Registration and Validation System
   script.js — vanilla JavaScript only (no jQuery, no external libraries)

   Sections:
   1.  Constants & state
   2.  DOM cache
   3.  Initialization
   4.  Theme (dark / light) handling
   5.  Country dropdown population
   6.  Generic UI helpers (field state, shake, progress ring/bar)
   7.  Field-level validators (one function per field)
   8.  Password helpers (strength + requirements checklist)
   9.  Event wiring
   10. Submit / Reset / Success modal handling
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   * 1. CONSTANTS & STATE
   * ------------------------------------------------------------------ */

  // Array of countries used to populate the <select> via a loop (demonstrates
  // Arrays + Loops + DOM manipulation, and keeps the markup file lightweight).
  const COUNTRIES = [
    "Australia", "Bangladesh", "Brazil", "Canada", "China", "Egypt", "France",
    "Germany", "Ghana", "India", "Indonesia", "Ireland", "Italy", "Japan",
    "Kenya", "Malaysia", "Mexico", "Nepal", "Netherlands", "New Zealand",
    "Nigeria", "Pakistan", "Philippines", "Poland", "Russia", "Saudi Arabia",
    "Singapore", "South Africa", "South Korea", "Spain", "Sri Lanka",
    "Sweden", "Switzerland", "Thailand", "Turkey", "Ukraine",
    "United Arab Emirates", "United Kingdom", "United States", "Vietnam"
  ];

  // Explicit blacklist of obviously fake/invalid 10-digit phone numbers.
  // Combined with a programmatic repetitive/sequential check below.
  const PHONE_BLACKLIST = [
    "0000000000", "1111111111", "2222222222", "3333333333", "4444444444",
    "5555555555", "6666666666", "7777777777", "8888888888", "9999999999",
    "1234567890", "0123456789", "9876543210"
  ];

  // Single source of truth for "is this field currently valid?" — drives the
  // readiness ring, the progress bar, and the submit gate.
  const fieldValidity = {
    fullName: false,
    email: false,
    phone: false,
    dob: false,
    gender: false,
    country: false,
    password: false,
    confirmPassword: false,
    terms: false
  };

  // Pre-computed circumference for the circular readiness ring (r = 58).
  const RING_RADIUS = 58;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  /* ------------------------------------------------------------------ *
   * 2. DOM CACHE
   * ------------------------------------------------------------------ */

  let el = {}; // populated in cacheElements()

  function cacheElements() {
    el = {
      themeToggle: document.getElementById("themeToggle"),
      themeIcon: document.getElementById("themeIcon"),

      form: document.getElementById("registrationForm"),

      fullName: document.getElementById("fullName"),
      fullNameError: document.getElementById("fullNameError"),
      fullNameCounter: document.getElementById("fullNameCounter"),

      email: document.getElementById("email"),
      emailError: document.getElementById("emailError"),

      phone: document.getElementById("phone"),
      phoneError: document.getElementById("phoneError"),

      dob: document.getElementById("dob"),
      dobError: document.getElementById("dobError"),

      country: document.getElementById("country"),
      countryError: document.getElementById("countryError"),

      genderGroup: document.getElementById("genderGroup"),
      genderError: document.getElementById("genderError"),
      genderRadios: document.querySelectorAll('input[name="gender"]'),

      password: document.getElementById("password"),
      passwordError: document.getElementById("passwordError"),
      togglePassword: document.getElementById("togglePassword"),
      strengthFill: document.getElementById("strengthFill"),
      strengthLabel: document.getElementById("strengthLabel"),
      passwordRequirements: document.getElementById("passwordRequirements"),

      confirmPassword: document.getElementById("confirmPassword"),
      confirmPasswordError: document.getElementById("confirmPasswordError"),
      toggleConfirmPassword: document.getElementById("toggleConfirmPassword"),

      terms: document.getElementById("terms"),
      termsError: document.getElementById("termsError"),

      submitBtn: document.getElementById("submitBtn"),
      submitText: document.getElementById("submitText"),
      submitSpinner: document.getElementById("submitSpinner"),
      resetBtn: document.getElementById("resetBtn"),

      ringFill: document.getElementById("ringFill"),
      ringPercentText: document.getElementById("ringPercentText"),
      checklistItems: document.querySelectorAll("#readinessChecklist li"),

      formProgressBar: document.getElementById("formProgressBar"),
      formProgressText: document.getElementById("formProgressText"),

      successModalEl: document.getElementById("successModal"),
      successCheck: document.getElementById("successCheck"),
      summaryList: document.getElementById("summaryList")
    };
  }

  /* ------------------------------------------------------------------ *
   * 3. INITIALIZATION
   * ------------------------------------------------------------------ */

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    initTheme();
    populateCountries();
    setDobMaxDate();
    initRing();
    attachEventListeners();
    refreshProgressUI(); // paint the 0% starting state consistently
  }

  /* ------------------------------------------------------------------ *
   * 4. THEME HANDLING (dark / light, persisted to localStorage)
   * ------------------------------------------------------------------ */

  function initTheme() {
    const saved = localStorage.getItem("secureReg.theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      el.themeIcon.className = "bi bi-sun-fill";
    } else {
      document.documentElement.removeAttribute("data-theme");
      el.themeIcon.className = "bi bi-moon-stars-fill";
    }
    localStorage.setItem("secureReg.theme", theme);
  }

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    applyTheme(isDark ? "light" : "dark");
  }

  /* ------------------------------------------------------------------ *
   * 5. COUNTRY DROPDOWN POPULATION (Array + Loop + DOM manipulation)
   * ------------------------------------------------------------------ */

  function populateCountries() {
    for (let i = 0; i < COUNTRIES.length; i++) {
      const option = document.createElement("option");
      option.value = COUNTRIES[i];
      option.textContent = COUNTRIES[i];
      el.country.appendChild(option);
    }
  }

  function setDobMaxDate() {
    // Prevents picking a future date directly in the date picker UI.
    const today = new Date().toISOString().split("T")[0];
    el.dob.setAttribute("max", today);
  }

  /* ------------------------------------------------------------------ *
   * 6. GENERIC UI HELPERS
   * ------------------------------------------------------------------ */

  /**
   * Applies Bootstrap valid/invalid styling to a single input and writes
   * the custom error message. Triggers a brief shake animation on failure.
   */
  function setFieldState(input, errorEl, isValid, message) {
    if (!input) return;
    if (isValid) {
      input.classList.remove("is-invalid");
      input.classList.add("is-valid");
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.remove("show");
      }
    } else {
      input.classList.remove("is-valid");
      input.classList.add("is-invalid");
      if (errorEl) {
        errorEl.textContent = message || "";
        errorEl.classList.add("show");
      }
      triggerShake(input);
    }
  }

  /** Same idea as setFieldState, but for grouped controls (gender, terms). */
  function setGroupState(wrapperEl, errorEl, isValid, message) {
    if (!wrapperEl) return;
    if (isValid) {
      wrapperEl.classList.remove("is-invalid-group");
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.remove("show");
      }
    } else {
      wrapperEl.classList.add("is-invalid-group");
      if (errorEl) {
        errorEl.textContent = message || "";
        errorEl.classList.add("show");
      }
      triggerShake(wrapperEl);
    }
  }

  function triggerShake(node) {
    node.classList.remove("shake");
    // Re-trigger the CSS animation even if it was already applied recently.
    requestAnimationFrame(() => {
      node.classList.add("shake");
      node.addEventListener("animationend", () => node.classList.remove("shake"), { once: true });
    });
  }

  function initRing() {
    el.ringFill.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    el.ringFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  /**
   * Recomputes overall completion (loop over fieldValidity), then updates:
   * the sidebar checklist icons, the circular ring, and the top progress bar.
   */
  function refreshProgressUI() {
    const keys = Object.keys(fieldValidity);
    let doneCount = 0;

    el.checklistItems.forEach((li) => {
      const key = li.getAttribute("data-field");
      const icon = li.querySelector("i");
      if (fieldValidity[key]) {
        li.classList.add("done");
        icon.className = "bi bi-check-circle-fill";
        doneCount++;
      } else {
        li.classList.remove("done");
        icon.className = "bi bi-circle";
      }
    });

    const percent = Math.round((doneCount / keys.length) * 100);

    // Circular ring
    const offset = RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * percent) / 100;
    el.ringFill.style.strokeDashoffset = String(offset);
    el.ringPercentText.textContent = percent + "%";

    // Top progress bar
    el.formProgressBar.style.width = percent + "%";
    el.formProgressText.textContent = percent + "% complete";
    el.formProgressBar.parentElement.setAttribute("aria-valuenow", String(percent));
  }

  /* ------------------------------------------------------------------ *
   * 7. FIELD-LEVEL VALIDATORS
   *    Each function reads the live input value, validates it with a
   *    regex / rule, updates the UI, updates fieldValidity, refreshes
   *    progress, and returns true/false (used by handleSubmit).
   * ------------------------------------------------------------------ */

  function validateFullNameField() {
    const value = el.fullName.value.trim();
    const onlyLettersAndSpaces = /^[A-Za-z\s]+$/;
    let isValid = true;
    let message = "";

    if (value.length === 0) {
      isValid = false;
      message = "Full name is required.";
    } else if (!onlyLettersAndSpaces.test(value)) {
      isValid = false;
      message = "Only alphabets and spaces are allowed — no numbers or symbols.";
    } else if (value.length < 5) {
      isValid = false;
      message = "Full name must be at least 5 characters long.";
    }

    setFieldState(el.fullName, el.fullNameError, isValid, message);
    fieldValidity.fullName = isValid;
    refreshProgressUI();
    return isValid;
  }

  function validateEmailField() {
    const value = el.email.value.trim();
    // Practical, widely-used email pattern (requires the @ symbol by definition).
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    let isValid = true;
    let message = "";

    if (value.length === 0) {
      isValid = false;
      message = "Email address is required.";
    } else if (!value.includes("@")) {
      isValid = false;
      message = "Email address must contain an @ symbol.";
    } else if (!emailRegex.test(value)) {
      isValid = false;
      message = "Please enter a valid email address (e.g. name@example.com).";
    }

    setFieldState(el.email, el.emailError, isValid, message);
    fieldValidity.email = isValid;
    refreshProgressUI();
    return isValid;
  }

  /** Detects all-same-digit numbers (0000000000) and perfectly sequential numbers. */
  function isRepetitiveOrSequential(digits) {
    const uniqueDigits = new Set(digits.split(""));
    if (uniqueDigits.size === 1) return true; // e.g. 0000000000

    let isAscending = true;
    let isDescending = true;
    for (let i = 0; i < digits.length - 1; i++) {
      const current = Number(digits[i]);
      const next = Number(digits[i + 1]);
      if (next - current !== 1) isAscending = false;
      if (current - next !== 1) isDescending = false;
    }
    if (isAscending || isDescending) return true;

    return PHONE_BLACKLIST.includes(digits);
  }

  function validatePhoneField() {
    const value = el.phone.value.trim();
    const tenDigitsOnly = /^\d{10}$/;
    let isValid = true;
    let message = "";

    if (value.length === 0) {
      isValid = false;
      message = "Phone number is required.";
    } else if (!tenDigitsOnly.test(value)) {
      isValid = false;
      message = "Phone number must contain exactly 10 numeric digits.";
    } else if (isRepetitiveOrSequential(value)) {
      isValid = false;
      message = "Please enter a real, valid phone number.";
    }

    setFieldState(el.phone, el.phoneError, isValid, message);
    fieldValidity.phone = isValid;
    refreshProgressUI();
    return isValid;
  }

  function calculateAge(dobString) {
    const dob = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  }

  function validateDobField() {
    const value = el.dob.value;
    let isValid = true;
    let message = "";

    if (!value) {
      isValid = false;
      message = "Date of birth is required.";
    } else {
      const dobDate = new Date(value);
      const today = new Date();
      if (dobDate > today) {
        isValid = false;
        message = "Date of birth cannot be in the future.";
      } else {
        const age = calculateAge(value);
        if (age < 16) {
          isValid = false;
          message = "You must be at least 16 years old to register.";
        } else if (age > 100) {
          isValid = false;
          message = "Please enter a valid date of birth.";
        }
      }
    }

    setFieldState(el.dob, el.dobError, isValid, message);
    fieldValidity.dob = isValid;
    refreshProgressUI();
    return isValid;
  }

  function validateCountryField() {
    const value = el.country.value;
    const isValid = value.trim().length > 0;
    setFieldState(el.country, el.countryError, isValid, "Please select your country.");
    fieldValidity.country = isValid;
    refreshProgressUI();
    return isValid;
  }

  function validateGenderField() {
    let isChecked = false;
    el.genderRadios.forEach((radio) => {
      if (radio.checked) isChecked = true;
    });
    setGroupState(el.genderGroup, el.genderError, isChecked, "Please select a gender option.");
    fieldValidity.gender = isChecked;
    refreshProgressUI();
    return isChecked;
  }

  function validateTermsField() {
    const isValid = el.terms.checked;
    setGroupState(el.terms.closest(".field-group"), el.termsError, isValid, "You must accept the Terms & Conditions to continue.");
    fieldValidity.terms = isValid;
    refreshProgressUI();
    return isValid;
  }

  /* ------------------------------------------------------------------ *
   * 8. PASSWORD: rule evaluation, strength meter, requirements checklist
   * ------------------------------------------------------------------ */

  /**
   * Evaluates every password rule individually (used both for the live
   * requirements checklist and for the final pass/fail decision), and
   * computes a 0-6 strength score mapped to weak / medium / strong.
   */
  function evaluatePassword(password, fullName) {
    const trimmedName = fullName.trim().toLowerCase();
    const rules = {
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      digit: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
      notCommon:
        password.toLowerCase() !== "password" &&
        (trimmedName.length === 0 || password.toLowerCase() !== trimmedName)
    };

    let score = 0;
    if (rules.length) score++;
    if (password.length >= 12) score++;
    if (rules.upper) score++;
    if (rules.lower) score++;
    if (rules.digit) score++;
    if (rules.special) score++;

    let strength = "weak";
    if (score >= 5) strength = "strong";
    else if (score >= 3) strength = "medium";

    const allValid = Object.keys(rules).every((key) => rules[key] === true);

    return { rules, allValid, score, strength };
  }

  /** Updates the colored strength bar + "Weak / Medium / Strong" label. */
  function updateStrengthMeter(password, evaluation) {
    el.strengthFill.classList.remove("weak", "medium", "strong");

    if (password.length === 0) {
      el.strengthFill.style.width = "0%";
      el.strengthLabel.textContent = "";
      return;
    }

    const widthMap = { weak: "33%", medium: "66%", strong: "100%" };
    el.strengthFill.style.width = widthMap[evaluation.strength];
    el.strengthFill.classList.add(evaluation.strength);

    const labelMap = { weak: "Weak", medium: "Medium", strong: "Strong" };
    el.strengthLabel.textContent = labelMap[evaluation.strength];
  }

  /** Walks the requirement <li> elements and toggles their met/unmet icon + color. */
  function updateRequirementsChecklist(evaluation) {
    const items = el.passwordRequirements.querySelectorAll("li");
    items.forEach((li) => {
      const rule = li.getAttribute("data-rule");
      const icon = li.querySelector("i");
      const met = evaluation.rules[rule];
      if (met) {
        li.classList.add("met");
        icon.className = "bi bi-check-circle-fill";
      } else {
        li.classList.remove("met");
        icon.className = "bi bi-x-circle";
      }
    });
  }

  /** Returns the first failing rule's human-readable message (priority order). */
  function getPasswordErrorMessage(rules) {
    if (!rules.length) return "Password must be at least 8 characters long.";
    if (!rules.upper) return "Password must include at least one uppercase letter.";
    if (!rules.lower) return "Password must include at least one lowercase letter.";
    if (!rules.digit) return "Password must include at least one number.";
    if (!rules.special) return "Password must include at least one special character.";
    if (!rules.notCommon) return 'Password cannot be "password" or the same as your name.';
    return "";
  }

  function validatePasswordField() {
    const password = el.password.value;
    const fullName = el.fullName.value;
    const evaluation = evaluatePassword(password, fullName);

    updateStrengthMeter(password, evaluation);
    updateRequirementsChecklist(evaluation);

    const isValid = password.length > 0 && evaluation.allValid;
    const message = password.length === 0 ? "Password is required." : getPasswordErrorMessage(evaluation.rules);

    setFieldState(el.password, el.passwordError, isValid, message);
    fieldValidity.password = isValid;
    refreshProgressUI();
    return isValid;
  }

  function validateConfirmPasswordField() {
    const password = el.password.value;
    const confirm = el.confirmPassword.value;
    let isValid = true;
    let message = "";

    if (confirm.length === 0) {
      isValid = false;
      message = "Please confirm your password.";
    } else if (confirm !== password) {
      isValid = false;
      message = "Passwords do not match.";
    }

    setFieldState(el.confirmPassword, el.confirmPasswordError, isValid, message);
    fieldValidity.confirmPassword = isValid;
    refreshProgressUI();
    return isValid;
  }

  function togglePasswordVisibility(inputEl, buttonEl) {
    const isCurrentlyHidden = inputEl.type === "password";
    inputEl.type = isCurrentlyHidden ? "text" : "password";
    const icon = buttonEl.querySelector("i");
    icon.classList.toggle("bi-eye");
    icon.classList.toggle("bi-eye-slash");
    buttonEl.setAttribute("aria-label", isCurrentlyHidden ? "Hide password" : "Show password");
  }

  /* ------------------------------------------------------------------ *
   * 9. EVENT WIRING
   * ------------------------------------------------------------------ */

  function attachEventListeners() {
    // Theme
    el.themeToggle.addEventListener("click", toggleTheme);

    // Full name: sanitize on input (letters/spaces only), update counter, validate
    el.fullName.addEventListener("input", () => {
      el.fullName.value = el.fullName.value.replace(/[^A-Za-z\s]/g, "");
      el.fullNameCounter.textContent = el.fullName.value.length + "/50";
      el.fullNameCounter.classList.toggle("near-limit", el.fullName.value.length >= 45);
      validateFullNameField();
      // Name affects the password's "not equal to your name" rule.
      if (el.password.value.length > 0) validatePasswordField();
    });

    // Email
    el.email.addEventListener("input", validateEmailField);
    el.email.addEventListener("blur", validateEmailField);

    // Phone: strip non-digits as the user types, then validate
    el.phone.addEventListener("input", () => {
      el.phone.value = el.phone.value.replace(/\D/g, "").slice(0, 10);
      validatePhoneField();
    });

    // Date of birth
    el.dob.addEventListener("change", validateDobField);

    // Country
    el.country.addEventListener("change", validateCountryField);

    // Gender (loop over the radio NodeList to attach the same handler)
    el.genderRadios.forEach((radio) => {
      radio.addEventListener("change", validateGenderField);
    });

    // Password
    el.password.addEventListener("input", () => {
      validatePasswordField();
      if (el.confirmPassword.value.length > 0) validateConfirmPasswordField();
    });
    el.togglePassword.addEventListener("click", () => togglePasswordVisibility(el.password, el.togglePassword));

    // Confirm password
    el.confirmPassword.addEventListener("input", validateConfirmPasswordField);
    el.toggleConfirmPassword.addEventListener("click", () =>
      togglePasswordVisibility(el.confirmPassword, el.toggleConfirmPassword)
    );

    // Terms checkbox
    el.terms.addEventListener("change", validateTermsField);

    // Form submit + reset
    el.form.addEventListener("submit", handleSubmit);
    el.resetBtn.addEventListener("click", () => handleReset());

    // Re-arm the success checkmark animation each time the modal opens,
    // and fully reset the form once the user dismisses it.
    el.successModalEl.addEventListener("shown.bs.modal", () => {
      el.successCheck.classList.add("animate");
    });
    el.successModalEl.addEventListener("hidden.bs.modal", () => {
      el.successCheck.classList.remove("animate");
      handleReset();
    });
  }

  /* ------------------------------------------------------------------ *
   * 10. SUBMIT / RESET / SUCCESS MODAL
   * ------------------------------------------------------------------ */

  /** Runs every validator (array of results) and returns true only if all pass. */
  function validateAllFields() {
    const results = [
      validateFullNameField(),
      validateEmailField(),
      validatePhoneField(),
      validateDobField(),
      validateGenderField(),
      validateCountryField(),
      validatePasswordField(),
      validateConfirmPasswordField(),
      validateTermsField()
    ];
    return results.every((result) => result === true);
  }

  function formatDob(dobString) {
    const date = new Date(dobString);
    return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }

  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  /** Gathers display-safe form data. Passwords are intentionally excluded. */
  function collectFormData() {
    let genderValue = "";
    el.genderRadios.forEach((radio) => {
      if (radio.checked) genderValue = radio.value;
    });

    return {
      "Full Name": el.fullName.value.trim(),
      "Email": el.email.value.trim(),
      "Phone": el.phone.value.trim(),
      "Date of Birth": formatDob(el.dob.value),
      "Gender": capitalize(genderValue),
      "Country": el.country.value,
      "Password": "•••••••• (securely set, not displayed)"
    };
  }

  /** Builds the <dl> summary rows from a plain object via a loop. */
  function populateSummary(data) {
    el.summaryList.innerHTML = "";
    Object.keys(data).forEach((label) => {
      const dt = document.createElement("dt");
      dt.className = "col-5";
      dt.textContent = label;

      const dd = document.createElement("dd");
      dd.className = "col-7";
      dd.textContent = data[label];

      el.summaryList.appendChild(dt);
      el.summaryList.appendChild(dd);
    });
  }

  function setLoadingState(isLoading) {
    el.submitBtn.disabled = isLoading;
    el.submitSpinner.classList.toggle("d-none", !isLoading);
    el.submitText.textContent = isLoading ? "Creating your account..." : "Create Account";
  }

  function showSuccessModal() {
    const modal = bootstrap.Modal.getOrCreateInstance(el.successModalEl);
    modal.show();
  }

  function handleSubmit(event) {
    event.preventDefault();

    const allValid = validateAllFields();

    if (!allValid) {
      const firstInvalid = el.form.querySelector(".is-invalid, .is-invalid-group");
      if (firstInvalid) firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Capture the data BEFORE the (simulated) async call resets anything.
    const formData = collectFormData();

    setLoadingState(true);

    // Simulated network latency so the loading spinner is meaningfully visible.
    setTimeout(() => {
      setLoadingState(false);
      populateSummary(formData);
      showSuccessModal();
    }, 1400);
  }

  /** Restores the entire form to its pristine, untouched state. */
  function handleReset() {
    el.form.reset();

    // Clear validation classes from every control.
    el.form.querySelectorAll(".is-valid, .is-invalid").forEach((node) => {
      node.classList.remove("is-valid", "is-invalid");
    });
    el.form.querySelectorAll(".invalid-feedback.show, .invalid-feedback-block.show").forEach((node) => {
      node.classList.remove("show");
      node.textContent = "";
    });
    el.genderGroup.classList.remove("is-invalid-group");
    el.terms.closest(".field-group").classList.remove("is-invalid-group");

    // Reset character counter
    el.fullNameCounter.textContent = "0/50";
    el.fullNameCounter.classList.remove("near-limit");

    // Reset password UI
    el.strengthFill.style.width = "0%";
    el.strengthFill.classList.remove("weak", "medium", "strong");
    el.strengthLabel.textContent = "";
    el.passwordRequirements.querySelectorAll("li").forEach((li) => {
      li.classList.remove("met");
      li.querySelector("i").className = "bi bi-x-circle";
    });

    // Restore password fields to masked state
    if (el.password.type === "text") togglePasswordVisibility(el.password, el.togglePassword);
    if (el.confirmPassword.type === "text") togglePasswordVisibility(el.confirmPassword, el.toggleConfirmPassword);

    // Reset internal validity state + progress UI
    Object.keys(fieldValidity).forEach((key) => (fieldValidity[key] = false));
    refreshProgressUI();
  }
})();
