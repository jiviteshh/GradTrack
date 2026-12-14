(() => {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const isERP = location.hostname === "newerp.kluniversity.in";
  const yearSelect = () => GradTrackExtractor.labelledSelect("year");
  const semSelect = () => GradTrackExtractor.labelledSelect("semester");
  const options = (select) => [...(select?.options || [])].map((o) => ({ text: o.textContent.trim(), value: o.value }));
  const isLoggedIn = () => ![...document.querySelectorAll('input[type="password"]')].some((input) => input.getClientRects().length > 0 && !input.disabled);
  function customOptionMatches(text, terms, kind) {
    if (kind === "year") {
      const target = terms.map(GradTrackExtractor.academicYearKey).find(Boolean);
      return !!target && GradTrackExtractor.academicYearKey(text) === target;
    }
    return terms.some((term) => GradTrackExtractor.norm(text) === GradTrackExtractor.norm(term) || GradTrackExtractor.norm(text).includes(GradTrackExtractor.norm(term)));
  }
  function findCustomOption(terms, kind) {
    const selector = '[role="option"], [role="menuitem"], [role="listbox"] li, [data-value], [aria-selected="true"], li, .dropdown-item';
    return [...document.querySelectorAll(selector)].find((node) => (!node.getClientRects || node.getClientRects().length > 0) && customOptionMatches(node.innerText || node.textContent || "", terms, kind)) || null;
  }
  function waitForCustomOption(terms, kind) {
    return new Promise((resolve, reject) => {
      let observer;
      const finish = (option) => { clearTimeout(timeout); observer?.disconnect(); option ? resolve(option) : reject(new Error(`The ERP ${kind} dropdown opened, but no matching option appeared.`)); };
      const check = () => { const option = findCustomOption(terms, kind); if (option) finish(option); };
      const timeout = setTimeout(() => finish(null), 5000);
      observer = new MutationObserver(check);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
      check();
    });
  }
  async function selectOption(select, terms, kind) {
    if (!select) {
      const diagnostics = GradTrackExtractor.selectDiagnostics();
      const likely = diagnostics.filter((item) => /academic|year|semester|\bsem\b|combobox/i.test(`${item.label} ${item.text} ${item.role}`) || item.options.some((text) => /odd|even|20\d{2}/i.test(text)));
      const found = (likely.length ? likely : diagnostics.slice(0, 12)).map((item) => `${item.tag || "control"} ${item.label || item.id || item.name || "unnamed"}${item.text ? ` (shown: ${item.text})` : ""}${item.options.length ? ` [${item.options.join(", ")}]` : ""}`).join("; ");
      throw new Error(`Could not identify the ERP ${kind} dropdown. Found: ${found || "no select elements or labelled controls"}.`);
    }
    if (select.tagName !== "SELECT") {
      if (select.tagName === "INPUT" && "value" in select) {
        select.focus?.();
        select.value = terms[0];
        select.dispatchEvent(new Event("input", { bubbles: true }));
      } else select.click();
      const option = await waitForCustomOption(terms, kind);
      option.click();
      select.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    const targetYear = kind === "year" ? terms.map(GradTrackExtractor.academicYearKey).find(Boolean) : "";
    const option = [...select.options].find((o) => targetYear
      ? GradTrackExtractor.academicYearKey(o.textContent) === targetYear
      : terms.some((term) => GradTrackExtractor.norm(o.textContent).includes(GradTrackExtractor.norm(term))));
    if (!option) {
      const available = [...select.options].map((o) => o.textContent.trim()).filter(Boolean).join(", ");
      throw new Error(`No ERP ${kind} option matched ${terms.join(" / ")}. Available options: ${available || "none"}.`);
    }
    select.value = option.value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function navigationText(element) {
    return [element.innerText, element.textContent, element.getAttribute("aria-label"), element.getAttribute("title"), element.getAttribute("data-original-title"), element.getAttribute("href"), element.getAttribute("onclick"), element.id, element.className]
      .filter((value) => typeof value === "string").join(" ").replace(/\s+/g, " ").trim();
  }
  function findHandoutsLink() {
    return [...document.querySelectorAll('a,button,[role="menuitem"],[role="link"],[aria-expanded],[aria-controls]')]
      .find((element) => /course[\s._/-]*handouts?|handouts?/i.test(navigationText(element))) || null;
  }
  function waitForMenuUpdate() {
    return new Promise((resolve) => {
      let finished = false;
      let observer;
      const finish = () => { if (finished) return; finished = true; clearTimeout(timeout); observer?.disconnect(); resolve(); };
      const timeout = setTimeout(finish, 900);
      observer = new MutationObserver(() => { if (findHandoutsLink()) finish(); });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
      if (findHandoutsLink()) finish();
    });
  }
  async function discoverHandoutsLink() {
    let link = findHandoutsLink();
    if (link) return link;
    const menuControls = [...document.querySelectorAll('button,a,[role="button"],[aria-expanded="false"],[aria-haspopup]')]
      .filter((element) => /academic|course|curricul|resource|learning/i.test(navigationText(element)) && (element.getAttribute("aria-expanded") === "false" || element.hasAttribute("aria-controls")));
    for (const control of menuControls.slice(0, 8)) {
      control.click();
      await waitForMenuUpdate();
      link = findHandoutsLink();
      if (link) return link;
    }
    return null;
  }
  async function setSemester(year, semester) {
    const y = yearSelect(), s = semSelect();
    if (!y) selectOption(null, [year], "year");
    if (!s) selectOption(null, [semester], "semester");
    await selectOption(y, [year], "year");
    await selectOption(s, [semester], "semester");
    const button = GradTrackExtractor.findSearchButton();
    if (!button) throw new Error("Search button could not be identified from its visible label.");
    const beforeTable = GradTrackExtractor.courseTable();
    const before = beforeTable?.innerText || "";
    const tableUpdated = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { observer.disconnect(); reject(new Error("Timed out waiting for the course table to update.")); }, 20000);
      const observer = new MutationObserver(() => {
        const table = GradTrackExtractor.courseTable();
        if (table && (table !== beforeTable || table.innerText !== before)) { clearTimeout(timeout); observer.disconnect(); resolve(); }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
    });
    button.click();
    await tableUpdated;
  }
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    (async () => {
      try {
        if (message.action === "CHECK_ERP") {
          sendResponse({ success: true, isERP, isLoggedIn: isLoggedIn(), pageTitle: document.title, courseHandouts: !!GradTrackExtractor.courseTable(), yearOptions: options(yearSelect()), semesterOptions: options(semSelect()), selectDiagnostics: GradTrackExtractor.selectDiagnostics() });
        } else if (message.action === "EXTRACT_COURSES") {
          const courses = GradTrackExtractor.extractCourses();
          sendResponse({ success: true, courses, count: courses.length });
        } else if (message.action === "SCAN_SEMESTER") {
          await setSemester(message.academicYear, message.semester);
          const courses = GradTrackExtractor.extractCourses();
          for (const course of courses) {
            course.credits = null;
            course.extractionStatus = "extraction_failed";
            if (!course.handoutUrl) { course.error = "Handout is not exposed as a direct link; its ERP view behavior needs inspection."; continue; }
            try {
              const handout = new URL(course.handoutUrl, location.href);
              if (handout.origin !== location.origin) throw new Error("Handout link is outside the ERP origin.");
              const response = await fetch(handout.href, { credentials: "same-origin" });
              if (!response.ok) throw new Error(`Handout returned HTTP ${response.status}.`);
              const html = await response.text();
              const doc = new DOMParser().parseFromString(html, "text/html");
              const credits = GradTrackExtractor.parseCredits(doc);
              if (credits === null) throw new Error("Credits row was not found in handout HTML.");
              course.credits = credits; course.extractionStatus = "success"; delete course.error;
            } catch (error) { course.error = error.message; }
          }
          sendResponse({ success: true, courses, count: courses.length });
        } else if (message.action === "OPEN_COURSE_HANDOUTS") {
          if (GradTrackExtractor.courseTable() || (yearSelect() && semSelect() && GradTrackExtractor.findSearchButton())) { sendResponse({ success: true, alreadyOpen: true }); return; }
          const link = await discoverHandoutsLink();
          if (!link) {
            const menus = [...document.querySelectorAll('button,a,[role="menuitem"],[aria-expanded],[aria-haspopup]')].map(navigationText).filter(Boolean).slice(0, 16);
            sendResponse({ success: false, error: `GradTrack searched the logged-in ERP navigation but found no Course Handouts route. Menu labels found: ${menus.join(" | ") || "none"}.` });
            return;
          }
          const href = link.getAttribute("href");
          sendResponse({ success: true, navigating: true });
          setTimeout(() => {
            try {
              if (href && href !== "#" && !href.startsWith("#") && !/^javascript:/i.test(href)) {
                const target = new URL(href, location.href);
                if (target.origin === location.origin && (target.pathname !== location.pathname || target.search !== location.search)) location.assign(target.href);
                else link.click();
              } else link.click();
            } catch { link.click(); }
          }, 100);
        } else if (message.action === "GET_PAGE_INFO") {
          const year = yearSelect(), semester = semSelect();
          const searchButtonFound = !!GradTrackExtractor.findSearchButton();
          const tableFound = !!GradTrackExtractor.courseTable();
          sendResponse({ success: true, isERP, isLoggedIn: isLoggedIn(), pageTitle: document.title, url: location.href, yearOptions: options(year), semesterOptions: options(semester), selectDiagnostics: GradTrackExtractor.selectDiagnostics(), selectedYear: GradTrackExtractor.selectedText(year), selectedSemester: GradTrackExtractor.selectedText(semester), searchButtonFound, controlsReady: !!year && !!semester && searchButtonFound, tableFound });
        }
      } catch (error) { sendResponse({ success: false, error: error.message }); }
    })();
    return true;
  });
  let lastLoginState = isLoggedIn();
  let authTimer;
  const authObserver = new MutationObserver(() => {
    clearTimeout(authTimer);
    authTimer = setTimeout(() => {
      const currentState = isLoggedIn();
      if (currentState === lastLoginState) return;
      lastLoginState = currentState;
      chrome.runtime.sendMessage({ type: "ERP_AUTH_STATE", isLoggedIn: currentState }).catch(() => {});
    }, 350);
  });
  if (document.documentElement) authObserver.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["type", "style", "class", "hidden"] });
})();
