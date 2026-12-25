// Savings and goals. Uses money, showToast and toDateKey from app.js.
window.Savings = (() => {
  const KEY = "spendwise-savings";
  const $ = (selector) => document.querySelector(selector);
  const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);
  const isAmount = (value) => Number.isFinite(value) && value > 0;
  const isGoal = (g) => Boolean(g) && typeof g.id === "string" && typeof g.name === "string" && isAmount(g.target);
  const isEntry = (e) => Boolean(e) && typeof e.id === "string" && typeof e.note === "string" &&
    typeof e.goalId === "string" && isAmount(e.amount) && isDate(e.date);

  let locked = false;
  let data = { goals: [], entries: [] };
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || "null");
    if (stored) {
      data = { goals: stored.goals.filter(isGoal), entries: stored.entries.filter(isEntry) };
      // Never overwrite records that could not be read.
      locked = data.goals.length !== stored.goals.length || data.entries.length !== stored.entries.length;
    }
  } catch (error) {
    console.error("Could not read savings.", error);
    locked = true;
  }

  function commit(next) {
    if (locked) {
      showToast("Saving is off: your savings data could not be read.");
      return false;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch (error) {
      console.error("Could not save savings.", error);
      showToast("Could not save. Check your browser storage.");
      return false;
    }
    data = next;
    render();
    return true;
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function removeButton(label, list, id) {
    const button = element("button", "×");
    button.type = "button";
    button.className = "delete-button";
    button.setAttribute("aria-label", `Remove ${label}`);
    button.addEventListener("click", () => {
      const removed = data[list].find((item) => item.id === id);
      if (!commit({ ...data, [list]: data[list].filter((item) => item.id !== id) })) return;
      showToast("Removed", () => commit({ ...data, [list]: [...data[list], removed] }));
    });
    return button;
  }

  const sum = (items) => items.reduce((total, item) => total + item.amount, 0);

  function input(label, type, value) {
    const wrap = element("label", label);
    const field = document.createElement("input");
    field.className = "form-input";
    field.type = type;
    field.required = true;
    if (type === "number") {
      field.step = "0.01";
      field.min = "0";
    } else {
      field.maxLength = 60;
    }
    field.value = value;
    wrap.append(field);
    return { wrap, field };
  }

  function form(button, fields, onSubmit) {
    const node = document.createElement("form");
    node.className = "save-form";
    const submit = element("button", button);
    submit.className = "secondary-button";
    node.append(...fields.map((f) => f.wrap), submit);
    node.addEventListener("submit", (event) => {
      event.preventDefault();
      onSubmit();
    });
    return node;
  }

  const newEntry = (goalId, amount) =>
    ({ id: crypto.randomUUID(), amount, note: "", goalId, date: toDateKey(new Date()) });

  // Entries after changing one goal's collected total. A lower total trims its newest entries first.
  function withCollected(goalId, total) {
    let extra = sum(data.entries.filter((e) => e.goalId === goalId)) - total;
    if (extra < -0.001) return [...data.entries, newEntry(goalId, Math.round(-extra * 100) / 100)];
    const entries = [];
    [...data.entries].reverse().forEach((entry) => {
      if (entry.goalId !== goalId || extra <= 0.001) {
        entries.unshift(entry);
        return;
      }
      const left = Math.round((entry.amount - extra) * 100) / 100;
      extra -= entry.amount;
      if (left > 0) entries.unshift({ ...entry, amount: left });
    });
    return entries;
  }

  function goalControls(goal, saved) {
    const box = document.createElement("div");
    box.className = "goal-controls";

    const money_ = input("Add money (NPR)", "number", "");
    const add = form("Add", [money_], () => {
      const amount = Number(money_.field.value);
      if (!isAmount(amount)) return;
      if (commit({ ...data, entries: [...data.entries, newEntry(goal.id, amount)] })) showToast(`Added to ${goal.name}`);
    });

    const name = input("Goal name", "text", goal.name);
    const target = input("Budget needed (NPR)", "number", goal.target);
    const collected = input("Collected so far (NPR)", "number", Math.round(saved * 100) / 100);
    const edit = form("Save changes", [name, target, collected], () => {
      const next = { ...goal, name: name.field.value.trim(), target: Number(target.field.value) };
      const total = Number(collected.field.value);
      if (!next.name || !isAmount(next.target) || !Number.isFinite(total) || total < 0) {
        showToast("Enter a name, a budget above zero and a collected amount.");
        return;
      }
      const goals = data.goals.map((g) => (g.id === goal.id ? next : g));
      if (commit({ goals, entries: withCollected(goal.id, total) })) showToast("Goal updated");
    });

    const details = document.createElement("details");
    details.append(element("summary", "Edit goal"), edit);
    box.append(add, details);
    return box;
  }

  function renderCharts() {
    const total = sum(data.entries);
    // The last six Nepali months, oldest first.
    const months = new Map();
    const day = new Date();
    while (months.size < 6) {
      const key = bsMonthKey(toDateKey(day));
      if (!months.has(key)) months.set(key, BikramSambat.formatDate(day).split(" ").slice(1, -1).join(" "));
      day.setDate(day.getDate() - 1);
    }
    const totals = Array.from(months, ([key, label]) =>
      ({ label, amount: sum(data.entries.filter((e) => bsMonthKey(e.date) === key)) })).reverse();
    const max = Math.max(1, ...totals.map((m) => m.amount));
    $("#saving-months").setAttribute("aria-label", totals.map((m) => `${m.label}: ${money(m.amount)}`).join("; "));
    $("#saving-months").replaceChildren(...totals.map((m) => {
      const column = document.createElement("div");
      const bar = document.createElement("i");
      bar.style.height = `${(m.amount / max) * 110 + 3}px`;
      column.append(element("small", compactNumberFormat.format(m.amount)), bar, element("span", m.label));
      return column;
    }));

    const groups = [{ id: "", name: "General savings" }, ...data.goals].map((g) => ({
      name: g.name,
      amount: sum(data.entries.filter((e) => (data.goals.some((x) => x.id === e.goalId) ? e.goalId : "") === g.id)),
    })).filter((g) => g.amount > 0);
    $("#saving-split-empty").hidden = groups.length > 0;
    $("#saving-split").replaceChildren(...groups.map((g) => {
      const row = document.createElement("li");
      const bar = document.createElement("i");
      bar.style.width = `${(g.amount / total) * 100}%`;
      bar.style.background = "#2f7a59";
      row.append(element("span", g.name), element("strong", money(g.amount)), bar);
      return row;
    }));

    // Front page: total saved and the unfinished goal closest to done.
    const next = data.goals
      .map((g) => ({ ...g, saved: sum(data.entries.filter((e) => e.goalId === g.id)) }))
      .filter((g) => g.saved < g.target)
      .sort((a, b) => b.saved / b.target - a.saved / a.target)[0];
    $("#home-saved").textContent = money(total);
    $("#home-progress").hidden = !next;
    if (next) $("#home-progress").value = next.saved / next.target;
    $("#home-motivation").textContent = next
      ? `${next.name}: ${Math.floor((next.saved / next.target) * 100)}% there, ${money(next.target - next.saved)} to go. Keep going!`
      : total > 0 ? "Great work. Every rupee you keep counts." : "Start small. Your first saving is the hardest step.";
  }

  function render() {
    renderCharts();
    renderAlerts();
    $("#savings-total").textContent = money(sum(data.entries));

    const select = $("#saving-goal");
    const chosen = select.value;
    select.replaceChildren(new Option("General savings", ""), ...data.goals.map((g) => new Option(g.name, g.id)));
    select.value = data.goals.some((g) => g.id === chosen) ? chosen : "";

    $("#goal-list").replaceChildren(...data.goals.map((goal) => {
      const saved = sum(data.entries.filter((e) => e.goalId === goal.id));
      const item = document.createElement("li");
      const bar = document.createElement("progress");
      bar.max = goal.target;
      bar.value = Math.min(saved, goal.target);
      bar.setAttribute("aria-label", `${goal.name} progress`);
      const status = saved >= goal.target ? "Goal reached! 🎉" : `${money(goal.target - saved)} to go`;
      item.append(element("strong", goal.name), removeButton(goal.name, "goals", goal.id), bar,
        element("span", `${money(saved)} of ${money(goal.target)}. ${status}`), goalControls(goal, saved));
      return item;
    }));

    $("#saving-list").replaceChildren(...[...data.entries].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => {
      const goal = data.goals.find((g) => g.id === entry.goalId);
      const item = document.createElement("li");
      item.append(element("strong", entry.note || "Saved money"), removeButton(entry.note || "saving", "entries", entry.id),
        element("span", `${BikramSambat.formatDate(entry.date)}, ${goal ? goal.name : "General savings"}`),
        element("b", money(entry.amount)));
      return item;
    }));
  }

  $("#goal-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("#goal-name").value.trim();
    const target = Number($("#goal-target").value);
    if (!name || !isAmount(target)) return;
    if (commit({ ...data, goals: [...data.goals, { id: crypto.randomUUID(), name, target }] })) {
      event.target.reset();
      showToast("Goal added");
    }
  });

  $("#saving-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const amount = Number($("#saving-amount").value);
    if (!isAmount(amount)) return;
    const entry = { id: crypto.randomUUID(), amount, note: $("#saving-note").value.trim(), goalId: $("#saving-goal").value, date: toDateKey(new Date()) };
    if (commit({ ...data, entries: [...data.entries, entry] })) {
      $("#saving-amount").value = "";
      $("#saving-note").value = "";
      showToast("Saving added");
    }
  });

  render();

  return {
    data: () => data,
    // Adds records from a backup without replacing existing ones.
    merge(backup) {
      if (!backup || !Array.isArray(backup.goals) || !Array.isArray(backup.entries)) return true;
      const add = (current, incoming, valid) => [...current,
        ...incoming.filter((item) => valid(item) && !current.some((old) => old.id === item.id))];
      return commit({ goals: add(data.goals, backup.goals, isGoal), entries: add(data.entries, backup.entries, isEntry) });
    },
  };
})();
