(() => {
  "use strict";

  const VAPID_PUBLIC_KEY = "PASTE_YOUR_VAPID_PUBLIC_KEY_HERE";
  let installPrompt = null;

  const makeControls = () => {
    const note = document.querySelector(".sidebar-note");
    if (!note || document.querySelector("#pwa-controls")) return;
    const panel = document.createElement("div");
    panel.id = "pwa-controls";
    panel.className = "pwa-controls";
    panel.innerHTML = `
      <button type="button" id="pwa-install" class="pwa-action" hidden>＋ Install Spendwise</button>
      <button type="button" id="pwa-notifications" class="pwa-action">Enable notifications</button>
      <p id="pwa-status" class="pwa-status" role="status" aria-live="polite"></p>
    `;
    note.append(panel);
    document.querySelector("#pwa-install").addEventListener("click", installApp);
    document.querySelector("#pwa-notifications").addEventListener("click", enableNotifications);
  };

  const status = (message) => {
    const el = document.querySelector("#pwa-status");
    if (el) el.textContent = message;
  };

  const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    const button = document.querySelector("#pwa-install");
    if (button && !isInstalled()) button.hidden = false;
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    const button = document.querySelector("#pwa-install");
    if (button) button.hidden = true;
    status("Spendwise has been installed.");
  });

  async function installApp() {
    if (!installPrompt) {
      status("To install, use your browser menu and choose Install app or Add to Home Screen.");
      return;
    }
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64);
    return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
  }

  async function enableNotifications() {
    if (!("Notification" in window) || !("PushManager" in window)) {
      status("Push notifications are not supported by this browser.");
      return;
    }
    if (!("serviceWorker" in navigator)) {
      status("Service workers are not supported by this browser.");
      return;
    }
    if (VAPID_PUBLIC_KEY.startsWith("PASTE_")) {
      status("Push setup needs your VAPID public key and a push server. See PUSH-SETUP.md.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        status("Notification permission was not granted.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
      }

      // Send this subscription to your own server and store it for later pushes.
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription)
      });
      if (!response.ok) throw new Error("Push subscription endpoint returned " + response.status);
      status("Notifications enabled on this device.");
    } catch (error) {
      console.error("Could not enable push notifications.", error);
      status("Could not finish notification setup. Check PUSH-SETUP.md and your server.");
    }
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
      status("Offline support is unavailable in this browser.");
      return;
    }
    try {
      await navigator.serviceWorker.register("./service-worker.js", { scope: "./" });
      await navigator.serviceWorker.ready;
      status("Offline support is ready.");
    } catch (error) {
      console.error("Service worker registration failed.", error);
      status("Could not enable offline support. Make sure this site uses HTTPS.");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    makeControls();
    registerServiceWorker();
    if (isInstalled()) {
      const button = document.querySelector("#pwa-install");
      if (button) button.hidden = true;
    }
  });
})();
