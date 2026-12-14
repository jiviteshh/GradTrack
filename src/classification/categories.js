(() => {
  globalThis.GradTrackCategories = [
    { id: "AUC", name: "Audit Course", requiredCredits: 0, requiredCourses: 6, sourceAName: "Audit" },
    { id: "BSC", name: "Basic Science", requiredCredits: 32, requiredCourses: 8, sourceAName: "Basic Science" },
    { id: "ESC", name: "Engineering Science Courses", requiredCredits: 30, requiredCourses: 8, sourceAName: "Engineering Science" },
    { id: "FCC", name: "Flexi Core Courses", requiredCredits: 3, requiredCourses: 1, sourceAName: "Flexi Core" },
    { id: "HAS", name: "Humanities & Social Sciences", requiredCredits: 17, requiredCourses: 7, sourceAName: "Humanities, Arts and Science", sourceACredits: 20, discrepancy: "Source A lists 20 credits; Source B lists 17 credits." },
    { id: "OEC", name: "Open Elective Courses", requiredCredits: 9, requiredCourses: 3, sourceAName: "Open Elective" },
    { id: "PCC", name: "Professional Core Courses", requiredCredits: 28, requiredCourses: 7, sourceAName: "Professional Core" },
    { id: "PEC", name: "Professional Elective Courses", requiredCredits: 16, requiredCourses: 5, sourceAName: "Professional Elective" },
    { id: "PRI", name: "Project, Research & Internship", requiredCredits: 16, requiredCourses: 4, sourceAName: "Project Course", mappingNote: "Project Course maps to PRI from the detailed source. Capstone, Industrial Internship, and Practice School titles also follow the user-supplied PRI rule." },
    { id: "SDC", name: "Skill Development Courses", requiredCredits: 6, requiredCourses: 3, sourceAName: "Skill Development" },
    { id: "SIL", name: "Social Immersive Learning", requiredCredits: 3, requiredCourses: 3 },
    { id: "VAC", name: "Value Added Courses", requiredCredits: 0, requiredCourses: 5, sourceAName: "Value Added (CERT) / Value Added (Sports)" }
  ];
})();
