const STORAGE_KEY = "expense_snapshot_v1";

const CURRENCY_CONFIG = {
  INR: { symbol: "₹", locale: "en-IN" },
  USD: { symbol: "$", locale: "en-US" },
  EUR: { symbol: "€", locale: "de-DE" },
  GBP: { symbol: "£", locale: "en-GB" },
};

let state = loadState();

function getDefaultState() {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return {
    currency: "INR",
    selectedMonth: ym,
    months: {
      [ym]: {
        banks: [{ name: "Main Bank", amount: 0 }],
        investments: [{ name: "Mutual Funds", amount: 0 }],
        lent: [],
        note: "",
      },
    },
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.months || Object.keys(parsed.months).length === 0) {
      return getDefaultState();
    }
    return parsed;
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const ind = document.getElementById("saveIndicator");
  if (ind) {
    ind.textContent = "Saved";
    ind.style.opacity = "1";
  }
}

function formatMoney(val) {
  const cfg = CURRENCY_CONFIG[state.currency] || CURRENCY_CONFIG.INR;
  const num = Number(val) || 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: state.currency,
    maximumFractionDigits: 0,
  }).format(num);
}

function formatMonthLabel(ym) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function getSortedMonthsDesc() {
  return Object.keys(state.months).sort((a, b) => b.localeCompare(a));
}

function sumBucket(list) {
  return (list || []).reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
}

function getMonthTotals(ym) {
  const m = state.months[ym];
  if (!m) return { bank: 0, inv: 0, lent: 0, total: 0 };
  const bank = sumBucket(m.banks);
  const inv = sumBucket(m.investments);
  const lent = sumBucket(m.lent);
  return { bank, inv, lent, total: bank + inv + lent };
}

function renderAll() {
  document.getElementById("currencySelect").value = state.currency;
  const brandIcon = document.querySelector(".brand-icon");
  if (brandIcon) brandIcon.textContent = (CURRENCY_CONFIG[state.currency] || CURRENCY_CONFIG.INR).symbol;

  renderSidebar();
  renderSummary();
  renderInsights();
  renderChart();
  renderNote();
  renderBuckets();
}

function renderSidebar() {
  const listEl = document.getElementById("monthList");
  const months = getSortedMonthsDesc();
  if (!state.months[state.selectedMonth] && months.length > 0) {
    state.selectedMonth = months[0];
  }

  listEl.innerHTML = "";
  months.forEach((ym) => {
    const totals = getMonthTotals(ym);
    const hasNote = Boolean(state.months[ym].note && state.months[ym].note.trim());
    const item = document.createElement("div");
    item.className = `month-item ${ym === state.selectedMonth ? "active" : ""}`;
    item.innerHTML = `
      <div class="month-item-left">
        <span class="month-name">${formatMonthLabel(ym)}</span>
        <span class="month-total">${formatMoney(totals.total)}</span>
      </div>
      ${hasNote ? '<span class="month-note-dot" title="Has monthly note"></span>' : ""}
    `;
    item.addEventListener("click", () => {
      state.selectedMonth = ym;
      saveState();
      renderAll();
    });
    listEl.appendChild(item);
  });
}

function renderDelta(elId, current, previous) {
  const el = document.getElementById(elId);
  if (previous === null) {
    el.textContent = "First recorded month";
    el.className = "card-delta";
    return;
  }
  const diff = current - previous;
  const pct = previous !== 0 ? ((diff / previous) * 100).toFixed(1) : "0.0";
  const sign = diff > 0 ? "+" : "";
  el.textContent = `${sign}${formatMoney(diff)} (${sign}${pct}%) vs prev`;
  el.className = `card-delta ${diff > 0 ? "pos" : diff < 0 ? "neg" : ""}`;
}

function renderSummary() {
  const months = getSortedMonthsDesc();
  const idx = months.indexOf(state.selectedMonth);
  const prevYm = idx >= 0 && idx + 1 < months.length ? months[idx + 1] : null;

  const cur = getMonthTotals(state.selectedMonth);
  const prev = prevYm ? getMonthTotals(prevYm) : null;

  document.getElementById("totalNetWorth").textContent = formatMoney(cur.total);
  document.getElementById("totalBank").textContent = formatMoney(cur.bank);
  document.getElementById("totalInvestments").textContent = formatMoney(cur.inv);
  document.getElementById("totalLent").textContent = formatMoney(cur.lent);

  renderDelta("totalDelta", cur.total, prev ? prev.total : null);
  renderDelta("bankDelta", cur.bank, prev ? prev.bank : null);
  renderDelta("investmentsDelta", cur.inv, prev ? prev.inv : null);
  renderDelta("lentDelta", cur.lent, prev ? prev.lent : null);
}

function renderInsights() {
  const monthsDesc = getSortedMonthsDesc();
  const idx = monthsDesc.indexOf(state.selectedMonth);
  const prevYm = idx >= 0 && idx + 1 < monthsDesc.length ? monthsDesc[idx + 1] : null;
  const m = state.months[state.selectedMonth];
  const income = m && m.income ? Number(m.income) : 0;

  document.getElementById("monthIncome").value = income > 0 ? income : "";

  const curTotal = getMonthTotals(state.selectedMonth).total;
  const prevTotal = prevYm ? getMonthTotals(prevYm).total : null;

  const savedEl = document.getElementById("insightSaved");
  const expEl = document.getElementById("insightExpenses");
  const rateEl = document.getElementById("insightRate");
  const avgEl = document.getElementById("insightAvg");

  if (prevTotal === null) {
    savedEl.textContent = "Need prev month";
    savedEl.className = "insight-value";
    expEl.textContent = "—";
    rateEl.textContent = "—";
  } else {
    const saved = curTotal - prevTotal;
    const sign = saved > 0 ? "+" : "";
    savedEl.textContent = `${sign}${formatMoney(saved)}`;
    savedEl.className = `insight-value ${saved > 0 ? "pos" : saved < 0 ? "neg" : ""}`;

    if (income > 0) {
      const expenses = income - saved;
      const rate = ((saved / income) * 100).toFixed(1);
      expEl.textContent = formatMoney(expenses);
      rateEl.textContent = `${rate}%`;
      rateEl.className = `insight-value ${saved >= 0 ? "pos" : "neg"}`;
    } else {
      expEl.textContent = "Enter income ↑";
      rateEl.textContent = "—";
      rateEl.className = "insight-value";
    }
  }

  // Average monthly savings across all consecutive months
  const monthsAsc = [...monthsDesc].reverse();
  if (monthsAsc.length < 2) {
    avgEl.textContent = "Need 2+ months";
    avgEl.className = "insight-value";
  } else {
    const firstTotal = getMonthTotals(monthsAsc[0]).total;
    const lastTotal = getMonthTotals(monthsAsc[monthsAsc.length - 1]).total;
    const avg = (lastTotal - firstTotal) / (monthsAsc.length - 1);
    const sign = avg > 0 ? "+" : "";
    avgEl.textContent = `${sign}${formatMoney(avg)}/mo`;
    avgEl.className = `insight-value ${avg > 0 ? "pos" : avg < 0 ? "neg" : ""}`;
  }
}

function renderNote() {
  const m = state.months[state.selectedMonth];
  document.getElementById("monthNote").value = m ? m.note || "" : "";
}

function renderBuckets() {
  const m = state.months[state.selectedMonth];
  if (!m) return;
  renderBucketTable("banksBody", "banks", m.banks || []);
  renderBucketTable("investmentsBody", "investments", m.investments || []);
  renderBucketTable("lentBody", "lent", m.lent || []);
}

function renderBucketTable(tbodyId, bucketKey, rows) {
  const tbody = document.getElementById(tbodyId);
  tbody.innerHTML = "";

  if (rows.length === 0) {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td colspan="3" class="muted" style="padding:10px 4px;">No entries yet. Click + Add.</td>`;
    tbody.appendChild(tr);
    return;
  }

  rows.forEach((row, index) => {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "cell-input";
    nameInput.value = row.name || "";
    nameInput.placeholder = "Name";
    nameInput.addEventListener("input", (e) => {
      state.months[state.selectedMonth][bucketKey][index].name = e.target.value;
      saveState();
    });
    nameTd.appendChild(nameInput);

    const amtTd = document.createElement("td");
    amtTd.className = "num-col";
    const amtInput = document.createElement("input");
    amtInput.type = "number";
    amtInput.className = "cell-input cell-num";
    amtInput.value = row.amount ?? 0;
    amtInput.addEventListener("input", (e) => {
      state.months[state.selectedMonth][bucketKey][index].amount = Number(e.target.value) || 0;
      saveState();
      renderSidebar();
      renderSummary();
      renderChart();
    });
    amtTd.appendChild(amtInput);

    const actTd = document.createElement("td");
    actTd.className = "action-col";
    const delBtn = document.createElement("button");
    delBtn.className = "del-btn";
    delBtn.title = "Remove row";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", () => {
      state.months[state.selectedMonth][bucketKey].splice(index, 1);
      saveState();
      renderAll();
    });
    actTd.appendChild(delBtn);

    tr.appendChild(nameTd);
    tr.appendChild(amtTd);
    tr.appendChild(actTd);
    tbody.appendChild(tr);
  });
}

function renderChart() {
  const svg = document.getElementById("trendChart");
  const monthsAsc = getSortedMonthsDesc().reverse().slice(-12);
  if (monthsAsc.length === 0) {
    svg.innerHTML = "";
    return;
  }

  const points = monthsAsc.map((ym) => ({
    ym,
    label: formatMonthLabel(ym),
    total: getMonthTotals(ym).total,
  }));

  const W = 700;
  const H = 170;
  const padX = 40;
  const padY = 24;
  const maxVal = Math.max(...points.map((p) => p.total), 1);
  const minVal = Math.min(...points.map((p) => p.total), 0);
  const range = maxVal - minVal || 1;

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * (W - padX * 2);
    const y = H - padY - ((p.total - minVal) / range) * (H - padY * 2);
    return { ...p, x, y };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x} ${H - padY} L ${coords[0].x} ${H - padY} Z`
      : "";

  let html = `
    <defs>
      <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#2563eb" stop-opacity="0.0" />
      </linearGradient>
    </defs>
  `;

  if (areaPath) {
    html += `<path d="${areaPath}" fill="url(#areaGrad)" />`;
  }
  if (coords.length > 1) {
    html += `<path d="${linePath}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
  }

  coords.forEach((c) => {
    const isSelected = c.ym === state.selectedMonth;
    html += `
      <circle cx="${c.x}" cy="${c.y}" r="${isSelected ? 5.5 : 4}" fill="${isSelected ? "#1d4ed8" : "#ffffff"}" stroke="#2563eb" stroke-width="2" />
      <text x="${c.x}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#64748b">${c.label}</text>
    `;
  });

  svg.innerHTML = html;
}

/* Event Listeners */
document.getElementById("currencySelect").addEventListener("change", (e) => {
  state.currency = e.target.value;
  saveState();
  renderAll();
});

document.getElementById("monthNote").addEventListener("input", (e) => {
  if (!state.months[state.selectedMonth]) return;
  state.months[state.selectedMonth].note = e.target.value;
  saveState();
  renderSidebar();
});

document.getElementById("monthIncome").addEventListener("input", (e) => {
  if (!state.months[state.selectedMonth]) return;
  state.months[state.selectedMonth].income = Number(e.target.value) || 0;
  saveState();
  renderInsights();
});

document.querySelectorAll(".add-row-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const bucket = btn.dataset.bucket;
    if (!state.months[state.selectedMonth]) return;
    state.months[state.selectedMonth][bucket].push({ name: "", amount: 0 });
    saveState();
    renderBuckets();
  });
});

/* New Month Modal */
const modal = document.getElementById("newMonthModal");
document.getElementById("newMonthBtn").addEventListener("click", () => {
  const now = new Date();
  document.getElementById("newMonthInput").value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  modal.classList.remove("hidden");
});

document.getElementById("cancelModalBtn").addEventListener("click", () => modal.classList.add("hidden"));
document.getElementById("modalBackdrop").addEventListener("click", () => modal.classList.add("hidden"));

document.getElementById("confirmNewMonthBtn").addEventListener("click", () => {
  const ym = document.getElementById("newMonthInput").value;
  if (!ym) return;
  if (!state.months[ym]) {
    const latestYm = getSortedMonthsDesc()[0];
    const template = latestYm ? state.months[latestYm] : { banks: [], investments: [], lent: [] };
    state.months[ym] = {
      banks: JSON.parse(JSON.stringify(template.banks || [])),
      investments: JSON.parse(JSON.stringify(template.investments || [])),
      lent: JSON.parse(JSON.stringify(template.lent || [])),
      note: "",
    };
  }
  state.selectedMonth = ym;
  saveState();
  modal.classList.add("hidden");
  renderAll();
});

/* Export CSV */
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const rows = [["Month", "Category", "Item", "Amount", "Monthly Note"]];
  getSortedMonthsDesc()
    .reverse()
    .forEach((ym) => {
      const m = state.months[ym];
      const note = (m.note || "").replace(/"/g, '""');
      ["banks", "investments", "lent"].forEach((cat) => {
        (m[cat] || []).forEach((item) => {
          rows.push([ym, cat, `"${(item.name || "").replace(/"/g, '""')}"`, item.amount || 0, `"${note}"`]);
        });
      });
    });
  const csv = rows.map((r) => r.join(",")).join("\n");
  downloadFile("expense-snapshots.csv", csv, "text/csv");
});

/* Export JSON */
document.getElementById("exportJsonBtn").addEventListener("click", () => {
  downloadFile("expense-snapshots-backup.json", JSON.stringify(state, null, 2), "application/json");
});

/* Import JSON */
document.getElementById("importJsonInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (parsed && parsed.months) {
        state = parsed;
        saveState();
        renderAll();
      }
    } catch {
      alert("Invalid backup JSON file.");
    }
  };
  reader.readAsText(file);
});

/* Sample Data */
document.getElementById("loadSampleBtn").addEventListener("click", () => {
  state = {
    currency: "INR",
    selectedMonth: "2026-12",
    months: {
      "2026-10": {
        banks: [
          { name: "HDFC Savings", amount: 145000 },
          { name: "ICICI Salary", amount: 62000 },
        ],
        investments: [
          { name: "Nifty 50 Index", amount: 420000 },
          { name: "PPF", amount: 180000 },
        ],
        lent: [{ name: "Rahul (Trip)", amount: 12000 }],
        note: "Normal month, no major one-off expenses.",
      },
      "2026-11": {
        banks: [
          { name: "HDFC Savings", amount: 132000 },
          { name: "ICICI Salary", amount: 48000 },
        ],
        investments: [
          { name: "Nifty 50 Index", amount: 445000 },
          { name: "PPF", amount: 180000 },
        ],
        lent: [
          { name: "Rahul (Trip)", amount: 12000 },
          { name: "Amit", amount: 15000 },
        ],
        note: "Diwali gifts + flight tickets booked for December.",
      },
      "2026-12": {
        banks: [
          { name: "HDFC Savings", amount: 158000 },
          { name: "ICICI Salary", amount: 71000 },
        ],
        investments: [
          { name: "Nifty 50 Index", amount: 470000 },
          { name: "PPF", amount: 195000 },
        ],
        lent: [{ name: "Amit", amount: 15000 }],
        note: "Rahul paid back ₹12k. Year-end bonus credited.",
      },
    },
  };
  saveState();
  renderAll();
});

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

renderAll();
