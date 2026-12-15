const YEARS = ["2023–2024", "2024–2025", "2025–2026", "2026–2027"];
const SEMESTERS = YEARS.flatMap((academicYear, yearIndex) => ["Odd", "Even"].map((semester) => ({ academicYear, semester, label: `YEAR ${yearIndex + 1} · ${semester.toUpperCase()} SEMESTER` })));
const $ = (id) => document.getElementById(id);
const els = { connection: $("connectionStatus"), connectionRefresh: $("checkConnection"), message: $("message"), scan: $("scanAll"), cancel: $("cancelScan"), progress: $("progressBar"), progressTrack: $("progressTrack"), progressText: $("progressText"), count: $("courseCount"), credits: $("totalCredits"), totalCourses: $("totalCourses"), list: $("semesterList") };
let scanning = false;
let cancelRequested = false;
let currentTabId;
let saved = { semesters: {} };
let currentView = "semester";
const expandedSemesters = new Set();
const DEFAULT_REQUIREMENT_PROFILE = "regular|no-specialization";
const Y23_CSE_BASE_REQUIREMENTS = {
  AUC: 0, HAS: 20, BSC: 32, ESC: 30, PCC: 28, FCC: 3,
  PEC: 16, SDC: 6, PRI: 16, OEC: 9, VAC: 0
};
const Y23_CSE_LATERAL_REQUIREMENTS = {
  AUC: 0, HAS: 12, BSC: 24, ESC: 8, PCC: 23, FCC: 3,
  PEC: 16, SDC: 6, PRI: 16, OEC: 9, VAC: 0
};
const REQUIREMENT_PROFILES = [
  { id: "regular|no-specialization", label: "B.Tech CSE — No Specialization · Regular", entry: "regular", pathway: "no-specialization", total: 160 },
  { id: "regular|specialization", label: "B.Tech CSE — With Specialization · Regular", entry: "regular", pathway: "specialization", total: 165 },
  { id: "regular|honors", label: "B.Tech CSE — Honors · Regular", entry: "regular", pathway: "honors", total: 180 },
  { id: "regular|honors-specialization", label: "B.Tech CSE — Honors with Specialization · Regular", entry: "regular", pathway: "honors-specialization", total: 190 },
  { id: "lateral|no-specialization", label: "B.Tech CSE — No Specialization · Lateral Entry", entry: "lateral", pathway: "no-specialization", total: 117 },
  { id: "lateral|specialization", label: "B.Tech CSE — With Specialization · Lateral Entry", entry: "lateral", pathway: "specialization", total: 122 },
  { id: "lateral|honors", label: "B.Tech CSE — Honors · Lateral Entry", entry: "lateral", pathway: "honors", total: 137 },
  { id: "lateral|honors-specialization", label: "B.Tech CSE — Honors with Specialization · Lateral Entry", entry: "lateral", pathway: "honors-specialization", total: 147 }
];
const REQUIREMENT_ADDITIONS = {
  specialization: { PEC: 3, SDC: 2 },
  honors: { FCC: 8, PCC: 4, SDC: 4, PRI: 4 },
  "honors-specialization": { FCC: 8, PCC: 4, PEC: 4, SDC: 10, PRI: 4 }
};

function semesterKey(s) { return `${s.academicYear}|${s.semester}`; }
function getSemester(s) { return saved.semesters?.[semesterKey(s)] || { ...s, status: "not_scanned", courses: [] }; }
function catalogueRecords() {
  return SEMESTERS.flatMap((semester) => (getSemester(semester).courses || []).map((course) => ({
    course, academicYear: semester.academicYear, semester: semester.semester,
    classification: GradTrackClassifier.classify(course)
  })));
}
async function getTab() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.url?.startsWith("https://newerp.kluniversity.in/")) throw new Error("Open the KL University ERP in the active tab.");
  currentTabId = tab.id;
  return tab;
}
async function send(action, data = {}) {
  const tab = await getTab();
  try { return await chrome.tabs.sendMessage(tab.id, { action, ...data }); }
  catch { throw new Error("GradTrack cannot reach the ERP page. Reload the ERP tab after installing or reloading the extension."); }
}
function setConnection(ok, label = "ERP connected") {
  els.connection.textContent = ok ? label : "ERP unavailable";
  els.connection.className = `pill ${ok ? "connected" : "disconnected"}`;
}
function setScanBusy(busy) { els.progressTrack.classList.toggle("busy", busy); }
function safeText(tag, className, value) { const node = document.createElement(tag); node.className = className; node.textContent = value; return node; }
function render() {
  els.list.replaceChildren();
  if (currentView === "semester") els.list.append(safeText("p", "reference-notice", "Semester View shows course details and credits extracted directly from the ERP Course Handouts section."));
  let courseTotal = 0, creditsTotal = 0, allCreditsKnown = true;
  const records = catalogueRecords();
  courseTotal = records.length;
  for (const { course } of records) { if (course.credits !== null && course.credits !== undefined && Number.isFinite(Number(course.credits))) creditsTotal += Number(course.credits); else allCreditsKnown = false; }
  if (currentView === "semester") renderSemesterView(); else renderCategoryView(records);
  els.totalCourses.textContent = String(courseTotal); els.count.textContent = `${courseTotal} courses`;
  els.credits.textContent = allCreditsKnown ? String(creditsTotal) : (courseTotal ? `${creditsTotal}*` : "—");
}
function renderSemesterView() {
  for (const s of SEMESTERS) {
    const data = getSemester(s); const courses = data.courses || [];
    const details = document.createElement("section"); details.className = "semester";
    const summary = document.createElement("button"); summary.type = "button"; summary.className = "semester-toggle"; summary.setAttribute("aria-expanded", String(expandedSemesters.has(semesterKey(s))));
    const sectionId = `semester-content-${indexOfSemester(s)}`; summary.setAttribute("aria-controls", sectionId);
    summary.append(safeText("span", "sem-name", s.label), safeText("span", "sem-year", s.academicYear), safeText("span", `sem-status${data.status === "error" ? " error" : ""}`, statusText(data.status)), safeText("span", "sem-total", `Σ ${sumCredits(courses)}`), safeText("span", "expand-arrow", "⌄"));
    const body = document.createElement("div"); body.className = "semester-body"; body.id = sectionId; body.hidden = !expandedSemesters.has(semesterKey(s));
    if (!courses.length) body.append(safeText("div", `empty${data.status === "error" ? " error" : ""}`, data.error || (data.status === "not_scanned" ? "Not scanned yet" : "No courses found")));
    else if (data.status === "error" && data.error) body.append(safeText("div", "empty error", data.error));
    for (const c of courses) {
      const row = document.createElement("div"); row.className = "course-row";
      const hasCredits = c.credits !== null && c.credits !== undefined && Number.isFinite(Number(c.credits));
      row.append(safeText("span", "course-name", c.courseName || "Unnamed course"), safeText("span", "course-code", c.courseCode || "—"), safeText("span", `course-credit${c.extractionStatus === "extraction_failed" ? " error" : ""}`, hasCredits ? String(c.credits) : "—"));
      body.append(row);
    }
    const extractAgain = document.createElement("button"); extractAgain.className = "extract-again"; extractAgain.type = "button"; extractAgain.dataset.semesterKey = semesterKey(s); extractAgain.textContent = "Extract again"; body.append(extractAgain);
    details.append(summary, body); els.list.append(details);
  }
}
function courseCard(record) {
  const { course, academicYear, semester, classification: cls } = record;
  const card = document.createElement("article"); card.className = `classified-course ${cls.status === "REVIEW" ? "needs-review" : ""}`;
  const top = document.createElement("div"); top.className = "classified-course-main";
  const info = document.createElement("div"); info.className = "classified-course-info";
  info.append(safeText("div", "classified-course-name", course.courseName || "Unnamed course"), safeText("div", "classified-course-code", course.courseCode || "—"), safeText("div", "classified-course-term", `${academicYear} · ${semester}${cls.subcategory ? ` · ${cls.subcategory}` : ""}`));
  const right = document.createElement("div"); right.className = "classified-course-right";
  right.append(safeText("strong", "classified-credit", course.credits === null || course.credits === undefined ? "—" : String(course.credits)));
  right.append(safeText("span", `classification-badge ${cls.status.toLowerCase()}`, cls.status));
  if (cls.hasCreditDiscrepancy) right.append(safeText("span", "discrepancy-mark", "⚠"));
  top.append(info, right); card.append(top);
  return card;
}
function renderCategoryView(records) {
  const byCategory = new Map(GradTrackCategories.map((category) => [category.id, []]));
  const unclassified = [];
  for (const record of records) {
    if (record.classification.category && byCategory.has(record.classification.category)) byCategory.get(record.classification.category).push(record);
    else unclassified.push(record);
  }
  els.list.append(safeText("p", "reference-notice", "Category assignments are based on the data available to us. Confirm them with your department before treating them as 100% certain."));
  const selectedId = REQUIREMENT_PROFILES.some((profile) => profile.id === saved.requirementProfile) ? saved.requirementProfile : DEFAULT_REQUIREMENT_PROFILE;
  const selectedProfile = REQUIREMENT_PROFILES.find((profile) => profile.id === selectedId);
  const selectWrap = document.createElement("label"); selectWrap.className = "pathway-select";
  selectWrap.append(safeText("span", "pathway-label", "Y23 B.Tech CSE graduation pathway"));
  const select = document.createElement("select"); select.id = "requirementProfile"; select.setAttribute("aria-label", "Select B.Tech CSE graduation pathway");
  for (const profile of REQUIREMENT_PROFILES) {
    const option = document.createElement("option"); option.value = profile.id; option.textContent = profile.label; option.selected = profile.id === selectedId; select.append(option);
  }
  select.addEventListener("change", async () => { saved.requirementProfile = select.value; await persist(); render(); });
  selectWrap.append(select); els.list.append(selectWrap);
  const targets = { ...(selectedProfile.entry === "lateral" ? Y23_CSE_LATERAL_REQUIREMENTS : Y23_CSE_BASE_REQUIREMENTS) };
  for (const [categoryId, credits] of Object.entries(REQUIREMENT_ADDITIONS[selectedProfile.pathway] || {})) targets[categoryId] = (targets[categoryId] || 0) + credits;
  const knownCredits = records.reduce((sum, record) => sum + (record.course.credits !== null && record.course.credits !== undefined && Number.isFinite(Number(record.course.credits)) ? Number(record.course.credits) : 0), 0);
  const missingCreditCourses = records.filter(({ course }) => course.credits === null || course.credits === undefined || !Number.isFinite(Number(course.credits))).length;
  const comparison = document.createElement("section"); comparison.className = "pathway-comparison";
  comparison.append(safeText("span", "pathway-label", "CATALOGUED ERP CREDITS / PATHWAY REQUIREMENT"));
  comparison.append(safeText("strong", "pathway-total", `${knownCredits} / ${selectedProfile.total} credits`));
  const remaining = Math.max(0, selectedProfile.total - knownCredits);
  let comparisonText = knownCredits >= selectedProfile.total ? `${knownCredits - selectedProfile.total} credits above the selected requirement` : `${remaining} credits below the selected requirement`;
  if (missingCreditCourses) comparisonText += ` · ${missingCreditCourses} course${missingCreditCourses === 1 ? "" : "s"} without extracted credits`;
  comparison.append(safeText("span", "pathway-delta", comparisonText));
  els.list.append(comparison);
  for (const category of GradTrackCategories) {
    const courses = byCategory.get(category.id); const reviewCount = courses.filter((r) => r.classification.status === "REVIEW").length;
    const total = sumCredits(courses.map((r) => r.course));
    const section = document.createElement("section"); section.className = "semester category-section";
    const button = document.createElement("button"); button.type = "button"; button.className = "semester-toggle category-toggle"; button.setAttribute("aria-expanded", "false");
    const id = `category-content-${category.id}`; button.setAttribute("aria-controls", id);
    const left = document.createElement("span"); left.className = "category-heading"; left.append(safeText("strong", "category-name", category.name), safeText("small", "category-id", category.id));
    const meta = document.createElement("span"); meta.className = "category-meta"; meta.append(safeText("span", "category-count", `${courses.length} courses`), safeText("span", "category-total", `${total} ERP credits`));
    if (Object.hasOwn(targets, category.id)) meta.append(safeText("span", "category-requirement", `${total} / ${targets[category.id]} required credits`));
    if (reviewCount) meta.append(safeText("span", "review-count", `${reviewCount} review`));
    button.append(left, meta, safeText("span", "expand-arrow", "⌄"));
    const body = document.createElement("div"); body.className = "category-body"; body.id = id; body.hidden = true;
    if (!courses.length) body.append(safeText("div", "empty", "No catalogue courses matched this category."));
    else courses.forEach((record) => body.append(courseCard(record)));
    section.append(button, body); els.list.append(section);
  }
  const section = document.createElement("section"); section.className = "semester unclassified-section";
  const button = document.createElement("button"); button.type = "button"; button.className = "semester-toggle category-toggle"; button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-controls", "unclassified-content");
  button.append(safeText("span", "category-name", "UNCLASSIFIED COURSES"), safeText("span", "category-count", `${unclassified.length} courses`), safeText("span", "expand-arrow", "⌄"));
  const body = document.createElement("div"); body.className = "category-body"; body.id = "unclassified-content"; body.hidden = true;
  body.append(safeText("p", "reference-note", "Courses that could not be reliably assigned to a graduation category."));
  if (!unclassified.length) body.append(safeText("div", "empty", "All catalogue courses have a supported category suggestion."));
  else unclassified.forEach((record) => body.append(courseCard(record)));
  section.append(button, body); els.list.append(section);
}
function indexOfSemester(s) { return SEMESTERS.findIndex((item) => semesterKey(item) === semesterKey(s)); }
function statusText(status) { return ({ not_scanned: "Not scanned", scanning: "Scanning", complete: "Complete", partial: "Needs handout review", error: "Error", cancelled: "Cancelled" })[status] || status || "Not scanned"; }
function sumCredits(courses) { return courses.reduce((sum, c) => sum + (c.credits !== null && c.credits !== undefined && Number.isFinite(Number(c.credits)) ? Number(c.credits) : 0), 0); }
async function persist() { await chrome.storage.local.set({ gradtrack: saved }); }
async function scanSemester(s, index, progressIndex = index + 1, progressTotal = SEMESTERS.length) {
  const key = semesterKey(s); const previousCourses = getSemester(s).courses || []; saved.semesters[key] = { ...s, status: "scanning", courses: previousCourses }; await persist(); render();
  els.message.textContent = `Scanning ${s.label} · ${s.academicYear}`;
  try {
    const result = await send("SCAN_SEMESTER", { academicYear: s.academicYear, semester: s.semester });
    if (!result?.success) throw new Error(result?.error || "ERP scan failed.");
    const courses = result.courses.map((c) => ({ ...c, academicYear: s.academicYear, semester: s.semester, lastScanned: new Date().toISOString() }));
    // Deduplicate by academic year, semester, and course code while preserving separate semesters.
    const unique = new Map(courses.map((c) => [`${c.academicYear}|${c.semester}|${c.courseCode}`.toLowerCase(), c]));
    const all = [...unique.values()];
    const allCreditsFound = all.every((c) => c.credits !== null && c.credits !== undefined && Number.isFinite(Number(c.credits)));
    saved.semesters[key] = { ...s, status: allCreditsFound ? "complete" : "partial", courses: all, lastScanned: new Date().toISOString(), error: allCreditsFound ? "" : "Some handouts could not provide a Credits value." };
  } catch (error) { saved.semesters[key] = { ...s, status: "error", courses: previousCourses, error: error.message, lastScanned: new Date().toISOString() }; }
  await persist(); render();
  els.progress.style.width = `${Math.round((progressIndex / progressTotal) * 100)}%`;
  els.progressText.textContent = `${progressIndex}/${progressTotal} semesters done`;
  return saved.semesters[key].status !== "error";
}
async function scanAll() {
  if (scanning) return;
  scanning = true; cancelRequested = false; els.scan.disabled = true; els.cancel.disabled = false;
  els.scan.textContent = "Scanning semesters…"; els.progressText.textContent = "Preparing ERP scan…"; setScanBusy(true);
  els.progress.style.width = "0%";
  try {
    let info = await send("GET_PAGE_INFO");
    if (!info?.success) throw new Error(info?.error || "Could not inspect the ERP page.");
    if (!info.isLoggedIn) throw new Error("Log in to the ERP, then refresh its status before scanning.");
    setConnection(true, info.controlsReady ? "Course Handouts ready" : "ERP connected");
    if (!info.controlsReady) {
      els.message.textContent = "Finding Course Handouts in the ERP…";
      const opened = await send("OPEN_COURSE_HANDOUTS");
      if (!opened?.success) throw new Error(opened?.error || "Could not open Course Handouts automatically.");
      const start = Date.now();
      while (Date.now() - start < 60000) {
        if (cancelRequested) break;
        await new Promise((resolve) => setTimeout(resolve, 700));
        try { info = await send("GET_PAGE_INFO"); if (info?.controlsReady) break; } catch { /* page is navigating; retry once its content script is ready */ }
      }
      if (cancelRequested) throw new Error("Scan cancelled.");
      if (!info?.controlsReady) {
        const found = (info?.selectDiagnostics || []).filter((item) => /academic|year|semester|search/i.test(`${item.label} ${item.text} ${item.role}`)).map((item) => `${item.label || item.text || item.tag}`).join("; ");
        throw new Error(`Course Handouts opened, but its year, semester, or Search control was not detected. Page: ${info?.pageTitle || "unknown"}. Controls found: ${found || "none"}.`);
      }
      if (!info.isLoggedIn) throw new Error("The ERP session ended. Log in again and refresh the ERP status.");
      setConnection(true, "Course Handouts ready");
    }
    let failed = 0;
    for (let i = 0; i < SEMESTERS.length; i++) {
      if (cancelRequested) break;
      const succeeded = await scanSemester(SEMESTERS[i], i);
      if (!succeeded) failed++;
    }
    els.message.textContent = cancelRequested ? "Scan cancelled." : failed ? `Scan finished with ${failed} semester error${failed === 1 ? "" : "s"}. Open those semester sections to see details.` : "Scan finished. Courses without extracted credits are marked for review.";
    if (cancelRequested) els.progressText.textContent = `${els.progressText.textContent} · cancelled`;
  } catch (error) { if (/cannot reach the ERP|open the KL University ERP|log in to the ERP|ERP session ended/i.test(error.message)) setConnection(false); els.message.textContent = error.message; }
  finally { scanning = false; els.scan.disabled = false; els.scan.textContent = "Scan All Semesters"; els.cancel.disabled = true; setScanBusy(false); }
}
function xmlEscape(value) { return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;"); }
function columnName(number) { let name = ""; while (number) { const rem = (number - 1) % 26; name = String.fromCharCode(65 + rem) + name; number = Math.floor((number - 1) / 26); } return name; }
function worksheetXml(rows) {
  const sheetRows = rows.map((row, ri) => `<row r="${ri + 1}">${row.map((value, ci) => {
    const ref = `${columnName(ci + 1)}${ri + 1}`;
    if (typeof value === "number" && Number.isFinite(value)) return `<c r="${ref}"><v>${value}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
  }).join("")}</row>`).join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`;
}
const crcTable = (() => { const table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } return table; })();
function crc32(bytes) { let crc = 0xffffffff; for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }
function u16(n) { return [n & 255, (n >>> 8) & 255]; }
function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
function zipStore(files) {
  const encoder = new TextEncoder(), local = [], central = []; let offset = 0;
  for (const [path, content] of files) {
    const name = encoder.encode(path), data = encoder.encode(content), crc = crc32(data);
    const localHeader = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...name]);
    local.push(localHeader, data);
    central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]));
    offset += localHeader.length + data.length;
  }
  const centralSize = central.reduce((sum, part) => sum + part.length, 0), count = files.length;
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(count), ...u16(count), ...u32(centralSize), ...u32(offset), ...u16(0)]);
  return new Blob([...local, ...central, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function exportExcel() {
  const entries = SEMESTERS.map((semester, index) => {
    const data = getSemester(semester);
    const rows = [["Course Name", "Course Code", "ERP Credits", "Semester", "Academic Year"], ...(data.courses || []).map((course) => [course.courseName || "", course.courseCode || "", course.credits ?? "", semester.semester, semester.academicYear])];
    const sheetName = `Year ${index < 2 ? 1 : index < 4 ? 2 : index < 6 ? 3 : 4} ${semester.semester}`;
    return { sheetName, rows };
  });
  const sheets = entries.map((entry, index) => `<sheet name="${xmlEscape(entry.sheetName)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join("");
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets}</sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${entries.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`;
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${entries.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`;
  const files = [
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", workbook], ["xl/_rels/workbook.xml.rels", workbookRels],
    ...entries.map((entry, i) => [`xl/worksheets/sheet${i + 1}.xml`, worksheetXml(entry.rows)])
  ];
  const url = URL.createObjectURL(zipStore(files)); const a = document.createElement("a"); a.href = url; a.download = "gradtrack-courses.xlsx"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
els.scan.addEventListener("click", scanAll);
document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => {
  currentView = button.dataset.view;
  document.querySelectorAll("[data-view]").forEach((item) => { const selected = item === button; item.classList.toggle("selected", selected); item.setAttribute("aria-pressed", String(selected)); });
  render();
}));
els.list.addEventListener("click", (event) => {
  const toggle = event.target.closest(".semester-toggle");
  if (!toggle) return;
  const key = SEMESTERS.find((s) => toggle.getAttribute("aria-controls") === `semester-content-${indexOfSemester(s)}`);
  const body = document.getElementById(toggle.getAttribute("aria-controls"));
  const open = body.hidden;
  body.hidden = !open; toggle.setAttribute("aria-expanded", String(open));
  if (key) open ? expandedSemesters.add(semesterKey(key)) : expandedSemesters.delete(semesterKey(key));
});
els.list.addEventListener("click", async (event) => {
  const button = event.target.closest(".extract-again");
  if (!button || scanning) return;
  const semester = SEMESTERS.find((s) => semesterKey(s) === button.dataset.semesterKey);
  if (!semester) return;
  scanning = true; els.scan.disabled = true; els.cancel.disabled = false; cancelRequested = false; button.disabled = true; setScanBusy(true); els.progressText.textContent = "Extracting semester…";
  try { const index = SEMESTERS.indexOf(semester); const ok = await scanSemester(semester, index, 1, 1); els.message.textContent = ok ? `Re-extracted ${semester.label} · ${semester.academicYear}.` : `Could not re-extract ${semester.label}; see its error in the semester section.`; }
  finally { scanning = false; els.scan.disabled = false; els.cancel.disabled = true; button.disabled = false; setScanBusy(false); }
});
$("retryFailed").addEventListener("click", async () => {
  if (scanning) return;
  const targets = SEMESTERS.filter((s) => (getSemester(s).courses || []).some((c) => c.extractionStatus === "extraction_failed"));
  if (!targets.length) { els.message.textContent = "No failed courses to retry."; return; }
  scanning = true; cancelRequested = false; els.scan.disabled = true; els.cancel.disabled = false; setScanBusy(true); els.progressText.textContent = "Retrying failed semesters…";
  try { let failed = 0; for (let i = 0; i < targets.length; i++) { if (cancelRequested) break; if (!(await scanSemester(targets[i], i, i + 1, targets.length))) failed++; } if (failed) els.message.textContent = `${failed} semester${failed === 1 ? "" : "s"} still need attention.`; }
  finally { scanning = false; els.scan.disabled = false; els.cancel.disabled = true; setScanBusy(false); }
});
els.cancel.addEventListener("click", () => { cancelRequested = true; els.message.textContent = "Cancelling after the current semester finishes…"; });
$("exportExcel").addEventListener("click", exportExcel);
chrome.storage.local.get("gradtrack").then((data) => { saved = data.gradtrack || { semesters: {} }; render(); });
chrome.tabs.onActivated.addListener(() => { if (!scanning) checkConnection(); });
async function checkConnection() {
  els.connectionRefresh.disabled = true;
  try {
    const info = await send("GET_PAGE_INFO");
    if (!info?.success) throw new Error("Could not check ERP status.");
    if (!info.isLoggedIn) { setConnection(false, "Login required"); els.message.textContent = "Log in to the ERP, then refresh its status here."; return; }
    setConnection(true, info.controlsReady ? "Course Handouts ready" : "ERP connected");
    if (!info.controlsReady) els.message.textContent = "Ready. Click Scan All Semesters and GradTrack will find Course Handouts.";
  } catch (e) { setConnection(false, "ERP unavailable"); els.message.textContent = e.message; }
  finally { els.connectionRefresh.disabled = false; }
}
els.connectionRefresh.addEventListener("click", checkConnection);
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === "ERP_AUTH_STATE" && (!sender.tab?.id || sender.tab.id === currentTabId)) {
    if (message.isLoggedIn) checkConnection(); else setConnection(false, "Login required");
  }
});
chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => { if (tab.active && changeInfo.status === "complete") checkConnection(); });
checkConnection();
