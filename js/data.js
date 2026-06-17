// ============================================================
//  Холдинг Контроль — демо-данные (mock data)
//  Все числа сгенерированы для демонстрации интерфейса.
//  Обёрнуто в IIFE: наружу экспонируется только window.HC,
//  чтобы имена не конфликтовали с деструктуризацией в app.js.
// ============================================================
(function () {

// Форматирование валюты ₸
const fmtTg = (n) => {
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace('.', ',') + ' млрд ₸';
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' млн ₸';
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(0) + ' тыс ₸';
  return Math.round(n) + ' ₸';
};
const fmtNum = (n) => n.toLocaleString('ru-RU');
const fmtPct = (n, sign = false) => (sign && n > 0 ? '+' : '') + n.toFixed(1).replace('.', ',') + '%';

// ---- Дочерние предприятия (КП) ----
const COMPANIES = [
  {
    id: 'kp1', name: 'Стальлит', gd: 'Аскар Нурланов', sector: 'Металлургия',
    revenue: 4_820_000_000, revenuePlan: 5_050_000_000,
    ebitda: 962_000_000,
    unit: 'тонн', vol: 18450, volPlan: 19000, load: 88, loadPlan: 90,
    downtime: 42, dtPlan: 50, cost: 261000, costPlan: 255000,
    labor: 96, laborPlan: 100, energy: 4120, energyPlan: 4000,
    defect: 2.1, defectPlan: 2.5, planPct: 97.1,
  },
  {
    id: 'kp2', name: 'ЭнергоСтрой', gd: 'Дамир Сапаров', sector: 'Строительство',
    revenue: 3_240_000_000, revenuePlan: 3_100_000_000,
    ebitda: 681_000_000,
    unit: 'м³', vol: 42600, volPlan: 41000, load: 91, loadPlan: 88,
    downtime: 28, dtPlan: 40, cost: 58200, costPlan: 60000,
    labor: 104, laborPlan: 100, energy: 1880, energyPlan: 2100,
    defect: 1.4, defectPlan: 2.0, planPct: 103.9,
  },
  {
    id: 'kp3', name: 'АгроПром', gd: 'Гульмира Ахметова', sector: 'Агросектор',
    revenue: 2_180_000_000, revenuePlan: 2_400_000_000,
    ebitda: 305_000_000,
    unit: 'тонн', vol: 31200, volPlan: 35000, load: 72, loadPlan: 85,
    downtime: 96, dtPlan: 60, cost: 69900, costPlan: 64000,
    labor: 71, laborPlan: 100, energy: 980, energyPlan: 1100,
    defect: 4.8, defectPlan: 3.0, planPct: 89.1,
  },
  {
    id: 'kp4', name: 'ХимТех', gd: 'Ербол Жумабеков', sector: 'Химия',
    revenue: 5_640_000_000, revenuePlan: 5_500_000_000,
    ebitda: 1_410_000_000,
    unit: 'тонн', vol: 9850, volPlan: 9600, load: 94, loadPlan: 92,
    downtime: 18, dtPlan: 30, cost: 572000, costPlan: 580000,
    labor: 108, laborPlan: 100, energy: 6240, energyPlan: 6500,
    defect: 0.9, defectPlan: 1.5, planPct: 102.6,
  },
  {
    id: 'kp5', name: 'МашЗавод', gd: 'Серик Оспанов', sector: 'Машиностроение',
    revenue: 2_960_000_000, revenuePlan: 3_300_000_000,
    ebitda: 414_000_000,
    unit: 'шт.', vol: 1240, volPlan: 1450, load: 68, loadPlan: 85,
    downtime: 142, dtPlan: 70, cost: 2_310_000, costPlan: 2_150_000,
    labor: 64, laborPlan: 100, energy: 3410, energyPlan: 3200,
    defect: 6.2, defectPlan: 3.5, planPct: 85.5,
  },
  {
    id: 'kp6', name: 'ПищеКомбинат', gd: 'Алия Бекова', sector: 'Пищепром',
    revenue: 3_870_000_000, revenuePlan: 3_750_000_000,
    ebitda: 735_000_000,
    unit: 'тонн', vol: 24800, volPlan: 24000, load: 89, loadPlan: 87,
    downtime: 34, dtPlan: 45, cost: 144000, costPlan: 148000,
    labor: 101, laborPlan: 100, energy: 2260, energyPlan: 2400,
    defect: 1.8, defectPlan: 2.2, planPct: 103.3,
  },
  {
    id: 'kp7', name: 'ЛесПром', gd: 'Канат Исаев', sector: 'Деревообработка',
    revenue: 1_640_000_000, revenuePlan: 1_900_000_000,
    ebitda: 197_000_000,
    unit: 'м³', vol: 28400, volPlan: 33000, load: 74, loadPlan: 85,
    downtime: 78, dtPlan: 55, cost: 49800, costPlan: 46000,
    labor: 79, laborPlan: 100, energy: 1140, energyPlan: 1200,
    defect: 3.9, defectPlan: 2.8, planPct: 86.1,
  },
  {
    id: 'kp8', name: 'ТеплоСеть', gd: 'Наталья Ким', sector: 'Энергетика',
    revenue: 4_120_000_000, revenuePlan: 4_050_000_000,
    ebitda: 906_000_000,
    unit: 'МВт·ч', vol: 186000, volPlan: 182000, load: 86, loadPlan: 84,
    downtime: 22, dtPlan: 35, cost: 18900, costPlan: 19500,
    labor: 98, laborPlan: 100, energy: 5980, energyPlan: 6200,
    defect: 1.1, defectPlan: 1.8, planPct: 102.2,
  },
];

// Вычисляемые поля
COMPANIES.forEach((c) => {
  c.ebitdaMargin = (c.ebitda / c.revenue) * 100;
  c.revenueVsPlan = ((c.revenue - c.revenuePlan) / c.revenuePlan) * 100;
  c.loadStatus = c.load >= 85 ? 'ok' : c.load >= 75 ? 'warn' : 'bad';
  c.planStatus = c.planPct >= 100 ? 'ok' : c.planPct >= 95 ? 'warn' : 'bad';
  // Производственный статус
  let issues = 0, critical = 0;
  if (c.planPct < 95) critical++;
  if (c.load < 75 || c.load > 98) issues++;
  if (c.downtime > c.dtPlan) issues++;
  if (c.labor < 75) critical++;
  if (c.energy > c.energyPlan) issues++;
  if (c.defect > c.defectPlan) issues++;
  if (c.cost > c.costPlan) issues++;
  c.prodStatus = critical > 0 ? 'risk' : issues >= 3 ? 'risk' : issues >= 1 ? 'attention' : 'norm';
});

// ---- Расходные поручения (для симулятора) ----
const EXPENSE_ORDERS = [
  { id: 'eo1', title: 'Модернизация конвейера №3', company: 'Стальлит', amount: 145_000_000 },
  { id: 'eo2', title: 'Закупка СИЗ для всех КП', company: 'Холдинг', amount: 38_000_000 },
  { id: 'eo3', title: 'Ремонт котельной', company: 'ТеплоСеть', amount: 62_000_000 },
];

// ---- Поручения ----
const ORDERS = [
  {
    id: 'o1', title: 'Снизить простои до норматива', company: 'МашЗавод', gd: 'Серик Оспанов',
    priority: 'Критический', due: '2026-06-10', status: 'escalated', overdueDays: 7, amount: 0,
    criteria: 'Простои ≤ 70 ч/мес, акт обследования оборудования, план ППР',
    history: ['10.06 — создано', '17.06 — дедлайн истёк, отчёт не подан'],
    lastReply: 'ГД отметил: ожидание запчастей от поставщика',
  },
  {
    id: 'o2', title: 'План восстановления выработки', company: 'АгроПром', gd: 'Гульмира Ахметова',
    priority: 'Высокий', due: '2026-06-14', status: 'escalated', overdueDays: 3, amount: 0,
    criteria: 'Выработка ≥ 95% норматива, кадровый план, график обучения',
    history: ['07.06 — создано', '11.06 — напоминание', '14.06 — просрочка', '17.06 — повторная эскалация'],
    lastReply: 'Отчёт на доработке (итерация 2)',
  },
  {
    id: 'o3', title: 'Программа снижения брака', company: 'ЛесПром', gd: 'Канат Исаев',
    priority: 'Высокий', due: '2026-06-25', status: 'in_progress', overdueDays: 0, amount: 12_000_000,
    criteria: 'Брак ≤ 2,8%, внедрение входного контроля сырья',
    history: ['12.06 — создано', '15.06 — взято в работу'],
    lastReply: 'В работе, отчёт ожидается к сроку',
  },
  {
    id: 'o4', title: 'Аудит энергопотребления', company: 'Стальлит', gd: 'Аскар Нурланов',
    priority: 'Средний', due: '2026-06-30', status: 'in_progress', overdueDays: 0, amount: 5_000_000,
    criteria: 'Энергоаудит, план мероприятий по экономии ≥10%',
    history: ['09.06 — создано', '10.06 — взято в работу'],
    lastReply: 'Подрядчик приступил к аудиту',
  },
  {
    id: 'o5', title: 'Обновление линии розлива', company: 'ПищеКомбинат', gd: 'Алия Бекова',
    priority: 'Средний', due: '2026-06-05', status: 'closed', overdueDays: 0, amount: 89_000_000,
    criteria: 'Ввод линии в эксплуатацию, акт приёмки',
    history: ['20.05 — создано', '03.06 — отчёт принят', '05.06 — закрыто'],
    lastReply: 'Принято. Качество отчёта: 94%',
  },
  {
    id: 'o6', title: 'Квартальный отчёт по EBITDA', company: 'ХимТех', gd: 'Ербол Жумабеков',
    priority: 'Низкий', due: '2026-07-01', status: 'in_progress', overdueDays: 0, amount: 0,
    criteria: 'Финансовый отчёт за Q2, сверка с 1С',
    history: ['12.06 — создано'],
    lastReply: 'В работе',
  },
];

// ---- Сигналы охраны труда ----
const SAFETY_SIGNALS = [
  {
    id: 's1', company: 'ХимТех', type: 'Утечка химикатов', level: 'critical',
    desc: 'Подтекание реагента в цехе №2, резкий запах', location: 'Цех №2, участок смешивания',
    due: '24 часа', status: 'open', anon: true, created: '17.06 09:12',
  },
  {
    id: 's2', company: 'Стальлит', type: 'Открытое напряжение', level: 'critical',
    desc: 'Повреждена изоляция кабеля у печи', location: 'Плавильный цех', due: '24 часа',
    status: 'in_progress', anon: false, created: '16.06 18:40',
  },
  {
    id: 's3', company: 'МашЗавод', type: 'Неисправные СИЗ', level: 'medium',
    desc: 'Защитные очки с трещинами на складе выдачи', location: 'Склад СИЗ', due: '3 дня',
    status: 'open', anon: true, created: '15.06 11:05',
  },
  {
    id: 's4', company: 'АгроПром', type: 'Скользкий пол', level: 'medium',
    desc: 'Разлив масла у транспортёра, нет ограждения', location: 'Цех фасовки', due: '3 дня',
    status: 'in_progress', anon: false, created: '14.06 14:22',
  },
  {
    id: 's5', company: 'ЛесПром', type: 'Износ мебели', level: 'low',
    desc: 'Сломаны стулья в комнате отдыха', location: 'Бытовка №3', due: '7 дней',
    status: 'open', anon: false, created: '13.06 16:00',
  },
  {
    id: 's6', company: 'ПищеКомбинат', type: 'Плохое освещение', level: 'medium',
    desc: 'Перегорели лампы на складе готовой продукции', location: 'Склад ГП', due: '3 дня',
    status: 'closed', anon: true, created: '10.06 08:30',
  },
];

const SAFETY_LEVELS = {
  critical: { label: 'КРИТИЧНО', color: '#ef4444' },
  medium: { label: 'СРЕДНЕ', color: '#f59e0b' },
  low: { label: 'НИЗКО', color: '#3b82f6' },
};

// ---- Рейтинг ГД ----
const RATINGS = COMPANIES.map((c) => {
  // Привязываем рейтинг к показателям предприятия
  let base = 60 + (c.planPct - 85) * 1.6;
  base = Math.max(48, Math.min(97, base));
  const onTime = Math.round(Math.max(40, Math.min(100, base + 3)));
  const quality = Math.round(Math.max(45, Math.min(100, base + 5)));
  const safety = Math.round(Math.max(40, Math.min(100, base - 2)));
  const escalations = c.prodStatus === 'risk' ? (c.planPct < 87 ? 3 : 2) : c.prodStatus === 'attention' ? 1 : 0;
  const rating = Math.round(onTime * 0.4 + quality * 0.25 + safety * 0.2 + (100 - escalations * 12) * 0.15);
  return {
    id: c.id, gd: c.gd, company: c.name, rating,
    onTime, quality, safety, escalations,
    orders: 3 + (c.id.charCodeAt(2) % 4),
    otRisks: SAFETY_SIGNALS.filter((s) => s.company === c.name && s.status !== 'closed').length,
    planPct: c.planPct,
    status: rating >= 90 ? 'ok' : rating >= 70 ? 'warn' : 'bad',
  };
}).sort((a, b) => b.rating - a.rating);

// ---- Помесячная динамика (для линий трендов) ----
const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн'];
const TREND_REVENUE = [26.1, 27.4, 26.8, 28.2, 27.9, 28.47]; // млрд ₸
const TREND_EBITDA = [5.1, 5.4, 5.2, 5.8, 5.6, 5.61];

window.HC = {
  COMPANIES, EXPENSE_ORDERS, ORDERS, SAFETY_SIGNALS, SAFETY_LEVELS, RATINGS,
  MONTHS, TREND_REVENUE, TREND_EBITDA,
  fmtTg, fmtNum, fmtPct,
};

})();
