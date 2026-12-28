export type NotificationResult = "granted" | "denied" | "unsupported";

export async function requestNotificationPermission(): Promise<NotificationResult> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  return (await Notification.requestPermission()) === "granted" ? "granted" : "denied";
}

export function notificationMessage(result: NotificationResult): string {
  if (result === "granted") {
    return "Notifications are on while T1Cue is open. Keep a phone alarm as a backup.";
  }
  if (result === "unsupported") {
    return "This browser can't show notifications here. On iPhone, add T1Cue to your Home Screen first, then open it from there.";
  }
  return "Notifications are blocked. The chime still plays while T1Cue is open.";
}

export async function showTimerNotification(title: string, body: string, tag: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  const options = { body, tag, icon: "/icons/icon-192.png", requireInteraction: true };

  try {
    // Phones only support notifications shown through the service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) {
      await registration.showNotification(title, options);
      return;
    }
  } catch {
    // Fall through to the page-level notification.
  }

  try {
    new Notification(title, options);
  } catch {
    // The on-screen alert and chime still run.
  }
}
