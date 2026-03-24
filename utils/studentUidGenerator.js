/**
 * Generate unique student UID in format: SCHOOL-{shortCode}-{sequenceNumber}
 * Example: SCH-ABCD-0001, SCH-ABCD-0002
 *
 * How it works:
 * 1. Get school abbreviation (2-4 chars, uppercase)
 * 2. Get next sequence number for that school (1-padded to 4 digits)
 * 3. Combine with "SCH-" prefix
 */
const Student = require('../models/student');

const generateStudentUid = async (schoolShortCode) => {
  if (!schoolShortCode || schoolShortCode.length === 0) {
    throw new Error('School abbreviation is required');
  }

  const code = schoolShortCode.toUpperCase().slice(0, 4); // Max 4 chars
  const pattern = new RegExp(`^SCH-${code}-`);

  // Find the highest existing sequence for this school
  const lastStudent = await Student.findOne({ uid: pattern })
    .sort({ uid: -1 })
    .lean();

  let nextSequence = 1;
  if (lastStudent && lastStudent.uid) {
    // Parse last sequence number from UID like "SCH-ABCD-0042"
    const match = lastStudent.uid.match(/\d+$/);
    if (match) {
      nextSequence = parseInt(match[0], 10) + 1;
    }
  }

  const paddedSequence = nextSequence.toString().padStart(4, '0');
  return `SCH-${code}-${paddedSequence}`;
};

module.exports = generateStudentUid;
