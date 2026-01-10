import admin from "../../../helpars/firebase/firebase";
import prisma from "../../../shared/prisma";

const DoctorNotification = async (
    appointmentId: string,
    doctorId: string,
    appointmentTitle: string,
    notificationType: string,
    receiverId: string,
    fcmToken?: string
) => {
  console.log("Sending doctor notification...");

  if (!fcmToken) {
    console.log("FCM token is null");
    return { success: false, message: "FCM token is null" };
    }
    
    await prisma.doctorNotification.create({
        data: {
            doctorId,
            notificationType,
            bookingAppointmentId: appointmentId,
        }
    })

  const message = {
    notification: {
      title: `${appointmentTitle} is calling`,
      body: "Tap to answer the call",
    },
    data: {
      appointmentId,
      notificationType,
      appointmentTitle,
      receiverId,
    },
    android: {
      notification: {
        channelId: "default_channel",
        sound: "notification_sound",
        priority: "high" as const,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "notification_sound.aiff",
          alert: {
            title: `${appointmentTitle}`,
            body: `${notificationType}`,
          },
          category: "CALL_CATEGORY",
        },
      },
    },
    token: fcmToken,
  };

  try {
    const response = await admin.messaging().send(message);
    console.log("FCM notification sent:", response);
    return { success: true, message: "Notification sent", response };
  } catch (error) {
    console.error("FCM send error:", error);
    return { success: false, message: "Notification failed", error };
  }
};


export const Notification = {
    DoctorNotification
}