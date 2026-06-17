// ============================================================
//  Холдинг Контроль — приложение (SPA, vanilla JS + Chart.js)
// ============================================================
const {
  COMPANIES, EXPENSE_ORDERS, ORDERS, SAFETY_SIGNALS, SAFETY_LEVELS, RATINGS,
  MONTHS, TREND_REVENUE, TREND_EBITDA, fmtTg, fmtNum, fmtPct,
} = window.HC;

const COL = {
  ok: '#22c55e', warn: '#f59e0b', bad: '#ef4444', info: '#3b82f6',
  accent: '#4f8cff', accent2: '#6366f1', grid: 'rgba(43,56,82,.55)', text: '#94a3b8',
};

// Chart.js defaults (Chart may be undefined if the library failed to load)
const HAS_CHART = typeof Chart !== 'undefined';
if (HAS_CHART) {
  Chart.defaults.color = COL.text;
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.font.size = 11;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
}

let charts = [];
function clearCharts() { charts.forEach((c) => c.destroy()); charts = []; }
function mkChart(id, cfg) {
  const el = document.getElementById(id);
  if (!el || !HAS_CHART) {
    if (el) el.parentElement.innerHTML = '<div class="empty">График недоступен (Chart.js не загружен)</div>';
    return;
  }
  try {
    const c = new Chart(el, cfg);
    charts.push(c);
    return c;
  } catch (e) { console.error('chart error', id, e); }
}
const gridOpt = { grid: { color: COL.grid }, ticks: { color: COL.text } };
const noGrid = { grid: { display: false }, ticks: { color: COL.text } };

// ---- Aggregations ----
const TOTAL = {
  revenue: COMPANIES.reduce((s, c) => s + c.revenue, 0),
  revenuePlan: COMPANIES.reduce((s, c) => s + c.revenuePlan, 0),
  ebitda: COMPANIES.reduce((s, c) => s + c.ebitda, 0),
  expenseOrders: EXPENSE_ORDERS.reduce((s, e) => s + e.amount, 0),
};
TOTAL.revenueVsPlan = ((TOTAL.revenue - TOTAL.revenuePlan) / TOTAL.revenuePlan) * 100;
TOTAL.ebitdaMargin = (TOTAL.ebitda / TOTAL.revenue) * 100;
TOTAL.avgPlanPct = COMPANIES.reduce((s, c) => s + c.planPct, 0) / COMPANIES.length;
TOTAL.avgLoad = COMPANIES.reduce((s, c) => s + c.load, 0) / COMPANIES.length;
TOTAL.belowPlan = COMPANIES.filter((c) => c.planPct < 100).length;
TOTAL.downtime = COMPANIES.reduce((s, c) => s + c.downtime, 0);
TOTAL.energy = COMPANIES.reduce((s, c) => s + c.energy, 0);

const ESCALATIONS = ORDERS.filter((o) => o.status === 'escalated');
const CRIT_SAFETY = SAFETY_SIGNALS.filter((s) => s.level === 'critical' && s.status !== 'closed');
const OPEN_SAFETY = SAFETY_SIGNALS.filter((s) => s.status !== 'closed');

// ============================================================
//  Helpers
// ============================================================
const statusClass = (s) => ({ ok: 'ok', warn: 'warn', bad: 'bad', norm: 'ok', attention: 'warn', risk: 'bad' }[s] || 'muted');
const prodStatusLabel = (s) => ({ norm: 'Норма', attention: 'Внимание', risk: 'Риск' }[s]);
const barClass = (s) => ({ ok: 'c-ok', warn: 'c-warn', bad: 'c-bad' }[s]);

function progressBar(name, pct, status, suffix = '%') {
  return `<div class="bar-row">
    <span class="name" title="${name}">${name}</span>
    <div class="bar-track"><div class="bar-fill ${barClass(status)}" style="width:${Math.min(100, pct)}%"></div></div>
    <span class="pct t-${status}">${pct}${suffix}</span>
  </div>`;
}

// ============================================================
//  Навигация
// ============================================================
const NAV = [
  { id: 'dashboard', icon: '◉', label: 'Дашборд', title: 'Дашборд руководителя', sub: 'Сводная картина холдинга за 30 секунд' },
  { id: 'finance', icon: '₸', label: 'Финансы', title: 'Финансово-экономические показатели', sub: 'Выручка, EBITDA, симулятор поручений' },
  { id: 'production', icon: '⚙', label: 'Производство', title: 'Производственные показатели', sub: '7 ключевых метрик по всем КП' },
  { id: 'orders', icon: '✓', label: 'Поручения', title: 'Поручения и контроль', sub: 'Создание, контроль, эскалации', badge: () => ESCALATIONS.length },
  { id: 'safety', icon: '⛑', label: 'Охрана труда', title: 'Охрана труда', sub: 'Сигналы рабочих, AI-классификация', badge: () => CRIT_SAFETY.length },
  { id: 'rating', icon: '★', label: 'Рейтинг ГД', title: 'Рейтинг генеральных директоров', sub: 'Исполнительская дисциплина' },
];

function renderNav() {
  document.getElementById('nav').innerHTML = NAV.map((n) => {
    const b = n.badge ? n.badge() : 0;
    return `<button class="nav-item" data-route="${n.id}">
      <span class="ico">${n.icon}</span><span>${n.label}</span>
      ${b ? `<span class="nav-badge">${b}</span>` : ''}
    </button>`;
  }).join('');
  document.querySelectorAll('.nav-item').forEach((el) => {
    el.addEventListener('click', () => { go(el.dataset.route); document.getElementById('sidebar').classList.remove('open'); });
  });
}

let current = 'dashboard';
function go(route) {
  current = route;
  const n = NAV.find((x) => x.id === route);
  document.getElementById('pageTitle').textContent = n.title;
  document.getElementById('pageSub').textContent = n.sub;
  document.querySelectorAll('.nav-item').forEach((el) => el.classList.toggle('active', el.dataset.route === route));
  clearCharts();
  window.scrollTo(0, 0);
  RENDERERS[route]();
}

// ============================================================
//  1. ДАШБОРД
// ============================================================
function renderDashboard() {
  const c = document.getElementById('content');
  const kpis = [
    { label: 'Выручка группы', value: fmtTg(TOTAL.revenue), delta: fmtPct(TOTAL.revenueVsPlan, true) + ' к плану', dir: TOTAL.revenueVsPlan >= -5 ? 'up' : 'down', alert: TOTAL.revenueVsPlan < -5 },
    { label: 'EBITDA', value: fmtTg(TOTAL.ebitda), delta: 'рентабельность ' + fmtPct(TOTAL.ebitdaMargin), dir: 'neutral' },
    { label: 'Выполнение плана', value: fmtPct(TOTAL.avgPlanPct), delta: TOTAL.belowPlan + ' КП ниже плана', dir: TOTAL.avgPlanPct >= 95 ? 'up' : 'down', alert: TOTAL.avgPlanPct < 95 },
    { label: 'Загрузка мощностей', value: fmtPct(TOTAL.avgLoad), delta: 'среднее по группе', dir: 'neutral', alert: TOTAL.avgLoad < 75 },
    { label: 'Эскалации / Риски ОТ', value: ESCALATIONS.length + ' / ' + CRIT_SAFETY.length, delta: 'требуют внимания', dir: 'down', alert: ESCALATIONS.length + CRIT_SAFETY.length > 0 },
  ];

  c.innerHTML = `
    <div class="grid cols-5">
      ${kpis.map(kpiCard).join('')}
    </div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card">
        <h3>Выполнение производственного плана <span class="hint">по КП</span></h3>
        ${COMPANIES.map((x) => progressBar(x.name, x.planPct, x.planStatus)).join('')}
      </div>
      <div class="card">
        <h3>Загрузка оборудования <span class="hint">по КП</span></h3>
        ${COMPANIES.map((x) => progressBar(x.name, x.load, x.loadStatus)).join('')}
      </div>
    </div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card">
        <h3>⚠ Эскалации по поручениям <span class="hint">клик → карточка</span></h3>
        ${ESCALATIONS.length ? ESCALATIONS.map((o) => `
          <div class="list-row crit" data-order="${o.id}">
            <span class="dot" style="background:var(--bad)"></span>
            <div class="grow">
              <div class="title">${o.title}</div>
              <div class="meta">${o.gd} · ${o.company}</div>
            </div>
            <span class="pill bad">просрочка ${o.overdueDays} дн.</span>
          </div>`).join('') : '<div class="empty">Активных эскалаций нет ✓</div>'}
      </div>
      <div class="card">
        <h3>⛑ Сигналы охраны труда <span class="hint">клик → модуль ОТ</span></h3>
        ${OPEN_SAFETY.slice(0, 5).map((s) => {
          const lv = SAFETY_LEVELS[s.level];
          return `<div class="list-row" data-goto="safety">
            <span class="dot" style="background:${lv.color}"></span>
            <div class="grow">
              <div class="title">${s.type}</div>
              <div class="meta">${s.company} · ${s.location}</div>
            </div>
            <span class="pill ${s.level === 'critical' ? 'bad' : s.level === 'medium' ? 'warn' : 'info'}">${lv.label}</span>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="grid cols-3" style="margin-top:16px">
      <div class="card" style="grid-column: span 2">
        <h3>Динамика выручки и EBITDA <span class="hint">6 мес., млрд ₸</span></h3>
        <div class="chart-box"><canvas id="dashTrend"></canvas></div>
      </div>
      <div class="card">
        <h3>Мини-симулятор поручений</h3>
        <div class="sim-result">
          <div class="sim-line"><span class="muted">Расходных поручений</span><b>${EXPENSE_ORDERS.length}</b></div>
          <div class="sim-line"><span class="muted">Суммарный расход</span><b class="t-bad">−${fmtTg(TOTAL.expenseOrders)}</b></div>
          <div class="sim-line total"><span>Снижение EBITDA</span><span class="t-bad">−${fmtPct((TOTAL.expenseOrders / TOTAL.ebitda) * 100)}</span></div>
        </div>
        <button class="btn primary" style="width:100%;margin-top:14px;justify-content:center" data-goto="finance">Симулятор поручений →</button>
      </div>
    </div>`;

  // events
  c.querySelectorAll('[data-order]').forEach((el) => el.addEventListener('click', () => { go('orders'); setTimeout(() => openOrder(el.dataset.order), 60); }));
  c.querySelectorAll('[data-goto]').forEach((el) => el.addEventListener('click', () => go(el.dataset.goto)));

  mkChart('dashTrend', {
    type: 'line',
    data: {
      labels: MONTHS,
      datasets: [
        { label: 'Выручка', data: TREND_REVENUE, borderColor: COL.accent, backgroundColor: 'rgba(79,140,255,.12)', fill: true, tension: .35, borderWidth: 2.5, pointRadius: 3 },
        { label: 'EBITDA', data: TREND_EBITDA, borderColor: COL.ok, backgroundColor: 'rgba(34,197,94,.1)', fill: true, tension: .35, borderWidth: 2.5, pointRadius: 3 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: gridOpt }, plugins: { legend: { position: 'top' } } },
  });
}

function kpiCard(k) {
  return `<div class="card kpi ${k.alert ? 'alert' : ''}">
    <div class="label">${k.label}</div>
    <div class="value">${k.value}</div>
    <div class="delta ${k.dir}">${k.dir === 'up' ? '▲' : k.dir === 'down' ? '▼' : '•'} ${k.delta}</div>
  </div>`;
}

// ============================================================
//  2. ФИНАНСЫ + СИМУЛЯТОР
// ============================================================
let simItems = EXPENSE_ORDERS.map((e) => ({ ...e }));

function renderFinance() {
  const c = document.getElementById('content');
  c.innerHTML = `
    <div class="grid cols-4">
      <div class="card kpi"><div class="label">Выручка группы</div><div class="value">${fmtTg(TOTAL.revenue)}</div><div class="delta ${TOTAL.revenueVsPlan >= 0 ? 'up' : 'down'}">${fmtPct(TOTAL.revenueVsPlan, true)} к плану</div></div>
      <div class="card kpi"><div class="label">EBITDA</div><div class="value">${fmtTg(TOTAL.ebitda)}</div><div class="delta neutral">маржа ${fmtPct(TOTAL.ebitdaMargin)}</div></div>
      <div class="card kpi alert"><div class="label">EBITDA скорректированный</div><div class="value t-bad" id="adjEbitda">${fmtTg(TOTAL.ebitda - TOTAL.expenseOrders)}</div><div class="delta down">− расходные поручения</div></div>
      <div class="card kpi"><div class="label">Выполнение плана</div><div class="value">${fmtPct(TOTAL.revenueVsPlan + 100)}</div><div class="delta ${TOTAL.revenueVsPlan >= -5 ? 'up' : 'down'}">факт / план</div></div>
    </div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card"><h3>Выручка и EBITDA по КП <span class="hint">млрд ₸</span></h3><div class="chart-box tall"><canvas id="finBars"></canvas></div></div>
      <div class="card"><h3>Доля выручки по предприятиям</h3><div class="chart-box tall"><canvas id="finDonut"></canvas></div></div>
    </div>

    <div class="section-title">Симулятор: влияние расходных поручений на прибыль</div>
    <div class="grid cols-2">
      <div class="card">
        <h3>Добавить расходное поручение</h3>
        <div class="field"><label>Название поручения</label><input id="simTitle" placeholder="Напр.: Ремонт оборудования" /></div>
        <div class="field"><label>Предприятие</label>
          <select id="simCompany"><option>Холдинг</option>${COMPANIES.map((x) => `<option>${x.name}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Сумма расходов, ₸</label><input id="simAmount" type="number" placeholder="0" min="0" /></div>
        <button class="btn primary" id="simAdd">+ Добавить в расчёт</button>
        <div class="mt" id="simList"></div>
      </div>
      <div class="card">
        <h3>Расчёт влияния на EBITDA <span class="hint">в реальном времени</span></h3>
        <div class="sim-result" id="simResult"></div>
        <p class="small muted mt">Тот же расчёт автоматически открывается при создании расходного поручения в модуле «Поручения».</p>
      </div>
    </div>

    <div class="section-title">Детальная таблица по КП</div>
    <div class="card"><div class="table-wrap"><table class="tbl">
      <thead><tr><th>Предприятие</th><th>ГД</th><th class="num">Выручка</th><th class="num">vs план</th><th class="num">EBITDA</th><th class="num">Маржа</th><th class="num">Расходные поручения</th></tr></thead>
      <tbody>${COMPANIES.map((x) => {
        const eo = EXPENSE_ORDERS.filter((e) => e.company === x.name).reduce((s, e) => s + e.amount, 0);
        return `<tr>
          <td><b>${x.name}</b></td><td>${x.gd}</td>
          <td class="num">${fmtTg(x.revenue)}</td>
          <td class="num"><span class="t-${x.revenueVsPlan >= 0 ? 'ok' : 'bad'}">${fmtPct(x.revenueVsPlan, true)}</span></td>
          <td class="num">${fmtTg(x.ebitda)}</td>
          <td class="num">${fmtPct(x.ebitdaMargin)}</td>
          <td class="num">${eo ? fmtTg(eo) : '—'}</td>
        </tr>`;
      }).join('')}</tbody>
    </table></div></div>`;

  // Charts
  mkChart('finBars', {
    type: 'bar',
    data: {
      labels: COMPANIES.map((x) => x.name),
      datasets: [
        { label: 'Выручка', data: COMPANIES.map((x) => +(x.revenue / 1e9).toFixed(2)), backgroundColor: COL.accent, borderRadius: 4 },
        { label: 'EBITDA', data: COMPANIES.map((x) => +(x.ebitda / 1e9).toFixed(2)), backgroundColor: COL.ok, borderRadius: 4 },
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: gridOpt }, plugins: { legend: { position: 'top' } } },
  });
  mkChart('finDonut', {
    type: 'doughnut',
    data: {
      labels: COMPANIES.map((x) => x.name),
      datasets: [{ data: COMPANIES.map((x) => x.revenue), backgroundColor: ['#4f8cff', '#22c55e', '#f59e0b', '#6366f1', '#ef4444', '#06b6d4', '#a855f7', '#10b981'], borderWidth: 0 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '62%',
      plugins: { legend: { position: 'right', labels: { padding: 10 } }, tooltip: { callbacks: { label: (ctx) => ctx.label + ': ' + fmtTg(ctx.raw) } } },
    },
  });

  // Simulator logic
  document.getElementById('simAdd').addEventListener('click', () => {
    const title = document.getElementById('simTitle').value.trim() || 'Новое поручение';
    const company = document.getElementById('simCompany').value;
    const amount = parseFloat(document.getElementById('simAmount').value) || 0;
    if (amount <= 0) return;
    simItems.push({ id: 'sim' + Date.now(), title, company, amount });
    document.getElementById('simTitle').value = '';
    document.getElementById('simAmount').value = '';
    renderSim();
  });
  renderSim();
}

function renderSim() {
  const list = document.getElementById('simList');
  const res = document.getElementById('simResult');
  if (!res) return;
  const total = simItems.reduce((s, e) => s + e.amount, 0);
  const after = TOTAL.ebitda - total;
  const marginBefore = TOTAL.ebitdaMargin;
  const marginAfter = (after / TOTAL.revenue) * 100;

  list.innerHTML = simItems.length ? simItems.map((e) => `
    <div class="sim-tag">
      <span class="dot" style="background:var(--warn)"></span>
      <div><div style="font-weight:600">${e.title}</div><div class="small muted">${e.company} · ${fmtTg(e.amount)}</div></div>
      <span class="x" data-rm="${e.id}">✕</span>
    </div>`).join('') : '<div class="empty">Нет поручений в расчёте</div>';

  res.innerHTML = `
    <div class="sim-line"><span class="muted">EBITDA до поручений</span><b>${fmtTg(TOTAL.ebitda)}</b></div>
    <div class="sim-line"><span class="muted">Сумма поручений (${simItems.length})</span><b class="t-bad">−${fmtTg(total)}</b></div>
    <div class="sim-line"><span class="muted">Маржа до</span><span>${fmtPct(marginBefore)}</span></div>
    <div class="sim-line"><span class="muted">Маржа после</span><span class="t-bad">${fmtPct(marginAfter)}</span></div>
    <div class="sim-line total"><span>EBITDA после</span><span class="t-${after >= TOTAL.ebitda ? 'ok' : 'bad'}">${fmtTg(after)}</span></div>
    <div class="sim-line"><span class="muted">Снижение маржи</span><span class="t-bad">−${fmtPct(marginBefore - marginAfter)}</span></div>`;

  const adj = document.getElementById('adjEbitda');
  if (adj) adj.textContent = fmtTg(after);

  list.querySelectorAll('[data-rm]').forEach((el) => el.addEventListener('click', () => {
    simItems = simItems.filter((e) => e.id !== el.dataset.rm);
    renderSim();
  }));
}

// ============================================================
//  3. ПРОИЗВОДСТВО (7 графиков)
// ============================================================
function renderProduction() {
  const c = document.getElementById('content');
  const kpis = [
    { label: 'Выполнение плана', value: fmtPct(TOTAL.avgPlanPct), alert: TOTAL.avgPlanPct < 95 },
    { label: 'Загрузка мощностей', value: fmtPct(TOTAL.avgLoad), alert: TOTAL.avgLoad < 75 || TOTAL.avgLoad > 98 },
    { label: 'Суммарные простои', value: TOTAL.downtime + ' ч/мес', alert: TOTAL.downtime > COMPANIES.reduce((s, x) => s + x.dtPlan, 0) },
    { label: 'Производительность труда', value: fmtPct(COMPANIES.reduce((s, x) => s + x.labor, 0) / COMPANIES.length), alert: false },
    { label: 'Энергопотребление', value: fmtNum(TOTAL.energy) + ' МВт·ч', alert: false },
    { label: 'КП ниже плана', value: COMPANIES.filter((x) => x.planPct < 100).length + ' шт.', alert: COMPANIES.some((x) => x.planPct < 95) },
  ];

  c.innerHTML = `
    <div class="grid cols-6">${kpis.map((k) => `<div class="card kpi ${k.alert ? 'alert' : ''}"><div class="label">${k.label}</div><div class="value" style="font-size:21px">${k.value}</div></div>`).join('')}</div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card"><h3>Объём производства <span class="hint">факт vs план</span></h3><div class="chart-box"><canvas id="pVol"></canvas></div></div>
      <div class="card"><h3>Простои и аварийные остановки <span class="hint">ч/мес + норма</span></h3><div class="chart-box"><canvas id="pDown"></canvas></div></div>
      <div class="card"><h3>Себестоимость единицы <span class="hint">факт vs план, индекс</span></h3><div class="chart-box"><canvas id="pCost"></canvas></div></div>
      <div class="card"><h3>Энергопотребление <span class="hint">МВт·ч + лимит</span></h3><div class="chart-box"><canvas id="pEnergy"></canvas></div></div>
      <div class="card"><h3>Брак и отходы <span class="hint">% + норма</span></h3><div class="chart-box"><canvas id="pDefect"></canvas></div></div>
      <div class="card">
        <h3>Загрузка оборудования</h3>
        ${COMPANIES.map((x) => progressBar(x.name, x.load, x.loadStatus)).join('')}
        <h3 style="margin-top:18px">Производительность труда</h3>
        ${COMPANIES.map((x) => progressBar(x.name, x.labor, x.labor >= 100 ? 'ok' : x.labor >= 75 ? 'warn' : 'bad')).join('')}
      </div>
    </div>

    <div class="section-title">Сводная таблица производственных показателей</div>
    <div class="card"><div class="table-wrap"><table class="tbl">
      <thead><tr><th>Предприятие</th><th class="num">Объём</th><th class="num">% плана</th><th class="num">Загрузка</th><th class="num">Простои</th><th class="num">Себест.</th><th class="num">Труд</th><th class="num">Энергия</th><th class="num">Брак</th><th>Статус</th></tr></thead>
      <tbody>${COMPANIES.map((x) => `<tr>
        <td><b>${x.name}</b><div class="small muted">${x.sector}</div></td>
        <td class="num">${fmtNum(x.vol)} ${x.unit}</td>
        <td class="num"><span class="t-${x.planStatus}">${fmtPct(x.planPct)}</span></td>
        <td class="num"><span class="t-${x.loadStatus}">${x.load}%</span></td>
        <td class="num"><span class="t-${x.downtime > x.dtPlan ? 'bad' : 'ok'}">${x.downtime} ч</span></td>
        <td class="num"><span class="t-${x.cost > x.costPlan ? 'bad' : 'ok'}">${fmtNum(x.cost)}</span></td>
        <td class="num"><span class="t-${x.labor >= 100 ? 'ok' : x.labor >= 75 ? 'warn' : 'bad'}">${x.labor}%</span></td>
        <td class="num"><span class="t-${x.energy > x.energyPlan ? 'warn' : 'ok'}">${fmtNum(x.energy)}</span></td>
        <td class="num"><span class="t-${x.defect > x.defectPlan ? 'bad' : 'ok'}">${fmtPct(x.defect)}</span></td>
        <td><span class="pill ${statusClass(x.prodStatus)}">${prodStatusLabel(x.prodStatus)}</span></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;

  const L = COMPANIES.map((x) => x.name);
  const planLine = (data, color) => ({ type: 'line', label: 'План', data, borderColor: color, borderDash: [6, 4], borderWidth: 2, pointRadius: 0, fill: false });

  // 5.2.1 Объём (нормализуем к % плана чтобы разные единицы сопоставлялись)
  mkChart('pVol', {
    data: {
      labels: L,
      datasets: [
        { type: 'bar', label: 'Факт, % к плану', data: COMPANIES.map((x) => +(x.vol / x.volPlan * 100).toFixed(1)), backgroundColor: COMPANIES.map((x) => x.planPct >= 100 ? COL.ok : x.planPct >= 95 ? COL.warn : COL.bad), borderRadius: 4 },
        planLine(L.map(() => 100), COL.text),
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: { ...gridOpt, min: 70 } }, plugins: { legend: { position: 'top' } } },
  });
  // 5.2.3 Простои
  mkChart('pDown', {
    data: {
      labels: L,
      datasets: [
        { type: 'bar', label: 'Простои, ч', data: COMPANIES.map((x) => x.downtime), backgroundColor: COMPANIES.map((x) => x.downtime > x.dtPlan ? COL.bad : COL.info), borderRadius: 4 },
        planLine(COMPANIES.map((x) => x.dtPlan), COL.warn),
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: gridOpt }, plugins: { legend: { position: 'top' } } },
  });
  // 5.2.4 Себестоимость (индекс факт/план %)
  mkChart('pCost', {
    data: {
      labels: L,
      datasets: [
        { type: 'bar', label: 'Себест., % к плану', data: COMPANIES.map((x) => +(x.cost / x.costPlan * 100).toFixed(1)), backgroundColor: COMPANIES.map((x) => x.cost > x.costPlan ? COL.bad : COL.ok), borderRadius: 4 },
        planLine(L.map(() => 100), COL.text),
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: { ...gridOpt, min: 85 } }, plugins: { legend: { position: 'top' } } },
  });
  // 5.2.6 Энергопотребление
  mkChart('pEnergy', {
    data: {
      labels: L,
      datasets: [
        { type: 'bar', label: 'Энергия, МВт·ч', data: COMPANIES.map((x) => x.energy), backgroundColor: COMPANIES.map((x) => x.energy > x.energyPlan ? COL.warn : COL.info), borderRadius: 4 },
        planLine(COMPANIES.map((x) => x.energyPlan), COL.bad),
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: gridOpt }, plugins: { legend: { position: 'top' } } },
  });
  // 5.2.7 Брак
  mkChart('pDefect', {
    data: {
      labels: L,
      datasets: [
        { type: 'bar', label: 'Брак, %', data: COMPANIES.map((x) => x.defect), backgroundColor: COMPANIES.map((x) => x.defect > x.defectPlan ? COL.bad : COL.ok), borderRadius: 4 },
        planLine(COMPANIES.map((x) => x.defectPlan), COL.warn),
      ],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: noGrid, y: gridOpt }, plugins: { legend: { position: 'top' } } },
  });
}

// ============================================================
//  4. ПОРУЧЕНИЯ
// ============================================================
const PRIORITY_CLS = { 'Критический': 'bad', 'Высокий': 'warn', 'Средний': 'info', 'Низкий': 'muted' };
const ORDER_STATUS = {
  escalated: { label: 'Эскалация', cls: 'bad' }, in_progress: { label: 'В работе', cls: 'info' },
  closed: { label: 'Закрыто', cls: 'ok' }, created: { label: 'Создано', cls: 'muted' },
};

function renderOrders() {
  const c = document.getElementById('content');
  const counts = {
    all: ORDERS.length, esc: ESCALATIONS.length,
    prog: ORDERS.filter((o) => o.status === 'in_progress').length,
    closed: ORDERS.filter((o) => o.status === 'closed').length,
  };
  c.innerHTML = `
    <div class="grid cols-4">
      <div class="card kpi"><div class="label">Всего поручений</div><div class="value">${counts.all}</div></div>
      <div class="card kpi alert"><div class="label">Эскалации</div><div class="value t-bad">${counts.esc}</div><div class="delta down">требуют решения</div></div>
      <div class="card kpi"><div class="label">В работе</div><div class="value">${counts.prog}</div></div>
      <div class="card kpi"><div class="label">Закрыто</div><div class="value t-ok">${counts.closed}</div></div>
    </div>

    <div class="flex between mt"><div class="section-title" style="margin:0">Реестр поручений</div>
      <button class="btn primary" id="newOrder">+ Создать поручение</button></div>

    <div class="card mt"><div class="table-wrap"><table class="tbl">
      <thead><tr><th>Поручение</th><th>ГД / КП</th><th>Приоритет</th><th>Срок</th><th>Статус</th><th class="num">Сумма</th><th></th></tr></thead>
      <tbody>${ORDERS.map((o) => `<tr>
        <td><b>${o.title}</b></td>
        <td>${o.gd}<div class="small muted">${o.company}</div></td>
        <td><span class="pill ${PRIORITY_CLS[o.priority]}">${o.priority}</span></td>
        <td>${o.due}${o.overdueDays ? `<div class="small t-bad">просрочка ${o.overdueDays} дн.</div>` : ''}</td>
        <td><span class="pill ${ORDER_STATUS[o.status].cls}">${ORDER_STATUS[o.status].label}</span></td>
        <td class="num">${o.amount ? fmtTg(o.amount) : '—'}</td>
        <td><button class="btn sm" data-open="${o.id}">Открыть</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;

  c.querySelectorAll('[data-open]').forEach((el) => el.addEventListener('click', () => openOrder(el.dataset.open)));
  document.getElementById('newOrder').addEventListener('click', openNewOrderForm);
}

function openOrder(id) {
  const o = ORDERS.find((x) => x.id === id);
  if (!o) return;
  const isExpense = o.amount > 0;
  const after = TOTAL.ebitda - o.amount;
  showModal(`Поручение · ${ORDER_STATUS[o.status].label}`, `
    <h2 style="font-size:18px;margin-bottom:14px">${o.title}</h2>
    <div class="kv">
      <span class="k">Ответственный ГД</span><span>${o.gd}</span>
      <span class="k">Предприятие</span><span>${o.company}</span>
      <span class="k">Приоритет</span><span><span class="pill ${PRIORITY_CLS[o.priority]}">${o.priority}</span></span>
      <span class="k">Срок исполнения</span><span>${o.due}</span>
      <span class="k">Критерии качества</span><span>${o.criteria}</span>
      <span class="k">Последний статус</span><span>${o.lastReply}</span>
    </div>
    ${isExpense ? `<div class="sim-result" style="margin-bottom:16px">
      <div style="font-weight:600;margin-bottom:6px">Влияние на EBITDA</div>
      <div class="sim-line"><span class="muted">EBITDA до</span><b>${fmtTg(TOTAL.ebitda)}</b></div>
      <div class="sim-line"><span class="muted">Это поручение</span><b class="t-bad">−${fmtTg(o.amount)}</b></div>
      <div class="sim-line total"><span>EBITDA после</span><span class="t-bad">${fmtTg(after)}</span></div>
    </div>` : ''}
    <div class="k muted small" style="margin-bottom:6px">Хронология</div>
    <ul class="timeline">${o.history.map((h) => `<li>${h}</li>`).join('')}</ul>
    ${o.status === 'escalated' ? `
      <div class="k muted small" style="margin-bottom:8px">Быстрые действия (эскалация)</div>
      <div class="row-actions">
        <button class="btn">Продлить срок</button>
        <button class="btn">Заменить ответственного</button>
        <button class="btn danger">Закрыть задачу</button>
      </div>` : `<div class="row-actions"><button class="btn primary">Запросить отчёт</button><button class="btn">Закрыть</button></div>`}
  `);
}

function openNewOrderForm() {
  showModal('Создание поручения', `
    <div class="field"><label>Название *</label><input id="noTitle" placeholder="Чёткое описание задачи" /></div>
    <div class="field"><label>Ответственный ГД *</label><select id="noGd">${COMPANIES.map((x) => `<option value="${x.name}">${x.gd} · ${x.name}</option>`).join('')}</select></div>
    <div class="grid cols-2">
      <div class="field"><label>Срок исполнения *</label><input id="noDue" type="date" value="2026-07-01" /></div>
      <div class="field"><label>Приоритет</label><select id="noPrio"><option>Низкий</option><option selected>Средний</option><option>Высокий</option><option>Критический</option></select></div>
    </div>
    <div class="field"><label>Критерии качества</label><textarea id="noCrit" placeholder="Чек-лист ожидаемого результата"></textarea></div>
    <div class="field"><label>Сумма расходов, ₸ (опционально)</label><input id="noAmount" type="number" min="0" placeholder="0" /></div>
    <div class="sim-result" id="noSim" style="margin-bottom:16px"></div>
    <div class="row-actions"><button class="btn primary" id="noCreate">Создать и уведомить ГД</button><button class="btn" onclick="closeModal()">Отмена</button></div>
  `);

  const updateSim = () => {
    const amount = parseFloat(document.getElementById('noAmount').value) || 0;
    const box = document.getElementById('noSim');
    if (amount > 0) {
      const after = TOTAL.ebitda - amount;
      box.style.display = 'block';
      box.innerHTML = `<div style="font-weight:600;margin-bottom:6px">Влияние на EBITDA (в реальном времени)</div>
        <div class="sim-line"><span class="muted">EBITDA до</span><b>${fmtTg(TOTAL.ebitda)}</b></div>
        <div class="sim-line"><span class="muted">Это поручение</span><b class="t-bad">−${fmtTg(amount)}</b></div>
        <div class="sim-line total"><span>EBITDA после</span><span class="t-bad">${fmtTg(after)}</span></div>
        <div class="sim-line"><span class="muted">Снижение маржи</span><span class="t-bad">−${fmtPct(amount / TOTAL.revenue * 100)}</span></div>`;
    } else { box.style.display = 'none'; }
  };
  document.getElementById('noAmount').addEventListener('input', updateSim);
  updateSim();

  document.getElementById('noCreate').addEventListener('click', () => {
    const title = document.getElementById('noTitle').value.trim();
    if (!title) { document.getElementById('noTitle').focus(); return; }
    const company = document.getElementById('noGd').value;
    const comp = COMPANIES.find((x) => x.name === company);
    ORDERS.unshift({
      id: 'o' + Date.now(), title, company, gd: comp.gd,
      priority: document.getElementById('noPrio').value, due: document.getElementById('noDue').value,
      status: 'in_progress', overdueDays: 0, amount: parseFloat(document.getElementById('noAmount').value) || 0,
      criteria: document.getElementById('noCrit').value || '—',
      history: [new Date().toLocaleDateString('ru-RU') + ' — создано, уведомление ГД отправлено'],
      lastReply: 'Уведомление отправлено (Push + Email)',
    });
    closeModal();
    renderNav();
    renderOrders();
  });
}

// ============================================================
//  5. ОХРАНА ТРУДА
// ============================================================
function renderSafety() {
  const c = document.getElementById('content');
  const byLevel = { critical: 0, medium: 0, low: 0 };
  SAFETY_SIGNALS.filter((s) => s.status !== 'closed').forEach((s) => byLevel[s.level]++);

  c.innerHTML = `
    <div class="grid cols-4">
      <div class="card kpi alert"><div class="label">🔴 Критичные сигналы</div><div class="value t-bad">${byLevel.critical}</div><div class="delta down">срок 24 часа</div></div>
      <div class="card kpi"><div class="label">🟡 Средние</div><div class="value t-warn">${byLevel.medium}</div><div class="delta neutral">срок 3 дня</div></div>
      <div class="card kpi"><div class="label">🔵 Низкие</div><div class="value t-info">${byLevel.low}</div><div class="delta neutral">срок 7 дней</div></div>
      <div class="card kpi"><div class="label">AI-классификация</div><div class="value">≤10 сек</div><div class="delta up">точность ≥90%</div></div>
    </div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card">
        <h3>Активные сигналы охраны труда</h3>
        <div class="scroll-list">
        ${SAFETY_SIGNALS.filter((s) => s.status !== 'closed').map(safetyRow).join('')}
        </div>
      </div>
      <div class="card">
        <h3>⛑ Подать сигнал (мобильная форма рабочего)</h3>
        <div class="field"><label>Тип опасности *</label>
          <select id="sfType"><option>Открытое напряжение</option><option>Утечка химикатов</option><option>Угроза обрушения</option><option>Производственная травма</option><option>Неисправные СИЗ</option><option>Плохое освещение</option><option>Скользкий пол</option><option>Шум выше нормы</option><option>Износ мебели</option><option>Просроченная аптечка</option></select>
        </div>
        <div class="field"><label>Предприятие / локация *</label>
          <select id="sfCompany">${COMPANIES.map((x) => `<option>${x.name}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Описание (до 500 символов) *</label><textarea id="sfDesc" maxlength="500" placeholder="Опишите опасную ситуацию"></textarea></div>
        <div class="field"><label>Локация (цех/участок)</label><input id="sfLoc" placeholder="Напр.: Цех №2" /></div>
        <label class="flex" style="gap:8px;margin-bottom:14px"><input type="checkbox" id="sfAnon" style="width:auto" checked /> <span class="small">Анонимно (данные анонимизируются необратимо)</span></label>
        <button class="btn primary" id="sfSubmit" style="width:100%;justify-content:center">Отправить сигнал → AI-классификация</button>
        <div id="sfResult" class="mt"></div>
      </div>
    </div>

    <div class="section-title">Поток обработки сигнала</div>
    <div class="card">
      <div class="flex wrap" style="gap:8px;justify-content:space-between">
        ${['Рабочий подаёт сигнал', 'AI анализ ≤10 сек', 'Классификация уровня', 'Назначен срок', 'Задача → ГД', 'Контроль устранения', 'Эскалация при просрочке'].map((s, i, a) =>
          `<div class="pill muted" style="padding:8px 14px">${i + 1}. ${s}</div>${i < a.length - 1 ? '<span class="muted">→</span>' : ''}`).join('')}
      </div>
    </div>`;

  c.querySelectorAll('[data-signal]').forEach((el) => el.addEventListener('click', () => openSignal(el.dataset.signal)));

  document.getElementById('sfSubmit').addEventListener('click', () => {
    const type = document.getElementById('sfType').value;
    const desc = document.getElementById('sfDesc').value.trim();
    if (!desc) { document.getElementById('sfDesc').focus(); return; }
    // имитация AI-классификации по ключевым словам
    const critWords = ['напряжен', 'химикат', 'обрушен', 'травма', 'утечк', 'газ', 'пожар'];
    const medWords = ['сиз', 'освещен', 'скольз', 'шум'];
    const t = (type + ' ' + desc).toLowerCase();
    let level = 'low';
    if (critWords.some((w) => t.includes(w))) level = 'critical';
    else if (medWords.some((w) => t.includes(w))) level = 'medium';
    const lv = SAFETY_LEVELS[level];
    const due = { critical: '24 часа', medium: '3 дня', low: '7 дней' }[level];

    const sig = {
      id: 's' + Date.now(), company: document.getElementById('sfCompany').value, type,
      level, desc, location: document.getElementById('sfLoc').value || '—', due, status: 'open',
      anon: document.getElementById('sfAnon').checked, created: 'только что',
    };
    SAFETY_SIGNALS.unshift(sig);

    document.getElementById('sfResult').innerHTML = `
      <div class="sim-result" style="border-color:${lv.color}">
        <div class="flex" style="gap:10px;margin-bottom:8px"><span class="dot" style="background:${lv.color}"></span><b>AI-классификация завершена за 4 сек.</b></div>
        <div class="sim-line"><span class="muted">Уровень опасности</span><span class="pill ${level === 'critical' ? 'bad' : level === 'medium' ? 'warn' : 'info'}">${lv.label}</span></div>
        <div class="sim-line"><span class="muted">Назначенный срок</span><b>${due}</b></div>
        <div class="sim-line"><span class="muted">Задача создана для</span><b>ГД ${COMPANIES.find((x) => x.name === sig.company).gd}</b></div>
        ${level === 'critical' ? '<div class="sim-line"><span class="muted">Копия руководителю</span><b class="t-bad">отправлена немедленно</b></div>' : ''}
      </div>`;
    document.getElementById('sfDesc').value = '';
    renderNav();
  });
}

function safetyRow(s) {
  const lv = SAFETY_LEVELS[s.level];
  return `<div class="list-row ${s.level === 'critical' ? 'crit' : ''}" data-signal="${s.id}">
    <span class="dot" style="background:${lv.color}"></span>
    <div class="grow">
      <div class="title">${s.type} ${s.anon ? '<span class="tag-anon">аноним</span>' : ''}</div>
      <div class="meta">${s.company} · ${s.location} · ${s.created}</div>
    </div>
    <div style="text-align:right">
      <span class="pill ${s.level === 'critical' ? 'bad' : s.level === 'medium' ? 'warn' : 'info'}">${lv.label}</span>
      <div class="small muted" style="margin-top:3px">${s.due}</div>
    </div>
  </div>`;
}

function openSignal(id) {
  const s = SAFETY_SIGNALS.find((x) => x.id === id);
  if (!s) return;
  const lv = SAFETY_LEVELS[s.level];
  showModal('Сигнал охраны труда', `
    <div class="flex" style="gap:10px;margin-bottom:14px"><span class="dot" style="background:${lv.color};width:12px;height:12px"></span>
      <h2 style="font-size:18px">${s.type}</h2></div>
    <div class="kv">
      <span class="k">Уровень (AI)</span><span><span class="pill ${s.level === 'critical' ? 'bad' : s.level === 'medium' ? 'warn' : 'info'}">${lv.label}</span></span>
      <span class="k">Предприятие</span><span>${s.company}</span>
      <span class="k">Локация</span><span>${s.location}</span>
      <span class="k">Описание</span><span>${s.desc}</span>
      <span class="k">Срок устранения</span><span>${s.due}</span>
      <span class="k">Подан</span><span>${s.created}</span>
      <span class="k">Автор</span><span>${s.anon ? '<span class="tag-anon">анонимно (необратимо)</span>' : 'указан'}</span>
    </div>
    ${s.level === 'critical' ? '<div class="pill bad" style="margin-bottom:14px">⚠ Критический — копия руководителю отправлена немедленно</div>' : ''}
    <div class="k muted small" style="margin-bottom:8px">Подтверждение устранения (ГД)</div>
    <div class="row-actions">
      <button class="btn primary">Прикрепить акт об устранении</button>
      <button class="btn">Анонимный запрос рабочим</button>
    </div>
  `);
}

// ============================================================
//  6. РЕЙТИНГ ГД
// ============================================================
function renderRating() {
  const c = document.getElementById('content');
  const avg = Math.round(RATINGS.reduce((s, r) => s + r.rating, 0) / RATINGS.length);
  const risk = RATINGS.filter((r) => r.status === 'bad').length;
  c.innerHTML = `
    <div class="grid cols-4">
      <div class="card kpi"><div class="label">Средний рейтинг ГД</div><div class="value">${avg}%</div></div>
      <div class="card kpi"><div class="label">🟢 Отлично (≥90%)</div><div class="value t-ok">${RATINGS.filter((r) => r.status === 'ok').length}</div></div>
      <div class="card kpi"><div class="label">🟡 Норма (70–89%)</div><div class="value t-warn">${RATINGS.filter((r) => r.status === 'warn').length}</div></div>
      <div class="card kpi ${risk ? 'alert' : ''}"><div class="label">🔴 Риск (<70%)</div><div class="value t-bad">${risk}</div><div class="delta down">уведомление руководителю</div></div>
    </div>

    <div class="grid cols-2" style="margin-top:16px">
      <div class="card"><h3>Рейтинг ГД <span class="hint">от лучшего к худшему</span></h3><div class="chart-box tall"><canvas id="ratBar"></canvas></div></div>
      <div class="card">
        <h3>Формула рейтинга</h3>
        ${[['% поручений в срок', 40], ['Качество отчётов (AI)', 25], ['Время реакции на ОТ', 20], ['Штраф за эскалации', 15]].map(([n, w]) =>
          `<div class="bar-row"><span class="name">${n}</span><div class="bar-track"><div class="bar-fill c-ok" style="width:${w * 2.5}%;background:linear-gradient(90deg,#4f8cff,#6366f1)"></div></div><span class="pct" style="color:var(--accent)">${w}%</span></div>`).join('')}
        <p class="small muted mt">Рейтинг пересчитывается автоматически после каждого закрытого поручения или задачи ОТ. ГД видит только свой рейтинг в анонимной шкале; руководитель — полную таблицу.</p>
      </div>
    </div>

    <div class="section-title">Полная таблица рейтинга</div>
    <div class="card"><div class="table-wrap"><table class="tbl">
      <thead><tr><th>#</th><th>ГД</th><th>Предприятие</th><th class="num">Рейтинг</th><th class="num">В срок</th><th class="num">Качество</th><th class="num">Реакция ОТ</th><th class="num">Эскалаций</th><th class="num">Риски ОТ</th><th class="num">План</th><th>Статус</th></tr></thead>
      <tbody>${RATINGS.map((r, i) => `<tr>
        <td>${i + 1}</td><td><b>${r.gd}</b></td><td>${r.company}</td>
        <td class="num"><b class="t-${statusClass(r.status)}">${r.rating}%</b></td>
        <td class="num">${r.onTime}%</td><td class="num">${r.quality}%</td><td class="num">${r.safety}%</td>
        <td class="num">${r.escalations}</td><td class="num">${r.otRisks}</td>
        <td class="num"><span class="t-${r.planPct >= 100 ? 'ok' : r.planPct >= 95 ? 'warn' : 'bad'}">${fmtPct(r.planPct)}</span></td>
        <td><span class="pill ${statusClass(r.status)}">${r.status === 'ok' ? 'Отлично' : r.status === 'warn' ? 'Норма' : 'Риск'}</span></td>
      </tr>`).join('')}</tbody>
    </table></div></div>`;

  mkChart('ratBar', {
    type: 'bar',
    data: {
      labels: RATINGS.map((r) => r.gd),
      datasets: [{ label: 'Рейтинг, %', data: RATINGS.map((r) => r.rating), backgroundColor: RATINGS.map((r) => r.status === 'ok' ? COL.ok : r.status === 'warn' ? COL.warn : COL.bad), borderRadius: 4 }],
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      scales: { x: { ...gridOpt, max: 100 }, y: noGrid }, plugins: { legend: { display: false } },
    },
  });
}

// ============================================================
//  Modal helpers
// ============================================================
function showModal(title, body) {
  document.getElementById('modal').innerHTML = `
    <div class="modal-head"><h2>${title}</h2><button class="close" onclick="closeModal()">×</button></div>
    <div class="modal-body">${body}</div>`;
  document.getElementById('modalOverlay').classList.add('show');
}
function closeModal() { document.getElementById('modalOverlay').classList.remove('show'); }
document.getElementById('modalOverlay').addEventListener('click', (e) => { if (e.target.id === 'modalOverlay') closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ============================================================
//  Init
// ============================================================
const RENDERERS = {
  dashboard: renderDashboard, finance: renderFinance, production: renderProduction,
  orders: renderOrders, safety: renderSafety, rating: renderRating,
};

document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
renderNav();
go('dashboard');
