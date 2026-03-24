# API Testing Guide

## Quick Start Testing

### 1. Start Server
```powershell
npm run dev
```

Wait for:
```
Server running on port 5000 in development mode
MongoDB Connected
```

---

## Test Endpoints with CURL

### Test 1: Health Check (No Auth)
```powershell
curl -X GET http://localhost:5000/health
```

**Expected Response (200):**
```json
{
  "status": "ok",
  "timestamp": "2024-03-23T10:30:45.123Z"
}
```

---

### Test 2: Signup - Create School & Admin
```powershell
curl -X POST http://localhost:5000/api/v1/auth/signup `
  -H "Content-Type: application/json" `
  -d @- << EOF
{
  "name": "John Smith",
  "email": "admin@testschool.com",
  "password": "TestPass123!",
  "schoolName": "Test School",
  "schoolAbbreviation": "TS",
  "schoolLatitude": 28.6139,
  "schoolLongitude": 77.209,
  "className": "Class 10-A"
}
EOF
```

**Expected Response (201):**
```json
{
  "success": true,
  "message": "School and admin account created. Please log in.",
  "school": {
    "id": "507f1f77bcf86cd799439011",
    "name": "Test School",
    "abbreviation": "TS"
  }
}
```

---

### Test 3: Login - Get JWT Token
```powershell
curl -X POST http://localhost:5000/api/v1/auth/login `
  -H "Content-Type: application/json" `
  -d @- << EOF
{
  "email": "admin@testschool.com",
  "password": "TestPass123!"
}
EOF
```

**Expected Response (200):**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Smith",
    "email": "admin@testschool.com",
    "role": "schooladmin",
    "schoolId": "507f1f77bcf86cd799439012",
    "schoolName": "Test School"
  }
}
```

**⭐ Copy the `token` value for next tests**

---

### Test 4: Mark Attendance (Public - No Auth)

First, you need to get a real student UID from the database.  
For now, this will demonstrate the format:

```powershell
curl -X POST http://localhost:5000/api/v1/attendance/mark `
  -H "Content-Type: application/json" `
  -d @- << EOF
{
  "uid": "SCH-TS-0001",
  "classCode": "TS123456",
  "latitude": 28.6139,
  "longitude": 77.209
}
EOF
```

**Expected Response (201) - If student exists:**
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

**Expected Error (404) - If student doesn't exist:**
```json
{
  "success": false,
  "message": "Invalid student UID"
}
```

---

### Test 5: Get Attendance Summary (Protected)

```powershell
# Replace TOKEN with value from Test 3
curl -X GET "http://localhost:5000/api/v1/attendance/summary?classId=507f1f77&page=1&limit=10" `
  -H "Authorization: Bearer TOKEN" `
  -H "Content-Type: application/json"
```

**Expected Response (200):**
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
    }
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "limit": 10,
    "pages": 5
  }
}
```

---

## Using Postman (GUI Alternative)

1. Download [Postman](https://www.postman.com/downloads/)
2. Create new requests:
   - Method: `POST`
   - URL: `http://localhost:5000/api/v1/auth/login`
   - Body (JSON): 
     ```json
     {
       "email": "admin@testschool.com",
       "password": "TestPass123!"
     }
     ```
3. For protected endpoints, add header:
   - Key: `Authorization`
   - Value: `Bearer <your-token>`

---

## Troubleshooting

### Problem: "Cannot find MongoDB connection"
**Solution:** Update `.env`:
```env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/attendance?retryWrites=true&w=majority
```
(Get this from MongoDB Atlas)

### Problem: "Port 5000 already in use"
**Solution:** Change .env:
```env
PORT=5001
```

### Problem: "CORS error in browser"
**Solution:** Ensure `.env` has correct CLIENT_URL:
```env
CLIENT_URL=http://localhost:3000
```

### Problem: "Invalid token"
**Solution:** Ensure token format is correct:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiI...
```

---

## Next Steps

1. ✅ Setup MongoDB (Atlas or local)
2. ✅ Run `npm run dev`
3. ✅ Run signup curl command
4. ✅ Copy JWT token from login
5. ✅ Test protected endpoints with token
6. ✅ Check `logs/combined.log` for detailed output

---

## File Structure for Database Queries

After signup, check MongoDB for created data:

```
schools/
├── _id: ObjectId
├── name: "Test School"
├── abbreviation: "TS"
├── latitude: 28.6139
├── longitude: 77.209

users/
├── _id: ObjectId
├── name: "John Smith"
├── email: "admin@testschool.com"
├── role: "schooladmin"
├── schoolId: ObjectId (ref to school)

classes/
├── _id: ObjectId
├── name: "Class 10-A"
├── classCode: "TS123456"
├── teacherId: ObjectId (ref to user)
├── schoolId: ObjectId (ref to school)
├── latitude: 28.6139
├── longitude: 77.209
```

Happy Testing! 🚀
