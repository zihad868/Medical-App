// Import workers to start them
import './workers/bookingWorker';

// Import and initialize cron jobs
import { initializeBookingCronJobs } from './cron/bookingCron';

// Export queues and services
export { bookingNotificationQueue } from './queues/bookingQueue';
export { bookingNotificationWorker } from './workers/bookingWorker';
export { BookingSchedulerService } from './services/bookingScheduler.service';

// Initialize cron jobs
initializeBookingCronJobs();

console.log('🚀 Job queues, workers, and cron jobs initialized');
