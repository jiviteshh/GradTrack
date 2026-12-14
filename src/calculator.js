(() => {
  globalThis.GradTrackCalc = {
    total(courses) {
      return courses.reduce((sum, course) => sum + (Number.isFinite(Number(course.credits)) ? Number(course.credits) : 0), 0);
    },
    key(course) { return `${course.academicYear}|${course.semester}|${course.courseCode}`.toLowerCase(); }
  };
})();
