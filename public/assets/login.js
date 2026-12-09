const form = document.querySelector(".login-form");
const email = document.querySelector("#email");
const password = document.querySelector("#password");
const toggle = document.querySelector(".password-toggle");
const toggleIcon = toggle.querySelector("use");
const submit = form.querySelector(".login-button");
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

toggle.addEventListener("click", () => {
    const visible = password.type === "password";
    password.type = visible ? "text" : "password";
    toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    toggle.setAttribute("aria-pressed", String(visible));
    toggleIcon.setAttribute("href", visible ? "assets/icons.svg#eye-off" : "assets/icons.svg#eye");
});

for (const input of [email, password]) {
    input.addEventListener("input", () => {
        setError(input, "");
        status.textContent = "";
    });
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "";
    email.value = email.value.trim();

    const emailError = email.validity.valueMissing
        ? "Enter your email address."
        : email.validity.typeMismatch ? "Enter a valid email address." : "";
    const passwordError = password.value === "" ? "Enter your password." : "";

    setError(email, emailError);
    setError(password, passwordError);

    if (emailError || passwordError) {
        (emailError ? email : password).focus();
        return;
    }

    status.textContent = "The fields look good. Sign-in will be available once the account backend is connected.";
});

for (const action of document.querySelectorAll("[data-preview]")) {
    action.addEventListener("click", () => {
        status.textContent = action.dataset.preview;
    });
}

toggle.disabled = false;
submit.disabled = false;
