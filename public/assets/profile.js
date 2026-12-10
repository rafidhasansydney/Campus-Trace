const detailsForm = document.querySelector("#details-form");
const passwordForm = document.querySelector("#password-form");
const fullName = document.querySelector("#profile-name");
const email = document.querySelector("#profile-email");
const currentPassword = document.querySelector("#current-password");
const newPassword = document.querySelector("#new-password");
const confirmation = document.querySelector("#confirm-new-password");
const previewNote = document.querySelector(".profile-preview-note");
let live = false;

function showIdentity(name, address) {
    const initials = name.split(/\s+/u).slice(0, 2)
        .map(part => Array.from(part)[0].toUpperCase()).join("");
    document.querySelector("#profile-initials").textContent = initials;
    document.querySelector("#profile-display-name").textContent = name;
    document.querySelector("#profile-display-email").textContent = address;
    fullName.value = name;
    email.value = address;
}

async function submitProfile(form, operation) {
    const button = form.querySelector("[type=submit]");
    const status = form.querySelector("[role=status]");
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    try {
        if (live) status.textContent = "Saving…";
        status.textContent = await operation();
    } catch (error) {
        status.textContent = error.message;
    } finally {
        form.removeAttribute("aria-busy");
        button.disabled = false;
    }
}

detailsForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = fullName.value.trim();
    if (!name) {
        fullName.setCustomValidity("Enter your full name.");
        fullName.reportValidity();
        return;
    }

    submitProfile(detailsForm, async () => {
        if (!live) {
            showIdentity(name, email.value);
            return "Details updated for this preview.";
        }
        const {user} = await campusRequest("profile", {data: {name, email: email.value}});
        showIdentity(user.name, user.email);
        return "Your account details were saved.";
    });
});

fullName.addEventListener("input", () => fullName.setCustomValidity(""));
passwordForm.addEventListener("submit", event => {
    event.preventDefault();

    if (newPassword.value.length < newPassword.minLength) {
        newPassword.setCustomValidity("Use at least 8 characters.");
        newPassword.reportValidity();
        return;
    }
    if (newPassword.value !== confirmation.value) {
        confirmation.setCustomValidity("Your passwords do not match.");
        confirmation.reportValidity();
        return;
    }

    submitProfile(passwordForm, async () => {
        if (live) {
            await campusRequest("password", {data: {
                currentPassword: currentPassword.value, password: newPassword.value
            }});
        }
        passwordForm.reset();
        return live ? "Your password was updated." : "Password format checked for this preview.";
    });
});

newPassword.addEventListener("input", () => {
    newPassword.setCustomValidity("");
    confirmation.setCustomValidity("");
});
confirmation.addEventListener("input", () => confirmation.setCustomValidity(""));

for (const form of [detailsForm, passwordForm]) {
    form.addEventListener("input", () => {
        form.querySelector("[role=status]").textContent = "";
    });
}

async function loadProfile() {
    try {
        const session = await campusSession();
        if (!requireCampusSession(session)) return;
        live = true;
        showIdentity(session.user.name, session.user.email);
        previewNote.hidden = true;
        const role = document.querySelector("#profile-role");
        role.textContent = session.user.role === "admin" ? "Administrator" : "Student";
        role.hidden = false;
    } catch (error) {
        if (error.status !== 404) {
            previewNote.textContent = error.message;
            return;
        }
    }
    for (const form of [detailsForm, passwordForm]) {
        form.querySelector("[type=submit]").disabled = false;
    }
}
loadProfile();
