const campusNavRoleKey = "campusTrace.navRole";

function readCampusNavRole() {
    try {
        return sessionStorage.getItem(campusNavRoleKey);
    } catch {
        return null;
    }
}

function renderCampusNavRole(role) {
    if (role === "student" || role === "admin") {
        document.documentElement.dataset.campusNavRole = role;
    } else {
        delete document.documentElement.dataset.campusNavRole;
    }
}

function setCampusNavRole(role) {
    renderCampusNavRole(role);
    try {
        const visibleRole = document.documentElement.dataset.campusNavRole;
        if (visibleRole) {
            sessionStorage.setItem(campusNavRoleKey, visibleRole);
        } else {
            sessionStorage.removeItem(campusNavRoleKey);
        }
    } catch {
        // The session endpoint still controls access if browser storage is unavailable.
    }
}

renderCampusNavRole(readCampusNavRole());
