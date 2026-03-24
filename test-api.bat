@echo off
REM Test script for Attendance System Backend API
REM Run this from PowerShell: .\test-api.bat

setlocal enabledelayedexpansion

set BASE_URL=http://localhost:5000/api/v1
set TOKEN=

echo.
echo ============================================
echo  ATTENDANCE SYSTEM - API TEST
echo ============================================
echo.

REM Test 1: Health Check
echo [TEST 1] Health Check (No Auth Required)
echo.
curl -s -X GET "%BASE_URL:~0,-6%/health" -H "Content-Type: application/json" | findstr /R . && echo. || echo FAILED
echo.

REM Test 2: Signup (Create School + Admin)
echo [TEST 2] Signup - Create School
echo.
curl -s -X POST "%BASE_URL%/auth/signup" ^
  -H "Content-Type: application/json" ^
  -d "{ \"name\": \"John Admin\", \"email\": \"admin@testschool.com\", \"password\": \"TestPass123\", \"schoolName\": \"Test School\", \"schoolAbbreviation\": \"TS\", \"schoolLatitude\": 28.6139, \"schoolLongitude\": 77.209, \"className\": \"Class 1A\" }"
echo.
echo.

REM Test 3: Login
echo [TEST 3] Login - Get JWT Token
echo.
curl -s -X POST "%BASE_URL%/auth/login" ^
  -H "Content-Type: application/json" ^
  -d "{ \"email\": \"admin@testschool.com\", \"password\": \"TestPass123\" }"
echo.
echo.

REM Test 4: Mark Attendance (Public Endpoint)
echo [TEST 4] Mark Attendance (No Auth Required)
echo.
echo NOTE: Replace UID and classCode with actual values from database
echo.
curl -s -X POST "%BASE_URL%/attendance/mark" ^
  -H "Content-Type: application/json" ^
  -d "{ \"uid\": \"SCH-TS-0001\", \"classCode\": \"TS123456\", \"latitude\": 28.6139, \"longitude\": 77.209 }"
echo.
echo.

echo ============================================
echo  Tests Complete
echo ============================================
pause
