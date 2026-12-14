(() => {
  const references = globalThis.GradTrackReferenceCourses;
  const categories = new Map(globalThis.GradTrackCategories.map((category) => [category.id, category]));
  const normalize = (value) => String(value || "").toUpperCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " AND ").replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const isRegularAdvancedVariant = (courseCode, referenceCode) => courseCode.length === referenceCode.length && courseCode.slice(0, -1) === referenceCode.slice(0, -1) && new Set([courseCode.at(-1), referenceCode.at(-1)]).size === 2 && [courseCode.at(-1), referenceCode.at(-1)].every((suffix) => suffix === "R" || suffix === "A");
  const byCode = new Map();
  const byName = new Map();
  for (const item of references) {
    byCode.set(item.code.toUpperCase(), item);
    const key = normalize(item.name);
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(item);
  }
  const creditConflicts = new Map([
    ["OPERATING SYSTEMS", "The detailed reference lists 6 credits; ERP lists a different value."],
    ["DATABASE MANAGEMENT SYSTEMS", "The detailed reference lists 6 credits; ERP lists a different value."],
    ["DESIGN AND ANALYSIS OF ALGORTHIMS", "The detailed reference lists 7 credits; ERP lists a different value."],
    ["LINUX ADMINISTRATION AND AUTOMATION", "The detailed reference lists 2 credits; ERP lists a different value."],
    ["ECOLOGY AND ENVIRONMENT", "The detailed reference lists 2 credits; ERP lists a different value."]
  ]);
  const distance = (a, b) => {
    const row = Array.from({ length: b.length + 1 }, (_, index) => index);
    for (let i = 1; i <= a.length; i++) {
      let previous = row[0]; row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const old = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1)); previous = old;
      }
    }
    return row[b.length];
  };
  function classify(course) {
    const code = String(course.courseCode || "").trim().toUpperCase();
    const name = normalize(course.courseName);
    const erpCredit = course.credits === null || course.credits === undefined || course.credits === "" ? null : Number(course.credits);
    const byExactCode = byCode.get(code);
    const exactNameCandidates = byName.get(name) || [];
    let reference = null, status = "UNCLASSIFIED", matchMethod = "NO_REFERENCE_MATCH", reason = "No sufficiently supported category match was found.";

    if (byExactCode) {
      reference = byExactCode;
      if (normalize(byExactCode.name) === name) { status = "MATCHED"; matchMethod = "EXACT_CODE_AND_NAME"; reason = "Course code and normalized name match the supplied reference."; }
      else { status = "REVIEW"; matchMethod = "EXACT_CODE_NAME_CONFLICT"; reason = "Course code matches, but the ERP course name differs from the reference."; }
    } else if (exactNameCandidates.length) {
      const categoriesFound = new Set(exactNameCandidates.map((item) => item.category));
      if (categoriesFound.size === 1) reference = exactNameCandidates[0];
      if (reference) {
        if (isRegularAdvancedVariant(code, reference.code)) {
          status = "MATCHED"; matchMethod = "NAME_MATCH_REGULAR_ADVANCED_VARIANT";
          reason = "Course title matches; the R and A suffixes identify regular and advanced variants, so their credits are not compared.";
        } else {
          status = "REVIEW"; matchMethod = "EXACT_NAME_CODE_DIFFERENCE";
          reason = exactNameCandidates.length > 1 ? "Course name matches; the ERP course code is not among the reference codes." : "Course name matches, but the ERP course code differs from the reference.";
        }
      }
    } else if (name) {
      const ranked = references.map((item) => ({ item, score: 1 - distance(name, normalize(item.name)) / Math.max(name.length, normalize(item.name).length, 1) })).sort((a, b) => b.score - a.score);
      if (ranked[0]?.score >= 0.91 && ranked[0].score - (ranked[1]?.score || 0) >= 0.04) {
        reference = ranked[0].item; status = "REVIEW"; matchMethod = "SIMILAR_NAME_SUGGESTION"; reason = `Similar reference title (${Math.round(ranked[0].score * 100)}% text similarity); verify manually.`;
      }
    }

    let hasCreditDiscrepancy = false;
    if (reference) {
      const conflict = creditConflicts.get(normalize(course.courseName));
      const isVariant = isRegularAdvancedVariant(code, reference.code);
      hasCreditDiscrepancy = !isVariant && reference.credits !== null && erpCredit !== null && Number.isFinite(erpCredit) && erpCredit !== reference.credits;
      if (hasCreditDiscrepancy) { status = "REVIEW"; reason = conflict || `ERP credits (${erpCredit}) differ from reference credits (${reference.credits}).`; }
    }
    const globalCertification = code.includes("CC");
    const openElectiveCodeRule = code.includes("OEEE");
    const projectInternshipRule = /\b(CAPSTONE|INDUSTRIAL\s+INTERNSHIP|PRACTICE\s+SCHOOL)\b/.test(name);
    const category = globalCertification ? categories.get("VAC") : (openElectiveCodeRule ? categories.get("OEC") : (projectInternshipRule ? categories.get("PRI") : (reference ? categories.get(reference.category) : null)));
    if (globalCertification && !reference) {
      status = "MATCHED";
      matchMethod = "USER_RULE_CC_GLOBAL_CERTIFICATION";
      reason = "Course code contains CC and is grouped as a global certification according to the supplied classification rule.";
    } else if (openElectiveCodeRule && !reference) {
      status = "MATCHED";
      matchMethod = "USER_RULE_OEEE_OPEN_ELECTIVE";
      reason = "Course code contains OEEE and is grouped as an Open Elective according to the supplied classification rule.";
    } else if (projectInternshipRule && !reference) {
      status = "MATCHED";
      matchMethod = "USER_RULE_PRI_PROJECT_INTERNSHIP";
      reason = "Course title matches the supplied Capstone, Industrial Internship, or Practice School classification rule.";
    }
    const isVariant = reference ? isRegularAdvancedVariant(code, reference.code) : false;
    return { category: category?.id || "", categoryName: category?.name || "", subcategory: globalCertification ? "VAC-GLOBAL-CERTIFICATIONS" : (openElectiveCodeRule ? "OEC-OPEN-ELECTIVE" : (projectInternshipRule ? "PRI-CORE" : (reference?.subcategory || ""))), status, matchMethod, referenceCourseCode: reference?.code || "", referenceCredit: isVariant ? null : (reference?.credits ?? null), erpCredit, hasCreditDiscrepancy, reason, referenceCourseName: reference?.name || "" };
  }
  globalThis.GradTrackClassifier = { normalize, classify };
})();
