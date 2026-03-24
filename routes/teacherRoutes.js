const express = require('express');
const auth = require('../../middlewares/auth');
const roleCheck = require('../../middlewares/roleCheck');
const { ROLES } = require('../../config/constants');
const teacherController = require('../../controllers/teacherController');
const validate = require('../../middlewares/validation');
const { createClassSchema, addStudentSchema, generateSessionSchema } = require('../../validations/teacher.schema');

const router = express.Router();

router.use(auth);
router.use(roleCheck(ROLES.TEACHER));

router.post('/classes', validate(createClassSchema), teacherController.createClass);
router.post('/students', validate(addStudentSchema), teacherController.addStudent);
router.post('/sessions', validate(generateSessionSchema), teacherController.generateSession);
router.patch('/sessions/:sessionId/end', teacherController.endSession);
router.get('/sessions/live/:classId', teacherController.getLiveSession);
router.get('/attendance/summary', teacherController.getAttendanceSummary);
router.get('/attendance/export', teacherController.exportCSV);

module.exports = router;