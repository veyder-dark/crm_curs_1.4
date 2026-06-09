# UpCRM.tech Progress

## Project Overview
Full CRM system with landing page, 3 tariffs, authorization/registration, and 11 CRM modules.

## Tech Stack
- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express
- Styling: CSS variables for light/dark theme
- Data: localStorage for persistence
- API: DaData for organization and address search

## Session Summary (2026-06-03)

В этой сессии выполнено:

### 1. Tasks.tsx: Single-Select Serial Modal
- Полный рефакторинг модалки выбора серийных номеров
- Заменён мульти-выбор (чекбоксы) на **single-select search**
- Один серийник на товар вместо списка
- `getAvailableSerials()` исключает занятые в других задачах И в текущей задаче (для этого же productId)
- Search input с autoFocus, мгновенный выбор по клику
- Зелёная панель "текущий серийник" с кнопкой "✕ Убрать"

### 2. Warehouse.tsx: Documents Journal Sort
- 4 типа документов объединены в `sortedAllDocs` с полем `_type`
- Единая сортировка по дате (раньше сортировались раздельно)
- Switch по `_type` в рендере
- Цветные границы слева: приход=#10b981, расход=#ef4444, перемещение=#3b82f6, инвентаризация=#f59e0b

### 3. Warehouse.tsx: Parse Error Fix
- Добавлены недостающие `</tbody></table></div>` + `);` + `})()}` в ветке `sortedAllDocs.length === 0`
- 500 Internal Server Error устранён
- Warehouse.tsx: 3068 строк, компилируется без ошибок

### 4. Warehouse.tsx: № Column
- Колонка "№" с порядковым номером в таблицах товаров и поставщиков
- Ширина 40px, центрирование, `color: var(--text-muted)`

### 5. Modal UX: Click Outside to Close REMOVED
- Удалены `onClick` со **всех 31** modal-overlay элементов
- Теперь модалки закрываются ТОЛЬКО по кнопкам (Закрыть/Отмена/Сохранить/Провести/крестик)
- Сложные случаи (сохранение черновиков, unsaved changes) обработаны — логика продублирована в X/Закрыть кнопках
- TypeScript: OK, Vite HMR подхватил изменения

### 6. test_serial_lifecycle.html: Safe Test Scenario
- Запись в отдельный ключ `upcrm-test-serial-scenario` (НЕ перезаписывает реальные данные)
- Тестовые IDs: productId=999999, warehouses=9991/9992
- Кнопка "🩹 Полное восстановление" пересчитывает состояние склада из проведённых накладных
- 5/5 тестов проходят

## Completed Features

### Landing Page
- 3 tariffs with pricing
- Login/Register pages

### CRM Layout
- FlowCRM-style design with sidebar navigation
- All 11 modules implemented
- **Theme toggle moved to Dashboard** (removed from sidebar footer in CRMLayout.tsx)
  - Sidebar no longer contains "Светлая/Тёмная тема" button
  - `useTheme` import removed from CRMLayout.tsx
  - Dashboard.tsx now has icon-button (☀️/🌙) at right of period filters

### Tasks Module (Управление задачами)

#### Kanban View (Горизонтальный режим)
- 5 columns with color indicators:
  - **Новая** (синий #3b82f6)
  - **В работе** (желтый #f59e0b)
  - **Просроченная** (красный #ef4444) - автоматически если просрочена дата
  - **Завершена** (зеленый #10b981)
  - **Отменена** (серый #6b7280)
- Cards show: title, description, employee, due date
- Priority badge (low/medium/high with color)
- Delete button on hover
- Archive toggle button for showing archived tasks

#### Table View (Вертикальный режим)
- Columns: Статус, Приоритет, Название, Клиент, Сотрудник, Срок, Действия
- Status with colored dot indicator
- Sortable, clickable rows

#### Task Card Modal (Создание/Редактирование)
- **Название** * (text input)
- **Описание** (textarea)
- **Статус** (dropdown: Новая, В работе, Завершена, Отменена)
- **Приоритет** (dropdown: Низкий, Средний, Высокий)
- **Клиент** (searchable dropdown with full client list on focus, shows company name and INN)
- **Адреса** (up to 5, add/remove with + button)
- **Сотрудник** (searchable dropdown with full employee list on focus)
- **Дата выполнения** (date picker)
- **Услуги** (searchable dropdown with price, add multiple items to list)
- **Товары** (searchable dropdown — only from selected warehouse stock, quantity > 0):
  - Price is ALWAYS from nomenclature (`upcrm-products`) — not from warehouse inventory
  - Only items present on selected warehouse (with quantity > 0) can be added
  - Shows available quantity × retail price from nomenclature
- **Серийные номера**: button "+" opens modal for selecting/adding serial numbers from warehouse stock
- **Uncomplete flow**: completed task can be reverted; serial numbers returned to inventory, reserved decremented, spent-serials filtered by `invoiceId=taskId` AND `reason='Задача завершена'`
- Buttons: Отмена, Сохранить
- Modal background matches other modules (--card-bg, 16px border-radius, shadow)

#### Dropdown Behavior
- **Клиент**: Click on field shows all clients, typing filters the list, click selects
- **Сотрудник**: Same behavior as Client dropdown
- **Услуги**: Type to filter, ▼ button shows all services, click adds to list
- **Товары**: Type to filter, ▼ button shows all products, click adds to list
- Click outside dropdowns closes them
- Dropdown styling: --card-bg background, 8px border-radius, shadow, max-height 220px

#### Filters
- Search by title, description, employee, client
- Filter by status
- Filter by employee
- Archive toggle

#### Data
- localStorage key: `upcrm-tasks`

### Warehouse Module (Склад)

#### Documents Tab (Журнал документов)
- **Приходная накладная**:
  - Table columns: №, Дата, Тип, Статус, Склад, Контрагент, Позиций, Сумма, Действия
  - Actions: Просмотр, Редактировать, Провести/Распровести, Удалить
  - При проведении - товары добавляются на склад
  - При распроведении - товары списываются со склада
  - localStorage: `upcrm-purchase-invoices`

- **Расходная накладная**:
  - Table columns: №, Дата, Тип (бейдж "Расход" - красный), Статус, Склад, Контрагент, Позиций, Сумма
  - Actions: Просмотр, Редактировать, Провести/Распровести, Удалить
  - Причина списания: Продажа, Утеря, Порча, Кража, Прочее
  - При проведении - товары списываются со склада
  - При распроведении - товары возвращаются на склад
  - localStorage: `upcrm-expense-invoices`
  - **Серийные номера**: кнопка "+" открывает модальное окно для ввода нескольких номеров (один на строку)

- **Перемещение товаров**:
  - Table columns: №, Дата, Тип (бейдж "Перемещение"), Статус, Склад отправитель, Склад получатель, Позиций, Сумма
  - Actions: Просмотр, Редактировать, Провести/Распровести, Удалить
  - Склад отправитель - может быть любой склад (включая виртуальный)
  - Склад получатель - может быть виртуальный (товары уходят в архив)
  - При проведении - товары списываются со склада отправителя и добавляются на склад получателя
  - localStorage: `upcrm-transfer-invoices`
  - **Серийные номера**: кнопка "+" открывает модальное окно для ввода нескольких номеров (один на строку)

- **Инвентаризация**:
  - Создание документа: выбор склада загружает все товары с остатками
  - Поля: Номер (ручной ввод), Дата, Склад, Ответственный
  - Таблица позиций: №, Наименование, Учётное кол-во, Факт. кол-во (вводится вручную), Расхождение, Ед., Серийные номера
  - Расхождение подсвечивается: зелёный (+) / красный (-)
  - При проведении - фактические остатки записываются на склад
  - При распроведении - статус возвращается на "Черновик"
  - localStorage: `upcrm-inventory-docs`
  - Доступна через меню "Создать документ" и в отдельной вкладке "Инвентаризация"

#### Товары Tab (Остатки)
- **UI redesign** (May 2026): 
  - Rounded tab bar with counters for product/document counts
  - KPI cards on documents tab (total qty, total cost, items count)
  - Colored left-border strips on rows: green (Приход), red (Расход), blue (Перемещение), orange (Инвентаризация)
  - Products rendered as card grid with color-coded qty dots
  - Zebra striping CSS in ModulePage.css
- Table: Товар, Склад, Остаток, Резерв, Цена, Сумма
- Фильтр по складам (выпадающий список)
- Итого с зелёным фоном и белой линией 3px
- localStorage: `upcrm-inventory`
- Auto-updates when invoice is conducted/uncancelled
- Склад по умолчанию (Основной склад) если не выбран

#### Product Card Modal (ENHANCED — Serial Management)
- Клик по карточке товара или строке таблицы → модалка с деталями
- 6 блоков: Склад, Единица, Остаток (с цветом по уровню), Резерв, Цена, Сумма
- **3 бейджа серийных номеров**:
  - 🟢 **Свободно: N** (зелёный) — серийники, не зарезервированные ни в одной активной задаче
  - 🟡 **В резерве: N** (жёлтый) — серийники, зарезервированные в активных задачах
  - 🔴 **Orphan: N** (красный) — серийники, которые есть в задачах, но отсутствуют в inventory (для восстановления)
- **Список серийников** — прокручиваемый (max-height 240px), каждый с кнопками:
  - 📋 Копировать (clipboard)
  - 🗑 Удалить (заблокирована если серийник в активной задаче)
- **Секция Orphan** (красная, с кнопкой "↩ вернуть" для каждого) — для восстановления серийников в inventory
- **Добавить новый серийник** — input + Enter или кнопка "+", dedup валидация
- **Все серийники** показаны вместе (свободные + в резерве), чтобы видеть полный состав
- Hover-эффект: карточки приподнимаются (`translateY(-2px)` + усиленный shadow)
- Закрытие: по клику на overlay, по крестику, по Escape
- State: `viewingProduct: InventoryItem | null` (Warehouse.tsx:115)
- Helper: `loadTaskSerialsForProduct(productId, warehouseId)` — собирает все серийники из активных задач
- Загрузка orphan: находит серийники, которые есть в `tasks[].products[].serialNumbers` для этого товара+склада, но НЕТ в inventory.serialNumbers

### Tasks.tsx: Serial Modal (Enhanced)
- Модальное окно выбора серийников при добавлении товара в задачу
- **Counter badge**: "Выбрано: X" (зелёный) + "Было в задаче: Y" (синий) для контекста
- **Склад в заголовке**: "Склад: {name}" для ясности
- **Pre-population**: при открытии модалки загружаются ВСЕ серийники inventory (с выбранного склада) + текущие серийники задачи
- **Конфликты**:
  - Серийники в других активных задачах показаны зачёркнутыми с бейджем "🔒 в задаче #N" (tooltip с названием)
  - Чекбоксы заблокированы
  - При попытке добавить через input — alert "Серийник X уже в задаче #N"
- **Бейдж "текущая"** (зелёный) — для серийников, которые уже привязаны к редактируемой задаче
- **Hint внизу**: "Занятые в других задачах серийники показаны зачёркнутыми и заблокированы"
- Валидация в `confirmAddProduct` через `findTaskUsingSerial` — проверяет ВСЕ новые серийники

### Tasks.tsx: Serial Modal — Single-Select Search (UPDATED June 2026)
- **Новая модель**: один серийный номер на товар (вместо мульти-выбора чекбоксами)
- **Search input** вместо "введите новый серийник":
  - `autoFocus` на открытии
  - Фильтрация списка по подстроке
  - Пустой запрос = показываются все доступные
- **Список доступных серийников** (`getAvailableSerials()`):
  - Исключает серийники, занятые в других активных задачах (`findTaskUsingSerial`)
  - Исключает серийники, уже привязанные к этому товару в текущей задаче
  - Исключает серийники, привязанные к ДРУГИМ товарам того же productId в текущей задаче
- **Текущий серийник** отображается вверху списка (зелёная панель) с кнопкой "✕ Убрать"
- **Single-click select**: клик по серийнику = немедленный выбор + закрытие модалки
- **Helpers**:
  - `getSerialsUsedInCurrentTask(currentProductId)` — собирает серийники из всех товаров текущей задачи с тем же productId
  - `selectSerial(productId, serial)` — `updateProductSerialNumbers(productId, [serial])`
  - `removeSerialFromProduct(productId)` — `updateProductSerialNumbers(productId, [])`
- **Display в task form**: `product.serialNumbers[0]` (только первый) — гарантирует single-serial invariant
- **Файл**: `frontend/src/pages/crm/Tasks.tsx`

#### Склады Tab
- CRUD for warehouses
- Fields: Название, Тип (real/virtual), Адрес, Описание, Активен
- DaData address autocomplete
- localStorage: `upcrm-warehouses`

#### Поставщики Tab
- CRUD for suppliers
- Fields: Название, ИНН, Телефон, Email, Активен
- Поиск по ИНН через DaData
- localStorage: `upcrm-suppliers`

#### Приходная накладная form
- Fields in one row: Номер, Дата, Склад, Поставщик, Ответственный
- Автономер (ПР-{id}) отображается при редактировании если номер не введён
- Product picker modal for adding items
- Items table: №, Наименование, Кол-во, Ед.изм., Цена, Сумма, Серийный номер
- **Default price**: when adding item to invoice, price defaults to warehouse inventory price (if item exists on selected warehouse). If not on warehouse → 0.
- **Price averaging on conduct**: when invoice is conducted, warehouse purchase price is recalculated: `new_price = round((old_qty × old_price + invoice_qty × invoice_price) / total_qty)`. Previous price saved in `lastPurchasePrice`.
- **Price restoration on unconduct**: `lastPurchasePrice` is restored when invoice is uncancelled.
- Серийные номера: кнопка "+" открывает модальное окно с возможностью добавления нескольких номеров
- Ограничение количества серийных номеров по количеству товара
- Two buttons: "Сохранить" (saves as draft) and "Провести" (conducts and adds to inventory)
- Toggle button: "Провести" ↔ "Распровести"
- Итого с зелёным фоном
- Склад обязателен для сохранения и проведения

#### Расходная накладная form
- Fields: Номер, Дата, Причина списания, Склад, Ответственный
- Автономер (РО-{id})
- Product picker - выбор товара только с выбранного склада
- Items table: №, Наименование, Кол-во, Ед.изм., Цена, Сумма, Серийные номера, Действие
- При добавлении товара - цена берётся из остатков
- Кнопка "Добавить" активна только после выбора склада
- Итого с зелёным фоном
- При проведении - проверка остатков, списание товаров
- **Серийные номера**: кнопка "+" открывает модальное окно для ввода нескольких номеров (один на строку)

#### Перемещение form
- Fields: Номер, Дата, Склад отправитель, Склад получатель
- Автономер (ПЕ-{id})
- Склад отправитель - может быть любой склад (включая виртуальный)
- Склад получатель - может быть виртуальный
- Items table: №, Наименование, Кол-во, Ед.изм., Цена, Сумма, Серийные номера, Действие
- При добавлении товара - цена берётся из остатков склада отправителя
- При проведении - списание со склада отправителя, добавление на склад получателя (с сохранением цены)
- Итого с зелёным фоном
- **Серийные номера**: кнопка "+" открывает модальное окно для ввода нескольких номеров (один на строку)

#### Просмотр накладных
- Модальное окно с деталями документа
- Статус документа (Черновик/Проведён)
- Итого с зелёным фоном

### Products Module (Номенклатура)
- Tabs: Товары, Услуги, Группы, Архив
- Table with sorting
- Color picker for groups
- Колонка "№" с порядковыми номерами

### Other Modules
- Clients: CRUD, search by INN, DaData integration, status filter
- Staff: CRUD, address autocomplete via DaData
- Dashboard, Settings, Profile, Integration, Reports - implemented

### UI Improvements
- Тонкие тёмные линии (#cbd5e1) для разделения строк и столбцов в таблицах
- Product picker: поиск по ширине окна, крестик справа, прокрутка справа
- Сумма в документах шире на 15%
- Строка поиска в product picker выше, высота по размеру шрифта
- Итого с зелёным фоном (#22c55e) и белой линией 3px
- Цвета бейджей: Расход - красный (badge-danger), Инвентаризация - оранжевый (badge-warning)
- Склады/Инвентаризация: цветные полосы слева для строк по типу документа
- Товары: рендер как сетка карточек с цветными точками количества

## Known Issues Fixed
- Products.tsx: TypeScript narrowing issues resolved using boolean flags
- Warehouse.tsx: Rewrote with proper formatting, fixed TypeScript errors
- Исправлен поиск по ИНН и адресу (использовался GET вместо POST)
- Склады и поставщики теперь сохраняются в localStorage
- Товары без склада получают склад по умолчанию (id=1)
- Удаление накладной теперь удаляет товары со склада
- Расходная накладная теперь отображается в журнале документов
- Исправлено списание товаров при проведении расходной накладной
- Добавлены цена и сумма в расходной накладной
- Перемещение: товары теперь добавляются на виртуальный склад (с сохранением цены)
- Исправлена проблема с отображением серийных номеров в приходной накладной
- Инвентаризация перенесена в модуль "Склад" (документы, вкладка)
- Исправлено сохранение и автономер в инвентаризации
- В накладной перемещения исправлено отображение суммы (добавлено поле total)
- Виртуальные склады теперь отображаются в склад отправитель и получатель
- Расходная накладная: итог выделен зелёным с белой рамкой 3px
- Перемещение: склад отправитель теперь может быть виртуальным
- Добавлена защита от повторного проведения накладных (дублирование остатков)
- Перемещение: исправлено распроведение (товары возвращаются на склад отправителя и удаляются со склада получателя)
- Расходная: при распроведении возвращаются товары и серийные номера на склад
- Инвентаризация: добавлена функция учёта серийных номеров
  - При недостаче (факт < учёт): чекбоксы для выбора номеров из inventory → списание в журнал
  - При излишке (факт > учёт): поле для ввода новых номеров → добавление в inventory
  - При совпадении: информационное поле
- Tasks.tsx: Added missing handler functions (handleCreate, handleEdit, handleDelete, handleSave)
- Tasks.tsx: Added safe guards for undefined values in filter functions
- Tasks.tsx: Added CSS for kanban columns and table display
- Tasks.tsx: Fixed modal background color (--card-bg instead of --bg-card)
- Tasks.tsx: Improved dropdown lists - show all items on focus, filter on typing
- Tasks.tsx: Added click outside handler to close dropdowns
- Tasks.tsx: Fixed Services/Products dropdowns to use proper positioning (z-index, absolute positioning)
- Tasks.tsx: Added warehouse selection before products in task form
- Tasks.tsx: Added virtual warehouses to warehouse selection dropdown
- Tasks.tsx: Added serial numbers support for products in tasks
- Tasks.tsx: Fixed inventory loading to support both stock and quantity fields
- Tasks.tsx: Added stopPropagation to dropdowns to prevent closing on click inside
- Tasks.tsx: Added products reservation and archive on task completion
- Tasks.tsx: Added delete confirmation with "return to stock" option for active tasks
- Tasks.tsx: Product selection in task form — only items with quantity > 0 on selected warehouse
- Tasks.tsx: Product price always from nomenclature (upcrm-products), not from warehouse inventory
- Tasks.tsx handleSave: fixed stale `loadInventory()` → use `[...inventory]`; added uncomplete block (restore qty+reserved+serials; remove from spentSerials); condition `spentSerials.push` on `serialNumbers.length > 0`
- Dashboard: added stats widget with period filter (day/week/month/year/custom)
- Dashboard: removed quick actions panel; added bar chart + summary table in analytics panel
- Dashboard: theme toggle icon-button added to right of period filters (`marginLeft: 'auto'`)
- Warehouse.tsx: purchase invoice default price from warehouse inventory (or 0 if not on warehouse)
- Warehouse.tsx: purchase price averaging on invoice conduct with lastPurchasePrice restore on unconduct
- Warehouse.tsx: fixed TypeScript build errors (orphaned `</tbody>`/`<tfoot>`/`</table>` from old Products tab; ternary syntax for stock value)
- Cleanup tool (check_serials.html): orphaned serial numbers, spent-serials, and inventory items without nomenclature link
- test_price_avg.html: fixed TypeScript annotations (`(p: any) =>`, `??`) breaking JS parser — `runTests` was undefined
- Integration.tsx KKMConfig: fixed typo `Inn` → `inn`
- Integration.tsx `loadSettings()`: defensive spread with defaults to prevent `settings.kkm is undefined` crash for old localStorage data
- Integration.tsx: added KKM tab content (apiKey, inn, taxSystem dropdown, autoCloseShift, enabled toggle) and KKMServer.ru ServiceCard in Services tab
- Settings.tsx: полностью переписан — добавлено редактирование реквизитов организации (11 полей: name, inn, kpp, ogrn, address, phone, email, director, bankName, bankBik, bankAccount), localStorage `upcrm-company-info`, кнопки Сохранить/Отмена, тост "Реквизиты сохранены", экспорт/импорт включает company info

## Serial Numbers Tracking System

### Overview
Система отслеживания серийных номеров позволяет учитывать уникальные идентификаторы товаров при движении по складам.

### Data Model
```typescript
interface SpentSerialRecord {
  id: number;
  productId: number;
  productName: string;
  serialNumbers: string[];
  date: string;
  reason: string;
  quantity: number;
  warehouseName: string;
  invoiceId: number; // связь с накладной для предотвращения дублирования
}
```

### localStorage
- `upcrm-spent-serials` - журнал списанных серийных номеров

### Workflow
1. **Приходная накладная**: серийные номера вводятся при добавлении товара
2. **При проведении**: серийные номера копируются в inventory (склад получатель)
3. **Расходная накладная**: при проведении серийные номера удаляются из inventory
4. **Журнал списанных**: открывается на вкладке "Архив" модуля "Склад"
5. **Распроведение**: серийные номера возвращаются в inventory и удаляются из журнала списанных
6. **Удаление проведённой накладной**: товары и серийные номера возвращаются, запись удаляется из журнала

### Features
- При повторном проведении одной накладной серийные номера НЕ дублируются в архиве
- Отслеживание invoiceId позволяет правильно обрабатывать распроведение
- Кнопка "Очистить историю" удаляет все записи из журнала

## Running the Project
- Frontend: `npm run dev` (localhost:5173)
- Backend: `node server.js` (localhost:3001)

## Test Page
- `http://localhost:5173/test_price_avg.html` — тест усреднения закупочных цен (6/6 passed)
  - 6 unit-тестов симулируют алгоритм: первый приход, усреднение, округление, нулевое количество
  - В конце показывает текущие данные `upcrm-inventory` и `upcrm-purchase-invoices` из localStorage
  - Внимание: HTML страница, не React — TypeScript аннотации ломают парсинг, использовать чистый JS
- `http://localhost:5173/test_transfer.html` — тест логики перемещения Сочи→Краснодар (4/4 passed)
  - Проверяет оба пути: форма «Провести» и журнал «Провести»
  - Кнопка «Загрузить из localStorage» показывает реальные ID складов, inventory и накладные
  - Кнопка «⏪ Восстановить серийники» (для Model B) — добавляет серийники из активных задач обратно в inventory
  - Использовать для диагностики багов перемещения
- `http://localhost:5173/test_serial_lifecycle.html` — тест полного жизненного цикла серийников (5/5 passed)
  - 5 шагов: приход 5 шт → перемещение 2 шт → резерв задачи 1 → резерв задачи 2 → списание 1 шт
  - Симулирует логику Warehouse.tsx (applyPurchaseInvoiceConduct, applyTransferInvoiceConduct, applyTaskReserve, applyExpenseInvoiceConduct)
  - Проверяет корректность: 5 приход = 3 (Сочи) + 2 (Краснодар), 2 в резерве, 1 списан
  - Кнопка "📝 Установить сценарий" — записывает тестовые данные в localStorage для проверки UI
  - Кнопка "Загрузить из localStorage" — показывает реальное состояние
- `test_serial_lifecycle.html` (UPDATED June 2026):
  - **Безопасный сценарий**: запись в отдельный ключ `upcrm-test-serial-scenario` (НЕ перезаписывает `upcrm-inventory`/`upcrm-warehouses`/`upcrm-tasks`)
  - **Тестовые IDs**: productId=999999, warehouses=9991 ("[TEST] Сочи") / 9992 ("[TEST] Краснодар")
  - **Кнопка "🩹 Восстановить остатки из номенклатуры (qty=0)"** — обнуляет qty у тестового товара (но сохраняет серийники)
  - **Кнопка "🩹 Полное восстановление: остатки + цены из всех проведённых накладных"** — пересчитывает состояние склада:
    1. Удаляет тестовый сценарий из inventory
    2. Сортирует проведённые приходные накладные по дате
    3. Применяет приходы (с усреднением цены)
    4. Применяет перемещения (source −qty, dest +qty с серийниками)
    5. Применяет расходы (source −qty + spent-serials)
    6. Применяет резервы задач (`reserved += qty`)
    7. Удаляет пустые записи (qty=0, reserved=0, без серийников)

## Backups
- F:\Project\MiniMax\UpCRM_backup_20260502_230519.zip
- F:\Project\MiniMax\CRM_backup_20260516_011002.zip
- F:\Project\MiniMax\UpCRM_backup_20260518_232744.zip
- F:\Project\MiniMax\UpCRM_backup_20260519_221017.zip
- F:\Project\MiniMax\UpCRM_backup_20260520_224310.zip
- F:\Project\MiniMax\UpCRM_backup_20260521_*.zip
- F:\Project\MiniMax\UpCRM_backup_20260525_*.zip
- F:\Project\MiniMax\UpCRM_backup_20260527_221902.zip
- F:\Project\MiniMax\UpCRM_backup_20260530_205500.zip (src only)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260531_223903.zip
- F:\Project\MiniMax\CRM\UpCRM_backup_20260531_230500.zip
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_191854.zip (after server restart)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_192216.zip (after test_price_avg.html fix)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_192955.zip (after KKM tab added)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_193140.zip (after KKM defensive defaults)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_193447.zip (after Settings rewrite)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_194352.zip (after theme toggle moved to Dashboard)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_215005.zip (after tasks archive + drag-drop + warehouse view toggle + zebra removed)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_222500.zip (after product card modal with serial numbers)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_230500.zip (after serial number dedup fix in Tasks - Model A)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_233000.zip (after revert to Model B: serials in BOTH)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_235000.zip (after modal serial management with orphan restore)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_235800.zip (after parse error fix in Warehouse.tsx)
- F:\Project\MiniMax\CRM\UpCRM_backup_20260601_234331.zip (after Tasks.tsx modal improvements: counter + warehouse name + dedup alert)
- F:\Project\MiniMax\CRM\backups\UpCRM_backup_20260603_223055.zip (after modal-overlay onClick removed from all 31 modals + docs sort refactor + parse error fix + № column + single-serial modal + test_serial_lifecycle improvements)
- F:\Project\MiniMax\CRM\backups\UpCRM_backup_20260603_233926.zip (after logging system: 3 log types in backend/логи/, logger.js, logger.ts, Settings widget, logAction calls in Warehouse/Tasks/Settings)

- backups/UpCRM_backup_20260607_002236.zip (1029KB) - после печати и скриншотов
- backups/UpCRM_backup_20260609_213339.zip (899KB) - после исправления loadCompanyInfo
- backups/UpCRM_backup_20260609_231320.zip (899KB) - после исправления loadCompanyInfo v2
- backups/UpCRM_backup_20260610_004357.zip (906KB) - после Этапа 1 (роли)
- backups/UpCRM_backup_20260610_010711.zip (907KB) - после роли + пароль
## Serial Number Model

### Model B (FINAL — user choice)
- Серийные номера хранятся **в BOTH**:
  - `inventory[].serialNumbers` — source of truth для ВСЕХ физических единиц
  - `task.products[].serialNumbers` — "используется" в задаче (ссылка)
- При резервировании (добавление товара в задачу):
  - Серийник **остаётся** в inventory
  - `inventory.reserved += quantity` (увеличивается резерв)
  - `task.products[].serialNumbers.push(serial)` (задача ссылается)
- При завершении задачи (`handleStatusChange` → 'completed'):
  - Серийник **остаётся** в inventory (если не списан)
  - `inventory.reserved -= quantity` (резерв уменьшается)
  - Серийник добавляется в `upcrm-spent-serials` с `reason: 'Задача завершена'` и `invoiceId: taskId`
- При отмене завершения (`handleStatusChange` → не 'completed'):
  - Серийник **остаётся** в inventory
  - `inventory.reserved += quantity` (резерв восстанавливается)
  - Запись удаляется из `upcrm-spent-serials`
- При удалении задачи с "вернуть на склад":
  - Серийник **остаётся** в inventory
  - Резерв уменьшается на qty товара
- **Защита от двойного резервирования**:
  - `findTaskUsingSerial(serial, currentTaskId, productId, warehouseId)` — ищет конфликт
  - В модалке Tasks: заблокированные чекбоксы + бейдж "в задаче #N"
  - В input нового серийника: alert при попытке добавить занятый
  - В `confirmAddProduct`: цикл проверки ВСЕХ новых серийников
- **Orphan serials** (есть в задачах, но НЕТ в inventory):
  - В Product Card Modal (Warehouse) — отдельная красная секция с кнопкой "↩ вернуть"
  - Восстановление: добавляет orphan серийник обратно в `inventory.serialNumbers`

### Model A (REJECTED — transient)
- Серийник "перемещался" из inventory в task при резервировании
- Отвергнут пользователем: нарушает принцип inventory = source of truth

### Audit (June 2026)
- **Приходная** (проведение): добавляет серийники в inventory + avg price ✓
- **Приходная** (распроведение): удаляет серийники из inventory (был добавлен этим доком) ✓
- **Перемещение** (проведение): удаляет серийники из source inventory, добавляет в destination ✓
- **Перемещение** (распроведение): возвращает серийники в source, удаляет из destination ✓
- **Расходная** (проведение): удаляет серийники из inventory + добавляет в spent-serials ✓
- **Расходная** (распроведение): возвращает серийники в inventory + удаляет из spent-serials ✓
- **Tasks** (добавление товара): Model B — серийник остаётся в inventory, reserved += qty ✓
- **Tasks** (завершение): reserved -= qty, серийник → spent-serials (reason='Задача завершена') ✓
- **Tasks** (uncomplete): reserved += qty, серийник ← spent-serials ✓

## Dashboard Module (Дашборд)

### Stats Widget (Task Analytics)
- 4 stat cards filtered by period (День/Неделя/Месяц/Год/Свой период):
  - **Активные задачи**: count + sum (services + products) за период
  - **Завершённые сделки**: completed task count за период
  - **Участники задач**: unique employees in tasks за период
  - **Всего задач**: total tasks за период
- Period selector: tab-style buttons + custom date range inputs
- Data loaded from `upcrm-tasks` via localStorage

### Theme Toggle (NEW)
- Icon button (☀️/🌙) справа от period filter (`marginLeft: 'auto'`)
- Tooltip: "Включить тёмную/светлую тему"
- Hover effect: background меняется с `--hover-bg` на `--card-bg`
- Иконка: жёлтое солнце (light) / фиолетовая луна (dark)

### Sales Analytics Panel
- Bar chart: tasks by status (Новые/В работе/Завершены/Отменены/Просрочены) for selected period
- Summary table: count + sum per status
- Quick actions panel removed

## Reports Module (Отчёты)

### Overview
Full reporting system with 5 report types and period filtering (Неделя/Месяц/Квартал/Год). All reports load data from `upcrm-tasks` via localStorage.

### Report Types

#### 1. Выручка (Revenue Dynamics)
- KPI cards: Общая выручка, Выручка (заверш.), Завершено сделок, Средний чек
- **Line chart** with gradient fill: daily/weekly/monthly/annual revenue dynamics (depending on period)
- Data based on completed tasks with services + products sums

#### 2. Статус задач (Task Status)
- KPI cards: Всего задач, Активные, Завершены, Просрочены
- **Bar chart**: task count by status (Новые/В работе/Завершены/Отменены/Просрочены)
- Summary table with count, revenue, and percentage per status

#### 3. Топ товаров (Top Products)
- KPI cards: Товаров в задачах, Общая сумма, Продано единиц
- **Horizontal progress bars** for top 15 products by revenue
- Shows: product name, revenue (money), quantity sold
- Based on `products` array in tasks (qty × price)

#### 4. Топ услуг (Top Services)
- KPI cards: Услуг в задачах, Общая сумма, Продаж услуг
- **Horizontal progress bars** for top 15 services by revenue
- Shows: service name, revenue (money), times sold
- Based on `services` array in tasks

#### 5. Топ сотрудников (Top Employees)
- KPI cards: Сотрудников, Общая выручка, Завершено
- **Horizontal progress bars** for top 15 employees by revenue
- Shows: employee name, revenue, completed/total tasks ratio
- Based on `employeeName` in tasks (revenue from completed tasks only)

### Period Filtering
- Tab-style buttons: Неделя / Месяц / Квартал / Год
- Custom date inputs for custom range
- All reports filter `createdDate` within selected period

### Chart Types
- **Line chart**: SVG with gradient fill, dots at data points
- **Bar chart**: SVG with status-colored bars, max-height normalized
- **Progress bars**: CSS flex with inner div width percentage

## Settings Page (Настройки)

### Overview
Redesigned settings page with 2-column grid layout and 4 themed panels. Company details are fully editable.

### Panels
- **Внешний вид**: Theme toggle with current theme indicator (Светлая/Тёмная)
- **Компания**: Editable company details — name, INN, KPP, OGRN, address, phone, email, director, bank name, BIK, bank account (11 fields total)
  - Click "Редактировать" → all values become inputs
  - "Сохранить" persists to `upcrm-company-info` localStorage, shows toast
  - "Отмена" reverts to last saved state
- **Данные**: Export all data (JSON, includes company info), Import data (JSON), Danger zone (clear all localStorage)
- **О системе**: Version 1.0.0, build date, platform info, storage type
- **Справочники**: Grid of shortcut buttons (Статусы клиентов, Источники, Типы задач, Единицы измерения)

### localStorage
- `upcrm-company-info` - реквизиты организации (11 полей)

## Integration Module (Интеграция)

### Overview
5 tabs for external services and 1 tab for KKM (cash register). Card-based dashboard in "Сервисы" with quick navigation.

### Tabs
1. **Сервисы** — grid of ServiceCard: DaData, Telegram, Веб-хуки, **KKMServer.ru**, Уведомления, Сканер штрих-кодов (скоро), 1С интеграция (скоро)
2. **DaData** — token, secret, enabled toggle
3. **Telegram** — bot token, chat ID, enabled toggle, test connection
4. **Веб-хуки** — URL, events (task.created, task.completed, task.overdue, client.added, inventory.low), enabled toggle
5. **Касса (KKMServer.ru)** — apiKey, inn, taxSystem (ОСН/УСН Доходы/УСН Доходы-Расходы/ЕСХН/ПСН/ЕНВД), autoCloseShift, enabled toggle
6. **Уведомления** — внутренние уведомления (notifyOnTaskComplete, notifyOnNewClient, notifyOnLowStock), lowStockThreshold

### KKMConfig interface
```typescript
interface KKMConfig {
  apiKey: string;
  inn: string;
  taxSystem: string; // osn | usn_income | usn_income_outcome | eshn | psn | envd
  enabled: boolean;
  autoCloseShift: boolean;
}
```

### Defensive loading
`loadSettings()` использует spread с дефолтами: `{ ...defaults, ...parsed, kkm: { ...defaults.kkm, ...(parsed.kkm || {}) } }` — старые данные localStorage без `kkm` автоматически дополняются.

## Profile Module (Профиль)

### Overview
2-column layout with photo upload (base64 in localStorage), personal info, password change modal, and stats panel.

### Features
- Photo upload (click avatar → file picker → base64 preview)
- Editable: ФИО, Телефон, Email
- Password change modal (current password, new password, confirm)
- Stats panel: tasks completed, active tasks, clients count
- Persisted to `upcrm-user-profile` localStorage with simple custom password hash

## Modal UX — Click Outside to Close REMOVED (June 2026)

### Problem
Ранее при клике вне модального окна (на overlay) оно закрывалось. Пользователь случайно терял несохранённые данные.

### Fix
Удалён `onClick` со **всех 31** `modal-overlay` элементов. Теперь модалка закрывается ТОЛЬКО по:
- Кнопке "Закрыть" / "Отмена" / "Выход"
- Кнопке "Сохранить" / "Провести" / "Создать" / "Применить"
- Крестику (`&times;`) в правом верхнем углу
- Escape (если реализован отдельно в `useEffect`)

### Affected Files
| Файл | Кол-во modal-overlay | Способ закрытия |
|------|----------------------|-----------------|
| `frontend/src/pages/crm/Warehouse.tsx` | 17 | X + Закрыть/Отмена/Провести/Выход |
| `frontend/src/pages/crm/Tasks.tsx` | 3 | Отмена + Сохранить/Создать/Закрыть |
| `frontend/src/pages/crm/Products.tsx` | 3 | Закрыть + Сохранить + Удалить |
| `frontend/src/pages/crm/Inventory.tsx` | 2 | Закрыть + Сохранить |
| `frontend/src/pages/crm/Staff.tsx` | 2 | Закрыть + Сохранить/Подтвердить |
| `frontend/src/pages/crm/Clients.tsx` | 2 | Закрыть + Сохранить/Подтвердить |
| `frontend/src/pages/crm/Profile.tsx` | 1 | Закрыть + Сменить пароль |

### Сложные случаи (логика сохранения черновиков)
- **`viewingProduct`** (Warehouse.tsx): очистка `serialInput` — продублирована в X-кнопке
- **`showInvoiceModal`**: сохранение черновика `setDraftInvoice(invoiceForm)` — продублирована в кнопке "Выход" (line 1677)
- **`showTransferModal`**: confirm-диалог "Сохранить черновик перемещения?" — продублирована в X-кнопке (line 2424)
- **`showInventoryModal`**: confirm-диалог "Есть несохранённые изменения. Сохранить?" — продублирована в кнопке "Закрыть" (line 2882)

### Verification
- `npx tsc --noEmit` → **OK** (0 ошибок)
- Vite HMR подхватил изменения автоматически
- Backend (PID 17476) и Frontend (PID 18476) работают

## Warehouse.tsx — Documents Journal Sort + Parse Error Fix (June 2026)

### Documents Journal Sort (UPDATED)
- **Проблема**: 4 типа документов (приход/расход/перемещение/инвентаризация) сортировались КАЖДЫЙ отдельно, общая сортировка по дате не работала
- **Fix**: объединены в единый массив `sortedAllDocs` с полем `_type`, сортируются вместе по `date`
- **Структура**:
  ```typescript
  const sortedAllDocs = [
    ...purchaseInvoices.map(d => ({...d, _type: 'purchase'})),
    ...expenseInvoices.map(d => ({...d, _type: 'expense'})),
    ...transferInvoices.map(d => ({...d, _type: 'transfer'})),
    ...inventoryDocs.map(d => ({...d, _type: 'inventory'}))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  ```
- **Рендер**: единый `.map()` со switch по `_type`
- **Цвета границ слева**:
  - Приход: `#10b981` (зелёный)
  - Расход: `#ef4444` (красный)
  - Перемещение: `#3b82f6` (синий)
  - Инвентаризация: `#f59e0b` (оранжевый)
- **Бейджи**: success/danger/info/warning
- **Перемещение**: показывает "Склад1 → Склад2"
- **Инвентаризация**: total = "-"

### Parse Error Fix (500 Internal Server Error)
- **Проблема**: после рефакторинга в `sortedAllDocs.length === 0` ветке отсутствовали закрывающие теги
- **Fix**: добавлены `</tbody></table></div>` + `);` + `})()}` для ветки пустого списка
- Warehouse.tsx теперь: **3068 строк** (стабильно компилируется)

### № Column Added
- Колонка "№" с порядковым номером добавлена в таблицы товаров (vertical table) и поставщиков
- Ширина: 40px, центрирование, `color: var(--text-muted)`

## Logging System (Логирование) — June 2026

### Overview
Система логирования с 3 отдельными типами логов, каждый в своей подпапке внутри `backend/логи/`.

### Структура папок
```
backend/логи/
├── действия/        (action-YYYY-MM-DD.log)
│   └── 2026-06-03.log
├── система/         (system-YYYY-MM-DD.log)
│   └── 2026-06-03.log
└── ошибки/          (error-YYYY-MM-DD.log)
    └── 2026-06-03.log
```

### Backend (`backend/logger.js`)
- `logAction(message, meta)` — запись пользовательского действия
- `logSystem(message, meta)` — запись системного события (запуск сервера, инициализация)
- `logError(message, error, meta)` — запись ошибки (с stack trace)
- `getLogTypeList(type)` — список файлов с метаданными (name, date, size, modified)
- `readLogFile(type, date)` — содержимое файла для скачивания
- Авто-создание папок при старте через `ensureDirs()`

### Формат записей
```
[2026-06-03 23:33:23] [INFO] Создана задача | {"id":123,"title":"...","user":"Иванов"}
[2026-06-03 23:33:23] [ERROR] DaData party error | {"error":"fetch failed","stack":"..."}
[2026-06-03 23:33:07] [INFO] Server started on port 3001 | {"port":3001,"node":"v22.22.2"}
```

### API endpoints
- `POST /api/log/action` — frontend отправляет действие пользователя
- `GET /api/logs/:type` — список файлов (type = action|system|error)
- `GET /api/logs/:type/:date` — скачивание файла (Content-Disposition: attachment)

### Глобальные обработчики
- `process.on('uncaughtException')` → logError
- `process.on('unhandledRejection')` → logError
- Express middleware: логирует HTTP-запросы с status >= 400 (method, path, status, duration_ms)

### Frontend (`frontend/src/utils/logger.ts`)
- `logAction(action, details)` — POST на `/api/log/action`, не блокирует UI
- `listLogs(type)` — GET список файлов
- `downloadLogUrl(type, date)` — URL для скачивания
- `formatSize(bytes)` — форматирование размера
- `getCurrentUser()` — берёт имя из `upcrm-user-profile`

### Settings UI — Виджет "Логирование"
- Расположен: ниже виджета "О системе" в правой колонке
- 3 группы файлов (каждая с иконкой, цветом, счётчиком):
  - 👤 **Действия пользователя** (синий #3b82f6)
  - 🖥 **Системные события** (зелёный #10b981)
  - ⚠️ **Ошибки** (красный #ef4444)
- Кнопка "🔄 Обновить" (с fa-spin во время загрузки)
- Кнопка "Скачать текущий" — скачивает последний файл
- Список всех файлов (max-height 160px, scroll) — клик скачивает

### Инструментированные действия
- **Warehouse.tsx**: проведение/распроведение приходной, расходной, перемещения, инвентаризации
- **Tasks.tsx**: создание, изменение, удаление задач, смена статуса
- **Settings.tsx**: сохранение реквизитов организации

### Файлы
- `backend/logger.js` (новый, ~95 строк)
- `backend/server.js` (обновлён: импорт logger, 3 новых endpoint, 2 process handler)
- `frontend/src/utils/logger.ts` (новый, ~55 строк)
- `frontend/src/pages/crm/Settings.tsx` (обновлён: новый виджет)
- `frontend/src/pages/crm/Warehouse.tsx` (4 logAction вызова)
- `frontend/src/pages/crm/Tasks.tsx` (3 logAction вызова)

## Next Steps (If Needed)
1. Тестирование Tasks module (warehouse products, serial numbers, complete/uncomplete) с новой single-serial моделью
2. Тестирование purchase invoice price averaging end-to-end
3. Реализовать бэк-филл `lastPurchasePrice` для существующих товаров из последней подтверждённой накладной
4. Добавить реальные вызовы API к KKMServer.ru (сейчас только конфиг)
5. Добавить экспорт company info в PDF (для печати в шапке документов)
6. Добавить печатные формы документов (приходная, расходная, перемещение, инвентаризация)
7. Реализовать модуль "Заказы" (если нужен)
8. **Ротация логов**: автоудаление файлов старше N дней
9. **Фильтр в UI**: поиск по содержимому логов, фильтр по уровню
10. **Streaming логов**: WebSocket для отображения в реальном времени

## Печать и подпись в документах (Июнь 2026)

### Задача
- В настройках компании добавить загрузку изображений подписи и печати
- В печатных формах счёта / УПД / акта — галочка «Отображать подпись и печать» перед печатью
- Позиционирование изображений drag-and-drop прямо в превью документа
- Раздельные позиции для каждого типа документа (счёт / УПД / АКТ)

### Решение
- **Settings.tsx** — новая секция «Печать и подпись для документов» с двумя загрузчиками (PNG/JPG/SVG до 2 МБ)
  - Поля `signatureImage` / `stampImage` / `signaturePositions` / `stampPositions` в `upcrm-company-info`
  - Миграция: при отсутствии полей подставляются дефолтные позиции
- **components/SignatureStampOverlay.tsx** (новый) — перетаскиваемый/ресайзимый компонент
  - Абсолютно-позиционированный `<img>` в контейнере документа
  - 4 угловые ручки для ресайза + перетаскивание мышью
  - Позиции в миллиметрах (X, Y, W, H) — конвертируются в пиксели по ширине контейнера (1мм = 170мм / ширина)
  - В режиме `editable=true` — синяя пунктирная рамка + ручки; в `editable=false` — чистая картинка
- **utils/companyInfo.ts** (новый) — общий модуль:
  - `StampPosition`, `DocType`, дефолтные позиции (signature 60×22мм слева, stamp 35×35мм справа)
  - Геттеры/сеттеры: `getSignaturePosition(docType)`, `setSignaturePosition(docType, pos)` и т.д.
- **Clients.tsx** — в каждом из 3 просмотрщиков (Счёт, УПД, АКТ):
  - Чекбокс «Подпись и печать» (по умолчанию включён)
  - Кнопка «Расположить» — переключает в режим drag-and-drop
  - Overlay рендерится внутри контейнера с `position: relative` + `ref`
  - При `window.print()` overlay печатается с учётом соотношения пиксель/мм
- **Импорт в Clients.tsx** — алиас `loadCompanyInfo as loadCompanyInfoLite` (конфликт с локальной `loadCompanyInfo` на 70 строке)
- **Логирование**: «Загружено изображение подписи/печати», «Удалено изображение...»
- **Цвет переключателя**: серый (off) → accent (on), реализован через существующие `.switch`/`.slider`

### Файлы
- `frontend/src/components/SignatureStampOverlay.tsx` (новый, ~125 строк)
- `frontend/src/utils/companyInfo.ts` (новый, ~60 строк)
- `frontend/src/pages/crm/Settings.tsx` (изменён, +90 строк)
- `frontend/src/pages/crm/Clients.tsx` (изменён, +90 строк в 3 местах)

## Скриншоты для Помощи (Июнь 2026)

### Задача
- Добавить визуальные скриншоты в раздел «Помощь» (Help) для каждого раздела CRM
- Скриншоты в светлой теме с демо-данными, чтобы выглядели как реальный рабочий CRM

### Решение
- **8 PNG-скриншотов** в `frontend/public/images/help/` (871KB суммарно):
  - `01-dashboard.png`, `02-tasks.png`, `03-clients.png`, `04-staff.png`, `05-products.png`, `06-warehouse.png`, `07-settings.png`, `08-help.png`
- **help-setup.html** (в `public/`) — тестовая HTML-страница, которая при загрузке пред-заполняет localStorage 11 ключей демо-данными (5 клиентов, 7 задач, 8 товаров, 5 склад, 5 сотрудников, 3 счёта, 1 УПД, 1 акт + реквизиты ООО + профиль + светлая тема), затем `setTimeout` → редирект на target URL
- **Workflow через headless Chrome**:
  - Шаг 1: Chrome `--user-data-dir=...` заходит на `help-setup.html?target=/crm/dashboard` — заполняется localStorage
  - Шаг 2: Chrome (с тем же профилем) снимает скриншот целевой страницы
  - Ключевая находка: между шагами нужно очищать `Default/Sessions/` и `Default/Tabs_*` — иначе Chrome восстанавливает предыдущие табы и выдаёт «Multiple targets are not supported in headless mode»
- **Help.tsx** — добавлены поля `image?` + `imageCaption?` в `HelpTopic`:
  - Рендеринг через `<figure><img className="help-image">...</figure>` после параграфов
  - Изображения встроены в 7 тем: дашборд, канбан, LTV, рейтинг, типы номенклатуры, склад, реквизиты
- **Help.css** (новый) — стили для `.help-image` (max-width 100%, border, padding) и `.help-image-caption`

### Файлы
- `frontend/public/images/help/*.png` (8 файлов, 871KB)
- `frontend/public/help-setup.html` (новый, 290 строк)
- `frontend/src/pages/crm/Help.tsx` (изменён, +30 строк)
- `frontend/src/pages/crm/Help.css` (новый, ~25 строк)

## Роли и права доступа (Июнь 2026) — Этап 1

### Задача
- В закладке «Сотрудники → Роли» создать UI для управления ролями и правами
- Двухколоночный layout: слева — список шаблонов ролей, справа — секции с переключателями
- Предустановленные роли: Сис. Админ, Менеджер, Мастер
- Автосохранение настроек (без кнопки «Сохранить»)
- Связать роль с сотрудником через новое поле `roleId`
- Убрать должность из карточки сотрудника, оставить только роль (должность определяется ролью)
- Добавить пароль сотруднику для входа в систему

### Решение
- **utils/roles.ts** (новый, ~250 строк):
  - Тип `Permissions` — 9 разделов (dashboard, tasks, clients, staff, products, warehouse, reports, integration, settings) с саб-правами
  - Тип `Role` — `{id, name, isSystem, permissions}`
  - Дефолтные роли: «Сис. Админ» (полный доступ), «Менеджер» (средний), «Мастер» (только свои задачи)
  - CRUD: `loadRoles()`, `saveRoles()`, `createRole()`, `deleteRole()`, `duplicateRole()`, `getRoleById()`, `ROLE_ICONS`
  - Миграция: при отсутствии системных ролей в localStorage подставляются дефолтные
- **Staff.tsx** — заменена заглушка «Раздел в разработке» на двухколоночный UI:
  - Левая колонка (320px): карточки ролей с иконкой (`fa-crown` / `fa-user-tie` / `fa-hard-hat`) и счётчиком сотрудников
  - Правая колонка: заголовок роли + кнопки «Дублировать» / «Удалить» (только для не-системных)
  - Аккордеон из 9 секций с главным switch + дочерними
  - Секция «Клиенты» — подсекция «Документы (Счета/УПД/АКТы)» с 9 переключателями
  - Секция «Склад» — 5 подсекций (Документы / Товары / Склады / Поставщики / Архив)
  - При выключенном главном switch дочерние `disabled` с прозрачностью
  - Внизу выключенной секции — заглушка «Доступ ограничен»
  - Все переключатели сохраняются мгновенно через `useEffect`
- **Форма сотрудника**:
  - Удалено поле «Должность» + массив `positions`
  - Поле «Роль доступа *» с подсказкой «Должность: «Менеджер» · Доступно разделов: 5 из 9»
  - Поле «Пароль для входа» — при редактировании placeholder «••••••» и подсказка «оставьте пустым, чтобы не менять»
- **Таблица сотрудников**:
  - Колонка «Должность» → «Роль» (role-badge)
  - Новая колонка «Пароль» — `🔑 Установлен` (зелёный) / `🔓 Не задан` (серый)
  - Helper `getEmployeePosition(e)` — берёт `roleId → role.name`, иначе `e.position`, иначе `—`
- **Логин сотрудника**:
  - `utils/hash.ts` (новый) — вынес `hashPassword()` из AuthContext
  - `AuthContext.UserProfile` расширен полями `employeeId?: number`, `roleId?: number`
  - `AuthContext.login()` — сначала проверяет `upcrm-user-profile`, затем ищет сотрудника по `email` в `upcrm-employees` (исключая архивных), сравнивает `passwordHash`
- **Миграция сотрудников**:
  - При отсутствии `roleId`: `position === 'Руководитель'` → `roleId=1` (Сис. Админ), `position === 'Менеджер'` → `roleId=2` (Менеджер), иначе без роли
- **Удаление роли**:
  - Системные роли удалить нельзя (кнопка скрыта)
  - При удалении роли с сотрудниками — `window.confirm` с предупреждением, сотрудники получают `roleId: undefined` (полный доступ)

### Файлы
- `frontend/src/utils/roles.ts` (новый, ~250 строк)
- `frontend/src/utils/hash.ts` (новый, 9 строк)
- `frontend/src/context/AuthContext.tsx` (изменён, +40 строк)
- `frontend/src/pages/crm/Staff.tsx` (изменён, +500 строк)
- `frontend/src/pages/crm/Staff.css` (изменён, +200 строк)

### Следующий этап
- Привязка к пользователю и ограничение UI по правам (Этап 2):
  - `utils/permissions.ts` — `getCurrentUserPermissions()` через поиск сотрудника по email/phone
  - `CRMLayout.tsx` — фильтрация `menuItems` по `permissions.<section>.enabled`
  - В каждом модуле — проверка доступа + скрытие кнопок действий по sub-permissions
  - `Dashboard` — фильтрация аналитики по `mode === 'self'`
  - `Tasks` — фильтрация по `!allEmployees` только свои задачи
  - `Reports` — фильтрация по `!full && self`
