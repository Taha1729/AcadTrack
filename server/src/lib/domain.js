export function attendanceSummary(records) {
  const totalClasses = records.length;
  const classesAttended = records.reduce(
    (total, record) => total + Number(record.attended),
    0,
  );
  return {
    totalClasses,
    classesAttended,
    attendancePercentage: totalClasses === 0
      ? 0
      : (classesAttended / totalClasses) * 100,
  };
}

export function assessmentStatus(assessment) {
  return assessment.marksObtained === null || assessment.marksObtained === undefined
    ? "upcoming"
    : "completed";
}

export function serializeAssessment(assessment) {
  return {
    ...assessment,
    marksObtained: assessment.marksObtained === null
      ? null
      : Number(assessment.marksObtained),
    maxMarks: assessment.maxMarks === null ? null : Number(assessment.maxMarks),
    status: assessmentStatus(assessment),
    percentage: assessment.marksObtained === null || assessment.maxMarks === null
      ? null
      : (Number(assessment.marksObtained) / Number(assessment.maxMarks)) * 100,
  };
}
