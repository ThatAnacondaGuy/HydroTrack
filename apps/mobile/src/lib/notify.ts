// Phone notifications, in the three levels of the design: urgent (sound and vibration),
// important (vibration) and quiet (no sound). These are local notifications, raised while the app
// is running. Alerts that reach a closed app need a push service (see the README).

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type NotifyLevel = 'urgent' | 'important' | 'quiet';

let configured = false;

function configure(): void {
  if (configured || Platform.OS === 'web') return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync('urgent', {
      name: 'Urgent: burst, tap left running, water while away',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 400, 200, 400],
      sound: 'default',
    });
    void Notifications.setNotificationChannelAsync('important', {
      name: 'Leaks, drips and the daily budget',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250],
      sound: null,
    });
    void Notifications.setNotificationChannelAsync('quiet', {
      name: 'Quiet updates',
      importance: Notifications.AndroidImportance.LOW,
      sound: null,
    });
  }
}

export async function notificationsAllowed(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configure();
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Asks once for permission to show notifications. Returns whether they're allowed. */
export async function askForNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configure();
  try {
    const now = await Notifications.getPermissionsAsync();
    if (now.granted) return true;
    if (!now.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function notify(title: string, body: string, level: NotifyLevel): Promise<void> {
  if (!(await notificationsAllowed())) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: level === 'urgent' ? 'default' : undefined },
      trigger: Platform.OS === 'android' ? { channelId: level } : null,
    });
  } catch {
    // A notification that can't be shown is not worth crashing for.
  }
}
