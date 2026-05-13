import cron from 'node-cron';
import { BookingSchedulerService } from '../services/bookingScheduler.service';
import prisma from '../../../shared/prisma';
import { BookingStatus } from '@prisma/client';

/**
 * Cron job to clean up expired bookings and their scheduled notifications
 * Runs every day at 2:00 AM
 */
export function initializeBookingCleanupCron() {
  // Run daily at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('🧹 Running booking cleanup cron job...');
    
    try {
      // Find all completed or cancelled appointments from the past
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const expiredBookings = await prisma.bookingAppointment.findMany({
        where: {
          consultDate: {
            lt: yesterday,
          },
          status: {
            in: [BookingStatus.COMPLETE, BookingStatus.CANCELLED],
          },
        },
        select: {
          id: true,
        },
      });

      console.log(`Found ${expiredBookings.length} expired bookings to clean up`);

      // Cancel any remaining scheduled notifications for these bookings
      for (const booking of expiredBookings) {
        try {
          await BookingSchedulerService.cancelBookingNotifications(booking.id);
        } catch (error) {
          console.error(`Error cleaning up booking ${booking.id}:`, error);
        }
      }

      // Clean up any orphaned Redis entries
      await BookingSchedulerService.cleanupExpiredBookings();

      console.log('✅ Booking cleanup completed successfully');
    } catch (error) {
      console.error('❌ Error during booking cleanup:', error);
    }
  });

  console.log('📅 Booking cleanup cron job initialized (runs daily at 2:00 AM)');
}

/**
 * Cron job to check for appointments that have passed and should be auto-completed
 * Runs every hour
 */
export function initializeAutoCompleteCron() {
  // Run every hour
  cron.schedule('0 * * * *', async () => {
    console.log('🔄 Running auto-complete cron job...');
    
    try {
      const now = new Date();
      
      // Find appointments that have passed and are still in CONFIRMED or INPROGRESS status
      const pastAppointments = await prisma.bookingAppointment.findMany({
        where: {
          consultDate: {
            lt: now,
          },
          status: {
            in: [BookingStatus.CONFIRMED, BookingStatus.INPROGRESS],
          },
        },
        select: {
          id: true,
          consultDate: true,
          endTime: true,
        },
      });

      console.log(`Found ${pastAppointments.length} past appointments to check`);

      for (const appointment of pastAppointments) {
        try {
          // Parse end time and check if it has passed
          const [hours, minutes] = (appointment.endTime || '00:00').split(':').map(Number);
          const appointmentEndTime = new Date(appointment.consultDate);
          appointmentEndTime.setHours(hours, minutes, 0, 0);

          // If appointment end time has passed, auto-complete it
          if (appointmentEndTime < now) {
            await prisma.bookingAppointment.update({
              where: { id: appointment.id },
              data: { status: BookingStatus.COMPLETE },
            });

            // Cancel any remaining notifications
            await BookingSchedulerService.cancelBookingNotifications(appointment.id);

            console.log(`✅ Auto-completed appointment ${appointment.id}`);
          }
        } catch (error) {
          console.error(`Error auto-completing appointment ${appointment.id}:`, error);
        }
      }

      console.log('✅ Auto-complete cron job completed');
    } catch (error) {
      console.error('❌ Error during auto-complete:', error);
    }
  });

  console.log('📅 Auto-complete cron job initialized (runs every hour)');
}

// Initialize all booking-related cron jobs
export function initializeBookingCronJobs() {
  initializeBookingCleanupCron();
  initializeAutoCompleteCron();
}
