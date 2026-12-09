const detailsForm = document.querySelector("#details-form");
const passwordForm = document.querySelector("#password-form");
const fullName = document.querySelector("#profile-name");
const email = document.querySelector("#profile-email");
const newPassword = document.querySelector("#new-password");
const confirmation = document.querySelector("#confirm-new-password");

detailsForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = fullName.value.trim();
    if (!name) {
        fullName.setCustomValidity("Enter your full name.");
        fullName.reportValidity();
        return;
    }

    const initials = name.split(/\s+/u).slice(0, 2)
        .map(part => Array.from(part)[0].toUpperCase()).join("");
    document.querySelector("#profile-initials").textContent = initials;
    document.querySelector("#profile-display-name").textContent = name;
    document.querySelector("#profile-display-email").textContent = email.value;
    detailsForm.querySelector("[role=status]").textContent = "Details updated for this preview.";
});

fullName.addEventListener("input", () => fullName.setCustomValidity(""));

passwordForm.addEventListener("submit", event => {
    event.preventDefault();

    if (newPassword.value.length < Number(newPassword.minLength)) {
        newPassword.setCustomValidity("Use at least 8 characters.");
        newPassword.reportValidity();
        return;
    }

    if (newPassword.value !== confirmation.value) {
        confirmation.setCustomValidity("Your passwords do not match.");
        confirmation.reportValidity();
        return;
    }

    passwordForm.reset();
    passwordForm.querySelector("[role=status]").textContent =
        "Password format checked. Saving will be available when the account backend is connected.";
});

newPassword.addEventListener("input", () => {
    newPassword.setCustomValidity("");
    confirmation.setCustomValidity("");
});
confirmation.addEventListener("input", () => confirmation.setCustomValidity(""));

for (const form of [detailsForm, passwordForm]) {
    form.querySelector("[type=submit]").disabled = false;
    form.addEventListener("input", () => {
        form.querySelector("[role=status]").textContent = "";
    });
}
