const editor = document.querySelector("#report-editor");
const fields = editor.elements;
const proof = document.querySelector("#proof-fields");
const formMessage = document.querySelector("#editor-status");
const pageMessage = document.querySelector("#workspace-status");
const list = document.querySelector("#posted-reports");
const submit = editor.querySelector("[type=submit]");
const cancel = document.querySelector("#cancel-edit");
const removePhoto = document.querySelector("#remove-photo");
const heading = document.querySelector("#edit-heading");

function setProofVisibility() {
    const required = fields.type.value === "Found";
    proof.disabled = !required;
    proof.hidden = !required;
}

function resetEditor() {
    editor.reset();
    fields.id.value = "";
    removePhoto.hidden = true;
    cancel.hidden = true;
    heading.textContent = "Report an item";
    submit.textContent = "Post report";
    setProofVisibility();
}

function startEdit(report) {
    resetEditor();
    fields.id.value = report.id;
    fields.type.value = report.type;
    fields.categoryId.value = report.category_id;
    fields.name.value = report.name;
    fields.place.value = report.place;
    fields.date.value = report.date;
    fields.description.value = report.description;
    fields.proofQuestion.value = report.proof_question || "";
    fields.expectedAnswer.value = report.expected_answer || "";
    removePhoto.hidden = !Number(report.has_photo);
    cancel.hidden = false;
    heading.textContent = "Edit report";
    submit.textContent = "Save report";
    setProofVisibility();
    fields.name.focus();
}

function action(label, handler) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "workspace-secondary";
    button.textContent = label;
    button.addEventListener("click", () => handler(button));
    return button;
}

function renderReports(reports) {
    list.replaceChildren();
    if (!reports.length) {
        const empty = document.createElement("div");
        empty.className = "workspace-empty";
        const title = document.createElement("h3");
        title.textContent = "Nothing posted yet";
        const help = document.createElement("p");
        help.textContent = "Use Report an item to publish your first lost or found report.";
        empty.append(title, help);
        list.append(empty);
        return;
    }

    for (const report of reports) {
        const card = document.createElement("article");
        card.className = "workspace-row";
        const title = document.createElement("h3");
        title.textContent = report.name;
        const meta = document.createElement("p");
        meta.className = "workspace-help";
        meta.textContent = [report.type, report.status, report.place].join(" · ");
        card.append(title, meta);
        if (report.type === "Lost" && report.status === "open") {
            const matches = document.createElement("a");
            matches.className = "workspace-match";
            matches.textContent = "Browse similar found items";
            matches.href = "reports.html?" + new URLSearchParams({type: "Found", category: report.category}) + "#directory-heading";
            card.append(matches);
        }

        if (report.status === "open" && !Number(report.claim_count)) {
            const actions = document.createElement("div");
            actions.className = "workspace-actions";
            actions.append(action("Edit", () => startEdit(report)));
            if (report.type === "Lost") {
                actions.append(action("Mark resolved", button => changeReport("close-report", report.id, button)));
            }
            actions.append(action("Delete", button => {
                if (window.confirm("Delete this report?")) changeReport("delete-report", report.id, button);
            }));
            card.append(actions);
        }
        list.append(card);
    }
}

async function refreshReports() {
    const {reports} = await campusRequest("my-reports");
    renderReports(reports);
}

async function changeReport(route, id, button) {
    button.disabled = true;
    pageMessage.textContent = "Updating your report…";
    try {
        await campusRequest(route, {data: {id}});
        if (Number(fields.id.value) === Number(id)) resetEditor();
        await refreshReports();
        pageMessage.textContent = "Report updated.";
    } catch (error) {
        pageMessage.textContent = error.message;
        button.disabled = false;
    }
}

fields.type.addEventListener("change", setProofVisibility);
cancel.addEventListener("click", resetEditor);
editor.addEventListener("submit", async event => {
    event.preventDefault();
    const photo = fields.photo.files[0];
    if (photo && photo.size > 2 * 1024 * 1024) {
        formMessage.textContent = "Choose an image no larger than 2 MB.";
        return;
    }

    submit.disabled = true;
    editor.setAttribute("aria-busy", "true");
    formMessage.textContent = "Saving your report…";
    try {
        await campusRequest("save-report", {data: new FormData(editor)});
        resetEditor();
        await refreshReports();
        formMessage.textContent = "Report saved.";
    } catch (error) {
        formMessage.textContent = error.message;
    } finally {
        submit.disabled = false;
        editor.removeAttribute("aria-busy");
    }
});

async function loadManagement() {
    try {
        const session = await campusSession();
        if (!requireCampusSession(session)) return;
        const {categories} = await campusRequest("categories");
        for (const category of categories) fields.categoryId.add(new Option(category.name, category.id));
        const typeHint = new URLSearchParams(location.search).get("type");
        if (["Lost", "Found"].includes(typeHint)) fields.type.value = typeHint;
        setProofVisibility();
        await refreshReports();
        submit.disabled = false;
    } catch (error) {
        pageMessage.textContent = error.message;
        list.replaceChildren();
    }
}
loadManagement();
