const STORAGE_KEY = "spendwise-expenses";
const NAME_STORAGE_KEY = "spendwise-user-name";
const THEME_STORAGE_KEY = "spendwise-theme";
const MONTHLY_BUDGET_STORAGE_KEY = "spendwise-monthly-budget";
const numberFormat = new Intl.NumberFormat("en-NP", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compactNumberFormat = new Intl.NumberFormat("en-NP", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const CATEGORY_COLORS = Object.freeze({
  Food: "#e7a445",
  Transport: "#548bc5",
  Books: "#9270bd",
  Supplies: "#58a77d",
  Fun: "#ce6b7f",
  Other: "#75818c",
});

let today = new Date();
let todayKey = toDateKey(today);
const dialog = document.querySelector("#expense-dialog");
const form = document.querySelector("#expense-form");
const searchInput = document.querySelector("#expense-search");
const dateFilter = document.querySelector("#date-filter");
const dateInput = document.querySelector("#expense-date");
const expenseDatePreview = document.querySelector("#expense-date-preview");
const budgetForm = document.querySelector("#budget-form");
const budgetInput = document.querySelector("#monthly-budget");
const budgetMessage = document.querySelector("#budget-message");
const rows = document.querySelector("#expense-rows");
const emptyState = document.querySelector("#empty-state");
const toast = document.querySelector("#toast");
const themeButtons = Array.from(document.querySelectorAll("[data-theme-toggle]"));
const todayLabels = Array.from(document.querySelectorAll("[data-today-date]"));
const liveClockElements = Array.from(document.querySelectorAll("[data-live-clock]"));
const liveClockFormat = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const weeklyChart = document.querySelector("#weekly-chart");
const weeklyTotal = document.querySelector("#weekly-total");
const categoryChart = document.querySelector("#category-donut");
const categoryChartContent = document.querySelector("#category-chart-content");
const categoryLegend = document.querySelector("#category-legend");
const categoryTotal = document.querySelector("#category-total");
const categoryDonutTotal = document.querySelector("#category-donut-total");
const categoryEmpty = document.querySelector("#category-empty");
const nameScreen = document.querySelector("#name-screen");
const trackerApp = document.querySelector("#tracker-app");
const nameForm = document.querySelector("#name-form");
const nameInput = document.querySelector("#user-name");
const nameMessage = document.querySelector("#name-message");
const nameScreenTitle = document.querySelector("#name-screen-title");
const nameScreenCopy = document.querySelector("#name-screen-copy");
const nameSubmitLabel = document.querySelector("#name-submit-label");
const nameCancel = document.querySelector("#name-cancel");
const profileName = document.querySelector("#profile-name");
const profileAvatar = document.querySelector("#profile-avatar");
const settingsProfileName = document.querySelector("#settings-profile-name");
const greetingText = document.querySelector("#greeting-text");
const pageLinks = Array.from(document.querySelectorAll("[data-page-link]"));
let monthlyBudgetReadFailed = false;
let toastTimer;
let storageLocked = false;
let editingId = null;
let expenses = readExpenses();
let monthlyBudget = readMonthlyBudget();
let userName = readUserName();
let currentTheme = readTheme();

applyTheme(currentTheme);
dateInput.value = todayKey;
updateExpenseDatePreview();
budgetInput.value = monthlyBudget === null ? "" : String(monthlyBudget);
if (monthlyBudgetReadFailed) {
  budgetMessage.textContent = "Could not read the saved budget. Enter a new amount to replace it.";
  showToast("Could not read your monthly budget. Check browser storage.");
}

themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(currentTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch (error) {
      console.error("Could not save your theme.", error);
      showToast("Theme changed, but could not be saved on this device.");
    }
  });
});

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    nameMessage.textContent = "Please enter your name.";
    nameInput.focus();
    return;
  }

  try {
    localStorage.setItem(NAME_STORAGE_KEY, name);
  } catch (error) {
    console.error("Could not save your name.", error);
    nameMessage.textContent = "Could not save your name. Check your browser storage.";
    return;
  }

  userName = name;
  nameMessage.textContent = "";
  showTracker();
});

document.querySelectorAll("[data-change-name]").forEach((button) => {
  button.addEventListener("click", () => showNameScreen(true));
});

nameCancel.addEventListener("click", showTracker);

document.querySelectorAll("[data-open-expense]").forEach((button) => {
  button.addEventListener("click", () => {
    form.reset();
    setEditing(null);
    dateInput.value = todayKey;
    updateExpenseDatePreview();
    dialog.showModal();
    document.querySelector("#expense-name").focus();
  });
});

document.querySelectorAll("[data-close-expense]").forEach((button) => {
  button.addEventListener("click", () => dialog.close());
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  if (!Number.isFinite(amount) || amount <= 0) return;

  const previousExpenses = expenses;
  const entry = {
    id: editingId || crypto.randomUUID(),
    name: String(data.get("name")).trim(),
    amount,
    category: String(data.get("category")),
    date: String(data.get("date")),
  };
  const wasEditing = editingId !== null;
  expenses = wasEditing
    ? expenses.map((expense) => (expense.id === editingId ? entry : expense))
    : [entry, ...expenses];
  if (!saveExpenses()) {
    expenses = previousExpenses;
    return;
  }
  render();
  dialog.close();
  showToast(wasEditing ? "Changes saved" : "Expense saved");
});

searchInput.addEventListener("input", render);
document.querySelector("#report-month").addEventListener("change", renderReports);
dateFilter.addEventListener("change", render);
dateInput.addEventListener("change", updateExpenseDatePreview);
budgetInput.addEventListener("input", () => {
  budgetInput.setCustomValidity("");
  budgetMessage.textContent = "";
});
budgetForm.addEventListener("submit", (event) => {
  event.preventDefault();
  budgetInput.setCustomValidity("");
  if (!budgetForm.reportValidity()) return;
  const amount = Number(budgetInput.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    budgetInput.setCustomValidity("Enter a monthly budget greater than zero.");
    budgetInput.reportValidity();
    return;
  }
  if (!saveMonthlyBudget(amount)) return;
  monthlyBudget = amount;
  monthlyBudgetReadFailed = false;
  budgetMessage.textContent = "Monthly budget saved: " + money(amount) + ".";
  render();
  showToast("Monthly budget saved");
});
window.addEventListener("hashchange", setCurrentPage);

rows.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-id]");
  if (editButton) {
    openEditor(editButton.dataset.editId);
    return;
  }
  const button = event.target.closest("[data-delete-id]");
  if (!button) return;
  const index = expenses.findIndex((expense) => expense.id === button.dataset.deleteId);
  if (index < 0) return;
  const removed = expenses[index];
  const previousExpenses = expenses;
  expenses = expenses.filter((expense) => expense !== removed);
  if (!saveExpenses()) {
    expenses = previousExpenses;
    return;
  }
  render();
  showToast("Expense removed", () => {
    if (expenses.some((expense) => expense.id === removed.id)) return;
    const beforeUndo = expenses;
    expenses = [...expenses];
    expenses.splice(index, 0, removed);
    if (!saveExpenses()) {
      expenses = beforeUndo;
      return;
    }
    render();
    showToast("Expense restored");
  });
});

function setEditing(id) {
  editingId = id;
  document.querySelector("#dialog-title").textContent = id ? "Edit expense" : "Add an expense";
  form.querySelector(".submit-button").textContent = id ? "Save changes" : "Save expense";
}

function openEditor(id) {
  const expense = expenses.find((item) => item.id === id);
  if (!expense) return;
  form.reset();
  setEditing(id);
  const category = form.elements.category;
  if (!Array.from(category.options).some((option) => option.value === expense.category)) {
    category.add(new Option(expense.category));
  }
  form.elements.name.value = expense.name;
  form.elements.amount.value = expense.amount;
  category.value = expense.category;
  dateInput.value = expense.date;
  updateExpenseDatePreview();
  dialog.showModal();
}

function bsMonthKey(dateKey) {
  const bs = BikramSambat.convert(dateKey);
  return bs ? `${bs.year}-${bs.month}` : dateKey.slice(0, 7);
}

// Backup
function downloadFile(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector("#export-json").addEventListener("click", () => {
  const backup = { app: "spendwise", version: 1, monthlyBudget, expenses, savings: window.Savings.data() };
  downloadFile(`spendwise-backup-${todayKey}.json`, JSON.stringify(backup, null, 2), "application/json");
});

document.querySelector("#export-csv").addEventListener("click", () => {
  const cell = (value) => {
    let text = String(value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const table = [["Date (AD)", "Date (BS)", "Expense", "Category", "Amount (NPR)"],
    ...expenses.map((item) => [item.date, BikramSambat.formatDate(item.date), item.name, item.category, item.amount])];
  downloadFile(`spendwise-${todayKey}.csv`, "\ufeff" + table.map((line) => line.map(cell).join(",")).join("\r\n"), "text/csv");
});

const importInput = document.querySelector("#import-file");
document.querySelector("#import-json").addEventListener("click", () => importInput.click());
importInput.addEventListener("change", async () => {
  const file = importInput.files[0];
  importInput.value = "";
  if (!file) return;
  let backup;
  try {
    backup = JSON.parse(await file.text());
    if (backup?.app !== "spendwise" || !Array.isArray(backup.expenses)) throw new Error("Not a backup");
  } catch (error) {
    showToast("That file is not a Spendwise backup.");
    return;
  }
  const ids = new Set(expenses.map((item) => item.id));
  const added = backup.expenses.filter((item) => {
    if (!isValidExpense(item) || ids.has(item.id)) return false;
    ids.add(item.id);
    return true;
  });
  const previousExpenses = expenses;
  expenses = [...expenses, ...added];
  if (!saveExpenses()) {
    expenses = previousExpenses;
    return;
  }
  const budget = backup.monthlyBudget;
  if (monthlyBudget === null && Number.isFinite(budget) && budget > 0 && saveMonthlyBudget(budget)) {
    monthlyBudget = budget;
    monthlyBudgetReadFailed = false;
    budgetInput.value = String(budget);
  }
  render();
  if (!window.Savings.merge(backup.savings)) return;
  showToast(`Imported ${pluralize(added.length, "expense")}`);
});

function updateExpenseDatePreview() {
  expenseDatePreview.textContent = dateInput.value
    ? BikramSambat.formatDate(dateInput.value)
    : "Choose a date";
}

function updateLiveClock() {
  const clockText = liveClockFormat.format(new Date());
  liveClockElements.forEach((clock) => {
    clock.textContent = clockText;
    clock.setAttribute("aria-label", `Local time ${clockText}`);
  });
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readUserName() {
  try {
    return (localStorage.getItem(NAME_STORAGE_KEY) || "").trim();
  } catch (error) {
    console.error("Could not read your saved name.", error);
    return "";
  }
}

function readTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    console.error("Could not read your saved theme.", error);
    return "light";
  }
}

function readMonthlyBudget() {
  let stored;
  try {
    stored = localStorage.getItem(MONTHLY_BUDGET_STORAGE_KEY);
  } catch (error) {
    console.error("Could not read your saved monthly budget.", error);
    monthlyBudgetReadFailed = true;
    return null;
  }
  if (stored === null) return null;
  const amount = Number(stored);
  if (!Number.isFinite(amount) || amount <= 0) {
    console.error("Your saved monthly budget is invalid.");
    monthlyBudgetReadFailed = true;
    return null;
  }
  return amount;
}

function saveMonthlyBudget(amount) {
  try {
    localStorage.setItem(MONTHLY_BUDGET_STORAGE_KEY, String(amount));
    return true;
  } catch (error) {
    console.error("Could not save your monthly budget.", error);
    showToast("Could not save the budget. Check your browser storage.");
    return false;
  }
}
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeButtons.forEach((button) => {
    const label = isDark ? "Switch to light theme" : "Switch to dark theme";
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", label);
    button.title = label;
    button.querySelector(".theme-icon").textContent = isDark ? "☼" : "☾";
    button.querySelector(".theme-label").textContent = isDark ? "Light mode" : "Dark mode";
  });
}

function showNameScreen(editing = false) {
  nameScreen.hidden = false;
  trackerApp.hidden = true;
  nameScreenTitle.textContent = editing ? "Change your name" : "Welcome to Spendwise";
  nameScreenCopy.textContent = editing
    ? "Update the name we use to greet you."
    : "What should we call you?";
  nameSubmitLabel.textContent = editing ? "Save name" : "Continue";
  nameCancel.hidden = !editing;
  nameInput.value = editing ? userName : "";
  nameMessage.textContent = "";
  nameInput.focus();
}

// Show only the chosen setting.
function showSetting(name) {
  document.querySelectorAll("#settings-page .settings-list > section").forEach((section) => {
    const id = section.getAttribute("aria-labelledby");
    section.hidden = id !== `${name}-panel-title` && !(name === "backup" && id === "storage-note-title");
  });
  document.querySelectorAll("#settings-menu a").forEach((link) => {
    link.classList.toggle("active", link.hash === `#settings-${name}`);
  });
}

document.querySelector(".settings-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const open = button.getAttribute("aria-expanded") !== "true";
  button.setAttribute("aria-expanded", String(open));
  document.querySelector("#settings-menu").hidden = !open;
});

function setCurrentPage() {
  let hash = window.location.hash.slice(1).replace(/-page$/, "");
  const setting = hash.startsWith("settings") ? hash.slice("settings-".length) || "profile" : "";
  if (setting) hash = "settings";
  showSetting(setting);
  const page = ["expenses", "savings", "goals", "reports", "settings"].includes(hash) ? `${hash}-page` : "dashboard";
  ["dashboard", "expenses-page", "savings-page", "goals-page", "reports-page", "settings-page"].forEach((id) => {
    document.getElementById(id).hidden = id !== page;
  });
  pageLinks.forEach((link) => {
    const isCurrentPage = link.dataset.pageLink === page;
    link.classList.toggle("active", isCurrentPage);
    if (isCurrentPage) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}
function showTracker() {
  nameScreen.hidden = true;
  trackerApp.hidden = false;
  profileName.textContent = userName;
  profileAvatar.textContent = userName.charAt(0).toLocaleUpperCase();
  settingsProfileName.textContent = userName;
  greetingText.textContent = `${greetingForHour(new Date().getHours())}, ${userName}`;
  setCurrentPage();
}

function greetingForHour(hour) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

function isValidExpense(item) {
  return Boolean(item) &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    Number.isFinite(item.amount) && item.amount > 0 &&
    typeof item.category === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(item.date);
}

// Keep a copy of unreadable data before anything can overwrite it.
function keepRecoveryCopy(raw) {
  const base = STORAGE_KEY + "-recovery";
  const existing = localStorage.getItem(base);
  const key = existing === null || existing === raw ? base : `${base}-${Date.now()}`;
  localStorage.setItem(key, raw);
}

function readExpenses() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const stored = JSON.parse(raw);
    if (!Array.isArray(stored)) throw new Error("Saved expenses are not a list.");
    const valid = stored.filter(isValidExpense);
    if (valid.length !== stored.length) {
      keepRecoveryCopy(raw);
      showToast("Some expenses could not be read. A copy was kept.");
    }
    return valid;
  } catch (error) {
    console.error("Could not read saved expenses.", error);
    try {
      if (raw === null) throw error;
      keepRecoveryCopy(raw);
      showToast("Could not load expenses. A copy of the old data was kept.");
    } catch (copyError) {
      storageLocked = true;
      showToast("Could not load expenses. Saving is off to protect them.");
    }
    return [];
  }
}

function saveExpenses() {
  if (storageLocked) {
    showToast("Saving is off because your saved expenses could not be read.");
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    return true;
  } catch (error) {
    console.error("Could not save expenses.", error);
    showToast("Could not save. Check your browser storage.");
    return false;
  }
}

function render() {
  today = new Date();
  todayKey = toDateKey(today);
  todayLabels.forEach((label) => { label.textContent = BikramSambat.formatDate(today); });

  const monthKey = bsMonthKey(todayKey);
  const todaysExpenses = expenses.filter((expense) => expense.date === todayKey);
  const monthlyExpenses = expenses.filter((expense) => bsMonthKey(expense.date) === monthKey);

  document.querySelector("#total-spent").textContent = money(
    expenses.reduce((sum, expense) => sum + expense.amount, 0),
  );
  document.querySelector("#today-spent").textContent = money(
    sumAmounts(todaysExpenses),
  );
  renderBudget(monthlyExpenses);
  renderTodayList(todaysExpenses);
  document.querySelector("#today-caption").textContent = todaysExpenses.length
    ? `${pluralize(todaysExpenses.length, "expense")} today`
    : "Nothing spent today yet";

  renderWeeklyChart(today);
  renderCategoryChart();
  renderReports();
  renderAlerts();

  const query = searchInput.value.trim().toLowerCase();
  const filter = dateFilter.value;
  const visibleExpenses = expenses
    .filter((expense) => {
      if (filter === "today" && expense.date !== todayKey) return false;
      if (filter === "month" && bsMonthKey(expense.date) !== monthKey) return false;
      return !query || `${expense.name} ${expense.category}`.toLowerCase().includes(query);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  rows.replaceChildren(...visibleExpenses.map(createExpenseRow));
  emptyState.hidden = visibleExpenses.length > 0;
  if (!expenses.length) {
    document.querySelector("#empty-title").textContent = "Your list is ready";
    document.querySelector("#empty-copy").textContent =
      "Add your first expense and keep an eye on your spending.";
    document.querySelector(".text-button").hidden = false;
  } else if (!visibleExpenses.length) {
    document.querySelector("#empty-title").textContent = "No expenses found";
    document.querySelector("#empty-copy").textContent =
      "Try a different search or date filter.";
    document.querySelector(".text-button").hidden = true;
  }
  document.querySelector("#expense-count").textContent = `${visibleExpenses.length} ${visibleExpenses.length === 1 ? "expense" : "expenses"}`;
}

function renderTodayList(items) {
  document.querySelector("#today-list-total").textContent = money(sumAmounts(items));
  document.querySelector("#today-empty").hidden = items.length > 0;
  const list = document.querySelector("#today-list");
  list.hidden = items.length === 0;
  list.replaceChildren(...items.map((expense) => {
    const item = document.createElement("li");
    const icon = document.createElement("span");
    icon.className = "expense-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = categoryIcon(expense.category);
    const text = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = expense.name;
    const category = document.createElement("span");
    category.textContent = expense.category;
    text.append(name, category);
    const amount = document.createElement("b");
    amount.textContent = money(expense.amount);
    item.append(icon, text, amount);
    return item;
  }));
}

function renderReports() {
  const select = document.querySelector("#report-month");
  // One sample date per BS month, newest first. Today keeps the current month listed.
  const months = new Map();
  [todayKey, ...expenses.map((item) => item.date)]
    .sort((a, b) => b.localeCompare(a))
    .forEach((date) => {
      const key = bsMonthKey(date);
      if (!months.has(key)) months.set(key, date);
    });
  const chosen = months.has(select.value) ? select.value : bsMonthKey(todayKey);
  select.replaceChildren(...Array.from(months, ([key, date]) => {
    const bs = BikramSambat.convert(date);
    const label = bs ? BikramSambat.formatDate(date).split(" ").slice(1).join(" ") : date.slice(0, 7);
    return new Option(label, key);
  }));
  select.value = chosen;

  const inMonth = (key) => expenses.filter((item) => bsMonthKey(item.date) === key);
  const items = inMonth(chosen);
  const total = sumAmounts(items);
  document.querySelector("#report-total").textContent = money(total);

  const bs = BikramSambat.convert(months.get(chosen));
  const previousKey = bs && (bs.month === 0 ? `${bs.year - 1}-11` : `${bs.year}-${bs.month - 1}`);
  const previous = previousKey ? sumAmounts(inMonth(previousKey)) : 0;
  const difference = total - previous;
  const soFar = chosen === bsMonthKey(todayKey) ? " so far" : "";
  document.querySelector("#report-compare").textContent = previous === 0
    ? "No spending recorded for the month before."
    : `${money(Math.abs(difference))} ${difference > 0 ? "more" : "less"}${soFar} than the month before (${money(previous)}).`;

  const totals = new Map();
  items.forEach((item) => totals.set(item.category, (totals.get(item.category) || 0) + item.amount));
  document.querySelector("#report-empty").hidden = items.length > 0;
  document.querySelector("#report-categories").replaceChildren(
    ...Array.from(totals).sort((a, b) => b[1] - a[1]).map(([category, amount]) => {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = `${categoryIcon(category)} ${category}`;
      const value = document.createElement("strong");
      value.textContent = `${money(amount)} (${Math.round((amount / total) * 100)}%)`;
      const bar = document.createElement("i");
      bar.style.width = `${(amount / total) * 100}%`;
      bar.style.background = categoryColor(category);
      row.append(name, value, bar);
      return row;
    }),
  );
}

// Compares recent spending with the person's own usual amounts.
function renderAlerts() {
  const daysAgo = (count) => {
    const date = new Date();
    date.setDate(date.getDate() - count);
    return toDateKey(date);
  };
  const between = (from, to) => expenses.filter((item) => item.date >= from && item.date <= to);
  const alerts = [];
  const monthKey = bsMonthKey(todayKey);
  const spentThisMonth = sumAmounts(expenses.filter((item) => bsMonthKey(item.date) === monthKey));

  if (monthlyBudget !== null && spentThisMonth > monthlyBudget) {
    alerts.push(["warn", `⚠️ You are over this month's budget by ${money(spentThisMonth - monthlyBudget)}.`]);
  }

  // "Usual" is the daily average over the four weeks before the last 7 days.
  const older = between(daysAgo(34), daysAgo(7));
  const first = older.reduce((min, item) => (item.date < min ? item.date : min), daysAgo(7));
  const span = Math.round((new Date(daysAgo(7)) - new Date(first)) / 86400000) + 1;
  if (span >= 7) {
    const daily = sumAmounts(older) / span;
    const todayTotal = sumAmounts(between(todayKey, todayKey));
    const week = between(daysAgo(6), todayKey);
    const weekTotal = sumAmounts(week);
    if (todayTotal > daily * 2) {
      alerts.push(["warn", `⚠️ Today's spending (${money(todayTotal)}) is more than double your usual day (${money(daily)}).`]);
    }
    if (weekTotal > daily * 7 * 1.3) {
      alerts.push(["warn", `⚠️ The last 7 days (${money(weekTotal)}) are well above your usual week (${money(daily * 7)}).`]);
    } else if (week.length && weekTotal < daily * 7 * 0.8) {
      alerts.push(["cheer", `👏 Well done! You spent less than usual in the last 7 days.`]);
    }
  }

  const saved = sumAmounts((window.Savings?.data().entries || []).filter((item) => bsMonthKey(item.date) === monthKey));
  const goodSaving = monthlyBudget !== null ? monthlyBudget * 0.2 : spentThisMonth;
  if (saved > 0 && goodSaving > 0 && saved >= goodSaving) {
    alerts.push(["cheer", `👏 Excellent saving! You have put aside ${money(saved)} this month.`]);
  }

  document.querySelector("#alerts").replaceChildren(...alerts.map(([type, text]) => {
    const note = document.createElement("p");
    note.className = `alert ${type}`;
    note.textContent = text;
    return note;
  }));
}

function renderBudget(monthlyExpenses) {
  const budgetAmount = document.querySelector("#budget-left");
  const budgetCaption = document.querySelector("#budget-caption");
  if (monthlyBudgetReadFailed) {
    budgetAmount.textContent = "Unavailable";
    budgetCaption.textContent = "Budget could not be read. Open Settings to reset it.";
    return;
  }
  if (monthlyBudget === null) {
    budgetAmount.textContent = "Not set";
    budgetCaption.textContent = "Set a monthly budget in Settings";
    return;
  }
  const remaining = monthlyBudget - sumAmounts(monthlyExpenses);
  if (remaining < 0) {
    budgetAmount.textContent = "-" + money(Math.abs(remaining));
    budgetCaption.textContent = "Over budget by " + money(Math.abs(remaining)) + ". Open Settings to edit.";
    return;
  }
  budgetAmount.textContent = money(remaining);
  budgetCaption.textContent = remaining === 0
    ? "Monthly budget fully used. Open Settings to edit."
    : "From monthly budget of " + money(monthlyBudget) + ". Open Settings to edit.";
}
function getLastSevenDays(referenceDate, items) {
  const totalsByDate = new Map();
  for (const expense of items) {
    totalsByDate.set(
      expense.date,
      (totalsByDate.get(expense.date) || 0) + expense.amount,
    );
  }

  const lastDay = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(
      lastDay.getFullYear(),
      lastDay.getMonth(),
      lastDay.getDate() - 6 + index,
    );
    const key = toDateKey(date);
    return { date, key, amount: totalsByDate.get(key) || 0 };
  });
}

function renderWeeklyChart(referenceDate) {
  const days = getLastSevenDays(referenceDate, expenses);
  const maxAmount = Math.max(...days.map((day) => day.amount));
  weeklyTotal.textContent = money(sumAmounts(days));
  weeklyChart.setAttribute(
    "aria-label",
    `Daily spending for the last seven local days: ${days
      .map(
        (day) =>
          `${BikramSambat.formatDate(day.date)}: ${money(day.amount)}`,
      )
      .join("; ")}`,
  );
  weeklyChart.replaceChildren(
    ...days.map((day) => {
      const column = document.createElement("div");
      column.className = "chart-day";
      if (day.key === todayKey) column.classList.add("is-today");
      column.title = `${BikramSambat.formatDate(day.date)}: ${money(day.amount)}`;

      const value = document.createElement("span");
      value.className = "chart-day-value";
      value.textContent = `रू ${compactNumberFormat.format(day.amount)}`;

      const track = document.createElement("div");
      track.className = "chart-bar-track";
      track.setAttribute("aria-hidden", "true");
      const bar = document.createElement("span");
      bar.className = "chart-bar-fill";
      const height = maxAmount > 0 && day.amount > 0
        ? Math.max(4, (day.amount / maxAmount) * 100)
        : 0;
      bar.style.height = `${height}%`;
      track.append(bar);

      const labels = document.createElement("div");
      labels.className = "chart-day-label";
      const weekday = document.createElement("span");
      weekday.className = "chart-weekday";
      weekday.textContent = BikramSambat.formatWeekday(day.date);
      const dayNumber = document.createElement("span");
      dayNumber.className = "chart-day-number";
      dayNumber.textContent = BikramSambat.formatShortDate(day.date);
      labels.append(weekday, dayNumber);

      column.append(value, track, labels);
      return column;
    }),
  );
}

function categoryColor(category) {
  if (Object.prototype.hasOwnProperty.call(CATEGORY_COLORS, category)) {
    return CATEGORY_COLORS[category];
  }
  let hash = 0;
  for (let index = 0; index < category.length; index += 1) {
    hash = (hash * 31 + category.charCodeAt(index)) % 360;
  }
  return `hsl(${hash} 58% 62%)`;
}

function renderCategoryChart() {
  const categoryAmounts = new Map();
  for (const expense of expenses) {
    categoryAmounts.set(
      expense.category,
      (categoryAmounts.get(expense.category) || 0) + expense.amount,
    );
  }
  const categories = Array.from(categoryAmounts, ([category, amount]) => ({
    category,
    amount,
  })).sort((a, b) => a.category.localeCompare(b.category));
  const total = sumAmounts(expenses);
  categoryTotal.textContent = money(total);
  categoryDonutTotal.textContent = money(total);
  categoryLegend.replaceChildren();

  if (!categories.length || total <= 0) {
    categoryChartContent.hidden = true;
    categoryEmpty.hidden = false;
    categoryChart.style.background = "var(--line)";
    categoryChart.setAttribute("aria-label", "No spending data yet.");
    return;
  }

  categoryEmpty.hidden = true;
  categoryChartContent.hidden = false;
  let currentPercent = 0;
  const segments = categories.map(({ category, amount }) => {
    const start = currentPercent;
    currentPercent += (amount / total) * 100;
    return `${categoryColor(category)} ${start}% ${currentPercent}%`;
  });
  categoryChart.style.background = `conic-gradient(${segments.join(", ")})`;
  categoryChart.setAttribute(
    "aria-label",
    `Spending by category: ${categories
      .map(({ category, amount }) => `${category}, ${money(amount)}`)
      .join("; ")}. Total: ${money(total)}.`,
  );
  categoryLegend.replaceChildren(
    ...categories.map(({ category, amount }) => {
      const item = document.createElement("li");
      const swatch = document.createElement("span");
      swatch.className = "category-swatch";
      swatch.style.setProperty("--category-color", categoryColor(category));
      swatch.setAttribute("aria-hidden", "true");

      const name = document.createElement("span");
      name.className = "category-name";
      name.textContent = category;

      const value = document.createElement("strong");
      value.className = "category-amount";
      value.textContent = money(amount);
      item.append(swatch, name, value);
      return item;
    }),
  );
}

function createExpenseRow(expense) {
  const row = document.createElement("tr");
  const nameCell = document.createElement("td");
  nameCell.className = "expense-name-cell";

  const icon = document.createElement("span");
  icon.className = "expense-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = categoryIcon(expense.category);
  const name = document.createElement("span");
  name.textContent = expense.name;
  nameCell.append(icon, name);

  const categoryCell = document.createElement("td");
  const badge = document.createElement("span");
  badge.className = "category-badge";
  badge.textContent = expense.category;
  categoryCell.append(badge);

  const dateCell = document.createElement("td");
  dateCell.textContent = BikramSambat.formatDate(expense.date);

  const amountCell = document.createElement("td");
  amountCell.className = "amount-cell";
  amountCell.textContent = money(expense.amount);

  const actionCell = document.createElement("td");
  const removeButton = document.createElement("button");
  removeButton.className = "delete-button";
  removeButton.type = "button";
  removeButton.dataset.deleteId = expense.id;
  removeButton.setAttribute("aria-label", `Remove ${expense.name}`);
  removeButton.title = "Remove expense";
  removeButton.textContent = "×";
  const editButton = document.createElement("button");
  editButton.className = "delete-button edit-button";
  editButton.type = "button";
  editButton.dataset.editId = expense.id;
  editButton.setAttribute("aria-label", `Edit ${expense.name}`);
  editButton.title = "Edit expense";
  editButton.textContent = "✎";
  actionCell.className = "action-cell";
  actionCell.append(editButton, removeButton);

  row.append(nameCell, categoryCell, dateCell, amountCell, actionCell);
  return row;
}

function categoryIcon(category) {
  const icons = {
    Food: "☕",
    Transport: "🚌",
    Books: "📚",
    Supplies: "✏️",
    Fun: "🎟️",
    Other: "✦",
  };
  return icons[category] || icons.Other;
}

function money(amount) {
  return `रू ${numberFormat.format(amount)}`;
}

function sumAmounts(items) {
  return items.reduce((sum, expense) => sum + expense.amount, 0);
}

function pluralize(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function showToast(message, onUndo) {
  const hide = () => {
    toast.classList.remove("visible");
    toast.querySelector("button")?.remove();
  };
  toast.textContent = message;
  if (onUndo) {
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "toast-undo";
    undo.textContent = "Undo";
    undo.addEventListener("click", () => {
      hide();
      onUndo();
    });
    toast.append(undo);
  }
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hide, onUndo ? 6000 : 2400);
}

function scheduleMidnightRefresh() {
  const now = new Date();
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  window.setTimeout(() => {
    render();
    scheduleMidnightRefresh();
  }, nextMidnight.getTime() - now.getTime() + 50);
}

render();
updateLiveClock();
window.setInterval(updateLiveClock, 1000);
if (userName) showTracker();
else showNameScreen();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) render();
});
scheduleMidnightRefresh();

// Mobile menu
(() => {
  const sidebar = document.querySelector(".sidebar");
  const pages = Array.from(document.querySelectorAll("#tracker-app .main-content"));
  const backdrop = document.createElement("div");
  backdrop.className = "menu-backdrop";
  sidebar.before(backdrop);
  sidebar.id = "side-menu";

  const buttons = pages.map((page) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "menu-button";
    button.textContent = "☰";
    button.setAttribute("aria-label", "Open menu");
    button.setAttribute("aria-controls", "side-menu");
    button.setAttribute("aria-expanded", "false");
    page.querySelector(".topbar").prepend(button);
    return button;
  });

  const close = document.createElement("button");
  close.type = "button";
  close.className = "menu-close";
  close.textContent = "×";
  close.setAttribute("aria-label", "Close menu");
  sidebar.prepend(close);

  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    buttons.forEach((button) => button.setAttribute("aria-expanded", String(open)));
    pages.forEach((page) => { page.inert = open; });
  }

  buttons.forEach((button) => button.addEventListener("click", () => {
    setMenu(true);
    close.focus();
  }));
  close.addEventListener("click", () => setMenu(false));
  backdrop.addEventListener("click", () => setMenu(false));
  sidebar.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  window.addEventListener("hashchange", () => setMenu(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });
  window.matchMedia("(min-width: 761px)").addEventListener("change", () => setMenu(false));
})();
