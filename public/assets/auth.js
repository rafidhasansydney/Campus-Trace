const form = document.querySelector("[data-auth]");
const email = form.querySelector("#email");
const password = form.querySelector("#password");
const fullName = form.querySelector("#full-name");
const confirmation = form.querySelector("#confirm-password");
const submit = form.querySelector("[type=submit]");
const status = document.querySelector(".preview-status");

function setError(input, message) {
    const error = document.getElementById(input.getAttribute("aria-describedby"));
    error.textContent = message;
    error.hidden = message === "";

    if (message) {
        input.setAttribute("aria-invalid", "true");
    } else {
        input.removeAttribute("aria-invalid");
    }
}

function emailError() {
    if (!email.value) return "Enter your email address.";
    return email.validity.typeMismatch ? "Enter a valid email address." : "";
}

function passwordError() {
    if (!password.value) return "Enter your password.";
    if (password.minLength > 0 && password.value.length < password.minLength) {
        return "Use at least 8 characters.";
    }
    return "";
}

function confirmationError() {
    if (!confirmation.value) return "Confirm your password.";
    return confirmation.value === password.value ? "" : "Your passwords do not match.";
}

for (const toggle of form.querySelectorAll(".password-toggle")) {
    const field = document.getElementById(toggle.getAttribute("aria-controls"));
    const icon = toggle.querySelector("use");
    const showLabel = toggle.getAttribute("aria-label");

    toggle.addEventListener("click", () => {
        const visible = field.type === "password";
        field.type = visible ? "text" : "password";
        toggle.setAttribute("aria-label", visible ? showLabel.replace("Show", "Hide") : showLabel);
        toggle.setAttribute("aria-pressed", String(visible));
        icon.setAttribute("href", visible ? "assets/icons.svg#eye-off" : "assets/icons.svg#eye");
    });

    toggle.disabled = false;
}

for (const field of form.querySelectorAll("input")) {
    field.addEventListener("input", () => {
        setError(field, "");
        status.textContent = "";
        if (field === password && confirmation?.hasAttribute("aria-invalid")) {
            setError(confirmation, confirmationError());
        }
    });
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "";
    email.value = email.value.trim();

    const errors = [];
    if (fullName) {
        fullName.value = fullName.value.trim();
        errors.push([fullName, fullName.value ? "" : "Enter your full name."]);
    }
    errors.push([email, emailError()], [password, passwordError()]);
    if (confirmation) errors.push([confirmation, confirmationError()]);

    for (const [field, message] of errors) setError(field, message);
    const invalid = errors.find(([, message]) => message);
    if (invalid) {
        invalid[0].focus();
        return;
    }

    status.textContent = form.dataset.auth === "signup"
        ? "The form is ready. Account creation will become available when the backend is connected."
        : "The fields look good. Sign-in will be available once the account backend is connected.";
});

submit.disabled = false;
