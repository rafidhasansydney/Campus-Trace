const reports = [
    { type: "Found", name: "Yellow water bottle", photo: 1, category: "Personal Items", place: "Library entrance", date: "2026-12-09", description: "A reusable yellow bottle was found on the bench near the library entrance." },
    { type: "Lost", name: "Black headphones", photo: 2, category: "Electronics & Accessories", place: "Computer lab", date: "2026-12-09", description: "My black over-ear headphones may have been left near a lab workstation." },
    { type: "Found", name: "Blue notebook", photo: 6, category: "Books & Stationery", place: "Seminar room", date: "2026-12-08", description: "A blue notebook was left on a desk after the afternoon session." },
    { type: "Lost", name: "Student ID holder", photo: 9, category: "ID Cards & Documents", place: "Cafeteria", date: "2026-12-08", description: "I last had my card holder while picking up lunch near the counter." },
    { type: "Found", name: "Green backpack", photo: 3, category: "Bags", place: "Student lounge", date: "2026-12-07", description: "A green backpack was found next to a chair in the student lounge." },
    { type: "Lost", name: "Small key ring", photo: 7, category: "Keys", place: "Main walkway", date: "2026-12-07", description: "I lost a key ring while walking from the main gate to the academic building." },
    { type: "Found", name: "USB charging cable", photo: 4, category: "Electronics & Accessories", place: "Library study area", date: "2026-12-06", description: "A charging cable was found beside a shared power socket." },
    { type: "Lost", name: "Canvas tote bag", photo: 10, category: "Bags", place: "Bus stop", date: "2026-12-06", description: "I may have left a plain canvas tote on the bench by the campus bus stop." },
    { type: "Lost", name: "Silver water bottle", photo: 11, category: "Personal Items", place: "Basketball court", date: "2026-12-05", description: "My silver bottle was last seen near the side of the basketball court." },
    { type: "Found", name: "Black Android phone", photo: 5, category: "Mobile Phones", place: "Outside Room 204", date: "2026-12-04", description: "A phone with a dark case was found outside a classroom." },
    { type: "Found", name: "Brown wallet", photo: 8, category: "Cash & Wallets", place: "Cafeteria", date: "2026-12-03", description: "A brown wallet was found beneath a cafeteria table." },
    { type: "Lost", name: "Clear umbrella", photo: 12, category: "Other", place: "Covered walkway", date: "2026-12-03", description: "I may have left a clear umbrella by the walkway." },
];

const categoryIcons = {
    "Mobile Phones": "phone",
    "Electronics & Accessories": "headphones",
    "ID Cards & Documents": "card",
    "Cash & Wallets": "wallet",
    "Bags": "bag",
    "Books & Stationery": "book",
    "Keys": "key",
    "Personal Items": "bottle",
    "Other": "other",
};

const reportsPerPage = 10;
const category = document.querySelector("#report-category");
const typeButtons = [...document.querySelectorAll("[data-type]")];
const grid = document.querySelector("#report-grid");
const template = document.querySelector("#report-card");
const count = document.querySelector("#report-count");
const pagination = document.querySelector("#report-pagination");
const previous = document.querySelector("#previous-page");
const next = document.querySelector("#next-page");
const pageLabel = document.querySelector("#page-label");
const dialog = document.querySelector("#report-dialog");
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const query = new URLSearchParams(location.search);
const typeHint = query.get("type");
const categoryHint = query.get("category") || "";
const itemHint = query.get("item") || "";
const directoryHeading = document.querySelector("#directory-heading");
const empty = document.querySelector("#report-empty");
const emptyAction = document.querySelector("#report-empty-action");
let type = ["all", "Lost", "Found"].includes(typeHint) ? typeHint : "Found";
let page = 1;
let returnFocus;
let live = false;
let preview = false;
let activeUser = null;
const claimHeading = document.querySelector("#claim-heading");
const claimGuidance = document.querySelector("#claim-guidance");
const claimPath = document.querySelector("#claim-path");
const claimLogin = document.querySelector("#claim-login");
const claimTrack = document.querySelector("#claim-track");
let request;
let claimItemId;
let detailRequest;
const claimForm = document.querySelector("#claim-form");
const claimMessage = document.querySelector("#claim-message");

function formatDate(date) {
    return dateFormat.format(new Date(date));
}

function setStatus(element, status) {
    element.textContent = status;
    element.dataset.status = status;
}

const demoReportPrefix = "Demo report. ";

function showReportMedia(container, report) {
    const icon = container.querySelector(".report-icon");
    const image = container.querySelector(".report-upload");
    const thumbnail = container.querySelector(".report-thumbnail");
    image.hidden = !Number(report.has_photo);
    thumbnail.hidden = !report.photo || !image.hidden;
    icon.hidden = !image.hidden || !thumbnail.hidden;

    if (!image.hidden) {
        image.src = "api/index.php?action=photo&id=" + encodeURIComponent(report.id);
    } else {
        image.removeAttribute("src");
    }

    if (!thumbnail.hidden) {
        thumbnail.dataset.photo = report.photo;
        thumbnail.dataset.set = report.photo > 4 ? "extra" : "original";
        if (report.photo > 4) {
            const index = report.photo - 5;
            thumbnail.style.setProperty("--photo-x", (index % 4) * 100 / 3 + "%");
            thumbnail.style.setProperty("--photo-y", Math.floor(index / 4) * 100 + "%");
        }
    }
    if (!icon.hidden) {
        icon.querySelector("use").setAttribute("href", "assets/report-icons.svg#" + (categoryIcons[report.category] || "other"));
    }
}

function setClaimPanel(title, description, showSteps = false) {
    claimHeading.textContent = title;
    claimGuidance.textContent = description;
    claimPath.hidden = !showSteps;
}

async function showDetails(report, button, preloaded = false) {
    if (dialog.open) return;
    const badge = dialog.querySelector("#detail-status");
    setStatus(badge, report.type);
    if (report.status && report.status !== "open") badge.textContent += " · " + report.status;
    showReportMedia(dialog.querySelector(".report-detail-media"), report);
    dialog.querySelector("#detail-title").textContent = report.name;
    dialog.querySelector("#detail-category").textContent = report.category;
    dialog.querySelector("#detail-place").textContent = report.place;
    dialog.querySelector("#detail-date").textContent = formatDate(report.date);
    dialog.querySelector("#detail-description").textContent = report.description.startsWith(demoReportPrefix)
        ? report.description.slice(demoReportPrefix.length) : report.description;
    returnFocus = button;
    claimItemId = null;
    claimForm.reset();
    claimForm.hidden = true;
    claimLogin.hidden = true;
    claimTrack.hidden = true;
    claimMessage.textContent = "";
    setClaimPanel("Item status", "Review the report details to check whether this matches your item.");
    dialog.showModal();
    if (!live) {
        setClaimPanel("Sample report", "This preview shows how an item is listed.");
        return;
    }
    if (report.status === "returned" || report.status === "closed") {
        setClaimPanel("Report closed", report.status === "returned" ? "This item has been returned." : "The owner has closed this report.");
        return;
    }
    if (report.status === "reserved") {
        setClaimPanel("Awaiting pickup", "An ownership claim has been approved and pickup is being arranged.");
        return;
    }
    if (report.type !== "Found") {
        setClaimPanel("Reported lost", "If you found a matching item, post a found report with the place and date.");
        return;
    }

    if (!activeUser) {
        setClaimPanel("Think this is yours?", "Log in to answer a question about the item. A reviewer checks your answer before arranging pickup.", true);
        claimLogin.hidden = false;
        claimLogin.href = campusAuthLink("reports.html?item=" + encodeURIComponent(report.id));
        return;
    }

    detailRequest?.abort();
    const controller = new AbortController();
    detailRequest = controller;
    setClaimPanel("Ownership claim", "Checking claim availability…");
    try {
        const detail = preloaded ? report : (await campusRequest("report", {
            params: {id: report.id}, signal: controller.signal
        })).report;
        if (!dialog.open || controller.signal.aborted) return;
        if (detail.claim_pending) {
            setClaimPanel("Claim in review", "Your answer has been submitted. Check My claims for the outcome and any pickup instructions.", true);
            claimTrack.hidden = false;
            return;
        }
        if (!detail.can_claim) {
            setClaimPanel("Claim unavailable", "You cannot claim an item you reported or one that is no longer open.");
            return;
        }

        claimItemId = report.id;
        setClaimPanel("Confirm it’s yours", "Your answer goes to the reviewer. Add a specific detail to help them verify ownership.");
        dialog.querySelector("#proof-question").textContent = detail.proof_question;
        claimForm.hidden = false;
    } catch (error) {
        if (!controller.signal.aborted) claimMessage.textContent = error.message;
    }
}

function createCard(report) {
    const card = template.content.cloneNode(true);
    showReportMedia(card.querySelector(".report-card-media"), report);
    card.querySelector(".report-category").textContent = report.category;
    const badge = card.querySelector(".report-status");
    setStatus(badge, report.type);
    if (report.status && report.status !== "open") {
        badge.textContent += " · " + report.status;
    }
    card.querySelector("h3").textContent = report.name;
    card.querySelector(".report-place").textContent = report.place;
    const date = card.querySelector("time");
    date.dateTime = report.date;
    date.textContent = formatDate(report.date);
    const button = card.querySelector("button");
    const label = report.type === "Found" && report.status === "open" ? "View & claim" : "View details";
    button.textContent = label + " ↗";
    button.classList.toggle("report-claim-button", label === "View & claim");
    button.setAttribute("aria-label", label + ": " + report.name);
    button.addEventListener("click", () => showDetails(report, button));
    return card;
}

function renderReports() {
    const matching = reports.filter(report =>
        (type === "all" || report.type === type) &&
        (!category.value || report.category === category.value)
    );
    const pageCount = Math.max(1, Math.ceil(matching.length / reportsPerPage));
    const start = (page - 1) * reportsPerPage;
    const visible = matching.slice(start, start + reportsPerPage);

    showPage(visible, matching.length, pageCount);
}

function selectType(value) {
    type = value;
    directoryHeading.textContent = {Found: "Found items", Lost: "Lost reports", all: "All reports"}[type];
    for (const tab of typeButtons) tab.setAttribute("aria-pressed", String(tab.dataset.type === type));
}

function showPage(visible, total, pageCount) {
    const start = (page - 1) * reportsPerPage;
    grid.replaceChildren(...visible.map(createCard));
    count.textContent = visible.length
        ? "Showing " + (start + 1) + "-" + (start + visible.length) + " of " + total + " reports"
        : "";
    empty.hidden = visible.length > 0;
    const filtered = category.value !== "";
    document.querySelector("#report-empty-copy").textContent = filtered
        ? "There are no " + (type === "all" ? "matching items" : type.toLowerCase() + " items") + " in this category."
        : type === "Found"
            ? "If your item has not been listed, you can leave a lost report."
            : "There are no reports of this type yet.";
    emptyAction.textContent = filtered ? "Clear category" : "Post a lost report";
    emptyAction.href = filtered ? "#directory-heading" : document.querySelector("#post-lost").href;
    pagination.hidden = pageCount === 1;
    pageLabel.textContent = "Page " + page + " of " + pageCount;
    previous.disabled = page === 1;
    next.disabled = page === pageCount;
}

async function loadReports() {
    if (!live) {
        if (preview) renderReports();
        return;
    }

    request?.abort();
    const controller = new AbortController();
    request = controller;
    grid.setAttribute("aria-busy", "true");
    empty.hidden = true;
    previous.disabled = true;
    next.disabled = true;
    count.textContent = "Loading reports…";
    try {
        const data = await campusRequest("reports", {
            params: {type, category: category.value, page}, signal: controller.signal
        });
        if (controller.signal.aborted) return;
        page = data.page;
        showPage(data.reports, data.total, data.pages);
    } catch (error) {
        if (!controller.signal.aborted) {
            grid.replaceChildren();
            pagination.hidden = true;
            count.textContent = error.message;
        }
    } finally {
        if (request === controller) grid.removeAttribute("aria-busy");
    }
}

function resetPage() {
    page = 1;
    loadReports();
}

function changePage(offset) {
    page += offset;
    loadReports();
    directoryHeading.focus();
}

for (const name of Object.keys(categoryIcons)) {
    category.add(new Option(name, name));
}

for (const button of typeButtons) {
    button.addEventListener("click", () => {
        selectType(button.dataset.type);
        resetPage();
    });
}

category.addEventListener("change", resetPage);
document.querySelector("#browse-found").addEventListener("click", () => {
    if (type !== "Found" || category.value) {
        selectType("Found");
        category.value = "";
        resetPage();
    }
});
emptyAction.addEventListener("click", event => {
    if (!category.value) return;
    event.preventDefault();
    category.value = "";
    resetPage();
    category.focus();
});
previous.addEventListener("click", () => changePage(-1));
next.addEventListener("click", () => changePage(1));
dialog.addEventListener("close", () => {
    detailRequest?.abort();
    returnFocus?.focus();
});

claimForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = claimForm.querySelector("button");
    button.disabled = true;
    claimForm.setAttribute("aria-busy", "true");
    claimMessage.textContent = "Submitting your claim…";
    const itemId = claimItemId;
    try {
        await campusRequest("claim", {data: {itemId, answer: document.querySelector("#claim-answer").value}});
        if (!dialog.open || claimItemId !== itemId) return;
        claimForm.reset();
        claimForm.hidden = true;
        setClaimPanel("Claim submitted", "Check My claims for a decision and pickup instructions.", true);
        claimMessage.textContent = "Claim submitted for review.";
        claimTrack.hidden = false;
    } catch (error) {
        if (dialog.open && claimItemId === itemId) claimMessage.textContent = error.message;
    } finally {
        button.disabled = false;
        claimForm.removeAttribute("aria-busy");
    }
});

async function connectReports() {
    count.textContent = "Loading reports…";
    try {
        const [session, data] = await Promise.all([campusSession(), campusRequest("categories")]);
        activeUser = session.user;
        live = true;
        document.querySelector("#reports-preview-note").hidden = true;
        for (const [selector, reportType] of [["#post-found", "Found"], ["#post-lost", "Lost"]]) {
            const target = "manage.html?type=" + reportType;
            document.querySelector(selector).href = activeUser ? target : campusAuthLink(target);
        }
        category.replaceChildren(new Option("All categories", ""));
        for (const entry of data.categories) category.add(new Option(entry.name, entry.name));
        if (categoryHint && [...category.options].some(option => option.value === categoryHint)) {
            category.value = categoryHint;
        }
        await loadReports();
        if (/^[1-9][0-9]{0,15}$/.test(itemHint) && !dialog.open) {
            try {
                const {report} = await campusRequest("report", {params: {id: itemHint}});
                await showDetails(report, null, true);
            } catch (error) {
                count.textContent = error.message;
            }
        }
    } catch (error) {
        if (error.status === 404) {
            preview = true;
            document.querySelector("#reports-preview-note").hidden = false;
            renderReports();
        } else {
            count.textContent = error.message;
        }
    }
}
selectType(type);
if (Object.hasOwn(categoryIcons, categoryHint)) category.value = categoryHint;
connectReports();
