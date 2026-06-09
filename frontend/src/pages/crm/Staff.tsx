import { useState, useEffect, useMemo } from 'react';
import '../ModulePage.css';
import './Staff.css';
import { loadRoles, saveRoles, createRole, deleteRole, duplicateRole, ROLE_ICONS, type Role, type Permissions } from '../../utils/roles';
import { hashPassword } from '../../utils/hash';

interface Employee {
  id: number;
  photo: string;
  name: string;
  inn: string;
  position: string;
  phone: string[];
  email: string;
  address: string;
  status: 'Работает' | 'В отпуске' | 'Уволен';
  note: string;
  active: boolean;
  dealsCount: number;
  revenue: number;
  archive: boolean;
  roleId?: number;
  passwordHash?: string;
}



const defaultEmployees: Employee[] = [
  { id: 1, photo: '', name: 'Петров Алексей Сергеевич', inn: '123456789012', position: 'Менеджер', phone: ['+7 495 123-45-67', '+7 916 123-45-67'], email: 'petrov@company.com', address: 'Москва, ул. Ленина, 10', status: 'Работает', note: 'Старый сотрудник', active: true, dealsCount: 45, revenue: 1250000, archive: false, roleId: 2 },
  { id: 2, photo: '', name: 'Сидорова Мария Ивановна', inn: '987654321098', position: 'Руководитель', phone: ['+7 495 234-56-78'], email: 'sidorova@company.com', address: 'Москва, ул. Тверская, 5', status: 'Работает', note: '', active: true, dealsCount: 38, revenue: 980000, archive: false, roleId: 1 },
  { id: 3, photo: '', name: 'Козлов Иван Николаевич', inn: '567890123456', position: 'Менеджер', phone: ['+7 495 345-67-89', '+7 926 345-67-89', '+7 905 345-67-89'], email: 'kozlov@company.com', address: 'Санкт-Петербург, Невский пр., 15', status: 'В отпуске', note: 'В отпуске до 15 мая', active: false, dealsCount: 22, revenue: 560000, archive: false, roleId: 2 },
  { id: 4, photo: '', name: 'Смирнов Дмитрий Олегович', inn: '345678901234', position: 'Оператор', phone: ['+7 495 456-78-90'], email: 'smirnov@company.com', address: 'Екатеринбург, ул. Ленина, 25', status: 'Уволен', note: 'Уволен в марте', active: false, dealsCount: 12, revenue: 240000, archive: true },
];

function loadEmployees(): Employee[] {
  try {
    const saved = localStorage.getItem('upcrm-employees');
    if (saved) {
      const parsed: Employee[] = JSON.parse(saved);
      const needsMigration = parsed.some(e => e.roleId === undefined);
      if (needsMigration) {
        return parsed.map(e => {
          if (e.roleId !== undefined) return e;
          let roleId: number | undefined;
          if (e.position === 'Руководитель') roleId = 1;
          else if (e.position === 'Менеджер') roleId = 2;
          return { ...e, roleId };
        });
      }
      return parsed;
    }
  } catch {}
  return defaultEmployees;
}

export default function Staff() {
  const [employees, setEmployees] = useState<Employee[]>(loadEmployees);

  useEffect(() => {
    localStorage.setItem('upcrm-employees', JSON.stringify(employees));
  }, [employees]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Все');
  const [staffView, setStaffView] = useState<'employees' | 'roles' | 'archive'>('employees');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('week');
  const [ratingBy, setRatingBy] = useState<'name' | 'position' | 'status' | 'deals' | 'revenue'>('name');
  const [ratingOrder, setRatingOrder] = useState<'asc' | 'desc'>('asc');
  const [addressLoading, setAddressLoading] = useState(false);
  const [formData, setFormData] = useState<Partial<Employee>>({
    photo: '', name: '', inn: '', position: '', phone: [''], email: '', address: '', status: 'Работает', note: '', active: true, roleId: 2
  });

  const [passwordInput, setPasswordInput] = useState('');

  const [roles, setRoles] = useState<Role[]>(() => loadRoles());
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(() => loadRoles()[0]?.id ?? null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [showDeleteRoleModal, setShowDeleteRoleModal] = useState<Role | null>(null);
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');

  useEffect(() => {
    saveRoles(roles);
  }, [roles]);

  const selectedRole = useMemo(() => roles.find(r => r.id === selectedRoleId) || null, [roles, selectedRoleId]);

  const employeesByRole = useMemo(() => {
    const map: Record<number, number> = {};
    employees.filter(e => !e.archive).forEach(e => {
      if (e.roleId) map[e.roleId] = (map[e.roleId] || 0) + 1;
    });
    return map;
  }, [employees]);

  const getEmployeePosition = (e: Employee): string => {
    if (e.roleId) {
      const role = roles.find(r => r.id === e.roleId);
      if (role) return role.name;
    }
    return e.position || '—';
  };

  const updateSelectedRolePermission = (updater: (p: Permissions) => Permissions) => {
    if (!selectedRole) return;
    const next = roles.map(r => r.id === selectedRole.id ? { ...r, permissions: updater(r.permissions) } : r);
    setRoles(next);
  };

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAddRole = () => {
    setNewRoleName('');
    setShowCreateRoleModal(true);
  };

  const handleCreateRoleConfirm = () => {
    const newRole = createRole(newRoleName || 'Новая роль');
    setRoles(loadRoles());
    setSelectedRoleId(newRole.id);
    setShowCreateRoleModal(false);
  };

  const handleDuplicateRole = () => {
    if (!selectedRole) return;
    const copy = duplicateRole(selectedRole.id);
    if (copy) {
      setRoles(loadRoles());
      setSelectedRoleId(copy.id);
    }
  };

  const handleDeleteRole = () => {
    if (!showDeleteRoleModal) return;
    if (showDeleteRoleModal.isSystem) {
      setShowDeleteRoleModal(null);
      return;
    }
    const count = employeesByRole[showDeleteRoleModal.id] || 0;
    if (count > 0) {
      const ok = window.confirm(`Роль "${showDeleteRoleModal.name}" назначена ${count} сотрудникам. После удаления они получат полный доступ. Продолжить?`);
      if (!ok) return;
      setEmployees(prev => prev.map(e => e.roleId === showDeleteRoleModal.id ? { ...e, roleId: undefined } : e));
    }
    setRoles(deleteRole(showDeleteRoleModal.id));
    if (selectedRoleId === showDeleteRoleModal.id) {
      const nextRoles = loadRoles();
      setSelectedRoleId(nextRoles[0]?.id || null);
    }
    setShowDeleteRoleModal(null);
  };

  const filteredEmployees = employees
    .filter(e => {
      const matchArchive = staffView === 'archive' ? e.archive : !e.archive;
      const matchSearch = search === '' || e.name.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'Все' || e.status === statusFilter;
      return matchSearch && matchStatus && matchArchive;
    })
    .sort((a, b) => {
      const isNum = ratingBy === 'deals' || ratingBy === 'revenue';
      const sign = isNum
        ? (ratingOrder === 'asc' ? 1 : -1)
        : (ratingOrder === 'asc' ? 1 : -1);
      switch (ratingBy) {
        case 'name': return sign * a.name.localeCompare(b.name);
        case 'position': return sign * getEmployeePosition(a).localeCompare(getEmployeePosition(b));
        case 'status': return sign * a.status.localeCompare(b.status);
        case 'deals': return sign * (a.dealsCount - b.dealsCount);
        case 'revenue': return sign * (a.revenue - b.revenue);
        default: return sign * a.name.localeCompare(b.name);
      }
    });

  const handleRatingClick = (field: 'name' | 'position' | 'status' | 'deals' | 'revenue') => {
    if (ratingBy === field) {
      setRatingOrder(ratingOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setRatingBy(field);
      setRatingOrder(field === 'deals' || field === 'revenue' ? 'desc' : 'asc');
    }
  };

  const handleAdd = () => {
    setEditingEmployee(null);
    setFormData({ photo: '', name: '', inn: '', position: '', phone: [''], email: '', address: '', status: 'Работает', note: '', active: true, roleId: 2 });
    setPasswordInput('');
    setShowModal(true);
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData({ ...employee, roleId: employee.roleId });
    setPasswordInput('');
    setShowModal(true);
  };

  const handleDelete = (employee: Employee) => {
    setEmployeeToDelete(employee);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (employeeToDelete) {
      setEmployees(employees.map(e => e.id === employeeToDelete.id ? { ...e, archive: true } : e));
    }
    setShowDeleteModal(false);
    setEmployeeToDelete(null);
  };

  const handleAddressSearch = async (query: string) => {
    if (query.length >= 3) {
      setAddressLoading(true);
      try {
        const response = await fetch('http://localhost:3001/api/dadata/address', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query })
        });
        
        if (!response.ok) {
          console.error('DaData address API error:', response.status);
          setAddressLoading(false);
          return;
        }
        
        const data = await response.json();
        
        if (data.suggestions) {
          const datalist = document.getElementById('employee-address-suggestions');
          if (datalist) {
            datalist.innerHTML = '';
            data.suggestions.forEach((s: { value: string }) => {
              const option = document.createElement('option');
              option.value = s.value;
              datalist.appendChild(option);
            });
          }
        }
      } catch (e) {
        console.error('Address search error:', e);
      } finally {
        setAddressLoading(false);
      }
    }
  };

  const handleSave = () => {
    const roleName = formData.roleId ? roles.find(r => r.id === formData.roleId)?.name || '' : '';
    const passwordHash = passwordInput.trim() ? hashPassword(passwordInput) : undefined;
    if (editingEmployee) {
      const updated: Employee = {
        ...editingEmployee,
        ...formData,
        position: roleName,
        passwordHash: passwordHash ?? editingEmployee.passwordHash,
      };
      if (formData.status === 'Уволен') {
        updated.archive = true;
      }
      setEmployees(employees.map(e => e.id === editingEmployee.id ? updated : e));
    } else {
      const newEmployee: Employee = {
        id: Date.now(),
        photo: formData.photo || '',
        name: formData.name || '',
        inn: formData.inn || '',
        position: roleName,
        phone: formData.phone?.filter(p => p) || [''],
        email: formData.email || '',
        address: formData.address || '',
        status: formData.status as Employee['status'] || 'Работает',
        note: formData.note || '',
        active: formData.active ?? true,
        dealsCount: 0,
        revenue: 0,
        archive: false,
        roleId: formData.roleId,
        passwordHash,
      };
      setEmployees([...employees, newEmployee]);
    }
    setShowModal(false);
    setPasswordInput('');
  };

  const addPhone = () => {
    if (formData.phone && formData.phone.length < 3) {
      setFormData({ ...formData, phone: [...formData.phone, ''] });
    }
  };

  const getPeriodMultiplier = () => {
    switch (period) {
      case 'week': return 1;
      case 'month': return 4;
      case 'year': return 48;
    }
  };

  return (
    <div className="module-page">
      <h1>Сотрудники</h1>
      <p className="module-subtitle">Учёт эффективности и KPI</p>

      <div className="staff-toolbar">
        <div className="toolbar-row" style={{ marginBottom: '12px' }}>
          <button onClick={() => setStaffView('employees')} className={staffView === 'employees' ? 'tab active' : 'tab'}>
            <i className="fas fa-user-tie"></i> Сотрудники
          </button>
          <button onClick={() => setStaffView('roles')} className={staffView === 'roles' ? 'tab active' : 'tab'}>
            <i className="fas fa-user-shield"></i> Роли
          </button>
          <button onClick={() => setStaffView('archive')} className={staffView === 'archive' ? 'tab active' : 'tab'}>
            <i className="fas fa-archive"></i> Архив
          </button>
        </div>
        <div className="toolbar-row">
          <input type="text" placeholder="Поиск по ФИО..." value={search} onChange={e => setSearch(e.target.value)} className="search-input" />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="filter-select">
            <option value="Все">Все статусы</option>
            <option value="Работает">Работает</option>
            <option value="В отпуске">В отпуске</option>
            <option value="Уволен">Уволен</option>
          </select>
          <button onClick={handleAdd} className="btn btn-primary">+ Добавить</button>
        </div>
      </div>

      {staffView === 'roles' ? (
        <div className="roles-layout">
          <div className="roles-sidebar">
            <div className="roles-sidebar-header">
              <div className="roles-sidebar-title">Роли</div>
              <button onClick={handleAddRole} className="btn-icon" title="Добавить роль">
                <i className="fas fa-plus"></i>
              </button>
            </div>
            <div className="roles-list">
              {roles.map(role => (
                <div
                  key={role.id}
                  className={`role-card ${selectedRoleId === role.id ? 'role-card-active' : ''}`}
                  onClick={() => setSelectedRoleId(role.id)}
                >
                  <div className="role-card-icon">
                    <i className={`fas ${ROLE_ICONS[role.name] || 'fa-user-shield'}`}></i>
                  </div>
                  <div className="role-card-body">
                    <div className="role-card-name">
                      {role.name}
                      {role.isSystem && <span className="role-card-system">системная</span>}
                    </div>
                    <div className="role-card-meta">
                      {employeesByRole[role.id] || 0} {((employeesByRole[role.id] || 0) === 1) ? 'сотрудник' : 'сотрудников'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="roles-content">
            {selectedRole ? (
              <>
                <div className="roles-content-header">
                  <div className="roles-content-title">
                    <i className={`fas ${ROLE_ICONS[selectedRole.name] || 'fa-user-shield'}`} style={{ color: 'var(--accent-primary)' }}></i>
                    {selectedRole.name}
                  </div>
                  <div className="roles-content-actions">
                    <button onClick={handleDuplicateRole} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}>
                      <i className="fas fa-copy" style={{ marginRight: '6px' }}></i> Дублировать
                    </button>
                    {!selectedRole.isSystem && (
                      <button onClick={() => setShowDeleteRoleModal(selectedRole)} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', borderColor: '#ef4444', color: '#ef4444' }}>
                        <i className="fas fa-trash" style={{ marginRight: '6px' }}></i> Удалить
                      </button>
                    )}
                  </div>
                </div>

                <div className="roles-sections">
                  {/* Дашборд */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('dashboard')}>
                      <div className="role-section-title">
                        <i className="fas fa-chart-pie"></i>
                        <span>Дашборд</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.dashboard.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, dashboard: { ...p.dashboard, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.dashboard ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.dashboard && (
                      <div className="role-section-body">
                        <div className="permission-row">
                          <span>Аналитика полная (за любой период, по всем сотрудникам и задачам)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.dashboard.enabled} checked={selectedRole.permissions.dashboard.mode === 'full'} onChange={e => updateSelectedRolePermission(p => ({ ...p, dashboard: { ...p.dashboard, mode: e.target.checked ? 'full' : 'self' } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        <div className="permission-row">
                          <span>Аналитика текущего пользователя (только по своим задачам)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.dashboard.enabled} checked={selectedRole.permissions.dashboard.mode === 'self'} onChange={e => updateSelectedRolePermission(p => ({ ...p, dashboard: { ...p.dashboard, mode: e.target.checked ? 'self' : 'full' } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        {!selectedRole.permissions.dashboard.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Задачи */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('tasks')}>
                      <div className="role-section-title">
                        <i className="fas fa-tasks"></i>
                        <span>Задачи</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.tasks.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, tasks: { ...p.tasks, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.tasks ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.tasks && (
                      <div className="role-section-body">
                        {[
                          { key: 'create', label: 'Создать новую задачу' },
                          { key: 'statuses', label: 'Статусы' },
                          { key: 'allEmployees', label: 'Все сотрудники (если Нет — только свои задачи)' },
                          { key: 'archiveAccess', label: 'Доступ в Архив' },
                          { key: 'changeStatus', label: 'Изменить статус задачи' },
                          { key: 'delete', label: 'Удалить задачу' },
                          { key: 'toArchive', label: 'Отправить в Архив' },
                        ].map(item => (
                          <div key={item.key} className="permission-row">
                            <span>{item.label}</span>
                            <label className="switch">
                              <input
                                type="checkbox"
                                disabled={!selectedRole.permissions.tasks.enabled}
                                checked={(selectedRole.permissions.tasks as any)[item.key]}
                                onChange={e => updateSelectedRolePermission(p => ({ ...p, tasks: { ...p.tasks, [item.key]: e.target.checked } }))}
                              />
                              <span className="slider"></span>
                            </label>
                          </div>
                        ))}
                        {!selectedRole.permissions.tasks.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Клиенты */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('clients')}>
                      <div className="role-section-title">
                        <i className="fas fa-users"></i>
                        <span>Клиенты</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.clients.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, clients: { ...p.clients, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.clients ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.clients && (
                      <div className="role-section-body">
                        {[
                          { key: 'add', label: 'Добавить клиента' },
                          { key: 'edit', label: 'Редактировать клиента' },
                          { key: 'delete', label: 'Удалить клиента' },
                          { key: 'importExport', label: 'Импорт / Экспорт' },
                        ].map(item => (
                          <div key={item.key} className="permission-row">
                            <span>{item.label}</span>
                            <label className="switch">
                              <input
                                type="checkbox"
                                disabled={!selectedRole.permissions.clients.enabled}
                                checked={(selectedRole.permissions.clients as any)[item.key]}
                                onChange={e => updateSelectedRolePermission(p => ({ ...p, clients: { ...p.clients, [item.key]: e.target.checked } }))}
                              />
                              <span className="slider"></span>
                            </label>
                          </div>
                        ))}
                        <div className="permission-subsection">
                          <div className="permission-subsection-title">Документы (Счета / УПД / АКТы)</div>
                          {[
                            { key: 'enabled', label: 'Доступ к Документам' },
                            { key: 'create', label: 'Создавать документы' },
                            { key: 'view', label: 'Просмотр документов' },
                            { key: 'edit', label: 'Редактирование документов' },
                            { key: 'delete', label: 'Удаление документов' },
                            { key: 'cancel', label: 'Отменить документ' },
                            { key: 'archive', label: 'Архивировать документ' },
                            { key: 'archiveAccess', label: 'Доступ в Архив документов' },
                            { key: 'restore', label: 'Восстановить документы' },
                          ].map(item => (
                            <div key={item.key} className="permission-row">
                              <span>{item.label}</span>
                              <label className="switch">
                                <input
                                  type="checkbox"
                                  disabled={!selectedRole.permissions.clients.enabled}
                                  checked={(selectedRole.permissions.clients.documents as any)[item.key]}
                                  onChange={e => updateSelectedRolePermission(p => ({ ...p, clients: { ...p.clients, documents: { ...p.clients.documents, [item.key]: e.target.checked } } }))}
                                />
                                <span className="slider"></span>
                              </label>
                            </div>
                          ))}
                        </div>
                        {!selectedRole.permissions.clients.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Сотрудники */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('staff')}>
                      <div className="role-section-title">
                        <i className="fas fa-user-tie"></i>
                        <span>Сотрудники</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.staff.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, staff: { ...p.staff, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.staff ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.staff && (
                      <div className="role-section-body">
                        {[
                          { key: 'add', label: 'Добавить сотрудника' },
                          { key: 'delete', label: 'Удалить сотрудника' },
                          { key: 'edit', label: 'Редактировать сотрудника' },
                          { key: 'roles', label: 'Роли (заходить и менять настройки ролей)' },
                          { key: 'archiveAccess', label: 'Доступ в Архив' },
                          { key: 'restore', label: 'Восстановить сотрудника' },
                        ].map(item => (
                          <div key={item.key} className="permission-row">
                            <span>{item.label}</span>
                            <label className="switch">
                              <input
                                type="checkbox"
                                disabled={!selectedRole.permissions.staff.enabled}
                                checked={(selectedRole.permissions.staff as any)[item.key]}
                                onChange={e => updateSelectedRolePermission(p => ({ ...p, staff: { ...p.staff, [item.key]: e.target.checked } }))}
                              />
                              <span className="slider"></span>
                            </label>
                          </div>
                        ))}
                        {!selectedRole.permissions.staff.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Номенклатура */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('products')}>
                      <div className="role-section-title">
                        <i className="fas fa-tags"></i>
                        <span>Номенклатура</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.products.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, products: { ...p.products, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.products ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.products && (
                      <div className="role-section-body">
                        {[
                          { key: 'add', label: 'Добавить' },
                          { key: 'edit', label: 'Изменить' },
                          { key: 'delete', label: 'Удалить' },
                          { key: 'archive', label: 'Архивировать' },
                          { key: 'importExport', label: 'Импорт / Экспорт' },
                        ].map(item => (
                          <div key={item.key} className="permission-row">
                            <span>{item.label}</span>
                            <label className="switch">
                              <input
                                type="checkbox"
                                disabled={!selectedRole.permissions.products.enabled}
                                checked={(selectedRole.permissions.products as any)[item.key]}
                                onChange={e => updateSelectedRolePermission(p => ({ ...p, products: { ...p.products, [item.key]: e.target.checked } }))}
                              />
                              <span className="slider"></span>
                            </label>
                          </div>
                        ))}
                        {!selectedRole.permissions.products.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Склад */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('warehouse')}>
                      <div className="role-section-title">
                        <i className="fas fa-warehouse"></i>
                        <span>Склад</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.warehouse.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, warehouse: { ...p.warehouse, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.warehouse ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.warehouse && (
                      <div className="role-section-body">
                        {(() => {
                          const subsections = [
                            { key: 'documents', title: 'Документы', items: [
                              { key: 'enabled', label: 'Документы' },
                              { key: 'create', label: 'Создать документ' },
                              { key: 'view', label: 'Просмотр документа' },
                              { key: 'edit', label: 'Редактировать документ' },
                              { key: 'unpost', label: 'Распровести документ' },
                              { key: 'delete', label: 'Удалить документ' },
                            ]},
                            { key: 'products', title: 'Товары', items: [
                              { key: 'enabled', label: 'Товары' },
                              { key: 'selectWarehouse', label: 'Выбор склада' },
                            ]},
                            { key: 'warehouses', title: 'Склады', items: [
                              { key: 'enabled', label: 'Склады' },
                              { key: 'add', label: 'Добавить склад' },
                              { key: 'edit', label: 'Редактировать склад' },
                              { key: 'disable', label: 'Отключить склад' },
                              { key: 'delete', label: 'Удалить склад' },
                            ]},
                            { key: 'suppliers', title: 'Поставщики', items: [
                              { key: 'enabled', label: 'Поставщики' },
                              { key: 'add', label: 'Добавить поставщика' },
                              { key: 'edit', label: 'Редактировать поставщика' },
                              { key: 'delete', label: 'Удалить поставщика' },
                            ]},
                            { key: 'archive', title: 'Архив', items: [
                              { key: 'enabled', label: 'Архив' },
                            ]},
                          ];
                          return subsections.map(ss => (
                            <div key={ss.key} className="permission-subsection">
                              <div className="permission-subsection-title">{ss.title}</div>
                              {ss.items.map(item => (
                                <div key={item.key} className="permission-row">
                                  <span>{item.label}</span>
                                  <label className="switch">
                                    <input
                                      type="checkbox"
                                      disabled={!selectedRole.permissions.warehouse.enabled}
                                      checked={(selectedRole.permissions.warehouse as any)[ss.key][item.key]}
                                      onChange={e => updateSelectedRolePermission(p => ({ ...p, warehouse: { ...p.warehouse, [ss.key]: { ...(p.warehouse as any)[ss.key], [item.key]: e.target.checked } } }))}
                                    />
                                    <span className="slider"></span>
                                  </label>
                                </div>
                              ))}
                            </div>
                          ));
                        })()}
                        {!selectedRole.permissions.warehouse.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Отчёты */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('reports')}>
                      <div className="role-section-title">
                        <i className="fas fa-file-alt"></i>
                        <span>Отчёты</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.reports.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, reports: { ...p.reports, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.reports ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.reports && (
                      <div className="role-section-body">
                        <div className="permission-row">
                          <span>Полный доступ (отчёты по всем сотрудникам)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.reports.enabled} checked={selectedRole.permissions.reports.full} onChange={e => updateSelectedRolePermission(p => ({ ...p, reports: { ...p.reports, full: e.target.checked } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        <div className="permission-row">
                          <span>Отчёты текущего пользователя (только по своим задачам/товарам/услугам)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.reports.enabled} checked={selectedRole.permissions.reports.self} onChange={e => updateSelectedRolePermission(p => ({ ...p, reports: { ...p.reports, self: e.target.checked } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        {!selectedRole.permissions.reports.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Интеграция */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('integration')}>
                      <div className="role-section-title">
                        <i className="fas fa-plug"></i>
                        <span>Интеграция</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.integration.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, integration: { ...p.integration, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.integration ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.integration && (
                      <div className="role-section-body">
                        <div className="permission-row">
                          <span>Настройка (полный доступ к настройке всех систем раздела)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.integration.enabled} checked={selectedRole.permissions.integration.settings} onChange={e => updateSelectedRolePermission(p => ({ ...p, integration: { ...p.integration, settings: e.target.checked } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        {!selectedRole.permissions.integration.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Настройки */}
                  <div className="role-section">
                    <div className="role-section-header" onClick={() => toggleSection('settings')}>
                      <div className="role-section-title">
                        <i className="fas fa-sliders-h"></i>
                        <span>Настройки</span>
                      </div>
                      <div className="role-section-controls">
                        <label className="switch" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedRole.permissions.settings.enabled} onChange={e => updateSelectedRolePermission(p => ({ ...p, settings: { ...p.settings, enabled: e.target.checked } }))} />
                          <span className="slider"></span>
                        </label>
                        <i className={`fas ${expandedSections.settings ? 'fa-chevron-up' : 'fa-chevron-down'}`} style={{ color: 'var(--text-muted)' }}></i>
                      </div>
                    </div>
                    {expandedSections.settings && (
                      <div className="role-section-body">
                        <div className="permission-row">
                          <span>Изменить настройки (реквизиты, логотип, логирование, печать/подпись)</span>
                          <label className="switch">
                            <input type="checkbox" disabled={!selectedRole.permissions.settings.enabled} checked={selectedRole.permissions.settings.edit} onChange={e => updateSelectedRolePermission(p => ({ ...p, settings: { ...p.settings, edit: e.target.checked } }))} />
                            <span className="slider"></span>
                          </label>
                        </div>
                        {!selectedRole.permissions.settings.enabled && (
                          <div className="permission-empty">Доступ ограничен — у пользователя отображается пустая страница</div>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              </>
            ) : (
              <div className="roles-empty">
                <i className="fas fa-user-shield" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}></i>
                <p>Выберите роль из списка слева или создайте новую</p>
              </div>
            )}
          </div>
        </div>
      ) : (
      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{width: 50}}></th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleRatingClick('name')}>
                ФИО {ratingBy === 'name' ? (ratingOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleRatingClick('position')}>
                Роль {ratingBy === 'position' ? (ratingOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th>Пароль</th>
              <th>Телефон</th>
              <th>Email</th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleRatingClick('status')}>
                Статус {ratingBy === 'status' ? (ratingOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleRatingClick('deals')}>
                Сделок {ratingBy === 'deals' ? (ratingOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleRatingClick('revenue')}>
                Прибыль {ratingBy === 'revenue' ? (ratingOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th></th>
              <th style={{width: 40}}></th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.map(employee => (
              <tr key={employee.id} onClick={() => handleEdit(employee)}>
                <td>
                  <div className="employee-photo small">
                    {employee.photo ? <img src={employee.photo} alt={employee.name} /> : <span>{employee.name.split(' ').map(n => n[0]).join('')}</span>}
                  </div>
                </td>
                <td>
                  <div className="employee-name">{employee.name}</div>
                </td>
                <td>
                  <span className="role-badge">
                    <i className={`fas ${ROLE_ICONS[getEmployeePosition(employee)] || 'fa-user-shield'}`}></i>
                    {getEmployeePosition(employee)}
                  </span>
                </td>
                <td>
                  {employee.passwordHash ? (
                    <span className="password-set" title="Пароль установлен"><i className="fas fa-key"></i> Установлен</span>
                  ) : (
                    <span className="password-none" title="Сотрудник не сможет войти в систему"><i className="fas fa-lock-open"></i> Не задан</span>
                  )}
                </td>
                <td>{employee.phone.filter(p => p).join(', ')}</td>
                <td>{employee.email}</td>
                <td><span className={`status-badge ${employee.status.toLowerCase().replace(' ', '-')}`}>{employee.status}</span></td>
                <td>{Math.round(employee.dealsCount / getPeriodMultiplier())}</td>
                <td>{Math.round(employee.revenue / getPeriodMultiplier()).toLocaleString()} ₽</td>
                <td><span className={`active-indicator ${employee.active ? 'active' : 'inactive'}`}></span></td>
                <td onClick={(e) => { e.stopPropagation(); handleDelete(employee); }} className="delete-cell"><i className="fas fa-trash"></i></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingEmployee ? 'Редактирование' : 'Новый сотрудник'}</h2>
            <div className="form-grid">
              <div className="form-group photo-group">
                <label>Фото</label>
                <div className="photo-upload">
                  {formData.photo ? <img src={formData.photo} alt="Фото" /> : <span className="photo-placeholder">+</span>}
                  <input type="file" accept="image/*" onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => setFormData({ ...formData, photo: ev.target?.result as string });
                      reader.readAsDataURL(file);
                    }
                  }} />
                </div>
              </div>
              <div className="form-group">
                <label>ФИО *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Фамилия Имя Отчество" />
              </div>
              <div className="form-group">
                <label>ИНН</label>
                <input type="text" value={formData.inn} onChange={e => setFormData({ ...formData, inn: e.target.value })} placeholder="ИНН сотрудника" maxLength={12} />
              </div>
              <div className="form-group">
                <label>Роль доступа *</label>
                <select value={formData.roleId ?? ''} onChange={e => setFormData({ ...formData, roleId: e.target.value ? Number(e.target.value) : undefined })}>
                  <option value="">Без роли (полный доступ)</option>
                  {roles.map(r => <option key={r.id} value={r.id}>{r.name}{r.isSystem ? ' (системная)' : ''}</option>)}
                </select>
                <small className="rights-info">
                  {formData.roleId ? (() => {
                    const role = roles.find(r => r.id === formData.roleId);
                    if (!role) return '';
                    const on = ['dashboard','tasks','clients','staff','products','warehouse','reports','integration','settings']
                      .filter(k => (role.permissions as any)[k]?.enabled).length;
                    return `Должность: «${role.name}» · Доступно разделов: ${on} из 9`;
                  })() : 'Сотрудник получит полный доступ ко всем разделам'}
                </small>
              </div>
              <div className="form-group">
                <label>Пароль для входа {editingEmployee ? <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(оставьте пустым, чтобы не менять)</span> : ''}</label>
                <input
                  type="text"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  placeholder={editingEmployee ? (editingEmployee.passwordHash ? '••••••' : 'Введите пароль') : 'Минимум 4 символа'}
                  autoComplete="new-password"
                />
                <small className="rights-info">
                  {editingEmployee?.passwordHash && !passwordInput ? `Пароль установлен (${editingEmployee.passwordHash.substring(0, 12)}…)` : 'Сотрудник сможет войти по Email и этому паролю'}
                </small>
              </div>
              <div className="form-group">
                <label>Телефоны</label>
                {formData.phone?.map((phone, i) => (
                  <input key={i} type="text" value={phone} onChange={e => {
                    const phoneList = [...(formData.phone || [])];
                    phoneList[i] = e.target.value;
                    setFormData({ ...formData, phone: phoneList });
                  }} placeholder={`Телефон ${i + 1}`} />
                ))}
                {formData.phone && formData.phone.length < 3 && <button onClick={addPhone} className="add-field-btn">+ Добавить телефон</button>}
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="email@company.com" />
              </div>
              <div className="form-group">
                <label>Адрес {addressLoading && <span className="loading-spinner">поиск...</span>}</label>
                <input 
                  list="employee-address-suggestions" 
                  type="text" 
                  value={formData.address} 
                  onChange={e => {
                    setFormData({ ...formData, address: e.target.value });
                    handleAddressSearch(e.target.value);
                  }} 
                  placeholder="Начните вводить адрес..." 
                />
              </div>
                <datalist id="employee-address-suggestions"></datalist>
              <div className="form-group">
                <label>Статус</label>
                <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as Employee['status'] })}>
                  <option value="Работает">Работает</option>
                  <option value="В отпуске">В отпуске</option>
                  <option value="Уволен">Уволен (в архив)</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Примечание</label>
                <textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} rows={3} />
              </div>
              <div className="form-group">
                <label className="active-toggle">
                  <input type="checkbox" checked={formData.active} onChange={e => setFormData({ ...formData, active: e.target.checked })} />
                  Активен (получать заказы)
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={handleSave} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="modal-overlay">
          <div className="modal delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-modal-content">
              <i className="fas fa-exclamation-triangle"></i>
              <h3>Подтверждение удаления</h3>
              <p>Вы уверены, что хотите удалить сотрудника "{employeeToDelete?.name}"?</p>
              <p className="delete-hint">Сотрудник будет перемещён в архив.</p>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowDeleteModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={confirmDelete} className="btn btn-danger">Удалить</button>
            </div>
          </div>
        </div>
      )}

      {showCreateRoleModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <h2>Новая роль</h2>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Название роли</label>
                <input type="text" value={newRoleName} onChange={e => setNewRoleName(e.target.value)} placeholder="Например: Кладовщик" autoFocus />
                <small className="rights-info">Все права будут скопированы из «Сис. Админ». Измените их в правой панели.</small>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowCreateRoleModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={handleCreateRoleConfirm} className="btn btn-primary">Создать</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteRoleModal && (
        <div className="modal-overlay">
          <div className="modal delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-modal-content">
              <i className="fas fa-exclamation-triangle"></i>
              <h3>Удалить роль?</h3>
              <p>Роль <strong>«{showDeleteRoleModal.name}»</strong> будет удалена.</p>
              {(employeesByRole[showDeleteRoleModal.id] || 0) > 0 && (
                <p className="delete-hint">{employeesByRole[showDeleteRoleModal.id]} сотрудник(ов) с этой ролью получат полный доступ.</p>
              )}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowDeleteRoleModal(null)} className="btn btn-outline">Отмена</button>
              <button onClick={handleDeleteRole} className="btn btn-danger">Удалить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}