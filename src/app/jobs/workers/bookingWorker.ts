import { Worker, Job } from 'bullmq';
import { redis } from '../../../helpars/redisServer';
import { BookingNotificationJobData } from '../queues/bookingQueue';
import prisma from '../../../shared/prisma';
import { BookingStatus } from '@prisma/client';

// Send notification function (you can customize this based on your notification system)
async function sendNotification(
  patientId: string,
  doctorId: string,
  clinicId: string,
  appointmentId: string,
  notificationType: '24_HOUR' | '3_HOUR',
  consultDate: Date,
  startTime: string
) {
  try {
    // Fetch patient, doctor, and clinic details with their user information
    const [patient, doctor, clinic] = await Promise.all([
      prisma.patient.findUnique({ 
        where: { id: patientId },
        include: { user: true }
      }),
      prisma.doctor.findUnique({ 
        where: { id: doctorId },
        include: { user: true }
      }),
      prisma.clinic.findUnique({ 
        where: { id: clinicId },
        include: { user: true }
      }),
    ]);

    if (!patient || !doctor || !clinic) {
      console.error('Missing patient, doctor, or clinic data');
      return;
    }

    const timeBeforeAppointment = notificationType === '24_HOUR' ? '24 hours' : '3 hours';
    const message = `You have an appointment with Dr. ${doctor.user.fullName || 'Doctor'} at ${clinic.clinicName || 'Clinic'} in ${timeBeforeAppointment}. Date: ${new Date(consultDate).toLocaleDateString()}, Time: ${startTime}`;
    
    // Create notifications for doctor, clinic, and patient
    await Promise.all([
      // Doctor notification
      prisma.doctorNotification.create({
        data: {
          doctorId,
          bookingAppointmentId: appointmentId,
          notificationType: `APPOINTMENT_REMINDER_${notificationType}`,
        },
      }),
      // Clinic notification
      prisma.clinicNotification.create({
        data: {
          clinicId,
          bookingAppointmentId: appointmentId,
          notificationType: `APPOINTMENT_REMINDER_${notificationType}`,
        },
      }),
      // Patient notification
      prisma.patientNotification.create({
        data: {
          patientId,
          bookingAppointmentId: appointmentId,
          notificationType: `APPOINTMENT_REMINDER_${notificationType}`,
          title: 'Appointment Reminder',
          description: message,
        },
      }),
    ]);

    // TODO: Send push notification, email, or SMS to patient here
    // You can use Firebase Cloud Messaging (FCM) if fcmToken is available
    if (patient.user.fcmToken) {
      // Send FCM notification
      console.log(`📱 Would send FCM to patient: ${message}`);
    }

    // You can also send email, SMS, or push notifications here
    console.log(
      `✅ Notification sent to patient ${patientId} for appointment ${appointmentId} (${timeBeforeAppointment} reminder)`
    );
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error; // Re-throw to trigger retry
  }
}

// Worker to process booking notification jobs
export const bookingNotificationWorker = new Worker<BookingNotificationJobData>(
  'booking-notifications',
  async (job: Job<BookingNotificationJobData>) => {
    const {
      appointmentId,
      patientId,
      doctorId,
      clinicId,
      consultDate,
      startTime,
      endTime,
      notificationType,
    } = job.data;

    console.log(
      `📨 Processing ${notificationType} notification for appointment ${appointmentId}`
    );

    // Check if appointment still exists and is confirmed
    const appointment = await prisma.bookingAppointment.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      console.log(`⚠️ Appointment ${appointmentId} not found, skipping notification`);
      return { status: 'skipped', reason: 'appointment_not_found' };
    }

    if (appointment.status !== BookingStatus.CONFIRMED) {
      console.log(
        `⚠️ Appointment ${appointmentId} is not confirmed (status: ${appointment.status}), skipping notification`
      );
      return { status: 'skipped', reason: 'appointment_not_confirmed' };
    }

    // Send the notification
    await sendNotification(
      patientId,
      doctorId,
      clinicId,
      appointmentId,
      notificationType,
      consultDate,
      startTime
    );

    return { status: 'success', notificationType, appointmentId };
  },
  {
    connection: redis,
    concurrency: 10, // Process up to 10 jobs concurrently
    limiter: {
      max: 100, // Maximum 100 jobs
      duration: 60000, // per 60 seconds (rate limiting)
    },
  }
);

// Event listeners for monitoring
bookingNotificationWorker.on('completed', (job) => {
  console.log(`✅ Job ${job.id} completed successfully`);
});

bookingNotificationWorker.on('failed', (job, err) => {
  console.error(`❌ Job ${job?.id} failed:`, err.message);
});

bookingNotificationWorker.on('error', (err) => {
  console.error('❌ Worker error:', err);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  await bookingNotificationWorker.close();
});
