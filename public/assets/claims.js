const pageMessage = document.querySelector("#workspace-status");
const review = document.querySelector("#review");
const queue = document.querySelector("#claim-queue");
const reviewStatus = document.querySelector("#review-status");
const reviewEmpty = document.querySelector("#review-empty");
const myClaims = document.querySelector("#my-claims");
const inbox = document.querySelector("#claim-inbox");
let admin = false;
const claimLabel = {pending: "In review", approved: "Ready for pickup", rejected: "Not approved", returned: "Returned", withdrawn: "Withdrawn"};

function row(list, title, description) {
    const article = document.createElement("article");
    article.className = "workspace-row";
    const heading = document.createElement("h3");
    heading.textContent = title;
    article.append(heading);
    if (description) addText(article, description);
    list.append(article);
    return article;
}

function addText(parent, text) {
    const detail = document.createElement("p");
    detail.textContent = text;
    parent.append(detail);
}

function showState(article, label, state) {
    const tag = document.createElement("span");
    tag.className = "workspace-tag";
    tag.dataset.state = state;
    tag.textContent = label;
    article.prepend(tag);
}

function showEmpty(list, title, help, link = false) {
    const box = row(list, title, help);
    box.className = "workspace-empty";
    if (link) {
        const browse = document.createElement("a");
        browse.className = "workspace-match";
        browse.href = "reports.html";
        browse.textContent = "Browse found items";
        box.append(browse);
    }
}

function button(parent, label, action, data, primary = false) {
    const control = document.createElement("button");
    control.type = "button";
    control.className = primary ? "workspace-secondary workspace-primary" : "workspace-secondary";
    control.textContent = label;
    control.addEventListener("click", () => performAction(control, action, data));
    parent.append(control);
}

async function performAction(control, action, data) {
    control.disabled = true;
    pageMessage.textContent = "Saving…";
    try {
        await campusRequest(action, {data: typeof data === "function" ? data() : data});
        await refreshClaims();
        pageMessage.textContent = "Update saved.";
    } catch (error) {
        pageMessage.textContent = error.message;
        control.disabled = false;
    }
}

function displayAdminClaims(claims) {
    queue.replaceChildren();
    const pending = claims.filter(claim => claim.status === "pending").length;
    const reserved = claims.filter(claim => claim.status === "approved" && claim.item_status === "reserved").length;
    document.querySelector("#review-pending").textContent = pending;
    document.querySelector("#review-pickup").textContent = reserved;
    document.querySelector("#review-returned").textContent = claims.filter(claim => claim.status === "approved" && claim.item_status === "returned").length;
    if (!claims.length) showEmpty(queue, "No claims to review", "New ownership claims appear here.");

    for (const claim of claims) {
        const article = row(queue, claim.name, [claim.claimant, claim.place].join(" · "));
        const state = claim.item_status === "returned" && claim.status === "approved" ? "returned" : claim.status;
        article.dataset.reviewState = state;
        showState(article, claimLabel[state] || state, state);
        const evidence = document.createElement("dl");
        evidence.className = "review-evidence";
        for (const [label, text] of [
            ["Question", claim.proof_question],
            ["Finder’s reference answer", claim.expected_answer],
            ["Claimant’s answer", claim.answer]
        ]) {
            const entry = document.createElement("div");
            const term = document.createElement("dt");
            term.textContent = label;
            const detail = document.createElement("dd");
            detail.textContent = text;
            entry.append(term, detail);
            evidence.append(entry);
        }
        article.append(evidence);
        if (claim.status === "pending" && claim.item_status === "open") {
            const label = document.createElement("label");
            label.textContent = "Pickup instructions";
            label.htmlFor = "pickup-" + claim.id;
            const pickup = document.createElement("textarea");
            pickup.id = label.htmlFor;
            pickup.rows = 2;
            pickup.maxLength = 500;
            pickup.placeholder = "e.g. Library counter, 12–2 pm";
            article.append(label, pickup);
            const actions = document.createElement("div");
            actions.className = "workspace-actions";
            button(actions, "Approve claim", "review", () => ({id: claim.id, decision: "approved", pickup: pickup.value}), true);
            button(actions, "Reject claim", "review", {id: claim.id, decision: "rejected"});
            article.append(actions);
        }
        if (claim.status === "approved" && claim.item_status === "reserved") {
            button(article, "Mark returned", "return", {id: claim.id}, true);
        }
    }
    filterReviewQueue();
}

function filterReviewQueue() {
    const state = reviewStatus.value;
    const articles = queue.querySelectorAll("[data-review-state]");
    let matches = 0;
    for (const article of articles) {
        article.hidden = state !== "all" && article.dataset.reviewState !== state;
        if (!article.hidden) matches++;
    }
    reviewEmpty.hidden = state === "all" || articles.length === 0 || matches > 0;
}

reviewStatus.addEventListener("change", filterReviewQueue);

async function refreshClaims() {
    const [{claims}, {notifications}, staff] = await Promise.all([
        campusRequest("my-claims"), campusRequest("notifications"),
        admin ? campusRequest("admin-claims") : null
    ]);

    myClaims.replaceChildren();
    if (!claims.length) showEmpty(myClaims, "No claims yet", "If you spot your item in Found items, open it to submit a private claim.", true);
    for (const claim of claims) {
        const state = claim.status === "approved" && claim.item_status === "returned" ? "returned" : claim.status;
        const messages = {
            pending: "Your answer is awaiting review.",
            approved: "Your claim was approved. Follow the pickup instructions below.",
            rejected: "This ownership claim was not approved.",
            returned: "The return has been recorded."
        };
        const article = row(myClaims, claim.name, messages[state]);
        showState(article, claimLabel[state] || state, state);
        if (state === "approved" && claim.pickup_instructions) addText(article, "Pickup: " + claim.pickup_instructions);
    }

    inbox.replaceChildren();
    if (!notifications.length) showEmpty(inbox, "No updates yet", "Claim decisions and return confirmations will appear here.");
    for (const notice of notifications) {
        const article = row(inbox, notice.message);
        const state = notice.read_at ? "read" : "unread";
        showState(article, notice.read_at ? "Read" : "New", state);
        if (!notice.read_at) button(article, "Mark as read", "read-notification", {id: notice.id});
    }
    if (staff) displayAdminClaims(staff.claims);
}

async function loadClaims() {
    pageMessage.textContent = "Loading claims…";
    try {
        const session = await campusSession();
        if (!requireCampusSession(session)) return;
        admin = session.user.role === "admin";
        review.hidden = !admin;
        await refreshClaims();
        pageMessage.textContent = "";
    } catch (error) {
        pageMessage.textContent = error.message;
    }
}
loadClaims();
