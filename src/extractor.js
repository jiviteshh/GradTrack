(() => {
  const norm = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();
  const labels = {
    year: ["academic year", "academicyear", "offering year", "offeringyear"],
    semester: ["semester", "sem"]
  };
  function associatedLabels(control) {
    try {
      const collection = control.labels;
      if (!collection || typeof collection === "string") return [];
      return Array.from(collection).filter((label) => label && typeof label.textContent === "string");
    } catch { return []; }
  }
  const selectDetails = (select) => {
    const labelText = associatedLabels(select).map((label) => label.textContent).join(" ");
    const nearby = select.closest(".form-group, .form-row, .row, td, fieldset, .form-floating")?.innerText || "";
    return {
      hints: norm([labelText, select.getAttribute("aria-label"), select.title, select.name, select.id, nearby].filter(Boolean).join(" ")),
      options: [...(select.options || [])].map((option) => (option.textContent || "").trim()).filter(Boolean)
    };
  };
  function selectDiagnostics() {
    const controls = [...document.querySelectorAll('select, input, button, a, [role="combobox"], [aria-haspopup], [tabindex]')];
    return controls.map((control) => {
      const info = selectDetails(control);
      return { tag: control.tagName?.toLowerCase() || "", id: control.id || "", name: control.name || "", role: control.getAttribute("role") || "", label: info.hints, text: (control.innerText || control.value || "").trim(), options: info.options };
    });
  }
  function academicYearKey(value) {
    const text = String(value || "");
    const fullYears = [...text.matchAll(/20\d{2}/g)].map((match) => match[0]);
    if (fullYears.length >= 2) return `${fullYears[0]}-${fullYears[1]}`;
    const match = text.match(/\b(20\d{2})\D{0,8}(\d{2})\b/);
    return match ? `${match[1]}-${match[1].slice(0, 2)}${match[2]}` : "";
  }
  function findSelect(kind) {
    const candidates = [...document.querySelectorAll("select")].map((select) => {
      const info = selectDetails(select);
      let score = 0;
      if (labels[kind].some((label) => info.hints.includes(label))) score += 10;
      if (kind === "year") {
        const matching = info.options.filter((option) => academicYearKey(option));
        if (matching.length) score += 6 + Math.min(matching.length, 4);
      } else {
        const semesterOptions = info.options.map(norm);
        const hasOdd = semesterOptions.some((option) => /\bodd\b/.test(option));
        const hasEven = semesterOptions.some((option) => /\beven\b/.test(option));
        if (hasOdd && hasEven) score += 10;
        else if (hasOdd || hasEven) score += 4;
      }
      return { select, score };
    }).filter((candidate) => candidate.score > 0).sort((a, b) => b.score - a.score);
    if (!candidates.length) return null;
    if (candidates.length > 1 && candidates[0].score === candidates[1].score) return null;
    return candidates[0].select;
  }
  function findCustomControl(kind) {
    const controls = [...document.querySelectorAll('input, button, a, [role="combobox"], [aria-haspopup], [tabindex]')].filter((control) => control.tagName !== "INPUT" || !/^(submit|button|hidden)$/i.test(control.type || ""));
    const candidates = controls.map((control) => {
      const direct = norm([
        control.getAttribute("aria-label"), control.getAttribute("title"), control.name, control.id,
        ...associatedLabels(control).map((label) => label.textContent),
        ...(control.getAttribute("aria-labelledby") || "").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "")
      ].filter(Boolean).join(" "));
      const parentText = norm(control.closest("fieldset, .form-group, .form-row, .row, td, .form-floating")?.innerText || "");
      const currentText = norm(control.innerText || control.value || control.getAttribute("aria-valuetext") || "");
      let score = 0;
      if (labels[kind].some((label) => direct.includes(label))) score += 20;
      if (labels[kind].some((label) => parentText.includes(label))) score += 8;
      if (kind === "year" && academicYearKey(currentText)) score += 3;
      if (kind === "semester" && /\b(odd|even)\b/.test(currentText)) score += 3;
      return { control, score };
    }).filter((candidate) => candidate.score > 0).sort((a, b) => b.score - a.score);
    if (!candidates.length || (candidates.length > 1 && candidates[0].score === candidates[1].score)) return null;
    return candidates[0].control;
  }
  function labelledSelect(kind) {
    const byOptions = findSelect(kind);
    if (byOptions) return byOptions;
    const custom = findCustomControl(kind);
    if (custom) return custom;
    const nodes = [...document.querySelectorAll("label, th, td, span, div")];
    for (const node of nodes) {
      const text = norm(node.textContent).replace(/[:*]$/, "");
      if (!labels[kind].includes(text)) continue;
      const linked = node.htmlFor && document.getElementById(node.htmlFor);
      if (linked?.tagName === "SELECT") return linked;
      const local = node.parentElement?.querySelector("select") || node.nextElementSibling?.querySelector?.("select");
      if (local) return local;
      const rowSelect = node.closest("tr")?.querySelector("select");
      if (rowSelect) return rowSelect;
    }
    return null;
  }
  function findSearchButton() {
    return [...document.querySelectorAll("button, input[type=submit], input[type=button], a")]
      .find((el) => /^(search|submit)$/i.test((el.innerText || el.value || "").trim())) || null;
  }
  function courseTable() {
    const tables = [...document.querySelectorAll("table")];
    return tables.map((table) => ({ table, heads: [...table.querySelectorAll("tr")].slice(0, 3).flatMap((r) => [...r.querySelectorAll("th,td")]).map((c) => norm(c.textContent)) }))
      .find(({ heads }) => heads.some((v) => /course.?code/.test(v)) && heads.some((v) => /course.?desc|course.?name/.test(v)))?.table || null;
  }
  function extractCourses() {
    const table = courseTable();
    if (!table) throw new Error("Course table not identified. Open Course Handouts and confirm its column headings.");
    const rows = [...table.querySelectorAll("tr")];
    const header = rows.find((r) => [...r.querySelectorAll("th,td")].some((c) => /course.?code/i.test(c.textContent)));
    const heads = [...(header?.querySelectorAll("th,td") || [])].map((c) => norm(c.textContent));
    const codeCol = heads.findIndex((v) => /course.?code/.test(v));
    const nameCol = heads.findIndex((v) => /course.?desc|course.?name/.test(v));
    if (codeCol < 0 || nameCol < 0) throw new Error("Course code/name columns were not recognized.");
    return rows.filter((r) => r !== header).map((row) => {
      const cells = [...row.querySelectorAll("td")];
      const courseCode = (cells[codeCol]?.innerText || "").trim();
      const courseName = (cells[nameCol]?.innerText || "").trim();
      if (!courseCode || !courseName) return null;
      const actions = [...row.querySelectorAll("a,button,input")].filter((el) => /view|handout|eye/i.test(`${el.innerText || el.value || ""} ${el.title || ""} ${el.getAttribute("aria-label") || ""} ${el.className || ""}`));
      return { courseCode, courseName, handoutUrl: actions.find((el) => el.href)?.href || null, hasHandoutControl: actions.length > 0 };
    }).filter(Boolean);
  }
  function parseCredits(documentLike) {
    for (const row of documentLike.querySelectorAll("tr")) {
      const cells = [...row.querySelectorAll("td,th")];
      if (norm(cells[0]?.textContent).replace(/:$/, "") !== "credits") continue;
      const match = (cells[1]?.textContent || "").match(/[-+]?\d+(?:\.\d+)?/);
      return match ? Number(match[0]) : null;
    }
    return null;
  }
  function selectedText(control) {
    if (!control) return "";
    if (control.tagName === "SELECT") return control.selectedOptions[0]?.textContent.trim() || "";
    return (control.getAttribute("aria-valuetext") || control.value || control.innerText || control.textContent || "").trim();
  }
  globalThis.GradTrackExtractor = { norm, labelledSelect, findSearchButton, courseTable, extractCourses, parseCredits, selectDiagnostics, academicYearKey, selectedText };
})();
