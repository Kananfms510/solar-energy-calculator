
"use strict";

const STORAGE_KEY = "solar-pro-v3-projects";

let lang = "ar";
let dark = false;
let devices = [];

const library = [
  ["إضاءة LED", "LED Light", 10],
  ["مروحة", "Fan", 60],
  ["تلفزيون", "TV", 100],
  ["ثلاجة", "Refrigerator", 150],
  ["كمبيوتر محمول", "Laptop", 65],
  ["كمبيوتر مكتبي", "Desktop", 250],
  ["غسالة", "Washing Machine", 500],
  ["مكيف", "Air Conditioner", 1200],
  ["سخان مياه", "Water Heater", 2000],
  ["شاحن هاتف", "Phone Charger", 15]
];

const countries = {
  US: ["United States", "USD"],
  SD: ["Sudan", "SDG"],
  SA: ["Saudi Arabia", "SAR"],
  AE: ["United Arab Emirates", "AED"],
  EG: ["Egypt", "EGP"],
  DE: ["Germany", "EUR"]
};

const $ = id => document.getElementById(id);

const tr = (ar, en) => lang === "ar" ? ar : en;

function number(value, min = 0, max = 1000000000) {
  const n = Number(value);
  return Number.isFinite(n)
    ? Math.min(max, Math.max(min, n))
    : min;
}

function read(id, fallback = 0, min = 0, max = 1000000000) {
  return number($(id)?.value ?? fallback, min, max);
}

function format(value, digits = 2) {
  return Number.isFinite(value)
    ? value.toFixed(digits)
    : "—";
}

function money(value) {
  const currency = $("currency")?.value || "USD";
  return format(value) + " " + currency;
}

function output(id, value) {
  if ($(id)) $(id).textContent = value;
}

function addDevice(data = {}) {
  devices.push({
    name: String(data.name || ""),
    watts: number(data.watts ?? 100),
    qty: Math.floor(number(data.qty ?? 1, 1)),
    hours: number(data.hours ?? 1, 0, 24)
  });

  renderDevices();
  calculate();
}

function removeDevice(index) {
  devices.splice(index, 1);
  renderDevices();
  calculate();
}

function addFromLibrary() {
  const index = Number($("deviceLibrary")?.value);

  if (!Number.isInteger(index) || !library[index]) {
    return;
  }

  const item = library[index];

  addDevice({
    name: lang === "ar" ? item[0] : item[1],
    watts: item[2],
    qty: 1,
    hours: 1
  });
}

function renderLibrary() {
  const select = $("deviceLibrary");
  if (!select) return;

  select.replaceChildren();

  library.forEach((item, index) => {
    const option = document.createElement("option");

    option.value = index;
    option.textContent =
      (lang === "ar" ? item[0] : item[1]) +
      " — " + item[2] + " W";

    select.appendChild(option);
  });
}

function createField(label, value, type, callback, min, max) {
  const wrapper = document.createElement("div");
  const title = document.createElement("label");
  const input = document.createElement("input");

  title.textContent = label;
  input.type = type;
  input.value = value;

  if (type === "number") {
    input.min = min;
    input.max = max;
    input.step = "any";
  }

  input.addEventListener("input", () => {
    callback(input.value);
    calculate();
  });

  input.addEventListener("change", () => {
    if (type === "number") {
      input.value = number(input.value, min, max);
      callback(input.value);
      calculate();
    }
  });

  title.appendChild(input);
  wrapper.appendChild(title);

  return wrapper;
}

function renderDevices() {
  const container = $("devices");
  if (!container) return;

  container.replaceChildren();

  devices.forEach((device, index) => {
    const card = document.createElement("div");
    card.className = "device";

    card.appendChild(createField(
      tr("اسم الجهاز", "Device Name"),
      device.name,
      "text",
      value => device.name = value
    ));

    const fields = document.createElement("div");
    fields.className = "fields";

    fields.appendChild(createField(
      tr("الواط", "Watts"),
      device.watts,
      "number",
      value => device.watts = number(value),
      0, 1000000000
    ));

    fields.appendChild(createField(
      tr("العدد", "Quantity"),
      device.qty,
      "number",
      value => device.qty = Math.floor(number(value, 1)),
      1, 1000000000
    ));

    fields.appendChild(createField(
      tr("الساعات", "Hours"),
      device.hours,
      "number",
      value => device.hours = number(value, 0, 24),
      0, 24
    ));

    card.appendChild(fields);

    const energy = document.createElement("p");
    energy.className = "muted";
    energy.id = "deviceEnergy" + index;

    card.appendChild(energy);

    const button = document.createElement("button");
    button.className = "remove";
    button.textContent = tr("حذف", "Remove");
    button.onclick = () => removeDevice(index);

    card.appendChild(button);
    container.appendChild(card);
  });
}

function calculate() {
  let daily = 0;
  let connectedLoad = 0;

  devices.forEach((device, index) => {
    const load = device.watts * device.qty;
    const energy = load * device.hours / 1000;

    connectedLoad += load;
    daily += energy;

    output(
      "deviceEnergy" + index,
      format(energy) + " kWh/day"
    );
  });

  const monthly = daily * 30;
  const yearly = daily * 365;

  const sunHours = read("sunHours", 5, 0, 24);
  const efficiency = read("efficiency", 80, 1, 100) / 100;
  const solarCapacity = read("solarCapacity", 1);
  const backupDays = read("backupDays", 1, 0, 365);
  const tariff = read("tariff", 0.15);
  const projectCost = read("projectCost", 0);

  const production =
    solarCapacity * sunHours * efficiency;

  const theoreticalSolar =
    sunHours > 0
      ? daily / (sunHours * efficiency)
      : NaN;

  const backupEnergy = daily * backupDays;

  const coverage = daily > 0
    ? Math.min(100, production / daily * 100)
    : 0;

  const balance = production - daily;

  const monthlyCost = monthly * tariff;
  const yearlyCost = yearly * tariff;

  const potentialSavings =
    Math.min(daily, production) * 365 * tariff;

  const payback = potentialSavings > 0
    ? projectCost / potentialSavings
    : NaN;

  output("daily", format(daily) + " kWh");
  output("monthly", format(monthly) + " kWh");
  output("yearly", format(yearly) + " kWh");

  output(
    "connectedLoad",
    format(connectedLoad / 1000) + " kW"
  );

  output(
    "solarRequired",
    format(theoreticalSolar) + " kW"
  );

  output("production", format(production) + " kWh");
  output("backupEnergy", format(backupEnergy) + " kWh");
  output("coverage", format(coverage) + "%");
  output("balance", format(balance) + " kWh");

  output("monthlyCost", money(monthlyCost));
  output("yearlyCost", money(yearlyCost));
  output("totalCost", money(projectCost));
  output("savings", money(potentialSavings));

  output(
    "payback",
    format(payback) + " " + tr("سنة", "years")
  );

  renderChart(daily);
}

function renderChart(total) {
  const chart = $("chart");
  if (!chart) return;

  chart.replaceChildren();

  devices.forEach((device, index) => {
    const energy =
      device.watts * device.qty * device.hours / 1000;

    const percent = total > 0
      ? energy / total * 100
      : 0;

    const row = document.createElement("div");
    row.className = "chart-row";

    const label = document.createElement("div");
    label.className = "chart-label";

    const name = document.createElement("span");
    name.textContent = device.name ||
      tr("جهاز ", "Device ") + (index + 1);

    const value = document.createElement("span");
    value.textContent = format(percent, 1) + "%";

    label.append(name, value);

    const track = document.createElement("div");
    track.className = "chart-track";

    const bar = document.createElement("div");
    bar.className = "chart-bar";
    bar.style.width = percent + "%";

    track.appendChild(bar);
    row.append(label, track);
    chart.appendChild(row);
  });
}

function changeCountry() {
  const country = countries[$("country")?.value];

  if (country && $("currency")) {
    $("currency").value = country[1];
  }

  calculate();
}

function translate() {
  document.documentElement.lang = lang;
  document.documentElement.dir =
    lang === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-ar][data-en]")
    .forEach(element => {
      element.textContent =
        lang === "ar"
          ? element.dataset.ar
          : element.dataset.en;
    });

  output(
    "languageButton",
    lang === "ar" ? "English" : "العربية"
  );

  renderLibrary();
  renderDevices();
  renderProjects();
  calculate();
}

function toggleLanguage() {
  lang = lang === "ar" ? "en" : "ar";
  translate();
}

function toggleDark() {
  dark = !dark;
  document.body.classList.toggle("dark", dark);
}

function showPage(id) {
  document.querySelectorAll("[data-page]")
    .forEach(page => {
      page.hidden = page.id !== id;
    });

  document.querySelectorAll("[data-target]")
    .forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.target === id
      );
    });
}

const settingIds = [
  "country",
  "currency",
  "sunHours",
  "efficiency",
  "solarCapacity",
  "backupDays",
  "tariff",
  "projectCost"
];

function getProjects() {
  try {
    const data = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveProject() {
  const name = $("projectName")?.value.trim();

  if (!name) {
    alert(tr(
      "أدخل اسم المشروع",
      "Enter a project name"
    ));
    return;
  }

  const settings = {};

  settingIds.forEach(id => {
    if ($(id)) settings[id] = $(id).value;
  });

  const projects = getProjects();

  projects.push({
    id: Date.now().toString(),
    name,
    date: new Date().toISOString(),
    devices,
    settings,
    lang,
    dark
  });

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(projects)
    );

    renderProjects();

    alert(tr(
      "تم حفظ المشروع",
      "Project saved"
    ));
  } catch {
    alert(tr(
      "تعذر حفظ المشروع",
      "Unable to save project"
    ));
  }
}

function loadProject(id) {
  const project = getProjects()
    .find(item => item.id === id);

  if (!project) return;

  devices = (project.devices || []).map(device => ({
    name: String(device.name || ""),
    watts: number(device.watts),
    qty: Math.floor(number(device.qty, 1)),
    hours: number(device.hours, 0, 24)
  }));

  Object.entries(project.settings || {})
    .forEach(([key, value]) => {
      if (settingIds.includes(key) && $(key)) {
        $(key).value = value;
      }
    });

  lang = project.lang === "en" ? "en" : "ar";
  dark = Boolean(project.dark);

  document.body.classList.toggle("dark", dark);

  if ($("projectName")) {
    $("projectName").value = project.name;
  }

  translate();
  showPage("dashboardPage");
}

function deleteProject(id) {
  if (!confirm(tr(
    "هل تريد حذف المشروع؟",
    "Delete this project?"
  ))) return;

  try {
    const projects = getProjects()
      .filter(item => item.id !== id);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(projects)
    );

    renderProjects();
  } catch {
    alert(tr("تعذر الحذف", "Delete failed"));
  }
}

function renderProjects() {
  const container = $("projects");
  if (!container) return;

  container.replaceChildren();

  getProjects().forEach(project => {
    const card = document.createElement("div");
    card.className = "project";

    const name = document.createElement("h3");
    name.textContent = project.name;

    const date = document.createElement("p");
    date.textContent =
      new Date(project.date).toLocaleDateString();

    const open = document.createElement("button");
    open.textContent = tr("فتح المشروع", "Open");
    open.onclick = () => loadProject(project.id);

    const remove = document.createElement("button");
    remove.className = "remove";
    remove.textContent = tr("حذف", "Delete");
    remove.onclick = () => deleteProject(project.id);

    card.append(name, date, open, remove);
    container.appendChild(card);
  });
}

function printReport() {
  calculate();

  const pages = [...document.querySelectorAll("[data-page]")];
  const states = pages.map(page => page.hidden);

  pages.forEach(page => {
    page.hidden = page.id === "projectsPage";
  });

  const restore = () => {
    pages.forEach((page, index) => {
      page.hidden = states[index];
    });
  };

  window.addEventListener("afterprint", restore, {
    once: true
  });

  window.print();
}

document.addEventListener("DOMContentLoaded", () => {
  renderLibrary();

  if (devices.length === 0) {
    addDevice();
  }

  settingIds.forEach(id => {
    $(id)?.addEventListener("input", calculate);
  });

  $("country")?.addEventListener("change", changeCountry);

  translate();
  showPage("dashboardPage");

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js")
      .catch(console.error);
  }
});
