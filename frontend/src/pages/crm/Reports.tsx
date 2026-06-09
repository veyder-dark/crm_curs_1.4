import { useState, useEffect } from 'react';
import '../ModulePage.css';

interface Task {
  id: number;
  title: string;
  description: string;
  status: 'new' | 'inProgress' | 'completed' | 'cancelled' | 'overdue';
  priority: 'low' | 'medium' | 'high';
  clientId: number | null;
  clientName: string;
  clientPhone: string;
  addresses: string[];
  employeeId: number | null;
  employeeName: string;
  dueDate: string;
  warehouseId: number | null;
  warehouseName: string;
  services: { id: number; name: string; price: number }[];
  products: { id: number; name: string; price: number; quantity: number; serialNumbers: string[] }[];
  createdDate: string;
}

interface Employee { id: number; name: string; position?: string; archive?: boolean; }

type Period = 'week' | 'month' | 'quarter' | 'year';
type ReportTab = 'revenue' | 'tasks' | 'products' | 'services' | 'employees';

function loadTasks(): Task[] {
  try {
    const saved = localStorage.getItem('upcrm-tasks');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function loadEmployees(): Employee[] {
  try {
    const saved = localStorage.getItem('upcrm-employees');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function getPeriodRange(period: Period): { from: Date; to: Date } {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  const from = new Date(today);

  switch (period) {
    case 'week':
      from.setDate(from.getDate() - 7);
      break;
    case 'month':
      from.setMonth(from.getMonth() - 1);
      break;
    case 'quarter':
      from.setMonth(from.getMonth() - 3);
      break;
    case 'year':
      from.setFullYear(from.getFullYear() - 1);
      break;
  }
  from.setHours(0, 0, 0, 0);
  return { from, to: today };
}

function filterTasks(tasks: Task[], period: Period): Task[] {
  const { from, to } = getPeriodRange(period);
  return tasks.filter(t => {
    const created = new Date(t.createdDate);
    return created >= from && created <= to;
  });
}

function getTaskSum(t: Task): number {
  return (t.services || []).reduce((s, sv) => s + (sv.price || 0), 0)
    + (t.products || []).reduce((s, p) => s + (p.price || 0) * (p.quantity || 1), 0);
}

function formatMoney(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(2).replace('.', ',') + ' млн ₽';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.', ',') + 'K ₽';
  return n.toLocaleString('ru-RU') + ' ₽';
}

function formatNum(n: number): string {
  return n.toLocaleString('ru-RU');
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Неделя',
  month: 'Месяц',
  quarter: 'Квартал',
  year: 'Год',
};

const STATUS_LABELS: Record<string, string> = {
  new: 'Новые',
  inProgress: 'В работе',
  completed: 'Завершены',
  cancelled: 'Отменены',
  overdue: 'Просрочены',
};

const STATUS_COLORS: Record<string, string> = {
  new: '#3b82f6',
  inProgress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#6b7280',
  overdue: '#ef4444',
};

function BarChart({ data, maxValue, colors }: { data: { label: string; value: number; color: string }[]; maxValue: number; colors?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', height: '180px', paddingTop: '10px' }}>
      {data.map((item, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', width: '100%' }}>
            <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', color: 'var(--text-primary)' }}>
              {item.value > 0 ? formatMoney(item.value) : '—'}
            </div>
            <div
              style={{
                width: '100%',
                maxWidth: '64px',
                height: `${maxValue > 0 ? Math.max((item.value / maxValue) * 130, item.value > 0 ? 4 : 0) : 0}px`,
                background: colors !== false ? item.color : 'var(--accent-primary)',
                borderRadius: '6px 6px 0 0',
                opacity: item.value === 0 ? 0.3 : 1,
                transition: 'height 0.3s ease',
              }}
            />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center', lineHeight: 1.2 }}>
            {item.label}
          </div>
        </div>
      ))}
    </div>
  );
}

function LineChart({ points, maxValue, labels }: { points: number[]; maxValue: number; labels: string[] }) {
  if (points.length === 0) return <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Нет данных</div>;

  const height = 180;
  const width = 100;
  const padTop = 10, padBottom = 30, padLeft = 5, padRight = 5;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const stepX = chartW / (points.length - 1 || 1);

  const toX = (i: number) => padLeft + i * stepX;
  const toY = (v: number) => padTop + (maxValue > 0 ? chartH - (v / maxValue) * chartH : chartH / 2);

  let pathD = '';
  points.forEach((p, i) => {
    const x = toX(i);
    const y = toY(p);
    pathD += (i === 0 ? 'M' : 'L') + x + ',' + y;
  });

  const areaD = pathD + ` L${toX(points.length - 1)},${padTop + chartH} L${toX(0)},${padTop + chartH} Z`;

  return (
    <div style={{ position: 'relative', height: height + 50 }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height }}>
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#areaGrad)" />
        <path d={pathD} fill="none" stroke="var(--accent-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={toX(i)} cy={toY(p)} r="2.5" fill="var(--accent-primary)" />
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 8px 0', fontSize: '10px', color: 'var(--text-muted)' }}>
        {labels.map((l, i) => i % 2 === 0 || labels.length <= 7 ? <span key={i}>{l}</span> : null)}
      </div>
    </div>
  );
}

function ReportCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="panel" style={{ marginBottom: '0' }}>
      <div className="panel-title">{title}</div>
      <div>{children}</div>
    </div>
  );
}

export default function Reports() {
  const [period, setPeriod] = useState<Period>('month');
  const [activeTab, setActiveTab] = useState<ReportTab>('revenue');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    setTasks(loadTasks());
    setEmployees(loadEmployees());
  }, []);

  const periodTasks = filterTasks(tasks, period);

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'revenue', label: 'Выручка' },
    { id: 'tasks', label: 'Задачи' },
    { id: 'products', label: 'Товары' },
    { id: 'services', label: 'Услуги' },
    { id: 'employees', label: 'Сотрудники' },
  ];

  const periodBtns = (Object.keys(PERIOD_LABELS) as Period[]).map(p => (
    <button
      key={p}
      onClick={() => setPeriod(p)}
      style={{
        padding: '7px 16px',
        borderRadius: '8px',
        border: '1px solid',
        borderColor: period === p ? 'var(--accent-primary)' : 'var(--border)',
        background: period === p ? 'var(--accent-primary)' : 'transparent',
        color: period === p ? 'white' : 'var(--text-primary)',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: 500,
      }}
    >
      {PERIOD_LABELS[p]}
    </button>
  ));

  return (
    <div className="module-page">
      <h1>Отчёты</h1>
      <p className="module-subtitle">Аналитика за период: {PERIOD_LABELS[period]}</p>

      <div className="tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`tab ${activeTab === t.id ? 'active' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {periodBtns}
      </div>

      {activeTab === 'revenue' && <RevenueReport periodTasks={periodTasks} formatMoney={formatMoney} formatNum={formatNum} period={period} />}
      {activeTab === 'tasks' && <TaskStatusReport periodTasks={periodTasks} formatMoney={formatMoney} formatNum={formatNum} />}
      {activeTab === 'products' && <TopProductsReport periodTasks={periodTasks} formatMoney={formatMoney} formatNum={formatNum} />}
      {activeTab === 'services' && <TopServicesReport periodTasks={periodTasks} formatMoney={formatMoney} formatNum={formatNum} />}
      {activeTab === 'employees' && <EmployeesReport periodTasks={periodTasks} employees={employees} formatMoney={formatMoney} formatNum={formatNum} />}
    </div>
  );
}

function RevenueReport({ periodTasks, formatMoney, formatNum, period }: { periodTasks: Task[]; formatMoney: (n: number) => string; formatNum: (n: number) => string; period: Period }) {
  const completedTasks = periodTasks.filter(t => t.status === 'completed' || t.status === 'new' || t.status === 'inProgress' || t.status === 'overdue');
  const totalRevenue = completedTasks.reduce((s, t) => s + getTaskSum(t), 0);
  const completedRevenue = periodTasks.filter(t => t.status === 'completed').reduce((s, t) => s + getTaskSum(t), 0);
  const completedCount = periodTasks.filter(t => t.status === 'completed').length;

  const getDateLabels = (): string[] => {
    const { from, to } = getPeriodRange(period);
    const labels: string[] = [];
    const days = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));

    if (period === 'week') {
      for (let i = 0; i < days; i++) {
        const d = new Date(from);
        d.setDate(d.getDate() + i);
        labels.push(d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric' }));
      }
    } else if (period === 'month') {
      for (let i = 0; i < 4; i++) labels.push(`Нед ${i + 1}`);
    } else if (period === 'quarter') {
      for (let i = 0; i < 3; i++) labels.push(`Мес ${i + 1}`);
    } else {
      for (let i = 0; i < 12; i++) labels.push(new Date(0, i, 1).toLocaleDateString('ru-RU', { month: 'short' }));
    }
    return labels;
  };

  const getPoints = (): number[] => {
    const { from, to } = getPeriodRange(period);
    const days = Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));

    if (period === 'week') {
      const points = new Array(days).fill(0);
      periodTasks.filter(t => t.status === 'completed').forEach(t => {
        const d = Math.min(days - 1, Math.max(0, Math.floor((new Date(t.createdDate).getTime() - from.getTime()) / (1000 * 60 * 60 * 24))));
        points[d] += getTaskSum(t);
      });
      return points;
    } else if (period === 'month') {
      const points = new Array(4).fill(0);
      const weekLen = days / 4;
      periodTasks.filter(t => t.status === 'completed').forEach(t => {
        const d = Math.floor((new Date(t.createdDate).getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
        const w = Math.min(3, Math.floor(d / weekLen));
        points[w] += getTaskSum(t);
      });
      return points;
    } else if (period === 'quarter') {
      const points = new Array(3).fill(0);
      const monthLen = days / 3;
      periodTasks.filter(t => t.status === 'completed').forEach(t => {
        const d = Math.floor((new Date(t.createdDate).getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
        const m = Math.min(2, Math.floor(d / monthLen));
        points[m] += getTaskSum(t);
      });
      return points;
    } else {
      const points = new Array(12).fill(0);
      periodTasks.filter(t => t.status === 'completed').forEach(t => {
        const d = new Date(t.createdDate);
        const m = d.getMonth();
        if (d >= from && d <= to) points[m] += getTaskSum(t);
      });
      return points;
    }
  };

  const points = getPoints();
  const labels = getDateLabels();
  const maxValue = Math.max(...points, 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Общая выручка</span><span className="stat-icon"><i className="fas fa-ruble-sign"></i></span></div>
          <div className="stat-value">{formatMoney(totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Выручка (заверш.)</span><span className="stat-icon"><i className="fas fa-check-circle"></i></span></div>
          <div className="stat-value">{formatMoney(completedRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Завершено сделок</span><span className="stat-icon"><i className="fas fa-tasks"></i></span></div>
          <div className="stat-value">{formatNum(completedCount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Ср. чек</span><span className="stat-icon"><i className="fas fa-chart-line"></i></span></div>
          <div className="stat-value">{completedCount > 0 ? formatMoney(completedRevenue / completedCount) : '—'}</div>
        </div>
      </div>

      <ReportCard title="Динамика выручки">
        <LineChart points={points} maxValue={maxValue} labels={labels} />
      </ReportCard>
    </div>
  );
}

function TaskStatusReport({ periodTasks, formatMoney, formatNum }: { periodTasks: Task[]; formatMoney: (n: number) => string; formatNum: (n: number) => string }) {
  const statuses = (['new', 'inProgress', 'completed', 'cancelled', 'overdue'] as const);
  const byStatus = statuses.map(s => ({
    status: s,
    label: STATUS_LABELS[s],
    color: STATUS_COLORS[s],
    count: periodTasks.filter(t => t.status === s).length,
    sum: periodTasks.filter(t => t.status === s).reduce((ss, tt) => ss + getTaskSum(tt), 0),
  }));
  const maxCount = Math.max(...byStatus.map(s => s.count), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Всего задач</span><span className="stat-icon"><i className="fas fa-layer-group"></i></span></div>
          <div className="stat-value">{formatNum(periodTasks.length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Активные</span><span className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)' }}><i className="fas fa-clock" style={{ color: '#f59e0b' }}></i></span></div>
          <div className="stat-value">{formatNum(periodTasks.filter(t => t.status === 'new' || t.status === 'inProgress').length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Завершены</span><span className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}><i className="fas fa-check-circle" style={{ color: '#10b981' }}></i></span></div>
          <div className="stat-value">{formatNum(periodTasks.filter(t => t.status === 'completed').length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Просрочены</span><span className="stat-icon" style={{ background: 'rgba(239,68,68,0.15)' }}><i className="fas fa-exclamation-circle" style={{ color: '#ef4444' }}></i></span></div>
          <div className="stat-value">{formatNum(periodTasks.filter(t => t.status === 'overdue').length)}</div>
        </div>
      </div>

      <ReportCard title="Статусы задач">
        <BarChart data={byStatus.map(s => ({ label: s.label, value: s.count, color: s.color }))} maxValue={maxCount} />
      </ReportCard>

      <ReportCard title="Детализация по статусам">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '10px 0', color: 'var(--text-muted)', fontWeight: 500, fontSize: '12px' }}>Статус</th>
              <th style={{ textAlign: 'right', padding: '10px 0', color: 'var(--text-muted)', fontWeight: 500, fontSize: '12px' }}>Кол-во</th>
              <th style={{ textAlign: 'right', padding: '10px 0', color: 'var(--text-muted)', fontWeight: 500, fontSize: '12px' }}>Выручка</th>
              <th style={{ textAlign: 'right', padding: '10px 0', color: 'var(--text-muted)', fontWeight: 500, fontSize: '12px' }}>Доля</th>
            </tr>
          </thead>
          <tbody>
            {byStatus.map(s => (
              <tr key={s.status} style={{ borderBottom: '1px solid var(--divider)' }}>
                <td style={{ padding: '10px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: s.color }}></div>
                  <span>{s.label}</span>
                </td>
                <td style={{ padding: '10px 0', textAlign: 'right', fontWeight: 500 }}>{formatNum(s.count)}</td>
                <td style={{ padding: '10px 0', textAlign: 'right' }}>{s.sum > 0 ? formatMoney(s.sum) : '—'}</td>
                <td style={{ padding: '10px 0', textAlign: 'right', color: 'var(--text-muted)' }}>
                  {periodTasks.length > 0 ? Math.round((s.count / periodTasks.length) * 100) + '%' : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ReportCard>
    </div>
  );
}

function TopProductsReport({ periodTasks, formatMoney, formatNum }: { periodTasks: Task[]; formatMoney: (n: number) => string; formatNum: (n: number) => string }) {
  const productMap: Record<string, { name: string; qty: number; sum: number }> = {};
  periodTasks.forEach(t => {
    (t.products || []).forEach(p => {
      if (!productMap[p.name]) productMap[p.name] = { name: p.name, qty: 0, sum: 0 };
      productMap[p.name].qty += p.quantity || 1;
      productMap[p.name].sum += (p.price || 0) * (p.quantity || 1);
    });
  });
  const top = Object.values(productMap).sort((a, b) => b.sum - a.sum).slice(0, 15);
  const maxSum = top[0]?.sum || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Товаров в задачах</span><span className="stat-icon"><i className="fas fa-boxes"></i></span></div>
          <div className="stat-value">{formatNum(top.length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Общая сумма</span><span className="stat-icon"><i className="fas fa-ruble-sign"></i></span></div>
          <div className="stat-value">{formatMoney(top.reduce((s, p) => s + p.sum, 0))}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Продано единиц</span><span className="stat-icon"><i className="fas fa-warehouse"></i></span></div>
          <div className="stat-value">{formatNum(top.reduce((s, p) => s + p.qty, 0))}</div>
        </div>
      </div>

      <ReportCard title="Топ товаров по выручке">
        {top.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Нет данных</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {top.map((p, i) => (
              <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ width: '24px', textAlign: 'right', fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{p.name}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatMoney(p.sum)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ flex: 1, height: '6px', background: 'var(--divider)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${(p.sum / maxSum) * 100}%`, background: 'var(--accent-primary)', borderRadius: '3px', transition: 'width 0.3s' }} />
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', minWidth: '60px', textAlign: 'right' }}>{formatNum(p.qty)} шт</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ReportCard>
    </div>
  );
}

function TopServicesReport({ periodTasks, formatMoney, formatNum }: { periodTasks: Task[]; formatMoney: (n: number) => string; formatNum: (n: number) => string }) {
  const serviceMap: Record<string, { name: string; count: number; sum: number }> = {};
  periodTasks.forEach(t => {
    (t.services || []).forEach(s => {
      if (!serviceMap[s.name]) serviceMap[s.name] = { name: s.name, count: 0, sum: 0 };
      serviceMap[s.name].count++;
      serviceMap[s.name].sum += s.price || 0;
    });
  });
  const top = Object.values(serviceMap).sort((a, b) => b.sum - a.sum).slice(0, 15);
  const maxSum = top[0]?.sum || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Услуг в задачах</span><span className="stat-icon"><i className="fas fa-concierge-bell"></i></span></div>
          <div className="stat-value">{formatNum(top.length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Общая сумма</span><span className="stat-icon"><i className="fas fa-ruble-sign"></i></span></div>
          <div className="stat-value">{formatMoney(top.reduce((s, sv) => s + sv.sum, 0))}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Продаж услуг</span><span className="stat-icon"><i className="fas fa-hand-holding-usd"></i></span></div>
          <div className="stat-value">{formatNum(top.reduce((s, sv) => s + sv.count, 0))}</div>
        </div>
      </div>

      <ReportCard title="Топ услуг по выручке">
        {top.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Нет данных</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {top.map((s, i) => (
              <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ width: '24px', textAlign: 'right', fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{s.name}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatMoney(s.sum)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ flex: 1, height: '6px', background: 'var(--divider)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${(s.sum / maxSum) * 100}%`, background: 'var(--accent-primary)', borderRadius: '3px', transition: 'width 0.3s' }} />
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', minWidth: '60px', textAlign: 'right' }}>{formatNum(s.count)} раз</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ReportCard>
    </div>
  );
}

function EmployeesReport({ periodTasks, employees, formatMoney, formatNum }: { periodTasks: Task[]; employees: Employee[]; formatMoney: (n: number) => string; formatNum: (n: number) => string }) {
  const empMap: Record<string, { name: string; taskCount: number; completedCount: number; revenue: number }> = {};
  periodTasks.forEach(t => {
    if (!t.employeeName) return;
    if (!empMap[t.employeeName]) empMap[t.employeeName] = { name: t.employeeName, taskCount: 0, completedCount: 0, revenue: 0 };
    empMap[t.employeeName].taskCount++;
    if (t.status === 'completed') {
      empMap[t.employeeName].completedCount++;
      empMap[t.employeeName].revenue += getTaskSum(t);
    }
  });
  const top = Object.values(empMap).sort((a, b) => b.revenue - a.revenue).slice(0, 15);
  const maxRevenue = top[0]?.revenue || 1;

  const totalTasks = periodTasks.length;
  const totalRevenue = top.reduce((s, e) => s + e.revenue, 0);
  const totalCompleted = top.reduce((s, e) => s + e.completedCount, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Сотрудников</span><span className="stat-icon"><i className="fas fa-users"></i></span></div>
          <div className="stat-value">{formatNum(top.length)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Общая выручка</span><span className="stat-icon"><i className="fas fa-ruble-sign"></i></span></div>
          <div className="stat-value">{formatMoney(totalRevenue)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-header"><span className="stat-title">Завершено</span><span className="stat-icon"><i className="fas fa-check-circle"></i></span></div>
          <div className="stat-value">{formatNum(totalCompleted)}</div>
        </div>
      </div>

      <ReportCard title="Топ сотрудников по выручке">
        {top.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px' }}>Нет данных</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {top.map((e, i) => (
              <div key={e.name} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ width: '24px', textAlign: 'right', fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{e.name}</span>
                    <span style={{ fontSize: '14px', fontWeight: 600 }}>{formatMoney(e.revenue)}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ flex: 1, height: '6px', background: 'var(--divider)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${maxRevenue > 0 ? (e.revenue / maxRevenue) * 100 : 0}%`, background: 'var(--accent-primary)', borderRadius: '3px', transition: 'width 0.3s' }} />
                    </div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', minWidth: '80px', textAlign: 'right' }}>
                      {e.completedCount}/{e.taskCount} зак.
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </ReportCard>
    </div>
  );
}