// Device-only registration and login. This is a screen lock, not server security.
(() => {
  "use strict";
  const codeInput = '<label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>';
  // Public web config: it identifies the Firebase project and is not a password.
  const FIREBASE = {
    apiKey: "AIzaSyCvtNasTqHgwhXgykMabdXD3bfdGHVx3g0",
    authDomain: "spendwise-10ea2.firebaseapp.com",
    projectId: "spendwise-10ea2",
    appId: "1:1035774759024:web:8edc1f0f0dfafa053fa4b5"
  };
  const SDK = "https://www.gstatic.com/firebasejs/13.1.0/";
  let google = null;
  const ACCOUNTS = "spendwise-accounts", SESSION = "spendwise-session", OWNER = "spendwise-owner";
  const app = [document.querySelector("#name-screen"), document.querySelector("#tracker-app")];
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } };
  const accounts = read(ACCOUNTS) || {};
  const save = () => localStorage.setItem(ACCOUNTS, JSON.stringify(accounts));

  // Move the single account from the earlier version into the new list.
  const old = read("spendwise-account");
  if (old) {
    const oldId = old.name.trim().toLowerCase();
    accounts[oldId] = old;
    save();
    localStorage.setItem(OWNER, oldId);
    localStorage.removeItem("spendwise-account");
    localStorage.removeItem(SESSION);
  }

  // Each user's data is put away under their ID while someone else is logged in.
  const dataKeys = () => Object.keys(localStorage).filter((k) =>
    k.startsWith("spendwise-") && ![ACCOUNTS, OWNER, SESSION].includes(k) && !k.startsWith("spendwise-data:"));

  function putAway() {
    const owner = localStorage.getItem(OWNER);
    if (!owner) return;
    const data = Object.fromEntries(dataKeys().map((k) => [k, localStorage.getItem(k)]));
    localStorage.setItem("spendwise-data:" + owner, JSON.stringify(data));
    dataKeys().forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(OWNER);
  }

  function enter(userId) {
    if (localStorage.getItem(OWNER) !== userId) {
      putAway();
      const data = read("spendwise-data:" + userId) || {};
      Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
      localStorage.setItem(OWNER, userId);
    }
    localStorage.setItem("spendwise-user-name", accounts[userId].name);
    localStorage.setItem(SESSION, userId);
    location.reload();
  }

  let id = localStorage.getItem(SESSION);
  let account = accounts[id];
  if (account && localStorage.getItem(OWNER) === id) { addRecovery(); return addLogout(); }

  app.forEach((el) => { el.inert = true; });
  let screen;
  show(Object.keys(accounts).length ? "login" : "signup");

  function show(mode) {
    const signup = mode === "signup";
    screen?.remove();
    screen = document.createElement("div");
    screen.id = "auth";
    const field = (label, attrs) => `<label>${label}<input ${attrs} required></label>`;
    screen.innerHTML = `<form>
      <h1>${signup ? "Sign up" : "Log in"}</h1>
      ${signup ? field("Your name", 'name="user" maxlength="40" autocomplete="name"') : ""}
      ${field("User ID", 'name="userid" maxlength="30" autocomplete="username" autocapitalize="none"')}
      ${field("Password", `name="pass" type="password" minlength="6" autocomplete="${signup ? "new-password" : "current-password"}"`)}
      ${signup ? field("Confirm password", 'name="again" type="password" autocomplete="new-password"') : ""}
      <p class="auth-error" role="alert"></p>
      <button>${signup ? "Create account" : "Log in"}</button>
      <button type="button" data-google disabled>Continue with Google</button>
      ${signup ? "" : '<button type="button" class="auth-link" data-forgot>Forgot password?</button>'}
      <button type="button" class="auth-link" data-switch>${signup ? "Already have an account? Log in" : "New user? Sign up"}</button>
    </form>`;
    document.body.append(screen);
    const form = screen.querySelector("form");
    const fail = (text) => { form.querySelector(".auth-error").textContent = text; };
    const typedId = () => form.elements.userid.value.trim().toLowerCase();
    if (!signup) form.elements.userid.value = accounts[localStorage.getItem(OWNER)]?.hash ? localStorage.getItem(OWNER) : "";

    const googleButton = form.querySelector("[data-google]");
    loadGoogle().then(() => { googleButton.disabled = false; })
      .catch(() => fail("Google sign-in needs an internet connection."));
    googleButton.addEventListener("click", () => signInWithGoogle(fail));
    form.querySelector("[data-switch]").addEventListener("click", () => show(signup ? "login" : "signup"));
    form.querySelector("[data-forgot]")?.addEventListener("click", () => {
      id = typedId();
      account = accounts[id];
      if (!account?.hash) return fail("Enter your User ID first.");
      if (account.otp) return showReset();
      if (!confirm("OTP is not set up. Delete the account and data of " + id + "?")) return;
      if (localStorage.getItem(OWNER) === id) { dataKeys().forEach((k) => localStorage.removeItem(k)); localStorage.removeItem(OWNER); }
      localStorage.removeItem("spendwise-data:" + id);
      delete accounts[id];
      save();
      location.reload();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const { user, pass, again } = form.elements;
      const userId = typedId();
      const found = Object.hasOwn(accounts, userId) ? accounts[userId] : null;
      try {
        if (signup) {
          if (!/^[a-z0-9._ -]{3,30}$/.test(userId) || userId === "__proto__") return fail("User ID: 3 or more letters or numbers.");
          if (found) return fail("That User ID is taken.");
          if (!user.value.trim()) return fail("Enter your name.");
          if (pass.value !== again.value) return fail("Passwords do not match.");
          const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
          accounts[userId] = { name: user.value.trim(), salt, hash: await hash(pass.value, salt) };
          save();
        } else if (!found?.hash || await hash(pass.value, found.salt) !== found.hash) {
          return fail("Wrong User ID or password.");
        }
        enter(userId);
      } catch (error) {
        console.error(error);
        fail("Could not continue. Open the site over https and allow storage.");
      }
    });
  }

  // Loaded before the tap, so the browser does not block the Google popup.
  async function loadGoogle() {
    if (google) return;
    const [core, auth] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js")]);
    if (google) return;
    const provider = new auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    google = { auth: auth.getAuth(core.initializeApp(FIREBASE)), provider, popup: auth.signInWithPopup };
  }

  async function signInWithGoogle(fail) {
    try {
      const { user } = await google.popup(google.auth, google.provider);
      const userId = "google:" + user.uid;
      if (!accounts[userId]) {
        const owner = localStorage.getItem(OWNER);
        accounts[userId] = { name: user.displayName || user.email };
        if (accounts[owner]?.hash && confirm("Move the expenses of " + owner + " to this Google account?")) {
          delete accounts[owner];
          localStorage.setItem(OWNER, userId);
        }
        save();
      }
      enter(userId);
    } catch (error) {
      console.error(error);
      fail("Google sign-in failed (" + (error.code || error.message) + ").");
    }
  }

  async function hash(password, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt), iterations: 200000 }, key, 256);
    return Array.from(new Uint8Array(bits)).join(",");
  }

  // Time-based one-time password (RFC 6238), as used by authenticator apps.
  async function totp(secret, step) {
    const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const bits = [...secret].map((c) => abc.indexOf(c).toString(2).padStart(5, "0")).join("");
    const bytes = new Uint8Array(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
    const key = await crypto.subtle.importKey("raw", bytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
    const counter = new DataView(new ArrayBuffer(8));
    counter.setUint32(4, step);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter.buffer));
    const value = new DataView(mac.buffer).getUint32(mac[19] & 15) & 0x7fffffff;
    return String(value % 1000000).padStart(6, "0");
  }

  async function validCode(secret, code) {
    const now = Math.floor(Date.now() / 30000);
    for (const step of [now - 1, now, now + 1]) if (await totp(secret, step) === code.trim()) return true;
    return false;
  }

  function panel(html, onSubmit) {
    const box = document.createElement("div");
    box.id = "auth";
    box.innerHTML = `<form>${html}<p class="auth-error" role="alert"></p><button>Save</button><button type="button" class="auth-cancel">Cancel</button></form>`;
    document.body.append(box);
    box.querySelector(".auth-cancel").addEventListener("click", () => box.remove());
    const form = box.querySelector("form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      onSubmit(form.elements, (text) => { box.querySelector(".auth-error").textContent = text; });
    });
  }


  function showReset() {
    let tries = 0;
    panel(`<h1>Reset password</h1><p>Enter the code from your authenticator app.</p>${codeInput}
      <label>New password<input name="pass" type="password" minlength="6" autocomplete="new-password" required></label>`,
    async ({ code, pass }, fail) => {
      if (tries >= 5) return fail("Too many tries. Close the app and open it again.");
      if (!(await validCode(account.otp, code.value))) { tries += 1; return fail("Wrong code."); }
      account.salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
      account.hash = await hash(pass.value, account.salt);
      save();
      enter(id);
    });
  }

  function addRecovery() {
    if (!account.hash) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pwa-action";
    button.textContent = account.otp ? "Change OTP recovery" : "Set up OTP recovery";
    button.addEventListener("click", () => {
      const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => abc[n % 32]).join("");
      panel(`<h1>OTP recovery</h1>
        <p>Add this key to Google Authenticator or a similar app, then enter the code it shows.</p>
        <p class="auth-key">${secret.match(/.{4}/g).join(" ")}</p>
        <p><a href="otpauth://totp/Spendwise?secret=${secret}&issuer=Spendwise">Open in authenticator app</a></p>${codeInput}`,
      async ({ code }, fail) => {
        if (!(await validCode(secret, code.value))) return fail("Wrong code. Check your phone's time is automatic.");
        account.otp = secret;
        save();
        location.reload();
      });
    });
    document.querySelector(".sidebar .main-nav").append(button);
  }

  function addLogout() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pwa-action";
    button.textContent = "Log out";
    button.addEventListener("click", () => { localStorage.removeItem(SESSION); location.reload(); });
    document.querySelector(".sidebar .main-nav").append(button);
  }
})();
