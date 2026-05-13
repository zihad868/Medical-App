import { bookingNotificationQueue } from '../queues/bookingQueue';
import { redis } from '../../../helpars/redisServer';
import { BookingStatus } from '@prisma/client';

const REDIS_BOOKING_PREFIX = 'booking:scheduled:';

interface ScheduleNotificationParams {
  appointmentId: string;
  patientId: string;
  doctorId: string;
  clinicId: string;
  consultDate: Date;
  startTime: string;
  endTime: string;
  status: BookingStatus;
}

/**
 * Calculate delay in milliseconds for notification
 */
function calculateDelay(consultDate: Date, startTime: string, hoursBeforeAppointment: number): number {
  // Parse the consultation date and time
  const [hours, minutes] = startTime.split(':').map(Number);
  const appointmentDateTime = new Date(consultDate);
  appointmentDateTime.setHours(hours, minutes, 0, 0);

  // Calculate notification time (X hours before appointment)
  const notificationTime = new Date(appointmentDateTime.getTime() - hoursBeforeAppointment * 60 * 60 * 1000);
  
  // Calculate delay from now
  const now = new Date();
  const delay = notificationTime.getTime() - now.getTime();

  return Math.max(0, delay); // Return 0 if time has already passed
}

/**
 * Schedule notifications for a confirmed booking
 */
export async function scheduleBookingNotifications(params: ScheduleNotificationParams): Promise<void> {
  const { appointmentId, patientId, doctorId, clinicId, consultDate, startTime, endTime, status } = params;

  // Only schedule notifications for CONFIRMED appointments
  if (status !== BookingStatus.CONFIRMED) {
    console.log(`⚠️ Appointment ${appointmentId} is not confirmed, skipping notification scheduling`);
    return;
  }

  try {
    // Calculate delays for 24-hour and 3-hour notifications
    const delay24Hours = calculateDelay(new Date(consultDate), startTime, 24);
    const delay3Hours = calculateDelay(new Date(consultDate), startTime, 3);

    const jobIds: string[] = [];

    // Schedule 24-hour notification if it's in the future
    if (delay24Hours > 0) {
      const job24h = await bookingNotificationQueue.add(
        '24-hour-reminder',
        {
          appointmentId,
          patientId,
          doctorId,
          clinicId,
          consultDate: new Date(consultDate),
          startTime,
          endTime,
          notificationType: '24_HOUR',
        },
        {
          delay: delay24Hours,
          jobId: `${appointmentId}:24h`, // Unique job ID
        }
      );
      jobIds.push(job24h.id!);
      console.log(`📅 Scheduled 24-hour notification for appointment ${appointmentId} (delay: ${Math.round(delay24Hours / 1000 / 60)} minutes)`);
    }

    // Schedule 3-hour notification if it's in the future
    if (delay3Hours > 0) {
      const job3h = await bookingNotificationQueue.add(
        '3-hour-reminder',
        {
          appointmentId,
          patientId,
          doctorId,
          clinicId,
          consultDate: new Date(consultDate),
          startTime,
          endTime,
          notificationType: '3_HOUR',
        },
        {
          delay: delay3Hours,
          jobId: `${appointmentId}:3h`, // Unique job ID
        }
      );
      jobIds.push(job3h.id!);
      console.log(`📅 Scheduled 3-hour notification for appointment ${appointmentId} (delay: ${Math.round(delay3Hours / 1000 / 60)} minutes)`);
    }

    // Store job IDs in Redis for later cancellation if needed
    if (jobIds.length > 0) {
      await redis.set(
        `${REDIS_BOOKING_PREFIX}${appointmentId}`,
        JSON.stringify(jobIds),
        'EX',
        7 * 24 * 60 * 60 // Expire after 7 days
      );
    }
  } catch (error) {
    console.error(`Error scheduling notifications for appointment ${appointmentId}:`, error);
    throw error;
  }
}

/**
 * Cancel scheduled notifications for a booking (when cancelled or completed)
 */
export async function cancelBookingNotifications(appointmentId: string): Promise<void> {
  try {
    // Get job IDs from Redis
    const jobIdsJson = await redis.get(`${REDIS_BOOKING_PREFIX}${appointmentId}`);
    
    if (!jobIdsJson) {
      console.log(`⚠️ No scheduled notifications found for appointment ${appointmentId}`);
      return;
    }

    const jobIds: string[] = JSON.parse(jobIdsJson);

    // Remove all scheduled jobs
    await Promise.all(
      jobIds.map(async (jobId) => {
        try {
          const job = await bookingNotificationQueue.getJob(jobId);
          if (job) {
            await job.remove();
            console.log(`🗑️ Removed notification job ${jobId} for appointment ${appointmentId}`);
          }
        } catch (error) {
          console.error(`Error removing job ${jobId}:`, error);
        }
      })
    );

    // Remove from Redis
    await redis.del(`${REDIS_BOOKING_PREFIX}${appointmentId}`);
    console.log(`✅ Cancelled all notifications for appointment ${appointmentId}`);
  } catch (error) {
    console.error(`Error cancelling notifications for appointment ${appointmentId}:`, error);
    throw error;
  }
}

/**
 * Clean up expired appointments from Redis
 * This should be called periodically (e.g., via cron job)
 */
export async function cleanupExpiredBookings(): Promise<void> {
  try {
    const keys = await redis.keys(`${REDIS_BOOKING_PREFIX}*`);
    console.log(`🧹 Cleaning up ${keys.length} booking entries from Redis`);
    
    if (keys.length > 0) {
      // Redis will auto-expire keys, but we can manually clean up if needed
      // This is just for logging purposes
    }
  } catch (error) {
    console.error('Error cleaning up expired bookings:', error);
  }
}

export const BookingSchedulerService = {
  scheduleBookingNotifications,
  cancelBookingNotifications,
  cleanupExpiredBookings,
};
