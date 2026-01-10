import admin from "../../../helpars/firebase/firebase";
import { IPaginationOptions } from "../../../interfaces/paginations";
import prisma from "../../../shared/prisma";

const DoctorNotification = async (
    appointmentId: string,
    doctorId: string,
    notificationType: string,
    fcmToken?: string
) => {
  console.log("Sending doctor notification...");

    await prisma.doctorNotification.create({
        data: {
            doctorId,
            notificationType,
            bookingAppointmentId: appointmentId,
        }
    })

  if (!fcmToken) {
    console.log("FCM token is null");
    return { success: false, message: "FCM token is null" };
    }
    

  const message = {
    notification: {
      title: `${notificationType}`,
      body: "",
    },
    data: {
      appointmentId,
      notificationType,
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
            title: `${notificationType}`,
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


const getDoctorNotification = (doctorId: string, pagination: IPaginationOptions) => {

}

export const Notification = {
    DoctorNotification
}