import { useState, useEffect } from 'react';
import '../ModulePage.css';

interface DaDataConfig {
  token: string;
  secret: string;
  enabled: boolean;
}

interface TelegramConfig {
  botToken: string;
  chatId: string;
  enabled: boolean;
}

interface WebhookConfig {
  url: string;
  events: string[];
  enabled: boolean;
}

interface KKMConfig {
  apiKey: string;
  inn: string;
  taxSystem: string;
  enabled: boolean;
  autoCloseShift: boolean;
}

interface IntegrationSettings {
  dadata: DaDataConfig;
  telegram: TelegramConfig;
  webhook: WebhookConfig;
  kkm: KKMConfig;
  notifyOnTaskComplete: boolean;
  notifyOnNewClient: boolean;
  notifyOnLowStock: boolean;
  lowStockThreshold: number;
}

function loadSettings(): IntegrationSettings {
  const defaults: IntegrationSettings = {
    dadata: { token: '77b49a5d2eb7fdf47f60c99808266c4cd1fb7393', secret: 'dc01cea713964cc0af0c3f023a02b15cabe09648', enabled: true },
    telegram: { botToken: '', chatId: '', enabled: false },
    webhook: { url: '', events: [], enabled: false },
    kkm: { apiKey: '', inn: '', taxSystem: 'osn', enabled: false, autoCloseShift: false },
    notifyOnTaskComplete: true,
    notifyOnNewClient: true,
    notifyOnLowStock: true,
    lowStockThreshold: 5,
  };
  try {
    const s = localStorage.getItem('upcrm-integration-settings');
    if (s) {
      const parsed = JSON.parse(s);
      return { ...defaults, ...parsed, kkm: { ...defaults.kkm, ...(parsed.kkm || {}) } };
    }
  } catch {}
  return defaults;
}

function saveSettings(s: IntegrationSettings) {
  localStorage.setItem('upcrm-integration-settings', JSON.stringify(s));
}

const AVAILABLE_WEBHOOK_EVENTS = [
  { id: 'task.created', label: 'Создание задачи' },
  { id: 'task.completed', label: 'Завершение задачи' },
  { id: 'task.overdue', label: 'Просрочка задачи' },
  { id: 'client.added', label: 'Новый клиент' },
  { id: 'inventory.low', label: 'Низкий остаток' },
];

export default function Integration() {
  const [activeTab, setActiveTab] = useState('services');
  const [settings, setSettings] = useState<IntegrationSettings>(loadSettings);
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  const update = (patch: Partial<IntegrationSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const handleSave = () => {
    saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleTestDaData = () => {
    if (!settings.dadata.token) {
      setTestResult({ type: 'error', msg: 'Введите API-токен DaData' });
      return;
    }
    setTestResult({ type: 'success', msg: 'DaData API токен настроен. Проверка автоматическая при первом запросе.' });
    setTimeout(() => setTestResult(null), 4000);
  };

  const handleTestTelegram = () => {
    if (!settings.telegram.botToken || !settings.telegram.chatId) {
      setTestResult({ type: 'error', msg: 'Заполните токен бота и Chat ID' });
      return;
    }
    setTestResult({ type: 'success', msg: 'Телеграм настроен. Для теста отправьте сообщение боту.' });
    setTimeout(() => setTestResult(null), 4000);
  };

  const tabs = [
    { id: 'services', label: 'Сервисы' },
    { id: 'dadata', label: 'DaData' },
    { id: 'telegram', label: 'Telegram' },
    { id: 'webhooks', label: 'Веб-хуки' },
    { id: 'kkm', label: 'Касса' },
    { id: 'notifications', label: 'Уведомления' },
  ];

  return (
    <div className="module-page">
      <h1>Интеграция</h1>
      <p className="module-subtitle">Подключение внешних сервисов и настройка уведомлений</p>

      {saved && (
        <div style={{
          position: 'fixed', top: '20px', right: '20px', zIndex: 9999,
          background: 'rgba(16,185,129,0.95)', color: 'white', padding: '12px 20px',
          borderRadius: '10px', fontSize: '14px', fontWeight: 500,
          display: 'flex', alignItems: 'center', gap: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        }}>
          <i className="fas fa-check-circle"></i> Настройки сохранены
        </div>
      )}

      <div className="tabs" style={{ marginBottom: '24px' }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id as typeof activeTab)} className={`tab ${activeTab === t.id ? 'active' : ''}`}>
            {t.label}
          </button>
        ))}
      </div>

      {testResult && (
        <div style={{
          padding: '12px 16px',
          background: testResult.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
          color: testResult.type === 'success' ? 'var(--success)' : 'var(--danger)',
          borderRadius: '10px',
          marginBottom: '16px',
          fontSize: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <i className={`fas fa-${testResult.type === 'success' ? 'check-circle' : 'exclamation-circle'}`}></i>
          {testResult.msg}
        </div>
      )}

      {activeTab === 'services' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          <ServiceCard
            icon="fa-globe"
            iconColor="#3b82f6"
            title="DaData"
            description="Подсказки по организациям, адресам и ФИО. Автозаполнение и проверка данных."
            status={settings.dadata.enabled ? 'Подключено' : 'Не подключено'}
            statusOk={settings.dadata.enabled}
            link="#"
            onConfigure={() => setActiveTab('dadata')}
          />
          <ServiceCard
            icon="fa-paper-plane"
            iconColor="#0088cc"
            title="Telegram"
            description="Уведомления о задачах, клиентах и остатках в Telegram."
            status={settings.telegram.enabled ? 'Подключено' : 'Не подключено'}
            statusOk={settings.telegram.enabled}
            link="#"
            onConfigure={() => setActiveTab('telegram')}
          />
          <ServiceCard
            icon="fa-link"
            iconColor="#10b981"
            title="Веб-хуки"
            description="Отправка HTTP-запросов при событиях в CRM."
            status={settings.webhook.enabled ? 'Подключено' : 'Не подключено'}
            statusOk={settings.webhook.enabled}
            link="#"
            onConfigure={() => setActiveTab('webhooks')}
          />
          <ServiceCard
            icon="fa-cash-register"
            iconColor="#8b5cf6"
            title="KKMServer.ru"
            description="Облачная онлайн-касса. Фискализация чеков по 54-ФЗ."
            status={settings.kkm.enabled ? 'Подключено' : 'Не подключено'}
            statusOk={settings.kkm.enabled}
            link="https://kkmserver.ru"
            onConfigure={() => setActiveTab('kkm')}
          />
          <ServiceCard
            icon="fa-bell"
            iconColor="#f59e0b"
            title="Уведомления"
            description="Настройка внутренних уведомлений и оповещений."
            status="Настроено"
            statusOk={true}
            link="#"
            onConfigure={() => setActiveTab('notifications')}
          />
          <ServiceCard
            icon="fa-barcode"
            iconColor="#6b7280"
            title="Сканер штрих-кодов"
            description="Подключение сканера для быстрого учёта товаров."
            status="Скоро"
            statusOk={false}
            link="#"
            onConfigure={() => {}}
          />
          <ServiceCard
            icon="fa-file-invoice"
            iconColor="#6b7280"
            title="1С интеграция"
            description="Выгрузка данных в 1С:Бухгалтерия."
            status="Скоро"
            statusOk={false}
            link="#"
            onConfigure={() => {}}
          />
          <ServiceCard
            icon="fa-exchange-alt"
            iconColor="#0ea5e9"
            title="ЭДО"
            description="Электронный документооборот. API ЭДО-поток для обмена документами с контрагентами."
            status="Скоро"
            statusOk={false}
            link="https://edo.ru/integration/api-edopotok"
            onConfigure={() => window.open('https://edo.ru/integration/api-edopotok', '_blank')}
          />
          <ServiceCard
            icon="fa-phone-volume"
            iconColor="#10b981"
            title="IP Телефония"
            description="Облачная АТС Mango Office. Входящие/исходящие звонки, запись разговоров, интеграция с CRM."
            status="Скоро"
            statusOk={false}
            link="https://www.mango-office.ru/integrations/api/"
            onConfigure={() => window.open('https://www.mango-office.ru/integrations/api/', '_blank')}
          />
          <ServiceCard
            icon="fa-envelope-open-text"
            iconColor="#ef4444"
            title="Почтовый сервер"
            description="Yandex 360 для бизнеса. Корпоративная почта, календарь, контакты через API."
            status="Скоро"
            statusOk={false}
            link="https://yandex.cloud/ru/services/360"
            onConfigure={() => window.open('https://yandex.cloud/ru/services/360', '_blank')}
          />
        </div>
      )}

      {activeTab === 'dadata' && (
        <div className="panel" style={{ padding: '28px', maxWidth: '640px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>DaData API</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Автозаполнение организаций, адресов, ФИО</p>
            </div>
            <label className="active-toggle">
              <input type="checkbox" checked={settings.dadata.enabled} onChange={e => update({ dadata: { ...settings.dadata, enabled: e.target.checked } })} />
              <span style={{ fontSize: '14px', fontWeight: 500, color: settings.dadata.enabled ? 'var(--success)' : 'var(--text-muted)' }}>
                {settings.dadata.enabled ? 'Включено' : 'Отключено'}
              </span>
            </label>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label>API-токен</label>
              <input
                type="text"
                value={settings.dadata.token}
                onChange={e => update({ dadata: { ...settings.dadata, token: e.target.value } })}
                placeholder="Введите API-токен DaData"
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
            <div className="form-group">
              <label>Секретный ключ</label>
              <input
                type="text"
                value={settings.dadata.secret}
                onChange={e => update({ dadata: { ...settings.dadata, secret: e.target.value } })}
                placeholder="Секретный ключ DaData"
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
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button onClick={handleTestDaData} className="btn btn-outline">
              <i className="fas fa-plug" style={{ marginRight: '6px' }}></i> Проверить
            </button>
            <button onClick={handleSave} className="btn btn-primary">
              <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
            </button>
          </div>
        </div>
      )}

      {activeTab === 'telegram' && (
        <div className="panel" style={{ padding: '28px', maxWidth: '640px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>Telegram бот</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Получайте уведомления в Telegram</p>
            </div>
            <label className="active-toggle">
              <input type="checkbox" checked={settings.telegram.enabled} onChange={e => update({ telegram: { ...settings.telegram, enabled: e.target.checked } })} />
              <span style={{ fontSize: '14px', fontWeight: 500, color: settings.telegram.enabled ? 'var(--success)' : 'var(--text-muted)' }}>
                {settings.telegram.enabled ? 'Включено' : 'Отключено'}
              </span>
            </label>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label>Токен бота</label>
              <input
                type="text"
                value={settings.telegram.botToken}
                onChange={e => update({ telegram: { ...settings.telegram, botToken: e.target.value } })}
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  width: '100%',
                  fontFamily: 'monospace',
                }}
              />
            </div>
            <div className="form-group">
              <label>Chat ID</label>
              <input
                type="text"
                value={settings.telegram.chatId}
                onChange={e => update({ telegram: { ...settings.telegram, chatId: e.target.value } })}
                placeholder="Получите Chat ID у @userinfobot"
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
          </div>

          <div style={{ background: 'var(--hover-bg)', borderRadius: '10px', padding: '14px', marginTop: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
            <i className="fas fa-info-circle" style={{ marginRight: '6px' }}></i>
            Как получить Chat ID: напишите боту <code style={{ background: 'var(--divider)', padding: '1px 5px', borderRadius: '4px' }}>@userinfobot</code> в Telegram, затем укажите свой ID.
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button onClick={handleTestTelegram} className="btn btn-outline">
              <i className="fas fa-paper-plane" style={{ marginRight: '6px' }}></i> Проверить
            </button>
            <button onClick={handleSave} className="btn btn-primary">
              <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
            </button>
          </div>
        </div>
      )}

      {activeTab === 'webhooks' && (
        <div className="panel" style={{ padding: '28px', maxWidth: '640px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>Веб-хуки</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>HTTP-уведомления при событиях</p>
            </div>
            <label className="active-toggle">
              <input type="checkbox" checked={settings.webhook.enabled} onChange={e => update({ webhook: { ...settings.webhook, enabled: e.target.checked } })} />
              <span style={{ fontSize: '14px', fontWeight: 500, color: settings.webhook.enabled ? 'var(--success)' : 'var(--text-muted)' }}>
                {settings.webhook.enabled ? 'Включено' : 'Отключено'}
              </span>
            </label>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label>URL веб-хука</label>
            <input
              type="url"
              value={settings.webhook.url}
              onChange={e => update({ webhook: { ...settings.webhook, url: e.target.value } })}
              placeholder="https://your-server.com/webhook"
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

          <div>
            <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px', textTransform: 'uppercase', fontWeight: 500 }}>
              События
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {AVAILABLE_WEBHOOK_EVENTS.map(evt => (
                <label key={evt.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '10px 14px', background: 'var(--hover-bg)', borderRadius: '8px' }}>
                  <input
                    type="checkbox"
                    checked={settings.webhook.events.includes(evt.id)}
                    onChange={e => {
                      const events = e.target.checked
                        ? [...settings.webhook.events, evt.id]
                        : settings.webhook.events.filter(ev => ev !== evt.id);
                      update({ webhook: { ...settings.webhook, events } });
                    }}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span style={{ fontSize: '14px' }}>{evt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button onClick={handleSave} className="btn btn-primary">
              <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
            </button>
          </div>
        </div>
      )}

      {activeTab === 'kkm' && (
        <div className="panel" style={{ padding: '28px', maxWidth: '640px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <div>
              <h3 style={{ margin: '0 0 4px' }}>KKMServer.ru — облачная касса</h3>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>Подключение онлайн-кассы через сервис kkmserver.ru</p>
            </div>
            <label className="active-toggle">
              <input type="checkbox" checked={settings.kkm.enabled} onChange={e => update({ kkm: { ...settings.kkm, enabled: e.target.checked } })} />
              <span style={{ fontSize: '14px', fontWeight: 500, color: settings.kkm.enabled ? 'var(--success)' : 'var(--text-muted)' }}>
                {settings.kkm.enabled ? 'Включено' : 'Отключено'}
              </span>
            </label>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label>API-ключ KKMServer.ru</label>
              <input
                type="text"
                value={settings.kkm.apiKey}
                onChange={e => update({ kkm: { ...settings.kkm, apiKey: e.target.value } })}
                placeholder="API-ключ из личного кабинета kkmserver.ru"
                style={{
                  padding: '11px 14px', borderRadius: '10px', border: '1px solid var(--border)',
                  background: 'var(--bg)', color: 'var(--text-primary)', fontSize: '14px', width: '100%',
                }}
              />
            </div>

            <div className="form-group">
              <label>ИНН организации</label>
              <input
                type="text"
                value={settings.kkm.inn}
                onChange={e => update({ kkm: { ...settings.kkm, inn: e.target.value } })}
                placeholder="10 или 12 цифр"
                maxLength={12}
                style={{
                  padding: '11px 14px', borderRadius: '10px', border: '1px solid var(--border)',
                  background: 'var(--bg)', color: 'var(--text-primary)', fontSize: '14px', width: '100%',
                }}
              />
            </div>

            <div className="form-group">
              <label>Система налогообложения</label>
              <select
                value={settings.kkm.taxSystem}
                onChange={e => update({ kkm: { ...settings.kkm, taxSystem: e.target.value } })}
                style={{
                  padding: '11px 14px', borderRadius: '10px', border: '1px solid var(--border)',
                  background: 'var(--bg)', color: 'var(--text-primary)', fontSize: '14px', width: '100%',
                }}
              >
                <option value="osn">ОСН (общая)</option>
                <option value="usn_income">УСН (доходы)</option>
                <option value="usn_income_outcome">УСН (доходы минус расходы)</option>
                <option value="eshn">ЕСХН</option>
                <option value="psn">ПСН</option>
                <option value="envd">ЕНВД</option>
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', background: 'var(--hover-bg)', borderRadius: '10px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.kkm.autoCloseShift}
                onChange={e => update({ kkm: { ...settings.kkm, autoCloseShift: e.target.checked } })}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 500 }}>Автоматически закрывать смену</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Закрытие смены по расписанию (24 часа)</div>
              </div>
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button onClick={handleSave} className="btn btn-primary">
              <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
            </button>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="panel" style={{ padding: '28px', maxWidth: '640px' }}>
          <div>
            <h3 style={{ margin: '0 0 20px' }}>Уведомления</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {[
                { key: 'notifyOnTaskComplete', label: 'Уведомлять о завершении задачи', icon: 'fa-check-circle', color: '#10b981' },
                { key: 'notifyOnNewClient', label: 'Уведомлять о новом клиенте', icon: 'fa-user-plus', color: '#3b82f6' },
                { key: 'notifyOnLowStock', label: 'Уведомлять о низком остатке', icon: 'fa-exclamation-triangle', color: '#f59e0b' },
              ].map(item => (
                <div key={item.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', background: 'var(--hover-bg)', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      background: item.color + '22',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: item.color, fontSize: '15px',
                    }}>
                      <i className={`fas ${item.icon}`}></i>
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>{item.label}</span>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={settings[item.key as 'notifyOnTaskComplete'] as boolean}
                      onChange={e => update({ [item.key]: e.target.checked })}
                    />
                    <span className="slider"></span>
                  </label>
                </div>
              ))}

              <div style={{ padding: '14px 16px', background: 'var(--hover-bg)', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      background: '#ef444422',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#ef4444', fontSize: '15px',
                    }}>
                      <i className="fas fa-boxes"></i>
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 500 }}>Порог низкого остатка</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Шт.</span>
                  <input
                    type="number"
                    min="1"
                    value={settings.lowStockThreshold}
                    onChange={e => update({ lowStockThreshold: Math.max(1, parseInt(e.target.value) || 1) })}
                    style={{
                      width: '80px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                    }}
                  />
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>— если остаток меньше, показать предупреждение</span>
                </div>
              </div>
            </div>
          </div>

          <button onClick={handleSave} className="btn btn-primary" style={{ marginTop: '24px' }}>
            <i className="fas fa-save" style={{ marginRight: '6px' }}></i> Сохранить
          </button>
        </div>
      )}
    </div>
  );
}

function ServiceCard({ icon, iconColor, title, description, status, statusOk, link, onConfigure }: {
  icon: string;
  iconColor: string;
  title: string;
  description: string;
  status: string;
  statusOk: boolean;
  link: string;
  onConfigure: () => void;
}) {
  return (
    <div style={{
      background: 'var(--card-bg)',
      border: '1px solid var(--sidebar-border)',
      borderRadius: '16px',
      padding: '20px',
      boxShadow: 'var(--shadow)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: iconColor + '18',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: iconColor,
          fontSize: '20px',
        }}>
          <i className={`fas ${icon}`}></i>
        </div>
        <span style={{
          fontSize: '11px',
          fontWeight: 600,
          padding: '4px 10px',
          borderRadius: '20px',
          background: statusOk ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
          color: statusOk ? 'var(--success)' : 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
        }}>
          {status}
        </span>
      </div>

      <div>
        <h3 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 600 }}>{title}</h3>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.4 }}>{description}</p>
      </div>

      <button onClick={onConfigure} className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', marginTop: '4px' }}>
        <i className="fas fa-cog" style={{ marginRight: '6px' }}></i> Настроить
      </button>
    </div>
  );
}