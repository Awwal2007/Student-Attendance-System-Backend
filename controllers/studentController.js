const classModel = require("../models/class");
const studentModel = require("../models/student");
const createStudent = async (req, res, next) => {
  const { name } = req.body;
  const schoolId = req.user.schoolId;

  let classData; // declare outside

  try {
    classData = await classModel.findOne(
      { teacherId: req.user.id },
      "_id"
    );
    // console.log(req.user)
    if (!classData) {
      return res.status(400).json({ msg: "Class not found" });
    }
  } catch (err) {
    return res.status(400).json({ msg: "Error fetching class" });
  }

  if (!name) {
    return res.status(400).json({ msg: "Name required" });
  }

  try {
    const count = await studentModel.countDocuments({ schoolId });
    const nextNumber = count + 1;
    const uid = `STU-${String(nextNumber).padStart(4, "0")}`;

    const student = new studentModel({
      name,
      uid,
      classId: classData._id, 
      schoolId,
    });

    await student.save();
    res.status(201).json(student);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createStudent
}
