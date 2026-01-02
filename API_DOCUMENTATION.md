# Medical App API Documentation

## Overview
This is a comprehensive medical application backend with three user roles: **Patient**, **Doctor**, and **Clinic**. The system uses phone-based OTP authentication via Twilio (SMS + WhatsApp).

## Base URL
```
http://localhost:8003
```

## Authentication Flow

### 1. Send OTP (Login/Registration)
**POST** `/api/v1/auth/send-otp`

**Body:**
```json
{
  "phoneNumber": "+1234567890",
  "referralCode": "REF12345678" // optional
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

### 2. Verify OTP
**POST** `/api/v1/auth/verify-otp`

**Body:**
```json
{
  "phoneNumber": "+1234567890",
  "otp": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI..."
  }
}
```

### 3. Refresh Token
**POST** `/api/v1/auth/refresh-token`

**Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI..."
}
```

## Patient APIs

### Update Patient Profile
**PATCH** `/api/v1/patient/profile`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "fullName": "John Doe",
  "gender": "Male",
  "dateOfBirth": "1990-01-15",
  "country": "USA",
  "city": "New York",
  "address": "123 Main St",
  "latitude": 40.7128,
  "longitude": -74.0060,
  "wallet": 100.00
}
```

### Get Patient Profile
**GET** `/api/v1/patient/profile`

**Headers:** `Authorization: Bearer <accessToken>`

### Get Popular Doctors
**GET** `/api/v1/patient/doctors/popular`

**Headers:** `Authorization: Bearer <accessToken>`

**Query Parameters:**
- `page`: number (default: 1)
- `limit`: number (default: 10)
- `rating`: number (filter by minimum rating)
- `consultFee`: number (filter by maximum consult fee)
- `city`: string
- `country`: string

### Get Nearest Clinics
**GET** `/api/v1/patient/clinics/nearest`

**Headers:** `Authorization: Bearer <accessToken>`

**Query Parameters:**
- `page`: number
- `limit`: number
- `latitude`: number (user's current latitude)
- `longitude`: number (user's current longitude)

## Doctor APIs

### Update Doctor Profile
**PATCH** `/api/v1/doctor/profile`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "fullName": "Dr. Sarah Smith",
  "gender": "Female",
  "dateOfBirth": "1985-05-20",
  "country": "USA",
  "city": "Los Angeles",
  "address": "456 Medical Plaza",
  "speciality": "Cardiology",
  "experience": "10 years",
  "licenseNumber": "MD12345678",
  "consultFee": 150.00,
  "clinicId": "clinic_user_id_here",
  "wallet": 1000.00
}
```

### Get Doctor Profile
**GET** `/api/v1/doctor/profile`

**Headers:** `Authorization: Bearer <accessToken>`

### Add Working Hours
**POST** `/api/v1/doctor/working-hours`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "day": "Monday",
  "slots": ["09:00", "10:00", "11:00", "14:00", "15:00"],
  "capacity": 5
}
```

### Get Doctor Appointments
**GET** `/api/v1/doctor/appointments`

**Headers:** `Authorization: Bearer <accessToken>`

**Query Parameters:**
- `page`: number
- `limit`: number
- `sortBy`: string (e.g., "date")
- `sortOrder`: "asc" | "desc"

## Clinic APIs

### Update Clinic Profile
**PATCH** `/api/v1/clinic/profile`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "fullName": "Main Clinic Admin",
  "country": "USA",
  "city": "Chicago",
  "address": "789 Health Blvd",
  "managerName": "Jane Manager",
  "managerPhone": "+1234567890",
  "logo": "https://example.com/logo.png",
  "clinicName": "City Medical Center",
  "about": "Premier healthcare facility...",
  "contactPhone": "+1987654321",
  "location": "Downtown Chicago",
  "latitude": 41.8781,
  "longitude": -87.6298
}
```

### Get Clinic Profile
**GET** `/api/v1/clinic/profile`

**Headers:** `Authorization: Bearer <accessToken>`

### Clinic Specialists

#### Create Specialist
**POST** `/api/v1/clinic/specialists`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "image": "https://example.com/specialist.png",
  "specialistDetails": "Cardiology Department - Expert heart care"
}
```

#### Get Specialists
**GET** `/api/v1/clinic/specialists`

**Headers:** `Authorization: Bearer <accessToken>`

### Clinic Insurance

#### Create Insurance
**POST** `/api/v1/clinic/insurances`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "image": "https://example.com/insurance-logo.png",
  "insuranceDetails": "Blue Cross Blue Shield accepted"
}
```

#### Get Insurances
**GET** `/api/v1/clinic/insurances`

**Headers:** `Authorization: Bearer <accessToken>`

### Photo Gallery

#### Create Gallery
**POST** `/api/v1/clinic/galleries`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "image": [
    "https://example.com/photo1.png",
    "https://example.com/photo2.png",
    "https://example.com/photo3.png"
  ]
}
```

#### Get Galleries
**GET** `/api/v1/clinic/galleries`

**Headers:** `Authorization: Bearer <accessToken>`

### Update Booking Status
**PATCH** `/api/v1/clinic/bookings/status`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "bookingId": "booking_id_here",
  "status": "INPROGRESS" // PENDING | INPROGRESS | COMPLETE
}
```

## Booking APIs

### Create Booking
**POST** `/api/v1/booking`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "clinicId": "clinic_user_id",
  "doctorId": "doctor_user_id",
  "date": "2026-01-15",
  "time": "10:00"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "booking_id",
    "serialNumber": 3,
    "status": "PENDING",
    ...
  }
}
```

### Get Bookings
**GET** `/api/v1/booking`

**Headers:** `Authorization: Bearer <accessToken>`

**Query Parameters:**
- `page`: number
- `limit`: number
- `sortBy`: string
- `sortOrder`: "asc" | "desc"

## Rating APIs

### Create Rating
**POST** `/api/v1/rating`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "doctorId": "doctor_user_id",
  "rating": 4.5
}
```

**Note:** Patient must have a completed appointment with the doctor to rate them.

### Get Doctor Ratings
**GET** `/api/v1/rating/doctor/:doctorId`

**Response:**
```json
{
  "success": true,
  "data": {
    "averageRating": 4.3,
    "ratings": [
      {
        "id": "rating_id",
        "rating": 5,
        "patient": {...},
        "createdAt": "..."
      }
    ]
  }
}
```

## Referral APIs

### Get Referral Code
**GET** `/api/v1/referral/code`

**Headers:** `Authorization: Bearer <accessToken>`

**Response:**
```json
{
  "success": true,
  "data": {
    "referralCode": "REF12345678"
  }
}
```

### Create Referral
**POST** `/api/v1/referral`

**Headers:** `Authorization: Bearer <accessToken>`

**Body:**
```json
{
  "referredPhone": "+1234567890"
}
```

### Get My Referrals
**GET** `/api/v1/referral/my-referrals`

**Headers:** `Authorization: Bearer <accessToken>`

**Query Parameters:**
- `page`: number
- `limit`: number

## User Roles

- **PATIENT**: Can book appointments, rate doctors, view doctors and clinics
- **DOCTOR**: Can manage profile, set working hours, view appointments
- **CLINIC**: Can manage clinic details, specialists, insurance, photo gallery, update booking status
- **ADMIN**: (Can be added for admin operations)

## Common Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {...},
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 100
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errorMessages": [
    {
      "path": "fieldName",
      "message": "Validation error message"
    }
  ]
}
```

## Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `500` - Internal Server Error

## Twilio Configuration

The system sends OTP via both SMS and WhatsApp using Twilio. Ensure the following environment variables are set:

```
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
```

## Notes

1. All authenticated routes require `Authorization: Bearer <accessToken>` header
2. Phone numbers should be in E.164 format (e.g., +1234567890)
3. OTP expires after 5 minutes
4. Access tokens expire after 1 day (configurable)
5. Refresh tokens expire after 7 days (configurable)
6. Profile must be completed before accessing most features
7. Booking requires doctor to have set working hours for the selected day/time
8. Rating requires a completed appointment between patient and doctor
