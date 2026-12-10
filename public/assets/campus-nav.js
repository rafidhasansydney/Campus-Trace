const campusNav = document.querySelector(".campus-nav");
const navLogout = campusNav.querySelector(".campus-logout");
const navMessage = campusNav.querySelector(".campus-nav-status");

navLogout.addEventListener("click", async () => {
    navLogout.disabled = true;
    navMessage.textContent = "";
    try {
        await campusRequest("logout", {data: {}});
        setCampusNavRole(null);
        location.replace("reports.html");
    } catch (error) {
        navMessage.textContent = error.message;
        navLogout.disabled = false;
    }
});

function syncCampusNav(request) {
    request.then(({user}) => setCampusNavRole(user?.role)).catch(() => {
        // The page handles session errors and its read-only preview.
    });
}

syncCampusNav(campusSession());
window.addEventListener("pageshow", event => {
    if (event.persisted) {
        renderCampusNavRole(readCampusNavRole());
        syncCampusNav(campusRequest("session"));
    }
});
