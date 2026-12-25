// Device-only registration and login. This is a screen lock, not server security.
(() => {
  "use strict";
  const ACCOUNT = "spendwise-account", SESSION = "spendwise-session", NAME = "spendwise-user-name";
  const app = [document.querySelector("#name-screen"), document.querySelector("#tracker-app")];
  let account = null;
  try { account = JSON.parse(localStorage.getItem(ACCOUNT)); } catch (_) {}

  if (account && sessionStorage.getItem(SESSION)) { addRecovery(); return addLogout(); }

  const isNew = !account;
  const screen = document.createElement("div");
  screen.id = "auth";
  screen.innerHTML = `
    <form>
      <h1>${isNew ? "Create your account" : "Log in"}</h1>
      ${isNew ? '<label>Your name<input name="user" maxlength="40" autocomplete="name" required></label>' : '<p id="auth-hello"></p>'}
      <label>Password<input name="pass" type="password" minlength="6" autocomplete="${isNew ? "new-password" : "current-password"}" required></label>
      ${isNew ? '<label>Confirm password<input name="again" type="password" autocomplete="new-password" required></label>' : ""}
      <p id="auth-msg" role="alert"></p>
      <button>${isNew ? "Register" : "Log in"}</button>
      ${isNew ? "" : '<button type="button" id="auth-reset">Forgot password?</button>'}
    </form>`;
  document.body.append(screen);
  app.forEach((el) => { el.inert = true; });

  const form = screen.querySelector("form");
  const message = (text) => { screen.querySelector("#auth-msg").textContent = text; };
  if (isNew) form.elements.user.value = localStorage.getItem(NAME) || "";
  else screen.querySelector("#auth-hello").textContent = "Welcome back, " + account.name;

  async function hash(password, salt) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new Uint8Array(salt), iterations: 200000 }, key, 256);
    return Array.from(new Uint8Array(bits)).join(",");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const { user, pass, again } = form.elements;
    try {
      if (isNew) {
        const name = user.value.trim();
        if (!name) return message("Enter your name.");
        if (pass.value !== again.value) return message("Passwords do not match.");
        const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
        localStorage.setItem(ACCOUNT, JSON.stringify({ name, salt, hash: await hash(pass.value, salt) }));
        localStorage.setItem(NAME, name);
      } else if (await hash(pass.value, account.salt) !== account.hash) {
        return message("Wrong password.");
      }
      sessionStorage.setItem(SESSION, "1");
      location.reload();
    } catch (error) {
      console.error(error);
      message("Could not continue. Open the site over https and allow storage.");
    }
  });

  screen.querySelector("#auth-reset")?.addEventListener("click", () => {
    if (account.otp) return showReset();
    if (!confirm("This deletes your account and ALL Spendwise data on this device. Continue?")) return;
    Object.keys(localStorage).filter((key) => key.startsWith("spendwise")).forEach((key) => localStorage.removeItem(key));
    location.reload();
  });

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

  const codeInput = '<label>6-digit code<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>';

  function showReset() {
    let tries = 0;
    panel(`<h1>Reset password</h1><p>Enter the code from your authenticator app.</p>${codeInput}
      <label>New password<input name="pass" type="password" minlength="6" autocomplete="new-password" required></label>`,
    async ({ code, pass }, fail) => {
      if (tries >= 5) return fail("Too many tries. Close the app and open it again.");
      if (!(await validCode(account.otp, code.value))) { tries += 1; return fail("Wrong code."); }
      account.salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
      account.hash = await hash(pass.value, account.salt);
      localStorage.setItem(ACCOUNT, JSON.stringify(account));
      sessionStorage.setItem(SESSION, "1");
      location.reload();
    });
  }

  function addRecovery() {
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
        localStorage.setItem(ACCOUNT, JSON.stringify(account));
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
    button.addEventListener("click", () => { sessionStorage.removeItem(SESSION); location.reload(); });
    document.querySelector(".sidebar .main-nav").append(button);
  }
})();
