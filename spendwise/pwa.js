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
      <button type="button" id="pwa-notifications" class="pwa-action">Enable notifications</button>
      <p id="pwa-status" class="pwa-status" role="status" aria-live="polite"></p>
    `;
    note.append(panel);
    document.querySelector("#pwa-notifications").addEventListener("click", enableNotifications);
  };

  // The install bar is attached to <body>, so it shows on phones too.
  const makeInstallBar = () => {
    if (isInstalled()) return;
    const bar = document.createElement("div");
    bar.id = "pwa-bar";
    bar.innerHTML = `
      <span id="pwa-help" role="status">Get Spendwise on your home screen</span>
      <button type="button" id="pwa-install">Install</button>
      <button type="button" id="pwa-close" aria-label="Close">×</button>
    `;
    document.body.append(bar);
    document.body.classList.add("has-pwa-bar");
    document.querySelector("#pwa-install").addEventListener("click", installApp);
    document.querySelector("#pwa-close").addEventListener("click", removeInstallBar);
  };

  const removeInstallBar = () => {
    document.querySelector("#pwa-bar")?.remove();
    document.body.classList.remove("has-pwa-bar");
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
  });

  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    removeInstallBar();
    status("Spendwise has been installed.");
  });

  async function installApp() {
    if (!installPrompt) {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      document.querySelector("#pwa-help").textContent = ios
        ? "Tap Share, then Add to Home Screen."
        : "Open the browser menu (⋮), then tap Install app or Add to Home screen.";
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
    makeInstallBar();
    registerServiceWorker();
  });
})();
