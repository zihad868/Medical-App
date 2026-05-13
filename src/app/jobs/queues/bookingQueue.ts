import { Queue } from 'bullmq';
import { redis } from '../../../helpars/redisServer';

export interface BookingNotificationJobData {
  appointmentId: string;
  patientId: string;
  doctorId: string;
  clinicId: string;
  consultDate: Date;
  startTime: string;
  endTime: string;
  notificationType: '24_HOUR' | '3_HOUR';
}

// Create the booking notification queue
export const bookingNotificationQueue = new Queue<BookingNotificationJobData>(
  'booking-notifications',
  {
    connection: redis,
    defaultJobOptions: {
      removeOnComplete: {
        age: 24 * 3600, // Keep completed jobs for 24 hours
        count: 100, // Keep last 100 completed jobs
      },
      removeOnFail: {
        age: 7 * 24 * 3600, // Keep failed jobs for 7 days
      },
      attempts: 3, // Retry failed jobs 3 times
      backoff: {
        type: 'exponential',
        delay: 5000, // Start with 5 seconds delay
      },
    },
  }
);

// Graceful shutdown
process.on('SIGTERM', async () => {
  await bookingNotificationQueue.close();
});
