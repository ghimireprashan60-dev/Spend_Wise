# Spendwise PWA setup

## Included
- Web app manifest with standalone display mode and app icons.
- Service worker with an offline app-shell cache.
- Install prompt support where the browser exposes it.
- Push event and notification-click handlers.
- A notification subscription control in the sidebar note.

## Deploying
1. Deploy the contents of this `spendwise` folder to a static host that serves HTTPS (GitHub Pages, Netlify, Vercel, or your own HTTPS domain).
2. Keep `manifest.webmanifest`, `service-worker.js`, `pwa.js`, `pwa.css`, and the `icons/` folder at the same relative level as `index.html`.
3. Open the deployed site in Chrome/Edge. Use the browser's Install app option or the in-app install button when it appears.
4. On iPhone/iPad, use Safari > Share > Add to Home Screen. iOS does not use the Android-style `beforeinstallprompt` prompt.

## Push notifications: server setup still required
Push notifications cannot be sent securely from a static website alone. A server must create and store subscriptions, then send push messages using Web Push and VAPID.

1. Generate a VAPID key pair on your server, for example with the Node `web-push` package:
   `npx web-push generate-vapid-keys`
2. In `pwa.js`, replace `PASTE_YOUR_VAPID_PUBLIC_KEY_HERE` with the generated **public** key. Never put the private key in browser code.
3. Implement `POST /api/push/subscribe` on your backend to validate and store the posted subscription. The current client expects this endpoint to return a 2xx response.
4. Use the stored subscriptions and the VAPID private key on your server to send Web Push notifications with the `web-push` package. Remove expired subscriptions when the push service returns 404/410.
5. Serve the frontend and `/api/push/subscribe` from the same origin, or configure CORS and update the fetch URL accordingly.

Example server-side outline (Node.js/Express):
```js
import express from "express";
import webpush from "web-push";

const app = express();
app.use(express.json());

webpush.setVapidDetails(
  "mailto:you@example.com",
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

const subscriptions = []; // Replace with persistent database storage.

app.post("/api/push/subscribe", (req, res) => {
  const subscription = req.body;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: "Invalid push subscription" });
  }
  subscriptions.push(subscription);
  return res.sendStatus(201);
});

// Call this from your authenticated application logic when a notification is needed.
async function sendPushNotification(subscription, payload) {
  return webpush.sendNotification(subscription, JSON.stringify(payload));
}

app.listen(process.env.PORT || 3000);
```

The example uses in-memory storage only to illustrate the flow. Use a database in production, associate subscriptions with the right user/device, add authentication/rate limiting, and protect notification-sending routes.

## Offline behavior and limitations
- The service worker caches the app shell and same-origin GET assets after they load successfully.
- Expense and savings data in this project is stored in browser local storage, so it remains available offline on the same browser/device.
- Google Fonts are external and may not be available offline unless already cached by the browser.
- This does not sync data between devices; local storage is device/browser-specific.
- Service workers and installation require HTTPS, except on localhost.
- Browser/OS support and notification behavior vary. The manifest's standalone display mode provides the app-like window; splash screen appearance is browser/OS controlled using manifest metadata and icons.
