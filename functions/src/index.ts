import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { differenceInHours } from 'date-fns';

admin.initializeApp();

/**
 * Hourly CRON job to check upcoming appointments and send multi-stage notifications.
 * Triggered at the start of every hour.
 */
export const checkUpcomingAppointments = functions.pubsub.schedule('0 * * * *')
  .onRun(async (context) => {
    const db = admin.firestore();
    const now = admin.firestore.Timestamp.now().toDate();
    
    // Check appointments in the next 25 hours (to cover T-24, T-12, T-6)
    const tomorrow = new Date(now.getTime() + 25 * 60 * 60 * 1000);
    
    const appointmentsSnap = await db.collection('appointments')
      .where('dateTime', '>=', admin.firestore.Timestamp.fromDate(now))
      .where('dateTime', '<=', admin.firestore.Timestamp.fromDate(tomorrow))
      .get();

    if (appointmentsSnap.empty) {
      console.log('No appointments in the immediate window.');
      return null;
    }

    const promises: Promise<any>[] = [];

    for (const doc of appointmentsSnap.docs) {
      const appData = doc.data();
      const appDate = appData.dateTime.toDate();
      const hoursUntil = differenceInHours(appDate, now);
      
      let message = '';
      let targetStage = 0;

      // Logic for T-24, T-12, T-6 staging
      if (hoursUntil === 24) {
        message = `Your appointment with ${appData.docName} is tomorrow. Prepare your reports!`;
        targetStage = 24;
      } else if (hoursUntil === 12) {
        message = `Reminder: Appointment with ${appData.docName} in 12 hours.`;
        targetStage = 12;
      } else if (hoursUntil === 6) {
        message = `Final Reminder: Your appointment with ${appData.docName} is in 6 hours. Check your commute time.`;
        targetStage = 6;
      }

      if (message && targetStage > 0) {
        // Prevent duplicate notifications for the same stage
        const notificationId = `notif_${doc.id}_${targetStage}`;
        const logRef = db.collection('notification_logs').doc(notificationId);
        const logDoc = await logRef.get();
        
        if (!logDoc.exists) {
          // Send to both patient and caregiver
          const uids = [appData.uid];
          
          // Fetch associated caregivers for this patient
          const connectionsSnap = await db.collection('connections')
            .where('dependentId', '==', appData.uid)
            .get();
            
          connectionsSnap.forEach(conn => {
            uids.push(conn.data().caregiverId);
          });

          // Send FCM notifications
          promises.push(sendNotificationToUsers(uids, {
            title: 'HealthBridge Appointment',
            body: message,
            deepLink: '/vault' // Navigates to Medical Vault
          }));

          // Log that we sent this stage
          promises.push(logRef.set({
            appointmentId: doc.id,
            stage: targetStage,
            sentAt: admin.firestore.Timestamp.now(),
            recipients: uids
          }));
        }
      }
    }

    return Promise.all(promises);
  });

/**
 * Helper to send FCM notifications to a list of UIDs
 */
async function sendNotificationToUsers(uids: string[], notification: { title: string, body: string, deepLink: string }) {
  const db = admin.firestore();
  const tokens: string[] = [];

  // Fetch FCM tokens for all target users
  for (const uid of uids) {
    const userDoc = await db.collection('users').doc(uid).get();
    const data = userDoc.data();
    if (data?.fcmTokens) {
      tokens.push(...data.fcmTokens);
    }
  }

  if (tokens.length === 0) return null;

  const payload: admin.messaging.MulticastMessage = {
    tokens,
    notification: {
      title: notification.title,
      body: notification.body,
    },
    data: {
      url: notification.deepLink
    },
    android: {
      priority: 'high',
      notification: {
        clickAction: 'FLUTTER_NOTIFICATION_CLICK', // standard click handler
      }
    },
    apns: {
      payload: {
        aps: {
          badge: 1,
          sound: 'default'
        }
      }
    }
  };

  try {
    const response = await admin.messaging().sendEachForMulticast(payload);
    console.log(`Successfully sent ${response.successCount} notifications.`);
    return response;
  } catch (error) {
    console.error('Error sending multi-stage notification:', error);
    return null;
  }
}
