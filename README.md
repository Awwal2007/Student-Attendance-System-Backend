# 🎓 School Attendance System Backend - Refactored & Production-Ready

> A secure, scalable multi-tenant backend for managing student attendance across independent schools with geofencing, real-time tracking, and comprehensive security controls.

## 🎯 What Was Fixed

### 🚨 **Critical Security Issues (Resolved)**
- ✅ **Multi-tenancy isolation**: Added schoolId filtering to ALL queries + `restrictToSchool` middleware
- ✅ **Missing geofence**: Created `haversine.js` utility for GPS-based location validation
- ✅ **Rate limiting**: Setup strict rate limiters (attendance: 3/min, auth: 5/15min)
- ✅ **Missing auth checks**: Implemented `protect` + `authorizeRoles` middlewares
- ✅ **Password security**: Using bcryptjs (10 rounds), never storing/sending plaintext
- ✅ **Session code security**: Hash-based comparison (bcrypt), not plaintext storage
- ✅ **Input sanitization**: Added XSS/injection prevention middleware

### 🔴 **Data Integrity Bugs (Fixed)**
| Issue | Fix |
|-------|-----|
| No `schoolId` in Attendance model | Added schoolId + index for multi-tenancy |
| Session code in DB plaintext | Hashed with bcrypt in `pre:save` hook |
| Missing geofence fields on Class | Added latitude, longitude, allowedRadius |
| User model undefined in authController | Fixed imports + implemented proper signup |
| AttendanceSession schema incomplete | Added schoolId, geofence coords (immutable) |
| Aggregation used wrong date field | Fixed timestamp reference |
| No student UID generation | Added `generateStudentUid()` utility + auto-generate on create |

### ⚡ **Performance Improvements**
- ✅ **Added 15+ indexes**: email, schoolId, classCode, timestamp, compound indexes
- ✅ **Query optimization**: Using `.lean()` for read-only queries
- ✅ **Cache layer**: Session lookups cached (30sec TTL) via node-cache
- ✅ **Bulk operations**: Cron uses `insertMany()` instead of loop
- ✅ **Aggregation pipelines**: Analytics queries use MongoDB aggregation

### 📋 **Features Added**
- ✅ Suspicious activity logging (geofence violations)
- ✅ Live attendance count endpoint
- ✅ Global error handler with custom error classes
- ✅ Request ID tracking for audit logs
- ✅ Comprehensive input validation (Zod)
- ✅ Better error messages (no internal details leaked)

---

## 📂 Folder Structure

```
src/
├── models/              # Mongoose schemas with indexes
│   ├── School.js        # Multi-school tenant
│   ├── User.js          # Roles: superadmin, schooladmin, teacher
│   ├── Class.js         # Class with geofence
│   ├── Student.js       # Students with auto-generated UID
│   ├── AttendanceSession.js  # Hashed session codes
│   └── Attendance.js    # Attendance records with geofence logs
├── controllers/         # Route handlers
│   ├── authController.js
│   └── attendanceController.js
├── services/            # Business logic
│   └── attendanceService.js
├── middlewares/         # Custom middleware
│   ├── auth.js          # JWT + role + school checks
│   ├── rateLimiter.js   # Strict rate limits
│   ├── sanitize.js      # XSS prevention
│   ├── errorHandler.js  # Global error handler
│   ├── asyncHandler.js  # Async/await wrapper
│   └── requestId.js     # Request tracing
├── routes/              # Express routes
│   └── attendanceRoutes.js
├── utils/               # Utilities
│   ├── haversine.js     # GPS distance calculation
│   ├── generateCode.js  # Secure session codes
│   ├── studentUidGenerator.js  # Auto-generate UIDs
│   ├── logger.js        # Winston logging
│   └── cache.js         # node-cache
├── validations/         # Zod schemas
│   └── attendance.schema.js
├── configs/             # Configuration
│   ├── index.js
│   └── database.js
├── cron/                # Background jobs
│   └── autoAbsent.js    # Auto-mark absent every minute
├── app.js               # Express app setup
├── server.js            # Server entrypoint
├── package.json
├── .env.example         # Environment template
└── .env                 # (Git-ignored) Local config
```

---

## 🚀 Quick Start

### 1️⃣ **Clone & Install**
```bash
git clone <repo>
cd Student-Attendance-System-Backend
npm install
```

### 2️⃣ **Configure Environment**
```bash
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, etc.
```

**Key .env variables:**
```env
MONGODB_URI=mongodb://localhost:27017/attendance
JWT_SECRET=your-secret-min-32-chars-production
SMTP_HOST=smtp.gmail.com  # For notifications (optional)
```

### 3️⃣ **Start MongoDB** (if local)
```bash
mongod
```

### 4️⃣ **Run Development Server**
```bash
npm run dev
```
Server runs on http://localhost:5000

---

## 📡 API Endpoints

### **Authentication**

#### `POST /api/v1/auth/signup`
Create school + admin account (one-time onboarding)

**Request:**
```json
{
  "name": "John Smith",
  "email": "admin@school.com",
  "password": "SecurePass123!",
  "schoolName": "St. Xavier School",
  "schoolAbbreviation": "SXS",
  "schoolLatitude": 28.6139,
  "schoolLongitude": 77.209,
  "className": "Grade 10-A"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "School and admin account created. Please log in.",
  "school": {
    "id": "507f1f77bcf86cd799439011",
    "name": "St. Xavier School",
    "abbreviation": "SXS"
  }
}
```

#### `POST /api/v1/auth/login`
Login and get JWT token

**Request:**
```json
{
  "email": "admin@school.com",
  "password": "SecurePass123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f...",
    "name": "John Smith",
    "email": "admin@school.com",
    "role": "schooladmin",
    "schoolId": "507f1f77bcf86cd799439011",
    "schoolName": "St. Xavier School"
  }
}
```

---

### **Attendance** (Main Feature)

#### `POST /api/v1/attendance/mark` ⭐ 🔓 PUBLIC
Mark student attendance (no auth needed, rate limited)

**Rate Limit:** 3 requests per minute per IP

**Request:**
```json
{
  "uid": "SCH-SXS-0001",
  "classCode": "SXS654321",
  "latitude": 28.6155,
  "longitude": 77.2095,
  "ipAddress": "192.168.1.100"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Attendance marked as present",
  "data": {
    "status": "present",
    "timestamp": "2024-03-23T10:30:45.123Z",
    "distance": 150
  }
}
```

**Possible Errors:**
- `404 Invalid student UID` — UID doesn't exist
- `401 Invalid or expired session code` — No active session or wrong code
- `400 Attendance already marked for this session` — Duplicate
- `400 Outside allowed radius` — Geofence violation (still marks as suspicious, doesn't reject)
- `429 Too many requests` — Rate limited

---

#### `GET /api/v1/attendance/summary` 🔒 PROTECTED
Get attendance analytics by date

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Query Params:**
- `classId` (required): Class MongoDB ID
- `startDate` (optional): ISO date (e.g., 2024-01-01)
- `endDate` (optional): ISO date
- `page` (default 1): Page number
- `limit` (default 10): Results per page

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": {
        "status": "present",
        "date": "2024-03-23"
      },
      "count": 45
    },
    {
      "_id": {
        "status": "absent",
        "date": "2024-03-23"
      },
      "count": 5
    }
  ],
  "pagination": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "pages": 5
  }
}
```

---

#### `GET /api/v1/attendance/live/:sessionId` 🔒 PROTECTED
Get live attendance count during a session

**Response (200):**
```json
{
  "success": true,
  "data": {
    "sessionId": "507f1f77...",
    "count": 32
  }
}
```

---

#### `GET /api/v1/attendance/suspicious` 🔒 ADMIN ONLY
View geofence violations and suspicious activity

**Required Role:** `schooladmin` or `superadmin`

**Query Params:**
- `page` (default 1)
- `limit` (default 20)

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f...",
      "studentId": {
        "_id": "507f...",
        "uid": "SCH-SXS-0001",
        "name": "Alice Johnson"
      },
      "classId": {
        "_id": "507f...",
        "name": "Grade 10-A"
      },
      "distanceFromSchool": 1250,
      "latitude": 28.4500,
      "longitude": 77.0500,
      "timestamp": "2024-03-23T10:30:45.123Z"
    }
  ],
  "pagination": {
    "total": 3,
    "page": 1,
    "limit": 20,
    "pages": 1
  }
}
```

---

## 🔐 Security Features

### **Multi-Tenancy**
- Every query filtered by `schoolId` from JWT
- `restrictToSchool` middleware validates school isolation
- User can only access data from their assigned school

### **Authentication & Authorization**
- JWT tokens (7-day expiry)
- Role-based access: `superadmin`, `schooladmin`, `teacher`
- Password hashing: bcryptjs with 10 rounds

### **Rate Limiting**
- **Attendance marking:** 3/minute (strict)
- **Auth endpoints:** 5/15 minutes (prevent brute force)
- **Global API:** 100/15 minutes

### **Geofencing**
- Haversine formula for GPS distance (meters)
- Configurable per school + per class
- Violations logged for audit (doesn't reject, flags as suspicious)

### **Input Validation**
- Zod schemas for all endpoints
- Sanitization against XSS/SQL injection
- Body size limit: 10KB

### **Security Headers**
- Helmet enabled (CSP, X-Frame-Options, etc.)
- CORS configured for client origin only
- HTTPS recommended for production

---

## 🗄️ Database Models

### **User**
|Field|Type|Index|Notes|
|-----|----|----|-----|
|`_id`|ObjectId|Primary|-|
|`name`|String|-|2-100 chars
|`email`|String|✓|Unique, lowercase|
|`password`|String|-|Hashed bcrypt, select: false|
|`role`|Enum|✓|superadmin, schooladmin, teacher|
|`schoolId`|Ref: School|✓|Never null|
|`approved`|Boolean|✓|Teachers need approval|
|`isActive`|Boolean|✓|Soft delete|
|`lastLogin`|Date|-|Audit trail|

### **Attendance**
|Field|Type|Index|Notes|
|-----|----|----|-----|
|`_id`|ObjectId|Primary|-|
|`studentId`|Ref: Student|✓|-|
|`classId`|Ref: Class|✓|-|
|`schoolId`|Ref: School|✓|Multi-tenancy enforcement|
|`sessionId`|Ref: AttendanceSession|✓|-|
|`status`|Enum|-|present, late, absent|
|`timestamp`|Date|✓|UTC when marked|
|`latitude`, `longitude`|Number|-|GPS coords|
|`distanceFromSchool`|Number|-|Meters, calculated|
|`suspiciousLocation`|Boolean|✓|Geofence violation flag|
|`sentNotification`|Boolean|-|Email sent flag|

### **AttendanceSession**
|Field|Type|Index|Notes|
|-----|----|----|-----|
|`_id`|ObjectId|Primary|-|
|`classId`|Ref: Class|✓|-|
|`schoolId`|Ref: School|✓|Multi-tenancy|
|`codeHash`|String|-|Bcrypt hashed|
|`expiresAt`|Date|✓|For cron queries|
|`active`|Boolean|✓|Set false when expired|
|`startedBy`|Ref: User|-|Who initiated|
|`startTime`|Date|-|For late threshold|
|`schoolLatitude`, `schoolLongitude`|Number|-|Frozen at session start|
|`allowedRadius`|Number|-|Frozen at session start|

### **Student**
|Field|Type|Index|Notes|
|-----|----|----|-----|
|`_id`|ObjectId|Primary|-|
|`name`|String|-|2-100 chars|
|`uid`|String|✓|Format: SCH-ABBR-0001, unique|
|`classId`|Ref: Class|✓|-|
|`schoolId`|Ref: School|✓|Multi-tenancy|
|`rollNumber`|String|-|School-specific identifier|
|`parentEmail`, `parentPhone`|String|-|Contact for notifications|
|`isActive`|Boolean|✓|Soft delete|

---

## 🔄 Cron Job

### **Auto-Absent Marking** (Every minute)

**What it does:**
1. Find all expired sessions (`expiresAt < now`)
2. For each session, find students in the class
3. Find who already marked attendance
4. Mark remaining students as "absent"
5. Close the session

**Safety Features:**
- ✅ Runs in a try-catch (doesn't crash app if it fails)
- ✅ Logs all errors separately per session
- ✅ Uses bulk insert for performance

---

## 🧪 Testing the System

### **1. Create School & Admin**
```bash
curl -X POST http://localhost:5000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@school.com",
    "password": "Test123!Pass",
    "schoolName": "Test School",
    "schoolAbbreviation": "TS",
    "schoolLatitude": 28.6139,
    "schoolLongitude": 77.209,
    "className": "Class 1"
  }'
```

### **2. Login**
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@school.com",
    "password": "Test123!Pass"
  }'
# Copy the returned JWT token
```

### **3. Create a Student** (via admin endpoint - to be created)
```bash
# UID format: SCH-TS-0001 (auto-generated)
# classCode: TS123456 (auto-generated)
```

### **4. Mark Attendance** (Public, no auth)
```bash
curl -X POST http://localhost:5000/api/v1/attendance/mark \
  -H "Content-Type: application/json" \
  -d '{
    "uid": "SCH-TS-0001",
    "classCode": "TS123456",
    "latitude": 28.6139,
    "longitude": 77.209
  }'
```

---

## 📊 Logging & Monitoring

### **Log Files**
- `logs/error.log` — Error-level only
- `logs/combined.log` — All levels
- Console output (styled) — Development only

### **Log Entries Include**
- Event type (ATTENDANCE_MARKED, GEOFENCE_VIOLATION, etc.)
- Request ID (for tracing)
- User ID (for audit)
- Timestamp & stack trace (errors)

---

## 🛠️ Configuration

Edit `.env` to customize:

| Variable | Default | Purpose |
|----------|---------|---------|
| `JWT_SECRET` | - | Must be 32+ chars, CHANGE in production |
| `MONGODB_URI` | localhost:27017 | MongoDB connection |
| `PRESENT_WINDOW_MINUTES` | 5 | Grace period for "present" status |
| `SESSION_DURATION_MINUTES` | 10 | Time before auto-absent |
| `ALLOWED_RADIUS` | 200 | Geofence radius in meters |
| `LOG_LEVEL` | info | winston log level |
| `NODE_ENV` | development | production / development |

---

## 🚨 Known Limitations & Future Work

### **Not Yet Implemented** (Out of scope for this refactor)
- [ ] Email notifications for late/absent (prepared in models, needs nodemailer setup)
- [ ] Teacher CRUD endpoints
- [ ] Admin analytics dashboard
- [ ] CSV export
- [ ] Webhook integrations
- [ ] Two-factor authentication
- [ ] Redis caching (currently using node-cache)

### **Recommendations for Production**
1. **Use Redis** instead of node-cache for distributed systems
2. **Enable HTTPS/TLS** (use nginx reverse proxy or AWS ALB)
3. **Rotate JWT_SECRET** regularly
4. **Monitor logs** via ELK stack or similar
5. **Set up alerting** for suspicious activity
6. **Test geofence** across different device GPS accuracies
7. **Run load tests** before deployment
8. **Backup MongoDB** daily

---

## 📝 Summary of Changes

| Category | Changes |
|----------|---------|
| **Utils** | Added haversine.js, generateCode.js, studentUidGenerator.js |
| **Models** | Added geofence fields, indexes, schoolId filters, immutable history |
| **Middlewares** | Created auth.js, rateLimiter.js, sanitize.js, errorHandler.js |
| **Controllers** | Fixed authController, attendanceController with validation |
| **Services** | Improved attendanceService, added caching, aggregations, audit logs |
| **Validations** | Updated Zod schemas with better messages |
| **Routes** | Fixed attendanceRoutes, added multi-tenancy checks |
| **Cron** | Improved error handling, bulk ops, logging |
| **Config** | Centralized settings, comments |
| **App/Server** | Added sanitize + errorHandler, graceful shutdown |

---

## ✅ Security Checklist

- [x] All queries filter by schoolId
- [x] JWT + role validation on protected routes
- [x] Passwords hashed with bcrypt (10 rounds)
- [x] Session codes hashed (bcryptjs)
- [x] Rate limiting on critical endpoints
- [x] Input validation (Zod)
- [x] XSS sanitization
- [x] Error messages don't leak internals
- [x] Request IDs for audit trails
- [x] HTTPS headers (Helmet)
- [x] CORS configured
- [x] Logging of suspicious activities
- [x] Graceful error handling (no unhandled rejections)

---

## 💬 Questions?

Refer to inline code comments (starting with `/**` or `//`) for detailed explanations of security & logic.

Example:
- Search for **MULTI-TENANCY** comments for school isolation logic
- Search for **GEOFENCE** comments for location validation
- Search for **SECURITY** comments for security considerations

---

**Happy coding! 🚀**
