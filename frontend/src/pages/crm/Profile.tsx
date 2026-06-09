import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import '../ModulePage.css';

interface Task {
  id: number;
  status: 'new' | 'inProgress' | 'completed' | 'cancelled' | 'overdue';
  employeeName: string;
  clientName: string;
  services: { price: number }[];
  products: { price: number; quantity: number }[];
  createdDate: string;
}

function loadTasks(): Task[] {
  try {
    const s = localStorage.getItem('upcrm-tasks');
    if (s) return JSON.parse(s);
  } catch {}
  return [];
}

function getTaskSum(t: Task): number {
  return (t.services || []).reduce((s, sv) => s + (sv.price || 0), 0)
    + (t.products || []).reduce((s, p) => s + (p.price || 0) * (p.quantity || 1), 0);
}

function formatMoney(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + 'M ₽';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.', ',') + 'K ₽';
  return n.toLocaleString('ru-RU') + ' ₽';
}

export default function Profile() {
  const { user, updateProfile, changePassword } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [editing, setEditing] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    setTasks(loadTasks());
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone || '');
      setAvatar(user.avatar || '');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="module-page">
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
          <i className="fas fa-user-lock" style={{ fontSize: '48px', marginBottom: '16px' }}></i>
          <p>Войдите, чтобы просмотреть профиль</p>
        </div>
      </div>
    );
  }

  const completedTasks = tasks.filter(t => t.status === 'completed' && t.employeeName === user.name);
  const totalRevenue = completedTasks.reduce((s, t) => s + getTaskSum(t), 0);

  const initials = name.split(' ').map(n => n[0]).filter(Boolean).join('').toUpperCase().slice(0, 2) || user.name[0]?.toUpperCase() || 'УК';

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Выберите изображение');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setAvatar(result);
      setEditing(true);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    updateProfile({ name, phone, avatar });
    setEditing(false);
    setSaveMsg('Изменения сохранены');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  const handlePasswordSave = () => {
    const result = changePassword(oldPassword, newPassword);
    if (result.success) {
      setPasswordMsg({ type: 'success', text: 'Пароль успешно изменён' });
      setOldPassword('');
      setNewPassword('');
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordMsg(null);
      }, 2000);
    } else {
      setPasswordMsg({ type: 'error', text: result.error || 'Ошибка' });
    }
  };

  return (
    <div className="module-page">
      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '28px', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="panel" style={{ textAlign: 'center', padding: '32px 24px' }}>
            <div
              onClick={handleAvatarClick}
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                margin: '0 auto 16px',
                overflow: 'hidden',
                cursor: 'pointer',
                background: avatar ? 'none' : 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '3px solid var(--divider)',
                transition: 'border-color 0.2s',
                position: 'relative',
              }}
              title="Нажмите для смены фото"
            >
              {avatar ? (
                <img src={avatar} alt="Аватар" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: '32px', fontWeight: 700, color: 'white' }}>{initials}</span>
              )}
              <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                background: 'rgba(0,0,0,0.5)',
                color: 'white',
                fontSize: '10px',
                padding: '3px',
                textAlign: 'center',
              }}>
                <i className="fas fa-camera"></i>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
            />

            <h2 style={{ margin: '0 0 4px', fontSize: '20px', fontWeight: 700 }}>{user.name}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 20px' }}>{user.email}</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left', background: 'var(--hover-bg)', borderRadius: '12px', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-phone" style={{ color: 'var(--text-muted)', width: '16px', textAlign: 'center', fontSize: '12px' }}></i>
                <span style={{ fontSize: '14px' }}>{user.phone || 'Не указан'}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-envelope" style={{ color: 'var(--text-muted)', width: '16px', textAlign: 'center', fontSize: '12px' }}></i>
                <span style={{ fontSize: '14px' }}>{user.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <i className="fas fa-user-tag" style={{ color: 'var(--text-muted)', width: '16px', textAlign: 'center', fontSize: '12px' }}></i>
                <span style={{ fontSize: '14px' }}>{user.role === 'admin' ? 'Администратор' : 'Пользователь'}</span>
              </div>
            </div>
          </div>

          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ fontWeight: 600, marginBottom: '16px' }}>Статистика</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Задач выполнено</span>
                <span style={{ fontWeight: 700, fontSize: '16px' }}>{completedTasks.length}</span>
              </div>
              <div style={{ height: '1px', background: 'var(--divider)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Выручка (заверш.)</span>
                <span style={{ fontWeight: 700, fontSize: '16px', color: 'var(--success)' }}>{formatMoney(totalRevenue)}</span>
              </div>
              <div style={{ height: '1px', background: 'var(--divider)' }}></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Роль</span>
                <span className="badge badge-success">{user.role === 'admin' ? 'Админ' : 'Пользователь'}</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div style={{ fontWeight: 600, fontSize: '18px' }}>Личные данные</div>
              {!editing && (
                <button onClick={() => setEditing(true)} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '13px' }}>
                  <i className="fas fa-pen" style={{ marginRight: '6px' }}></i> Редактировать
                </button>
              )}
            </div>

            {saveMsg && (
              <div style={{
                padding: '12px 16px',
                background: 'rgba(16,185,129,0.15)',
                color: 'var(--success)',
                borderRadius: '10px',
                marginBottom: '16px',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <i className="fas fa-check-circle"></i> {saveMsg}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="form-group">
                <label>ФИО</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => { setName(e.target.value); setEditing(true); }}
                  placeholder="Иванов Иван Иванович"
                  disabled={!editing}
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: editing ? 'var(--bg)' : 'var(--hover-bg)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    width: '100%',
                    opacity: editing ? 1 : 0.7,
                  }}
                />
              </div>

              <div className="form-group">
                <label>Телефон</label>
                <div style={{ position: 'relative' }}>
                  <i className="fas fa-phone" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '12px' }}></i>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => { setPhone(e.target.value); setEditing(true); }}
                    placeholder="+7 (999) 123-45-67"
                    disabled={!editing}
                    style={{
                      padding: '11px 14px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: editing ? 'var(--bg)' : 'var(--hover-bg)',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      width: '100%',
                      opacity: editing ? 1 : 0.7,
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Электронная почта</label>
                <div style={{ position: 'relative' }}>
                  <i className="fas fa-envelope" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '12px' }}></i>
                  <input
                    type="email"
                    value={user.email}
                    readOnly
                    style={{
                      padding: '11px 14px 11px 38px',
                      borderRadius: '10px',
                      border: '1px solid var(--border)',
                      background: 'var(--hover-bg)',
                      color: 'var(--text-muted)',
                      fontSize: '14px',
                      width: '100%',
                      opacity: 0.7,
                    }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Роль</label>
                <input
                  type="text"
                  value={user.role === 'admin' ? 'Администратор' : 'Пользователь'}
                  readOnly
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--hover-bg)',
                    color: 'var(--text-muted)',
                    fontSize: '14px',
                    width: '100%',
                    opacity: 0.7,
                  }}
                />
              </div>
            </div>

            {editing && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button onClick={handleSave} className="btn btn-primary">
                  <i className="fas fa-check" style={{ marginRight: '6px' }}></i> Сохранить
                </button>
                <button onClick={() => { setEditing(false); setName(user.name); setPhone(user.phone || ''); setAvatar(user.avatar || ''); }} className="btn btn-outline">
                  Отмена
                </button>
              </div>
            )}
          </div>

          <div className="panel" style={{ padding: '28px' }}>
            <div style={{ fontWeight: 600, fontSize: '18px', marginBottom: '20px' }}>Безопасность</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', background: 'var(--hover-bg)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: 'var(--accent-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-primary)',
                  fontSize: '16px',
                }}>
                  <i className="fas fa-lock"></i>
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 500 }}>Пароль</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Последнее изменение: никогда</div>
                </div>
              </div>
              <button onClick={() => setShowPasswordModal(true)} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '13px' }}>
                Изменить пароль
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPasswordModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h3>Смена пароля</h3>
              <button className="modal-close" onClick={() => setShowPasswordModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {passwordMsg && (
                <div style={{
                  padding: '10px 14px',
                  background: passwordMsg.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                  color: passwordMsg.type === 'success' ? 'var(--success)' : 'var(--danger)',
                  borderRadius: '8px',
                  marginBottom: '16px',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}>
                  <i className={`fas fa-${passwordMsg.type === 'success' ? 'check-circle' : 'exclamation-circle'}`}></i>
                  {passwordMsg.text}
                </div>
              )}
              <div className="form-group" style={{ marginBottom: '16px' }}>
                <label>Текущий пароль</label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={e => setOldPassword(e.target.value)}
                  placeholder="Введите текущий пароль"
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    width: '100%',
                  }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: '20px' }}>
                <label>Новый пароль</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Минимум 4 символа"
                  style={{
                    padding: '11px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    width: '100%',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={handlePasswordSave} className="btn btn-primary" style={{ flex: 1 }}>
                  Сохранить
                </button>
                <button onClick={() => setShowPasswordModal(false)} className="btn btn-outline" style={{ flex: 1 }}>
                  Отмена
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}