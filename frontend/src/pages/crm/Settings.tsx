import { useState, useEffect } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { listLogs, downloadLogUrl, formatSize, logAction, type LogType, type LogFileInfo } from '../../utils/logger';
import type { StampPosition } from '../../utils/companyInfo';
import '../ModulePage.css';

interface CompanyInfo {
  name: string;
  companyType: 'ooo' | 'ip';
  inn: string;
  kpp: string;
  ogrn: string;
  ogrnip: string;
  address: string;
  phone: string;
  email: string;
  bankName: string;
  bankBik: string;
  bankAccount: string;
  corrAccount: string;
  director: string;
  accountant: string;
  taxSystem: 'osn' | 'usn' | 'envd' | 'patent' | '';
  logo?: string;
  signatureImage?: string;
  stampImage?: string;
  signaturePositions?: Record<'invoice' | 'upd' | 'act', StampPosition>;
  stampPositions?: Record<'invoice' | 'upd' | 'act', StampPosition>;
}

const DEFAULT_SIGNATURE_POS: Record<'invoice' | 'upd' | 'act', StampPosition> = {
  invoice: { x: 60, y: 240, width: 60, height: 22 },
  upd: { x: 60, y: 250, width: 60, height: 22 },
  act: { x: 60, y: 240, width: 60, height: 22 },
};
const DEFAULT_STAMP_POS: Record<'invoice' | 'upd' | 'act', StampPosition> = {
  invoice: { x: 140, y: 240, width: 35, height: 35 },
  upd: { x: 140, y: 250, width: 35, height: 35 },
  act: { x: 140, y: 240, width: 35, height: 35 },
};

const COMPANY_DEFAULTS: CompanyInfo = {
  name: 'UpCRM Tech',
  companyType: 'ooo',
  inn: '7712345678',
  kpp: '771201001',
  ogrn: '1027700132195',
  ogrnip: '',
  address: 'г. Москва, ул. Ленина 1',
  phone: '+7 (495) 123-45-67',
  email: 'info@upcrm.tech',
  bankName: 'ПАО Сбербанк',
  bankBik: '044525225',
  bankAccount: '40702810038000123456',
  corrAccount: '30101810400000000225',
  director: 'Иванов И.И.',
  accountant: '',
  taxSystem: 'osn',
  logo: '',
  signatureImage: '',
  stampImage: '',
  signaturePositions: DEFAULT_SIGNATURE_POS,
  stampPositions: DEFAULT_STAMP_POS,
};

function loadCompanyInfo(): CompanyInfo {
  try {
    const s = localStorage.getItem('upcrm-company-info');
    if (s) {
      const parsed = JSON.parse(s);
      return {
        ...COMPANY_DEFAULTS,
        ...parsed,
        signaturePositions: { ...DEFAULT_SIGNATURE_POS, ...(parsed.signaturePositions || {}) },
        stampPositions: { ...DEFAULT_STAMP_POS, ...(parsed.stampPositions || {}) },
      };
    }
  } catch {}
  return COMPANY_DEFAULTS;
}

export default function Settings() {
  const { theme, toggleTheme } = useTheme();
  const [company, setCompany] = useState<CompanyInfo>(loadCompanyInfo);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CompanyInfo>(company);
  const [saved, setSaved] = useState(false);
  const [logs, setLogs] = useState<Record<LogType, LogFileInfo[]>>({ action: [], system: [], error: [] });
  const [logsLoading, setLogsLoading] = useState(false);
  const [openLogCategory, setOpenLogCategory] = useState<LogType | null>(null);

  useEffect(() => {
    setCompany(loadCompanyInfo());
  }, []);

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      const [action, system, error] = await Promise.all([
        listLogs('action'),
        listLogs('system'),
        listLogs('error')
      ]);
      setLogs({ action, system, error });
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleEdit = () => {
    setDraft(company);
    setEditing(true);
  };

  const handleCancel = () => {
    setDraft(company);
    setEditing(false);
  };

  const handleSaveCompany = () => {
    localStorage.setItem('upcrm-company-info', JSON.stringify(draft));
    setCompany(draft);
    setEditing(false);
    setSaved(true);
    logAction('Изменены реквизиты организации', { name: draft.name, inn: draft.inn, has_logo: !!draft.logo, has_signature: !!draft.signatureImage, has_stamp: !!draft.stampImage });
    setTimeout(() => setSaved(false), 2500);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      alert('Поддерживаются только PNG, JPG и SVG');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Размер файла не должен превышать 2 МБ');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (editing) {
        setDraft(prev => ({ ...prev, logo: result }));
      } else {
        const updated = { ...company, logo: result };
        setCompany(updated);
        localStorage.setItem('upcrm-company-info', JSON.stringify(updated));
        setSaved(true);
        logAction('Загружен логотип компании', { name: updated.name, format: file.type, size: file.size });
        setTimeout(() => setSaved(false), 2500);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLogoRemove = () => {
    if (editing) {
      setDraft(prev => ({ ...prev, logo: '' }));
    } else {
      const updated = { ...company, logo: '' };
      setCompany(updated);
      localStorage.setItem('upcrm-company-info', JSON.stringify(updated));
      setSaved(true);
      logAction('Удалён логотип компании', { name: updated.name });
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const handleSignatureStampUpload = (kind: 'signature' | 'stamp') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      alert('Поддерживаются только PNG, JPG и SVG');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Размер файла не должен превышать 2 МБ');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const field: 'signatureImage' | 'stampImage' = kind === 'signature' ? 'signatureImage' : 'stampImage';
      if (editing) {
        setDraft(prev => ({ ...prev, [field]: result }));
      } else {
        const updated = { ...company, [field]: result };
        setCompany(updated);
        localStorage.setItem('upcrm-company-info', JSON.stringify(updated));
        setSaved(true);
        logAction(`Загружено изображение ${kind === 'signature' ? 'подписи' : 'печати'}`, { name: updated.name, format: file.type, size: file.size });
        setTimeout(() => setSaved(false), 2500);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSignatureStampRemove = (kind: 'signature' | 'stamp') => () => {
    const field: 'signatureImage' | 'stampImage' = kind === 'signature' ? 'signatureImage' : 'stampImage';
    if (editing) {
      setDraft(prev => ({ ...prev, [field]: '' }));
    } else {
      const updated = { ...company, [field]: '' };
      setCompany(updated);
      localStorage.setItem('upcrm-company-info', JSON.stringify(updated));
      setSaved(true);
      logAction(`Удалено изображение ${kind === 'signature' ? 'подписи' : 'печати'}`, { name: updated.name });
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const handleField = (key: keyof CompanyInfo, value: string) => {
    setDraft(prev => ({ ...prev, [key]: value }));
  };

  const handleExportData = () => {
    const keys = ['upcrm-tasks', 'upcrm-clients', 'upcrm-employees', 'upcrm-products',
      'upcrm-warehouses', 'upcrm-suppliers', 'upcrm-inventory', 'upcrm-purchase-invoices',
      'upcrm-expense-invoices', 'upcrm-transfer-invoices', 'upcrm-inventory-docs',
      'upcrm-spent-serials', 'upcrm-user-profile', 'upcrm-company-info'];
    const data: Record<string, unknown> = {};
    keys.forEach(k => {
      try {
        const v = localStorage.getItem(k);
        if (v) data[k] = JSON.parse(v);
      } catch {}
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `upcrm_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          let count = 0;
          Object.entries(data).forEach(([k, v]) => {
            localStorage.setItem(k, JSON.stringify(v));
            count++;
          });
          alert(`Импортировано ${count} записей. Обновите страницу.`);
        } catch {
          alert('Ошибка при импорте файла');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const fields: { key: keyof CompanyInfo; label: string; icon: string; type?: 'text' | 'select' }[] = [
    { key: 'name', label: 'Название компании', icon: 'fa-building' },
    { key: 'inn', label: 'ИНН', icon: 'fa-file-alt' },
    { key: 'kpp', label: 'КПП', icon: 'fa-file-alt' },
    { key: 'ogrn', label: 'ОГРН', icon: 'fa-file-alt' },
    { key: 'ogrnip', label: 'ОГРНИП', icon: 'fa-file-alt' },
    { key: 'address', label: 'Адрес', icon: 'fa-map-marker-alt' },
    { key: 'phone', label: 'Телефон', icon: 'fa-phone' },
    { key: 'email', label: 'Email', icon: 'fa-envelope' },
    { key: 'director', label: 'Руководитель', icon: 'fa-user-tie' },
    { key: 'accountant', label: 'Главный бухгалтер', icon: 'fa-user-tie' },
    { key: 'bankName', label: 'Банк', icon: 'fa-university' },
    { key: 'bankBik', label: 'БИК', icon: 'fa-university' },
    { key: 'bankAccount', label: 'Расчётный счёт', icon: 'fa-credit-card' },
    { key: 'corrAccount', label: 'Корреспондентский счёт', icon: 'fa-credit-card' },
    { key: 'taxSystem', label: 'Система налогообложения', icon: 'fa-percentage', type: 'select' },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid var(--border)',
    background: 'var(--bg)',
    color: 'var(--text-primary)',
    fontSize: '14px',
    fontWeight: 500,
    width: '60%',
    outline: 'none',
  };

  return (
    <div className="module-page">
      <h1>Настройки</h1>
      <p className="module-subtitle">Управление параметрами системы</p>

      {saved && (
        <div style={{
          position: 'fixed', top: '20px', right: '20px', zIndex: 9999,
          background: 'rgba(16,185,129,0.95)', color: 'white', padding: '12px 20px',
          borderRadius: '10px', fontSize: '14px', fontWeight: 500,
          display: 'flex', alignItems: 'center', gap: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          <i className="fas fa-check-circle"></i> Реквизиты сохранены
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(59,130,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
                <i className="fas fa-palette"></i>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '16px' }}>Внешний вид</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Тема и оформление</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--hover-bg)', borderRadius: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <i className={`fas ${theme === 'light' ? 'fa-sun' : 'fa-moon'}`} style={{ color: theme === 'light' ? '#f59e0b' : '#6366f1', fontSize: '16px' }}></i>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 500 }}>Тема интерфейса</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{theme === 'light' ? 'Светлая тема' : 'Тёмная тема'}</div>
                </div>
              </div>
              <button onClick={toggleTheme} className="btn btn-outline" style={{ padding: '8px 16px', fontSize: '13px' }}>
                {theme === 'light' ? 'Тёмная' : 'Светлая'}
              </button>
            </div>
          </div>

          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                <i className="fas fa-building"></i>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '16px' }}>Компания</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Реквизиты организации</div>
              </div>
              {!editing && (
                <button onClick={handleEdit} className="btn btn-outline" style={{ marginLeft: 'auto', padding: '8px 14px', fontSize: '13px' }}>
                  <i className="fas fa-pen" style={{ marginRight: '6px' }}></i> Редактировать
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '14px', background: 'var(--hover-bg)', borderRadius: '12px', marginBottom: '16px' }}>
              <div style={{
                width: '88px', height: '88px', borderRadius: '12px',
                background: 'var(--card-bg)', border: '2px dashed var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden', flexShrink: 0
              }}>
                {(editing ? draft.logo : company.logo) ? (
                  <img src={editing ? draft.logo : company.logo} alt="Логотип" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                ) : (
                  <i className="fas fa-image" style={{ color: 'var(--text-muted)', fontSize: '24px' }}></i>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>Логотип компании</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  PNG, JPG или SVG до 2 МБ · рекомендуется 200×200 px
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <label className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', cursor: 'pointer', margin: 0 }}>
                    <i className="fas fa-upload" style={{ marginRight: '5px' }}></i>
                    {(editing ? draft.logo : company.logo) ? 'Заменить' : 'Загрузить'}
                    <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={handleLogoUpload} style={{ display: 'none' }} />
                  </label>
                  {(editing ? draft.logo : company.logo) && (
                    <button onClick={handleLogoRemove} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', borderColor: '#ef4444', color: '#ef4444' }}>
                      <i className="fas fa-trash" style={{ marginRight: '5px' }}></i>
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-signature" style={{ color: 'var(--accent-primary)' }}></i>
                Печать и подпись для документов
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Изображения отображаются в печатной форме счёта, УПД и акта. Позиции настраиваются drag-and-drop прямо в превью документа.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {(['signature', 'stamp'] as const).map(kind => {
                  const field = kind === 'signature' ? 'signatureImage' : 'stampImage';
                  const value = (editing ? draft[field] : company[field]) || '';
                  const label = kind === 'signature' ? 'Подпись' : 'Печать';
                  const icon = kind === 'signature' ? 'fa-pen-nib' : 'fa-stamp';
                  return (
                    <div key={kind} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px', background: 'var(--hover-bg)', borderRadius: '8px' }}>
                      <div style={{
                        width: '64px', height: '64px', borderRadius: '8px',
                        background: 'var(--card-bg)', border: '1px dashed var(--border)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden', flexShrink: 0
                      }}>
                        {value ? (
                          <img src={value} alt={label} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                        ) : (
                          <i className={`fas ${icon}`} style={{ color: 'var(--text-muted)', fontSize: '18px' }}></i>
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: 500, marginBottom: '6px' }}>{label}</div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <label className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '11px', cursor: 'pointer', margin: 0 }}>
                            <i className="fas fa-upload" style={{ marginRight: '4px' }}></i>
                            {value ? 'Заменить' : 'Загрузить'}
                            <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={handleSignatureStampUpload(kind)} style={{ display: 'none' }} />
                          </label>
                          {value && (
                            <button onClick={handleSignatureStampRemove(kind)} className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '11px', borderColor: '#ef4444', color: '#ef4444' }}>
                              <i className="fas fa-trash" style={{ marginRight: '4px' }}></i>
                              Удалить
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {((editing ? draft.signatureImage : company.signatureImage) || (editing ? draft.stampImage : company.stampImage)) && (
                <div style={{ marginTop: '10px', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <i className="fas fa-info-circle"></i>
                  Откройте любой документ (счёт, УПД или акт) и нажмите «Расположить» в верхней панели, чтобы настроить позиции.
                </div>
              )}
            </div>

            {(() => {
              const currentType = editing ? draft.companyType : company.companyType;
              const visibleFields = fields.filter(f => {
                if (f.key === 'kpp' && currentType === 'ip') return false;
                if (f.key === 'ogrn' && currentType === 'ip') return false;
                if (f.key === 'ogrnip' && currentType === 'ooo') return false;
                return true;
              });
              const typeLabels: Record<string, string> = { ooo: 'ООО (юр. лицо)', ip: 'ИП (индивидуальный предприниматель)' };
              return (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--divider)', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '0 0 auto' }}>
                      <i className="fas fa-briefcase" style={{ color: 'var(--text-muted)', width: '16px', fontSize: '13px' }}></i>
                      <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Тип компании</span>
                    </div>
                    {editing ? (
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {(['ooo', 'ip'] as const).map(t => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleField('companyType', t)}
                            style={{
                              padding: '6px 16px',
                              borderRadius: '8px',
                              border: '1px solid ' + (draft.companyType === t ? 'var(--accent-primary)' : 'var(--border)'),
                              background: draft.companyType === t ? 'var(--accent-primary)' : 'var(--card-bg)',
                              color: draft.companyType === t ? 'white' : 'var(--text-primary)',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                              minWidth: '60px',
                            }}
                          >
                            {t === 'ooo' ? 'ООО' : 'ИП'}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span style={{ fontSize: '14px', fontWeight: 500 }}>{typeLabels[company.companyType] || '—'}</span>
                    )}
                  </div>

                  {visibleFields.map(item => {
                    const isTax = item.key === 'taxSystem';
                    const taxLabels: Record<string, string> = { osn: 'ОСН (с НДС 20%)', usn: 'УСН (без НДС)', envd: 'ЕНВД (без НДС)', patent: 'Патент (без НДС)', '': '—' };
                    const displayVal = isTax ? taxLabels[company.taxSystem] || '—' : (company[item.key] || '—');
                    return (
                      <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--divider)', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '0 0 auto' }}>
                          <i className={`fas ${item.icon}`} style={{ color: 'var(--text-muted)', width: '16px', fontSize: '13px' }}></i>
                          <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{item.label}</span>
                        </div>
                        {editing ? (
                          isTax ? (
                            <select
                              value={draft.taxSystem}
                              onChange={e => handleField('taxSystem', e.target.value as CompanyInfo['taxSystem'])}
                              style={inputStyle}
                            >
                              <option value="osn">ОСН (с НДС 20%)</option>
                              <option value="usn">УСН (без НДС)</option>
                              <option value="envd">ЕНВД (без НДС)</option>
                              <option value="patent">Патент (без НДС)</option>
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={draft[item.key] as string}
                              onChange={e => handleField(item.key, e.target.value)}
                              style={inputStyle}
                            />
                          )
                        ) : (
                          <span style={{ fontSize: '14px', fontWeight: 500, textAlign: 'right', wordBreak: 'break-word' }}>{displayVal}</span>
                        )}
                      </div>
                    );
                  })}
                </>
              );
            })()}

            {editing && (
              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button onClick={handleSaveCompany} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                  <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
                </button>
                <button onClick={handleCancel} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>
                  <i className="fas fa-times" style={{ marginRight: '6px' }}></i> Отмена
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(245,158,11,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}>
                <i className="fas fa-database"></i>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '16px' }}>Данные</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Экспорт и импорт</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button onClick={handleExportData} className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                <i className="fas fa-download" style={{ marginRight: '8px' }}></i> Экспорт всех данных (JSON)
              </button>
              <button onClick={handleImportData} className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                <i className="fas fa-upload" style={{ marginRight: '8px' }}></i> Импорт данных (JSON)
              </button>
            </div>

            <div style={{ marginTop: '16px', padding: '12px 14px', background: 'rgba(239,68,68,0.1)', borderRadius: '10px', border: '1px solid rgba(239,68,68,0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <i className="fas fa-exclamation-triangle" style={{ color: '#ef4444', fontSize: '13px' }}></i>
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#ef4444' }}>Опасная зона</span>
              </div>
              <button
                onClick={() => { if (confirm('Вы уверены? Все данные будут удалены.')) { localStorage.clear(); alert('Данные очищены'); location.reload(); } }}
                className="btn btn-outline"
                style={{ width: '100%', justifyContent: 'center', padding: '10px', borderColor: '#ef4444', color: '#ef4444' }}
              >
                <i className="fas fa-trash" style={{ marginRight: '6px' }}></i> Очистить все данные
              </button>
            </div>
          </div>

          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(139,92,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6' }}>
                <i className="fas fa-code"></i>
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '16px' }}>О системе</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Версия и информация</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { label: 'Версия', value: '1.0.0' },
                { label: 'Дата сборки', value: 'Июнь 2026' },
                { label: 'Платформа', value: 'Web (React + Vite)' },
                { label: 'Хранилище', value: 'localStorage' },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--divider)' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{item.label}</span>
                  <span style={{ fontSize: '13px', fontWeight: 500 }}>{item.value}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '14px', display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center', fontSize: '13px' }}>
                <i className="fas fa-info-circle" style={{ marginRight: '6px' }}></i> О системе
              </button>
              <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center', fontSize: '13px' }}>
                <i className="fas fa-file-alt" style={{ marginRight: '6px' }}></i> Лицензия
              </button>
            </div>
          </div>

          <div className="panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(239,68,68,0.12)', display: 'flex', align: 'center', justifyContent: 'center', color: '#ef4444' }}>
                <i className="fas fa-file-medical"></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '16px' }}>Логирование</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Файлы логов в backend/логи/</div>
              </div>
              <button
                onClick={loadLogs}
                className="btn btn-outline"
                style={{ padding: '8px 12px', fontSize: '13px' }}
                disabled={logsLoading}
                title="Обновить список файлов"
              >
                <i className={`fas fa-sync-alt ${logsLoading ? 'fa-spin' : ''}`}></i>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {([
                { key: 'action' as LogType, label: 'Действия пользователя', icon: 'fa-user-edit', color: '#3b82f6', folder: 'действия' },
                { key: 'system' as LogType, label: 'Системные события', icon: 'fa-server', color: '#10b981', folder: 'система' },
                { key: 'error'  as LogType, label: 'Ошибки', icon: 'fa-exclamation-triangle', color: '#ef4444', folder: 'ошибки' }
              ]).map(group => {
                const files = logs[group.key];
                const totalSize = files.reduce((s, f) => s + f.size, 0);
                return (
                  <button
                    key={group.key}
                    onClick={() => setOpenLogCategory(group.key)}
                    style={{
                      padding: '14px 12px',
                      background: 'var(--hover-bg)',
                      border: '1px solid var(--divider)',
                      borderRadius: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: '6px',
                      transition: 'all 0.2s',
                      textAlign: 'left',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = group.color; e.currentTarget.style.background = 'var(--card-bg)'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--divider)'; e.currentTarget.style.background = 'var(--hover-bg)'; }}
                    title={`Открыть папку: backend/логи/${group.folder}/`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                      <i className={`fas ${group.icon}`} style={{ color: group.color, fontSize: '14px' }}></i>
                      <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', flex: 1 }}>{group.label}</span>
                      <i className="fas fa-chevron-right" style={{ color: 'var(--text-muted)', fontSize: '11px' }}></i>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {files.length > 0 ? `${files.length} ${files.length === 1 ? 'файл' : files.length < 5 ? 'файла' : 'файлов'} · ${formatSize(totalSize)}` : 'Нет файлов'}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'monospace', opacity: 0.7 }}>
                      логи/{group.folder}/
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {openLogCategory && (() => {
        const groups = {
          action: { label: 'Действия пользователя', icon: 'fa-user-edit', color: '#3b82f6', folder: 'действия' },
          system: { label: 'Системные события', icon: 'fa-server', color: '#10b981', folder: 'система' },
          error:  { label: 'Ошибки', icon: 'fa-exclamation-triangle', color: '#ef4444', folder: 'ошибки' }
        } as const;
        const g = groups[openLogCategory];
        const files = logs[openLogCategory];
        return (
          <div className="modal-overlay" onClick={() => setOpenLogCategory(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
              <div className="modal-header">
                <h3>
                  <i className={`fas ${g.icon}`} style={{ color: g.color, marginRight: '8px' }}></i>
                  {g.label}
                </h3>
                <button className="modal-close" onClick={() => setOpenLogCategory(null)}>&times;</button>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px', fontFamily: 'monospace' }}>
                backend/логи/{g.folder}/
              </div>
              {files.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '50vh', overflowY: 'auto' }}>
                  {files.map(f => (
                    <a
                      key={f.name}
                      href={downloadLogUrl(openLogCategory, f.date)}
                      download
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 14px', borderRadius: '8px',
                        background: 'var(--hover-bg)', textDecoration: 'none',
                        color: 'var(--text-primary)', fontSize: '13px',
                        border: '1px solid var(--divider)',
                        transition: 'all 0.15s'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.borderColor = g.color; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'var(--hover-bg)'; e.currentTarget.style.borderColor = 'var(--divider)'; }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-file-alt" style={{ color: g.color, fontSize: '14px' }}></i>
                        <div>
                          <div style={{ fontWeight: 500 }}>{f.date}.log</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(f.modified).toLocaleString('ru-RU')}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{formatSize(f.size)}</span>
                        <i className="fas fa-download" style={{ color: g.color, fontSize: '13px' }}></i>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', padding: '32px 0' }}>
                  <i className="fas fa-folder-open" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.4, display: 'block' }}></i>
                  Файлы появятся после первого события
                </div>
              )}
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
                <button onClick={() => setOpenLogCategory(null)} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Закрыть</button>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="panel" style={{ padding: '24px', marginTop: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(59,130,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
            <i className="fas fa-sliders-h"></i>
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '16px' }}>Справочники</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Управление справочниками системы</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
          {[
            { label: 'Статусы клиентов', icon: 'fa-user-tag', color: '#3b82f6' },
            { label: 'Источники', icon: 'fa-directions', color: '#10b981' },
            { label: 'Типы задач', icon: 'fa-tasks', color: '#f59e0b' },
            { label: 'Единицы измерения', icon: 'fa-ruler', color: '#8b5cf6' },
          ].map(item => (
            <button key={item.label} className="btn btn-outline" style={{ padding: '14px 12px', justifyContent: 'flex-start', gap: '10px' }}>
              <i className={`fas ${item.icon}`} style={{ color: item.color, fontSize: '15px' }}></i>
              <span style={{ fontSize: '13px' }}>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
