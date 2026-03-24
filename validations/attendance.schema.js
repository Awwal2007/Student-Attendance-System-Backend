// src/validations/attendance.schema.js
const { z } = require('zod');

/**
 * Mark attendance public endpoint validation
 * No authentication required — validates student UID and location
 */
const markAttendanceSchema = z.object({
  uid: z
    .string()
    .trim()
    .regex(/^SCH-[A-Z0-9]+-\d{4}$/, 'Invalid student UID format')
    .describe('Student UID like SCH-ABCD-0001'),

  classCode: z
    .string()
    .trim()
    .regex(/^[A-Z0-9]{6,8}$/, 'Invalid class code format')
    .describe('Class code like ABCD1234'),

  latitude: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90')
    .describe('GPS latitude'),

  longitude: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180')
    .describe('GPS longitude'),

  ipAddress: z
    .string()
    .ip()
    .optional()
    .describe('Client IP address'),
});

module.exports = { markAttendanceSchema };