import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './CRMLayout.css';

const menuItems = [
  { path: '/crm/dashboard', icon: 'fa-chart-pie', label: 'Дашборд' },
  { path: '/crm/tasks', icon: 'fa-tasks', label: 'Задачи' },
  { path: '/crm/clients', icon: 'fa-users', label: 'Клиенты' },
  { path: '/crm/staff', icon: 'fa-user-tie', label: 'Сотрудники' },
  { path: '/crm/products', icon: 'fa-tags', label: 'Номенклатура' },
  { path: '/crm/warehouse', icon: 'fa-warehouse', label: 'Склад' },
  { path: '/crm/reports', icon: 'fa-file-alt', label: 'Отчёты' },
  { path: '/crm/integration', icon: 'fa-plug', label: 'Интеграция' },
  { path: '/crm/profile', icon: 'fa-id-card', label: 'Профиль' },
  { path: '/crm/settings', icon: 'fa-sliders-h', label: 'Настройки' },
  { path: '/crm/help', icon: 'fa-life-ring', label: 'Помощь' },
];

export default function CRMLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const userInitials = user?.name?.split(' ').map(n => n[0]).join('') || 'УК';

  return (
    <div className="crm-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo">
            <div className="logo-icon"><i className="fas fa-cube"></i></div>
            <div>
              <div className="logo-text">UpCRM<span className="logo-tech">.tech</span></div>
              <div className="logo-sub">Управляй эффективно</div>
            </div>
          </div>
        </div>
        
        <nav className="sidebar-nav">
          {menuItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <i className={`fas ${item.icon}`}></i>
              <span className="nav-item-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">{userInitials}</div>
            <div className="user-details">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
          </div>
          <button onClick={handleLogout} className="nav-item logout">
            <i className="fas fa-sign-out-alt"></i>
            <span className="nav-item-label">Выход</span>
          </button>
        </div>
      </aside>

      <main className="crm-main">
        <div className="crm-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}