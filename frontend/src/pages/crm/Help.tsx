import { useState, useEffect, useMemo } from 'react';
import '../ModulePage.css';
import './Help.css';

interface HelpTopic {
  id: string;
  title: string;
  icon: string;
  body: string[];
  image?: string;
  imageCaption?: string;
}

interface HelpSection {
  id: string;
  title: string;
  icon: string;
  description: string;
  topics: HelpTopic[];
}

const sections: HelpSection[] = [
  {
    id: 'quickstart',
    title: 'Быстрый старт',
    icon: 'fa-rocket',
    description: 'Первые шаги в UpCRM.tech',
    topics: [
      {
        id: 'qs-welcome',
        title: 'Добро пожаловать в UpCRM.tech',
        icon: 'fa-hand-sparkles',
        body: [
          'UpCRM.tech — это CRM-система для учёта клиентов, задач, склада, документов и аналитики. Все данные хранятся локально в вашем браузере, а для интеграций подключается собственный backend.',
          'Перед началом работы рекомендуется заполнить карточку компании в разделе «Настройки» — это автоматически подставит реквизиты в счета, УПД и акты.',
        ],
      },
      {
        id: 'qs-first-client',
        title: 'Как добавить первого клиента',
        icon: 'fa-user-plus',
        body: [
          '1. Откройте раздел «Клиенты».',
          '2. Нажмите кнопку «Добавить клиента» в верхней панели.',
          '3. Введите ИНН — система автоматически подтянет реквизиты из DaData (база ФНС).',
          '4. Проверьте и сохраните карточку.',
        ],
      },
      {
        id: 'qs-first-product',
        title: 'Как завести номенклатуру',
        icon: 'fa-tags',
        body: [
          '1. Перейдите в раздел «Номенклатура».',
          '2. Создайте товар или услугу, укажите цену и единицу измерения.',
          '3. Товары попадают на склад автоматически, услуги — нет (они привязываются к задачам).',
        ],
      },
    ],
  },
  {
    id: 'dashboard',
    title: 'Дашборд',
    icon: 'fa-chart-pie',
    description: 'Главная панель и аналитика',
    topics: [
      {
        id: 'dash-overview',
        title: 'Что отображается на дашборде',
        icon: 'fa-th-large',
        body: [
          'Дашборд показывает ключевые метрики: активные задачи, выручку за период, новых клиентов, товары с низким остатком.',
          'В правом верхнем углу находится переключатель темы (светлая/тёмная) и быстрые действия.',
        ],
        image: '/images/help/01-dashboard.png',
        imageCaption: 'Главный экран CRM — дашборд с метриками',
      },
    ],
  },
  {
    id: 'tasks',
    title: 'Задачи',
    icon: 'fa-tasks',
    description: 'Управление сделками и задачами',
    topics: [
      {
        id: 'tasks-create',
        title: 'Создание задачи',
        icon: 'fa-plus-circle',
        body: [
          '1. Откройте раздел «Задачи».',
          '2. Нажмите «Новая задача» (в правом верхнем углу).',
          '3. Укажите клиента, описание, приоритет и срок.',
          '4. При необходимости добавьте товары или услуги — они попадут в счёт.',
        ],
      },
      {
        id: 'tasks-kanban',
        title: 'Канбан-доска',
        icon: 'fa-columns',
        body: [
          'Задачи можно перетаскивать между колонками: «Новые» → «В работе» → «Завершены».',
          'Перетаскивание меняет статус задачи и фиксирует время перехода.',
        ],
        image: '/images/help/02-tasks.png',
        imageCaption: 'Канбан-доска задач с цветовой индикацией приоритетов',
      },
      {
        id: 'tasks-archive',
        title: 'Архив задач',
        icon: 'fa-box-open',
        body: [
          'В архив попадают только явно архивированные задачи (не все завершённые).',
          'Это позволяет хранить историю без захламления активного списка.',
        ],
      },
      {
        id: 'tasks-serial',
        title: 'Серийные номера',
        icon: 'fa-barcode',
        body: [
          'Для товаров с серийным учётом при добавлении в задачу выбирается конкретный серийник со склада.',
          'Один товар — один серийный номер на задачу. Это обеспечивает Model B (источник истины — склад).',
        ],
      },
    ],
  },
  {
    id: 'clients',
    title: 'Клиенты',
    icon: 'fa-users',
    description: 'База клиентов и контрагентов',
    topics: [
      {
        id: 'cl-dadata',
        title: 'Автозаполнение по ИНН (DaData)',
        icon: 'fa-search',
        body: [
          'Введите ИНН в карточке клиента — через ~0.5 сек появятся подсказки из базы ФНС.',
          'Выберите нужную организацию: КПП, ОГРН, адрес, ФИО руководителя подставятся автоматически.',
          'Сервис DaData подключён через backend (порт 3001). Токен уже настроен.',
        ],
      },
      {
        id: 'cl-status',
        title: 'Статусы клиентов',
        icon: 'fa-circle',
        body: [
          '«Новый» — только что добавленный клиент без сделок.',
          '«Активный» — есть завершённые сделки, LTV > 0.',
          '«Неактивный» — давно не было сделок (определяется автоматически).',
        ],
      },
      {
        id: 'cl-ltv',
        title: 'LTV и количество сделок',
        icon: 'fa-ruble-sign',
        body: [
          'LTV (Lifetime Value) — сумма всех оплаченных счетов клиента.',
          'Обновляется автоматически при проведении оплаты по счёту.',
          'Количество сделок считается по всем задачам со статусом «Завершена».',
        ],
        image: '/images/help/03-clients.png',
        imageCaption: 'Список клиентов с LTV, количеством сделок и статусами',
      },
    ],
  },
  {
    id: 'documents',
    title: 'Документы',
    icon: 'fa-file-alt',
    description: 'Счета, УПД, акты',
    topics: [
      {
        id: 'doc-invoice',
        title: 'Счёт на оплату',
        icon: 'fa-file-invoice-dollar',
        body: [
          'Создаётся из задачи: на странице задачи нажмите «Создать счёт».',
          'Содержит реквизиты вашей компании (из Настроек) и покупателя.',
          'Печатная форма соответствует стандарту 2026 г. (с НДС 20% или без, в зависимости от системы налогообложения).',
          'Статусы: «Выставлен» → «Оплачен» (или «Отменён»).',
        ],
      },
      {
        id: 'doc-upd',
        title: 'УПД (универсальный передаточный документ)',
        icon: 'fa-file-contract',
        body: [
          'Создаётся на основании счёта: «УПД → На основании» → выбрать счёт.',
          'Формат соответствует приказу ФНС ММВ-20-3/96@ (редакция 5.03 от 01.01.2026).',
          'Содержит объединённую форму счёта-фактуры и акта, статус 1.',
          'Статусы: «Выставлен» → «Подписан» (или «Отменён»).',
        ],
      },
      {
        id: 'doc-act',
        title: 'Акт выполненных работ',
        icon: 'fa-file-signature',
        body: [
          'Создаётся на основании счёта: «АКТ → На основании» → выбрать счёт.',
          'В акт попадают только услуги (товары автоматически отфильтровываются).',
          'Соответствует требованиям 402-ФЗ ст. 9 (обязательные реквизиты).',
          'Статусы: «Подписан» (или «Отменён»).',
        ],
      },
      {
        id: 'doc-numbering',
        title: 'Нумерация документов',
        icon: 'fa-hashtag',
        body: [
          'Счета: СЧ-2026-0001, СЧ-2026-0002, … (сквозная за год).',
          'УПД: УПД-2026-0001, …',
          'Акты: АКТ-2026-0001, …',
          'Нумерация сбрасывается 1 января каждого года.',
        ],
      },
      {
        id: 'doc-print',
        title: 'Печать в PDF',
        icon: 'fa-print',
        body: [
          'В окне просмотра документа нажмите кнопку «Печать».',
          'Откроется стандартный диалог браузера — выберите «Сохранить как PDF» или отправьте на принтер.',
          'Стили печати оптимизированы для A4: убраны кнопки, тени, лишние отступы.',
        ],
      },
    ],
  },
  {
    id: 'archive',
    title: 'Архив документов',
    icon: 'fa-archive',
    description: 'Архивирование и восстановление',
    topics: [
      {
        id: 'arc-howto',
        title: 'Как архивировать документ',
        icon: 'fa-box',
        body: [
          'Нажмите иконку 📦 в строке документа — он сразу уйдёт в архив.',
          'Или выделите несколько чекбоксами и нажмите «Архивировать» в плавающей панели снизу.',
        ],
      },
      {
        id: 'arc-view',
        title: 'Просмотр архива',
        icon: 'fa-search',
        body: [
          'В разделе «Документы» нажмите кнопку «Архив» — откроется полноценная таблица архивных документов.',
          'Используйте те же фильтры (Все / Счета / УПД / АКТы) и период, что и в основной таблице.',
        ],
      },
      {
        id: 'arc-restore',
        title: 'Восстановление из архива',
        icon: 'fa-undo',
        body: [
          'В архиве нажмите ↩ — документ вернётся в основную таблицу со всеми данными.',
          'Можно восстановить несколько документов разом через чекбоксы.',
        ],
      },
      {
        id: 'arc-delete',
        title: 'Удаление навсегда',
        icon: 'fa-trash',
        body: [
          'В архиве кнопка 🗑 удаляет документ безвозвратно.',
          'Перед удалением показывается подтверждение. Отменить удаление нельзя.',
        ],
      },
    ],
  },
  {
    id: 'staff',
    title: 'Сотрудники',
    icon: 'fa-user-tie',
    description: 'Управление персоналом',
    topics: [
      {
        id: 'st-tabs',
        title: 'Три вкладки: Сотрудники, Роли, Архив',
        icon: 'fa-layer-group',
        body: [
          '«Сотрудники» — активный штат.',
          '«Роли» — должности с описанием прав доступа.',
          '«Архив» — уволенные сотрудники (можно восстановить).',
        ],
      },
      {
        id: 'st-rating',
        title: 'Рейтинг сотрудников',
        icon: 'fa-trophy',
        body: [
          'Сортировка по имени, должности, статусу, количеству сделок или выручке.',
          'Стрелки ↑↓ рядом с заголовком — текущее направление сортировки.',
        ],
        image: '/images/help/04-staff.png',
        imageCaption: 'Сотрудники с рейтингом и финансовыми показателями',
      },
    ],
  },
  {
    id: 'products',
    title: 'Номенклатура',
    icon: 'fa-tags',
    description: 'Товары и услуги',
    topics: [
      {
        id: 'pr-types',
        title: 'Товары vs Услуги',
        icon: 'fa-shapes',
        body: [
          'Товар — единица складского учёта, имеет количество и серийный номер.',
          'Услуга — работа, не хранится на складе. В задачах указывается без серийника, в счёте помечается префиксом «[Услуга]».',
        ],
        image: '/images/help/05-products.png',
        imageCaption: 'Номенклатура — товары и услуги с артикулами и ценами',
      },
      {
        id: 'pr-import',
        title: 'Импорт и экспорт',
        icon: 'fa-file-import',
        body: [
          'В строке поиска номенклатуры есть кнопки импорта/экспорта CSV.',
          'Формат CSV: name;sku;price;unit;category (разделитель — точка с запятой, кодировка UTF-8).',
        ],
      },
    ],
  },
  {
    id: 'warehouse',
    title: 'Склад',
    icon: 'fa-warehouse',
    description: 'Учёт остатков и приход/расход',
    topics: [
      {
        id: 'wh-views',
        title: 'Два режима отображения: горизонтальный и вертикальный',
        icon: 'fa-th',
        body: [
          'Переключатель в правом верхнем углу — меняет компоновку таблицы остатков.',
          'Вертикальный — компактнее для большого количества товаров.',
        ],
        image: '/images/help/06-warehouse.png',
        imageCaption: 'Склад с остатками и средними ценами',
      },
      {
        id: 'wh-invoice',
        title: 'Приход по счёту поставщика',
        icon: 'fa-truck-loading',
        body: [
          '1. Создайте счёт поставщика: «Склад → Приход → Счёт поставщика».',
          '2. Укажите товары, количество и закупочные цены.',
          '3. Проведите счёт — товары спишутся на склад.',
          'Средняя цена пересчитывается по формуле: (остаток × старая цена + приход × новая цена) / общий остаток.',
        ],
      },
      {
        id: 'wh-transfer',
        title: 'Перемещение между складами',
        icon: 'fa-exchange-alt',
        body: [
          '«Склад → Перемещение» позволяет перебросить товар с одного склада на другой.',
          'Создаётся документ перемещения, при проведении остатки корректируются.',
        ],
      },
    ],
  },
  {
    id: 'integration',
    title: 'Интеграция',
    icon: 'fa-plug',
    description: 'Внешние сервисы',
    topics: [
      {
        id: 'in-dadata',
        title: 'DaData (ФНС, адреса)',
        icon: 'fa-id-card',
        body: [
          'Автозаполнение реквизитов по ИНН и подсказки адресов.',
          'Токены уже настроены в backend (server.js). Дополнительных действий не требуется.',
        ],
      },
      {
        id: 'in-edo',
        title: 'ЭДО (электронный документооборот)',
        icon: 'fa-paper-plane',
        body: [
          'Раздел в разработке. После подключения появится отправка УПД через оператора ЭДО (Диадок, СБИС, Такском).',
        ],
      },
      {
        id: 'in-phone',
        title: 'IP-телефония',
        icon: 'fa-phone',
        body: [
          'Раздел в разработке. Планируется интеграция с Mango Office, Beeline, MTT.',
        ],
      },
    ],
  },
  {
    id: 'settings',
    title: 'Настройки',
    icon: 'fa-sliders-h',
    description: 'Параметры системы',
    topics: [
      {
        id: 'se-company',
        title: 'Реквизиты компании',
        icon: 'fa-building',
        body: [
          'Заполните карточку компании — она используется во всех документах (счета, УПД, акты).',
          'Для ИП поля КПП и ОГРН скрыты, вместо них появляется ОГРНИП.',
          'Корр. счёт обязателен для расчётов через банк.',
        ],
        image: '/images/help/07-settings.png',
        imageCaption: 'Настройки: реквизиты, логотип, логирование',
      },
      {
        id: 'se-logo',
        title: 'Логотип',
        icon: 'fa-image',
        body: [
          'Загрузите логотип в формате PNG, JPG или SVG (до 2 МБ).',
          'Логотип хранится в base64 внутри localStorage и отображается в PDF-документах.',
        ],
      },
      {
        id: 'se-logs',
        title: 'Логирование',
        icon: 'fa-file-medical-alt',
        body: [
          'Система ведёт три журнала: действия, системные события, ошибки.',
          'Файлы логов группируются по дате в backend/логи/{действия,система,ошибки}/YYYY-MM-DD.log.',
          'Из Настроек можно посмотреть содержимое и скачать любой лог-файл.',
        ],
      },
      {
        id: 'se-backup',
        title: 'Резервное копирование',
        icon: 'fa-download',
        body: [
          'Все данные хранятся в localStorage браузера. Рекомендуется периодически делать резервные копии.',
          'Для разработчиков: скрипт backup.ps1 в корне проекта создаёт ZIP-архив исходников.',
        ],
      },
    ],
  },
  {
    id: 'faq',
    title: 'Часто задаваемые вопросы',
    icon: 'fa-question-circle',
    description: 'FAQ',
    topics: [
      {
        id: 'faq-storage',
        title: 'Где хранятся мои данные?',
        icon: 'fa-database',
        body: [
          'Все клиентские данные (клиенты, задачи, товары, документы) хранятся в localStorage вашего браузера.',
          'Логи действий и ошибки хранятся в файлах на backend (backend/логи/).',
          'При очистке кэша браузера данные будут потеряны — рекомендуется делать резервные копии.',
        ],
      },
      {
        id: 'faq-print',
        title: 'Не работает печать документа',
        icon: 'fa-print',
        body: [
          'Используйте кнопку «Печать» в окне просмотра — она вызывает window.print().',
          'В диалоге браузера выберите «Сохранить как PDF» или отправьте на принтер.',
          'Стили печати (в ModulePage.css @media print) скрывают кнопки и адаптируют страницу под A4.',
        ],
      },
      {
        id: 'faq-backup',
        title: 'Как сделать резервную копию?',
        icon: 'fa-shield-alt',
        body: [
          'Способ 1: откройте DevTools → Application → Local Storage → скопируйте значения ключей upcrm-*.',
          'Способ 2: воспользуйтесь скриптом backup.ps1 в корне проекта (создаёт ZIP с исходниками).',
          'Способ 3: добавьте в избранное текущий URL и не очищайте кэш браузера.',
        ],
      },
      {
        id: 'faq-multi-user',
        title: 'Поддерживает ли система многопользовательский режим?',
        icon: 'fa-users-cog',
        body: [
          'В текущей версии — однопользовательский режим (localStorage привязан к браузеру).',
          'Многопользовательский режим с разграничением прав — в планах развития.',
        ],
      },
      {
        id: 'faq-mobile',
        title: 'Работает ли CRM на мобильных устройствах?',
        icon: 'fa-mobile-alt',
        body: [
          'Да, интерфейс адаптивный. На маленьких экранах боковое меню сворачивается в гамбургер.',
          'Для полноценной работы рекомендуется десктоп или планшет с диагональю от 10".',
        ],
      },
    ],
  },
];

function highlight(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const q = query.toLowerCase();
  const lower = text.toLowerCase();
  const result: React.ReactNode[] = [];
  let i = 0;
  let pos = lower.indexOf(q);
  let key = 0;
  while (pos !== -1) {
    if (pos > i) result.push(text.slice(i, pos));
    result.push(<mark key={key++} style={{ background: 'rgba(245, 158, 11, 0.3)', color: 'inherit', padding: '0 2px', borderRadius: '2px' }}>{text.slice(pos, pos + q.length)}</mark>);
    i = pos + q.length;
    pos = lower.indexOf(q, i);
  }
  if (i < text.length) result.push(text.slice(i));
  return <>{result}</>;
}

export default function Help() {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState(sections[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections.map(s => ({
      ...s,
      topics: s.topics.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.body.some(p => p.toLowerCase().includes(q))
      ),
    })).filter(s => s.topics.length > 0);
  }, [query]);

  const totalTopics = useMemo(() => sections.reduce((sum, s) => sum + s.topics.length, 0), []);
  const matchedTopics = useMemo(() => filtered.reduce((sum, s) => sum + s.topics.length, 0), [filtered]);

  useEffect(() => {
    if (filtered.length > 0 && !filtered.find(s => s.id === activeSection)) {
      setActiveSection(filtered[0].id);
    }
  }, [filtered, activeSection]);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(`help-section-${id}`);
    if (el) {
      const offset = 140;
      const y = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const renderNavButton = (s: HelpSection) => {
    const matchCount = filtered.find(f => f.id === s.id)?.topics.length;
    const isActive = activeSection === s.id;
    const isHidden = query && matchCount === 0;
    return (
      <button
        key={s.id}
        onClick={() => scrollToSection(s.id)}
        disabled={isHidden}
        style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '8px 14px',
          background: isActive ? 'var(--accent-primary)' : 'var(--card-bg)',
          border: '1px solid', borderRadius: '8px', cursor: isHidden ? 'not-allowed' : 'pointer',
          borderColor: isActive ? 'var(--accent-primary)' : 'var(--divider)',
          color: isActive ? 'white' : isHidden ? 'var(--text-muted)' : 'var(--text-primary)',
          opacity: isHidden ? 0.35 : 1,
          fontSize: '12px', fontWeight: isActive ? 600 : 500,
          transition: 'all 0.15s',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { if (!isActive && !isHidden) { e.currentTarget.style.background = 'var(--hover-bg)'; e.currentTarget.style.borderColor = 'var(--accent-primary)'; } }}
        onMouseLeave={e => { if (!isActive && !isHidden) { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.borderColor = 'var(--divider)'; } }}
      >
        <i className={`fas ${s.icon}`} style={{ fontSize: '11px' }}></i>
        <span>{s.title}</span>
        {query && matchCount !== undefined && (
          <span style={{
            fontSize: '10px',
            color: isActive ? 'white' : 'var(--accent-primary)',
            background: isActive ? 'rgba(255,255,255,0.25)' : 'rgba(59,130,246,0.15)',
            padding: '1px 6px', borderRadius: '8px', fontWeight: 700,
          }}>{matchCount}</span>
        )}
      </button>
    );
  };

  const navRow1 = ['quickstart', 'dashboard', 'tasks', 'clients', 'documents', 'archive'];
  const navRow2 = ['staff', 'products', 'warehouse', 'integration', 'settings', 'faq'];
  const sectionMap = new Map(sections.map(s => [s.id, s]));
  const row1Sections = navRow1.map(id => sectionMap.get(id)!).filter(Boolean);
  const row2Sections = navRow2.map(id => sectionMap.get(id)!).filter(Boolean);

  return (
    <div className="module-page">
      <h1><i className="fas fa-life-ring" style={{ color: 'var(--accent-primary)', marginRight: '10px' }}></i>Помощь</h1>
      <p className="module-subtitle">Инструкция по работе с UpCRM.tech. Используйте поиск или перейдите к нужному разделу.</p>

      <div style={{ position: 'sticky', top: 0, zIndex: 10, background: 'var(--bg-app)', paddingTop: '8px', paddingBottom: '12px', marginBottom: '24px', borderBottom: '1px solid var(--divider)' }}>
        <div style={{ position: 'relative', maxWidth: '720px', marginBottom: '14px' }}>
          <i className="fas fa-search" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: '14px' }}></i>
          <input
            type="text"
            placeholder="Поиск по разделам помощи… (например: «УПД», «серийный номер», «архив»)"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="search-input"
            style={{ width: '100%', paddingLeft: '44px', paddingRight: query ? '110px' : '16px', fontSize: '14px', height: '40px' }}
          />
          {query && (
            <div style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{matchedTopics} из {totalTopics}</span>
              <button onClick={() => setQuery('')} title="Очистить" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
                <i className="fas fa-times"></i>
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
          {row1Sections.map(renderNavButton)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {row2Sections.map(renderNavButton)}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 20px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--divider)' }}>
          <i className="fas fa-search" style={{ fontSize: '48px', color: 'var(--text-muted)', opacity: 0.3, marginBottom: '16px', display: 'block' }}></i>
          <h3 style={{ marginBottom: '8px' }}>Ничего не найдено</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Попробуйте изменить запрос или очистить поиск.</p>
          <button onClick={() => setQuery('')} className="btn btn-primary" style={{ marginTop: '16px' }}>
            <i className="fas fa-times" style={{ marginRight: '6px' }}></i> Очистить поиск
          </button>
        </div>
      ) : (
        filtered.map(section => (
          <section key={section.id} id={`help-section-${section.id}`} style={{ marginBottom: '40px', scrollMarginTop: '180px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '2px solid var(--divider)' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'var(--accent-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
                <i className={`fas ${section.icon}`}></i>
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '20px' }}>{highlight(section.title, query)}</h2>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-muted)' }}>{highlight(section.description, query)}</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {section.topics.map(topic => (
                <article key={topic.id} style={{ background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '10px', padding: '18px 20px' }}>
                  <h3 style={{ margin: '0 0 12px 0', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-primary)' }}>
                    <i className={`fas ${topic.icon}`} style={{ color: 'var(--accent-primary)', fontSize: '14px', width: '18px', textAlign: 'center' }}></i>
                    {highlight(topic.title, query)}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                    {topic.body.map((p, i) => (
                      <p key={i} style={{ margin: 0 }}>{highlight(p, query)}</p>
                    ))}
                    {topic.image && (
                      <figure style={{ margin: '8px 0 0 0' }}>
                        <img src={topic.image} alt={topic.imageCaption || topic.title} className="help-image" loading="lazy" />
                        {topic.imageCaption && <figcaption className="help-image-caption">{topic.imageCaption}</figcaption>}
                      </figure>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      )}

      {filtered.length > 0 && !query && (
        <div style={{ marginTop: '40px', padding: '24px', background: 'var(--hover-bg)', borderRadius: '10px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
          <i className="fas fa-question-circle" style={{ marginRight: '6px' }}></i>
          Не нашли ответ? Используйте поиск выше или обратитесь в поддержку: <a href="mailto:support@upcrm.tech" style={{ color: 'var(--accent-primary)', textDecoration: 'none' }}>support@upcrm.tech</a>
        </div>
      )}
    </div>
  );
}
