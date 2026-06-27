# Advanced User Registration and Validation System

A production-quality, fully client-side user registration form built for internship/portfolio evaluation. It uses **only HTML5, CSS3, Bootstrap 5, and vanilla JavaScript** — no jQuery, no frameworks, no build tools.

**Live concept:** a glassmorphic registration card paired with a live "Registration Readiness" panel (circular progress ring + checklist) that tracks form completion in real time, plus a password strength meter, animated success modal, and full dark/light theming.

---

## 1. Project Structure

```
project/
│
├── index.html        # Markup: form, readiness sidebar, success modal
├── style.css          # Design tokens, glassmorphism, theming, animations
├── script.js           # All validation logic and DOM interactivity
├── assets/
│   └── favicon.svg    # Brand mark used as the site favicon
└── README.md           # This file
```

No `node_modules`, no package manager, no build step. Bootstrap 5, Bootstrap Icons, and Google Fonts are loaded from public CDNs in `index.html`.

---

## 2. Features Implemented

- Real-time (`input`/`change`) validation **and** full re-validation on submit
- Custom, field-specific error messages (no generic browser tooltips — `novalidate` is set)
- Password strength meter (Weak / Medium / Strong) with a live requirements checklist
- Show/hide toggle for both Password and Confirm Password
- Character counter for Full Name (with a "near limit" warning state)
- Circular "Registration Readiness" progress ring + linear progress bar, both driven by the same completion percentage
- Loading spinner on submit (simulated network delay) and a disabled-state submit button
- Animated SVG success checkmark inside a Bootstrap modal
- Post-submit summary of entered data (passwords are intentionally **not** redisplayed — see Security Notes)
- Shake animation on invalid fields; smooth fade-in on page load
- Dark/light mode toggle, persisted via `localStorage` and defaulting to the OS preference on first visit
- Fully responsive, mobile-first layout (form takes priority on small screens; the readiness panel moves below it)
- Reset button that fully restores the form, including the strength meter, checklist, and progress indicators
- `prefers-reduced-motion` respected (animations are disabled for users who request it)

---

## 3. Validation Rules — Field by Field

### Full Name
- Required.
- Only letters and spaces are accepted — invalid characters are stripped as you type (so pasted numbers/symbols are also rejected), and the same rule is re-checked on submit using `/^[A-Za-z\s]+$/`.
- Must be at least **5 characters** after trimming.
- A live counter shows `length/50` (the input has `maxlength="50"`).

### Email Address
- Required.
- Must contain `@` (checked explicitly, as requested).
- Must additionally match a full email pattern: `/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/`, which catches malformed addresses like `name@@domain` or `name@domain` (missing TLD) that a bare `@` check would miss.

### Phone Number
- Required.
- Must be **exactly 10 digits** (`/^\d{10}$/`); non-digit characters are stripped automatically as you type.
- Obviously fake numbers are rejected through two complementary checks:
  1. **Programmatic check** — all 10 digits identical (e.g. `0000000000`), or a perfectly ascending/descending sequence (e.g. `1234567890`, `9876543210`).
  2. **Explicit blacklist** — a small array of other common placeholder numbers, for defense-in-depth.

### Date of Birth
- Required.
- Cannot be a future date (the date picker's `max` attribute is also set to today).
- Applicant must be **at least 16 years old** (age is computed precisely, accounting for whether the birthday has occurred yet this year — not just a year subtraction).
- Ages over 100 are flagged as likely data-entry errors.

### Gender
- Required (one of Male / Female / Other), implemented as accessible pill-style radio buttons (`btn-check` + `<label>`, not raw checkboxes pretending to be buttons).

### Country
- Required `<select>`, populated entirely from a JavaScript array via a `for` loop (so the option list lives in one place and is easy to extend).

### Password
- Minimum **8 characters**.
- Must include at least one **uppercase letter**, one **lowercase letter**, one **number**, and one **special character** (anything outside `A-Z a-z 0-9`).
- Cannot be the literal word `"password"` (case-insensitive).
- Cannot be equal to the user's Full Name value (case-insensitive) — re-checked automatically whenever the name field changes, even after the password was already typed.
- **Strength meter:** each criterion (length ≥ 8, length ≥ 12, upper, lower, digit, special) contributes to a 0–6 score, mapped to Weak (low score), Medium, or Strong. This is shown as a colored bar plus a text label, and is independent from the pass/fail gate — a password can be technically *valid* while still being labeled "Medium", encouraging the user to do better without blocking them once all hard rules are met.
- A live 6-item checklist (also monospaced, matching the readiness panel's visual language) shows exactly which rules are still unmet.

### Confirm Password
- Required, and must exactly match the Password field. Re-validated automatically whenever either field changes.

### Terms & Conditions
- Must be checked before the form can be submitted.

---

## 4. Security Notes (a deliberate design decision)

After a successful submission, the summary shown in the modal **does not redisplay the password** — it shows a masked placeholder ("securely set, not displayed") instead. Real registration systems should never echo a password back to the screen or store it in plain text; this project mirrors that practice even though it's a front-end-only demo, which is worth pointing out in an interview as a conscious security choice rather than an oversight.

`localStorage` is used only for the non-sensitive **theme preference** — no personal data or credentials are ever persisted to the browser.

---

## 5. Technical Requirements Checklist

| Requirement | Where it's used |
|---|---|
| Event listeners | Every field, both toggle buttons, theme toggle, reset button, modal lifecycle events |
| `onSubmit` validation | `handleSubmit()` re-runs every validator before allowing submission |
| `onChange` validation | `input`/`change` listeners call the matching validator immediately |
| Multiple functions | ~25 small, single-purpose functions (one validator per field, separate UI helpers, etc.) |
| Arrays | `COUNTRIES`, `PHONE_BLACKLIST`, the `validateAllFields()` results array |
| Loops | Country population (`for`), phone sequence check, checklist/requirements rendering (`forEach`) |
| if/else | Throughout every validator function |
| Regular expressions | Name, email, phone, and all four password character-class checks |
| DOM manipulation | Class toggling, dynamic `<option>`/summary row creation, icon swapping |
| Local storage (optional) | Theme preference persistence |

---

## 6. Running the Project Locally

No installation or build step is required — it's plain static files.

**Option A — just open it:**
1. Download/clone the `project` folder.
2. Double-click `index.html` (or right-click → Open With → your browser).

**Option B — a local server (recommended, avoids occasional browser file:// restrictions):**

Using Python (already installed on most systems):
```bash
cd project
python3 -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

Using Node.js:
```bash
cd project
npx serve .
```

Using VS Code: install the "Live Server" extension, right-click `index.html`, and choose **Open with Live Server**.

---

## 7. Deploying to GitHub

```bash
cd project
git init
git add .
git commit -m "Initial commit: Advanced User Registration and Validation System"
```

Then on GitHub:
1. Create a new, empty repository (do **not** initialize it with a README, since you already have one).
2. Copy the remote URL it gives you, then run:
```bash
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

Optional — enable **GitHub Pages** for a free live link:
1. In your repo, go to **Settings → Pages**.
2. Under "Build and deployment", set **Source** to "Deploy from a branch".
3. Choose the `main` branch and the `/ (root)` folder, then **Save**.
4. Your site will be live at `https://<your-username>.github.io/<your-repo-name>/` within a minute or two.

---

## 8. Deploying to Netlify

**Option A — drag and drop (fastest, no Git required):**
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the entire `project` folder onto the page.
3. Netlify uploads it and gives you a live URL immediately.

**Option B — connect your GitHub repo (recommended for ongoing changes):**
1. Push the project to GitHub first (see Section 7).
2. In the Netlify dashboard, click **Add new site → Import an existing project**.
3. Authorize GitHub and select your repository.
4. Build settings: leave **Build command** empty and set **Publish directory** to `.` (the project root), since this is a static site with no build step.
5. Click **Deploy site**. Every future push to `main` will redeploy automatically.

---

## 9. Possible Next Steps

- Wire the form up to a real backend (e.g. Node/Express, or a serverless function) to actually create accounts.
- Add server-side validation as a second line of defense — client-side validation is for UX, never for security on its own.
- Add CAPTCHA / rate limiting before production use.
