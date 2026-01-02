# API Testing Examples

## Setup

Base URL: `http://localhost:8003`

## 1. Authentication Flow

### Step 1: Send OTP
```bash
curl -X POST http://localhost:8003/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

### Step 2: Verify OTP (Check SMS/WhatsApp for OTP)
```bash
curl -X POST http://localhost:8003/api/v1/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "otp": "123456"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Save the accessToken for subsequent requests!**

---

## 2. Patient Flow

### Update Patient Profile (First Time - Complete Profile)
```bash
curl -X PATCH http://localhost:8003/api/v1/patient/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "fullName": "John Doe",
    "gender": "Male",
    "dateOfBirth": "1990-01-15",
    "country": "USA",
    "city": "New York",
    "address": "123 Main Street, Manhattan",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "wallet": 100.00
  }'
```

### Get Patient Profile
```bash
curl -X GET http://localhost:8003/api/v1/patient/profile \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Get Popular Doctors
```bash
curl -X GET "http://localhost:8003/api/v1/patient/doctors/popular?page=1&limit=10&city=New%20York" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Get Nearest Clinics
```bash
curl -X GET "http://localhost:8003/api/v1/patient/clinics/nearest?latitude=40.7128&longitude=-74.0060&page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 3. Doctor Flow

### Register as Doctor (New phone number, complete auth steps above)
After login with a new phone number:

### Update Doctor Profile
```bash
curl -X PATCH http://localhost:8003/api/v1/doctor/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "fullName": "Dr. Sarah Smith",
    "gender": "Female",
    "dateOfBirth": "1985-05-20",
    "country": "USA",
    "city": "Los Angeles",
    "address": "456 Medical Plaza, LA",
    "speciality": "Cardiology",
    "experience": "10 years",
    "licenseNumber": "MD12345678",
    "consultFee": 150.00,
    "wallet": 1000.00
  }'
```

### Add Working Hours
```bash
curl -X POST http://localhost:8003/api/v1/doctor/working-hours \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "day": "Monday",
    "slots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"],
    "capacity": 5
  }'
```

### Get Doctor Appointments
```bash
curl -X GET "http://localhost:8003/api/v1/doctor/appointments?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## 4. Clinic Flow

### Register as Clinic (New phone number, complete auth steps above)

### Update Clinic Profile
```bash
curl -X PATCH http://localhost:8003/api/v1/clinic/profile \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "fullName": "Main Clinic Admin",
    "country": "USA",
    "city": "Chicago",
    "address": "789 Health Boulevard",
    "managerName": "Jane Manager",
    "managerPhone": "+1234567899",
    "clinicName": "City Medical Center",
    "about": "Premier healthcare facility with state-of-the-art equipment",
    "contactPhone": "+1987654321",
    "location": "Downtown Chicago",
    "latitude": 41.8781,
    "longitude": -87.6298
  }'
```

### Add Clinic Specialist
```bash
curl -X POST http://localhost:8003/api/v1/clinic/specialists \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "image": "https://example.com/cardiology.png",
    "specialistDetails": "Cardiology Department - Expert heart care with advanced diagnostics"
  }'
```

### Add Clinic Insurance
```bash
curl -X POST http://localhost:8003/api/v1/clinic/insurances \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "image": "https://example.com/blue-cross.png",
    "insuranceDetails": "Blue Cross Blue Shield - All plans accepted"
  }'
```

### Add Photo Gallery
```bash
curl -X POST http://localhost:8003/api/v1/clinic/galleries \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "image": [
      "https://example.com/clinic-reception.jpg",
      "https://example.com/clinic-room1.jpg",
      "https://example.com/clinic-equipment.jpg"
    ]
  }'
```

---

## 5. Booking Flow

### Create Appointment (As Patient)
```bash
curl -X POST http://localhost:8003/api/v1/booking \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer PATIENT_ACCESS_TOKEN" \
  -d '{
    "clinicId": "clinic_user_id_here",
    "doctorId": "doctor_user_id_here",
    "date": "2026-01-15",
    "time": "10:00"
  }'
```

### Get My Bookings (Works for Patient, Doctor, or Clinic)
```bash
curl -X GET "http://localhost:8003/api/v1/booking?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

### Update Booking Status (As Clinic)
```bash
curl -X PATCH http://localhost:8003/api/v1/clinic/bookings/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer CLINIC_ACCESS_TOKEN" \
  -d '{
    "bookingId": "booking_id_here",
    "status": "INPROGRESS"
  }'
```

---

## 6. Rating Flow

### Rate a Doctor (As Patient - After Completed Appointment)
```bash
curl -X POST http://localhost:8003/api/v1/rating \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer PATIENT_ACCESS_TOKEN" \
  -d '{
    "doctorId": "doctor_user_id_here",
    "rating": 4.5
  }'
```

### Get Doctor Ratings (Public)
```bash
curl -X GET http://localhost:8003/api/v1/rating/doctor/doctor_user_id_here
```

---

## 7. Referral Flow

### Get My Referral Code
```bash
curl -X GET http://localhost:8003/api/v1/referral/code \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "referralCode": "REF12345678"
  }
}
```

### Create Referral (Refer a Friend)
```bash
curl -X POST http://localhost:8003/api/v1/referral \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "referredPhone": "+1234567891"
  }'
```

### Get My Referrals
```bash
curl -X GET "http://localhost:8003/api/v1/referral/my-referrals?page=1&limit=10" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Testing with Postman

1. **Import Base URL**: Set `{{baseUrl}}` = `http://localhost:8003`

2. **Create Environment Variables**:
   - `baseUrl`: http://localhost:8003
   - `patientToken`: (save after patient login)
   - `doctorToken`: (save after doctor login)
   - `clinicToken`: (save after clinic login)

3. **Test Flow**:
   1. Send OTP → Get OTP from Twilio/WhatsApp
   2. Verify OTP → Save accessToken
   3. Complete profile based on role
   4. Test role-specific APIs

---

## Important Notes

1. **Phone Numbers**: Must be in E.164 format (e.g., +1234567890)
2. **OTP**: Check your SMS or WhatsApp (expires in 5 minutes)
3. **Tokens**: Access token expires in 1 day, use refresh token to get new one
4. **Profile Completion**: Required before using most features
5. **Booking**: Doctor must have working hours set for the selected day/time
6. **Rating**: Only possible after a COMPLETE appointment

---

## Quick Test Sequence

For a complete end-to-end test:

1. **Register 3 users** (Patient, Doctor, Clinic) with different phone numbers
2. **Complete profiles** for all three
3. **Doctor**: Add working hours
4. **Doctor**: Link to a clinic (update profile with clinicId)
5. **Clinic**: Add specialists, insurance, gallery
6. **Patient**: Search for doctors
7. **Patient**: Create a booking
8. **Clinic**: Update booking status to INPROGRESS → COMPLETE
9. **Patient**: Rate the doctor
10. **Any user**: Get referral code and refer a friend
