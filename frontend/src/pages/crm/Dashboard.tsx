import { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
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

type Period = 'day' | 'week' | 'month' | 'year' | 'custom';

function loadTasks(): Task[] {
  try {
    const saved = localStorage.getItem('upcrm-tasks');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function getTaskSum(task: Task): number {
  const servicesSum = (task.services || []).reduce((s, sv) => s + (sv.price || 0), 0);
  const productsSum = (task.products || []).reduce((s, p) => s + ((p.price || 0) * (p.quantity || 1)), 0);
  return servicesSum + productsSum;
}

function formatMoney(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + 'M ₽';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.', ',') + 'K ₽';
  return n.toLocaleString('ru-RU') + ' ₽';
}

function isInPeriod(task: Task, period: Period, customFrom: string, customTo: string): boolean {
  const created = new Date(task.createdDate);
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  switch (period) {
    case 'day': {
      const start = new Date(today);
      start.setHours(0, 0, 0, 0);
      return created >= start && created <= today;
    }
    case 'week': {
      const start = new Date(today);
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      return created >= start && created <= today;
    }
    case 'month': {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return created >= start && created <= today;
    }
    case 'year': {
      const start = new Date(today.getFullYear(), 0, 1);
      return created >= start && created <= today;
    }
    case 'custom': {
      if (!customFrom) return true;
      const from = new Date(customFrom);
      const to = customTo ? new Date(customTo) : today;
      to.setHours(23, 59, 59, 999);
      return created >= from && created <= to;
    }
  }
}

const STATUS_LABELS: Record<Task['status'], string> = {
  new: 'Новые',
  inProgress: 'В работе',
  completed: 'Завершены',
  cancelled: 'Отменены',
  overdue: 'Просрочены',
};

const STATUS_COLORS: Record<Task['status'], string> = {
  new: '#3b82f6',
  inProgress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#6b7280',
  overdue: '#ef4444',
};

export default function Dashboard() {
  const { theme, toggleTheme } = useTheme();
  const [period, setPeriod] = useState<Period>('month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    setTasks(loadTasks());
  }, []);

  const periodTasks = tasks.filter(t => isInPeriod(t, period, customFrom, customTo));

  const activeTasks = periodTasks.filter(t =>
    t.status === 'new' || t.status === 'inProgress' || (t.status !== 'completed' && t.status !== 'cancelled')
  );
  const activeCount = activeTasks.length;
  const activeSum = activeTasks.reduce((s, t) => s + getTaskSum(t), 0);

  const completedCount = periodTasks.filter(t => t.status === 'completed').length;

  const employeeSet = new Set<string>();
  periodTasks.forEach(t => {
    if (t.employeeName) employeeSet.add(t.employeeName);
  });
  const participantsCount = employeeSet.size;

  const periodLabel: Record<Period, string> = {
    day: 'День',
    week: 'Неделя',
    month: 'Месяц',
    year: 'Год',
    custom: 'Свой период',
  };

  const byStatus = (['new', 'inProgress', 'completed', 'cancelled', 'overdue'] as Task['status'][]).map(status => ({
    status,
    label: STATUS_LABELS[status],
    count: periodTasks.filter(t => t.status === status).length,
    color: STATUS_COLORS[status],
    sum: periodTasks.filter(t => t.status === status).reduce((s, t) => s + getTaskSum(t), 0),
  }));

  const maxCount = Math.max(...byStatus.map(s => s.count), 1);

  return (
    <div className="module-page">
      <h1>Дашборд</h1>
      <p className="module-subtitle">Центр управления и аналитики</p>

      <div className="period-selector" style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
        {(['day', 'week', 'month', 'year', 'custom'] as Period[]).map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: '1px solid',
              borderColor: period === p ? 'var(--accent-primary)' : 'var(--border)',
              background: period === p ? 'var(--accent-primary)' : 'transparent',
              color: period === p ? 'white' : 'var(--text-primary)',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              transition: 'all 0.2s',
            }}
          >
            {periodLabel[p]}
          </button>
        ))}

        {period === 'custom' && (
          <span style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="date"
              value={customFrom}
              onChange={e => setCustomFrom(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text-primary)',
                fontSize: '14px',
              }}
            />
            <span style={{ color: 'var(--text-muted)' }}>—</span>
            <input
              type="date"
              value={customTo}
              onChange={e => setCustomTo(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                background: 'var(--bg)',
                color: 'var(--text-primary)',
                fontSize: '14px',
              }}
            />
          </span>
        )}

        <button
          onClick={toggleTheme}
          title={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
          aria-label="Переключить тему"
          style={{
            marginLeft: 'auto',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            border: '1px solid var(--border)',
            background: 'var(--hover-bg)',
            color: theme === 'light' ? '#f59e0b' : '#a5b4fc',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--card-bg)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'var(--hover-bg)')}
        >
          <i className={`fas ${theme === 'light' ? 'fa-moon' : 'fa-sun'}`}></i>
        </button>
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Активные задачи</span>
            <span className="stat-icon"><i className="fas fa-tasks"></i></span>
          </div>
          <div className="stat-value">{activeCount}</div>
          <div className="stat-sum" style={{ marginTop: '6px', fontSize: '15px', color: 'var(--accent-primary)', fontWeight: 600 }}>
            {formatMoney(activeSum)}
          </div>
          <div className="stat-trend" style={{ color: 'var(--text-muted)' }}>за {periodLabel[period].toLowerCase()}</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Завершённые сделки</span>
            <span className="stat-icon"><i className="fas fa-check-circle"></i></span>
          </div>
          <div className="stat-value">{completedCount}</div>
          <div className="stat-trend" style={{ color: 'var(--text-muted)' }}>за {periodLabel[period].toLowerCase()}</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Участники задач</span>
            <span className="stat-icon"><i className="fas fa-users"></i></span>
          </div>
          <div className="stat-value">{participantsCount}</div>
          <div className="stat-trend" style={{ color: 'var(--text-muted)' }}>за {periodLabel[period].toLowerCase()}</div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span className="stat-title">Всего задач</span>
            <span className="stat-icon"><i className="fas fa-layer-group"></i></span>
          </div>
          <div className="stat-value">{periodTasks.length}</div>
          <div className="stat-trend" style={{ color: 'var(--text-muted)' }}>за {periodLabel[period].toLowerCase()}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">Аналитика по сделкам</div>
        <div style={{ display: 'flex', gap: '24px', marginTop: '16px' }}>
          <div style={{ flex: '1 1 320px' }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: 500 }}>Задачи по статусам</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '160px' }}>
              {byStatus.map(item => (
                <div key={item.status} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '130px' }}>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '48px',
                        height: `${Math.max((item.count / maxCount) * 110, item.count > 0 ? 8 : 0)}px`,
                        background: item.color,
                        borderRadius: '6px 6px 0 0',
                        opacity: item.count === 0 ? 0.3 : 0.9,
                        transition: 'height 0.3s ease',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'center',
                        paddingTop: '4px',
                      }}
                    >
                      {item.count > 0 && (
                        <span style={{ color: 'white', fontSize: '12px', fontWeight: 700 }}>{item.count}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.2 }}>{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ flex: '1 1 260px', borderLeft: '1px solid var(--divider)', paddingLeft: '24px' }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px', textTransform: 'uppercase', fontWeight: 500 }}>Суммы по статусам</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {byStatus.map(item => (
                <div key={item.status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: item.color }}></div>
                    <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{item.label}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '16px' }}>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{item.count} шт</span>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', minWidth: '80px', textAlign: 'right' }}>
                      {item.sum > 0 ? formatMoney(item.sum) : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}