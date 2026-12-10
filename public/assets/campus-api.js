class CampusApiError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

async function campusRequest(action, {params = {}, data, signal} = {}) {
    const query = new URLSearchParams({action, ...params});
    const options = {signal, headers: {Accept: "application/json"}};
    if (data !== undefined) {
        options.method = "POST";
        options.headers["X-Campus-Trace"] = "1";
        if (data instanceof FormData) {
            options.body = data;
        } else {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(data);
        }
    }
    const response = await fetch("api/index.php?" + query, options);
    if ([404, 501].includes(response.status) && !response.headers.get("Content-Type")?.includes("application/json")) {
        throw new CampusApiError("The frontend preview is running. Start PHP and MySQL to save changes.", 404);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !response.headers.get("Content-Type")?.includes("application/json")) {
        throw new CampusApiError(payload.error || "The server could not complete the request.", response.status);
    }
    return payload;
}

let campusSessionRequest;
const campusSession = () => campusSessionRequest ??= campusRequest("session");

function campusAuthLink(next = "", signup = false) {
    const path = signup ? "signup.html" : "login.html";
    return next ? path + "?" + new URLSearchParams({next}) : path;
}

function campusNextPath() {
    const next = new URLSearchParams(location.search).get("next") || "";
    return /^(?:reports[.]html[?]item=[1-9][0-9]{0,15}|manage[.]html(?:[?]type=(?:Lost|Found))?|profile[.]html|claims[.]html)$/.test(next)
        ? next : "";
}

function requireCampusSession(session) {
    if (!session.user) {
        const file = location.pathname.split("/").pop();
        const type = new URLSearchParams(location.search).get("type");
        const next = file === "manage.html" && ["Lost", "Found"].includes(type)
            ? file + "?type=" + type : file;
        location.replace(campusAuthLink(next));
        return false;
    }
    return true;
}
