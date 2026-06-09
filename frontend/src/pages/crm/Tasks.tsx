import { useState, useEffect } from 'react';
import { logAction } from '../../utils/logger';
import '../ModulePage.css';
import './Tasks.css';

interface Task {
  id: number;
  title: string;
  description: string;
  status: 'new' | 'inProgress' | 'completed' | 'cancelled' | 'overdue';
  priority: 'low' | 'medium' | 'high';
  archived?: boolean;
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

interface Client {
  id: number;
  company: string;
  inn: string;
}

interface Employee {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  type: 'product' | 'service';
}

const defaultTasks: Task[] = [
  { id: 1, title: 'Позвонить клиенту', description: 'Позвонить по поводу нового заказа', status: 'new', priority: 'medium', clientId: 1, clientName: 'ООО ТехноДом', clientPhone: '+7 495 123-45-67', addresses: ['Москва, ул. Ленина, 1'], employeeId: 1, employeeName: 'Иванов А.С.', dueDate: '2026-01-20', warehouseId: null, warehouseName: '', services: [], products: [], createdDate: '2026-01-15' },
  { id: 2, title: 'Подготовить документы', description: 'Подготовить договор и счета', status: 'inProgress', priority: 'high', clientId: 2, clientName: 'ИП Петров', clientPhone: '+7 921 654-32-10', addresses: ['Санкт-Петербург, Невский пр., 22'], employeeId: 2, employeeName: 'Петров И.И.', dueDate: '2026-01-18', warehouseId: null, warehouseName: '', services: [{ id: 1, name: 'Консультация', price: 5000 }], products: [], createdDate: '2026-01-10' },
  { id: 3, title: 'Встреча с партнёром', description: 'Обсудить условия сотрудничества', status: 'new', priority: 'low', clientId: 3, clientName: 'ЗАО Вектор', clientPhone: '', addresses: [], employeeId: 1, employeeName: 'Иванов А.С.', dueDate: '2026-01-22', warehouseId: null, warehouseName: '', services: [], products: [], createdDate: '2026-01-12' },
  { id: 4, title: 'Оплата получена', description: 'Подтвердить получение оплаты', status: 'completed', priority: 'medium', clientId: 2, clientName: 'ИП Петров', clientPhone: '+7 921 654-32-10', addresses: [], employeeId: 2, employeeName: 'Петров И.И.', dueDate: '2026-01-12', warehouseId: null, warehouseName: '', services: [], products: [{ id: 1, name: 'Товар А', price: 1000, quantity: 5, serialNumbers: [] }], createdDate: '2026-01-05' },
];

function loadTasks(): Task[] {
  try {
    const saved = localStorage.getItem('upcrm-tasks');
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultTasks;
}

function loadClients(): Client[] {
  try {
    const saved = localStorage.getItem('upcrm-clients');
    if (saved) return JSON.parse(saved);
  } catch {}
  return [
    { id: 1, company: 'ООО ТехноДом', inn: '7712345678' },
    { id: 2, company: 'ИП Петров', inn: '5032076247' },
    { id: 3, company: 'ЗАО Вектор', inn: '7701234567' },
  ];
}

function loadEmployees(): Employee[] {
  try {
    const saved = localStorage.getItem('upcrm-employees');
    if (saved) {
      const emps = JSON.parse(saved);
      return emps.filter((e: any) => !e.archive).map((e: any) => ({ id: e.id, name: e.name }));
    }
  } catch {}
  return [
    { id: 1, name: 'Иванов А.С.' },
    { id: 2, name: 'Петров И.И.' },
    { id: 3, name: 'Сидорова М.В.' },
  ];
}

interface Warehouse {
  id: number;
  name: string;
  type: 'real' | 'virtual';
  archive?: boolean;
}

interface InventoryItem {
  productId: number;
  productName: string;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  reserved: number;
  price: number;
  serialNumbers: string[];
}

function loadWarehouses(): Warehouse[] {
  try {
    const saved = localStorage.getItem('upcrm-warehouses');
    if (saved) return JSON.parse(saved).filter((w: Warehouse) => !w.archive);
  } catch {}
  return [{ id: 1, name: 'Основной склад', type: 'real' }];
}

function loadInventory(): InventoryItem[] {
  try {
    const saved = localStorage.getItem('upcrm-inventory');
    if (saved) {
      const items = JSON.parse(saved);
      return items.map((item: any) => ({
        productId: item.productId,
        productName: item.productName || item.name,
        warehouseId: typeof item.warehouseId === 'string' ? parseInt(item.warehouseId) : (item.warehouseId || 0),
        warehouseName: item.warehouseName || '',
        quantity: item.quantity || item.stock || 0,
        reserved: item.reserved || 0,
        price: item.price || 0,
        serialNumbers: item.serialNumbers || []
      }));
    }
  } catch {}
  return [];
}

function loadProducts(): Product[] {
  try {
    const saved = localStorage.getItem('upcrm-products');
    if (saved) {
      const prods = JSON.parse(saved);
      return prods.filter((p: any) => !p.archive && (p.type === 'product' || p.type === 'service')).map((p: any) => ({ id: p.id, name: p.name, price: p.price || 0, type: p.type }));
    }
  } catch {}
  return [
    { id: 1, name: 'Консультация', price: 5000, type: 'service' },
    { id: 2, name: 'Установка', price: 3000, type: 'service' },
    { id: 3, name: 'Товар А', price: 1000, type: 'product' },
    { id: 4, name: 'Товар Б', price: 2000, type: 'product' },
  ];
}

const statusLabels: Record<Task['status'], string> = {
  new: 'Новая',
  inProgress: 'В работе',
  completed: 'Завершена',
  cancelled: 'Отменена',
  overdue: 'Просроченная'
};

const statusColors: Record<Task['status'], string> = {
  new: '#3b82f6',
  inProgress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#6b7280',
  overdue: '#ef4444'
};

const priorityLabels: Record<Task['priority'], string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий'
};

const priorityColors: Record<Task['priority'], string> = {
  low: '#10b981',
  medium: '#f59e0b',
  high: '#ef4444'
};

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>(loadTasks);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Все');
  const [employeeFilter, setEmployeeFilter] = useState<string>('Все');
  const [showArchive, setShowArchive] = useState(false);
  const [displayMode, setDisplayMode] = useState<'horizontal' | 'vertical'>('horizontal');
  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<Task['status'] | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [returnToStock, setReturnToStock] = useState(true);
  const [formData, setFormData] = useState<Partial<Task>>({
    title: '', description: '', status: 'new', priority: 'medium',
    clientId: null, clientName: '', clientPhone: '', addresses: [], employeeId: null, employeeName: '',
    dueDate: '', warehouseId: null, warehouseName: '', services: [], products: []
  });

  const clients = loadClients();
  const employees = loadEmployees();
  const productItems = loadProducts();
  const warehouses = loadWarehouses();
  const [inventory, setInventory] = useState<InventoryItem[]>(loadInventory());

  const [clientSearch, setClientSearch] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [addressSearch, setAddressSearch] = useState('');

  const filteredClients = clients.filter(c => c.company.toLowerCase().includes(clientSearch.toLowerCase()) || c.inn.includes(clientSearch));
  const filteredEmployees = employees.filter(e => e.name.toLowerCase().includes(employeeSearch.toLowerCase()));

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<number | null>(null);
  const [availableProducts, setAvailableProducts] = useState<InventoryItem[]>([]);

  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [showAddressDropdown, setShowAddressDropdown] = useState(false);
  const [showWarehouseDropdown, setShowWarehouseDropdown] = useState(false);
  const [showSerialModal, setShowSerialModal] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<{ id: number; name: string; price: number } | null>(null);
  const [serialInput, setSerialInput] = useState('');
  const [serialNumbers, setSerialNumbers] = useState<string[]>([]);
  const [serialSearch, setSerialSearch] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState<string[]>([]);
  const [editingAddressIndex, setEditingAddressIndex] = useState<number | null>(null);
  const [editingAddressValue, setEditingAddressValue] = useState('');

  const filteredProducts = (products: typeof productItems) => products.filter(p => p.type === 'product' && (p.name || '').toLowerCase().includes((productSearch || '').toLowerCase()));

  const serviceItems = productItems.filter(p => p.type === 'service' && (p.name || '').toLowerCase().includes((serviceSearch || '').toLowerCase()));

  const getWarehouseProducts = (warehouseId: number) => {
    const products = inventory.filter(inv => {
      const invWarehouseId = typeof inv.warehouseId === 'string' ? parseInt(inv.warehouseId) : inv.warehouseId;
      return invWarehouseId === warehouseId && inv.quantity > 0;
    });
    return products;
  };

  const handleWarehouseSelect = (warehouse: Warehouse) => {
    const warehouseId = Number(warehouse.id);
    const warehouseProducts = getWarehouseProducts(warehouseId);
    setFormData({ ...formData, warehouseId, warehouseName: warehouse.name });
    setSelectedWarehouseId(warehouseId);
    setAvailableProducts(warehouseProducts);
    setShowWarehouseDropdown(false);
    setProductSearch('');
    setShowProductDropdown(true);
  };

  const getProductsForWarehouse = () => {
    const warehouseId = selectedWarehouseId || formData.warehouseId;
    if (!warehouseId) return [];

    const fromInventory = inventory.filter(inv => {
      const invWarehouseId = typeof inv.warehouseId === 'string' ? parseInt(inv.warehouseId) : inv.warehouseId;
      return invWarehouseId === Number(warehouseId) && (inv.quantity - inv.reserved) > 0;
    });

    if (fromInventory.length > 0) return fromInventory;

    return productItems
      .filter(p => p.type === 'product')
      .map(p => ({
        productId: p.id,
        productName: p.name,
        warehouseId: Number(warehouseId),
        warehouseName: formData.warehouseName || '',
        quantity: 99,
        reserved: 0,
        price: p.price,
        serialNumbers: [] as string[]
      }));
  };

  const handleProductSelectFromWarehouse = (invItem: InventoryItem) => {
    addProduct({ id: invItem.productId, name: invItem.productName, price: invItem.price, type: 'product' });
    const updatedInventory = inventory.map(item => {
      if (item.productId === invItem.productId && item.warehouseId === invItem.warehouseId) {
        return { ...item, reserved: item.reserved + 1 };
      }
      return item;
    });
    setInventory(updatedInventory);
    localStorage.setItem('upcrm-inventory', JSON.stringify(updatedInventory));
  };

  useEffect(() => {
    localStorage.setItem('upcrm-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.dropdown-list') && !target.closest('input[placeholder*="клиента"]') && !target.closest('input[placeholder*="сотрудника"]') && !target.closest('input[placeholder*="услугу"]') && !target.closest('input[placeholder*="товар"]')) {
        setShowClientDropdown(false);
        setShowEmployeeDropdown(false);
        setShowServiceDropdown(false);
        setShowProductDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  useEffect(() => {
    const activeTasks = tasks.filter(t => !['completed', 'cancelled', 'overdue'].includes(t.status));
    const reservedMap: Record<string, number> = {};
    activeTasks.forEach(task => {
      if (task.products) {
        task.products.forEach(p => {
          const key = `${p.id}-${task.warehouseId}`;
          reservedMap[key] = (reservedMap[key] || 0) + (p.quantity || 1);
        });
      }
    });
    const updatedInventory = inventory.map(item => {
      const key = `${item.productId}-${item.warehouseId}`;
      const actualReserved = reservedMap[key] || 0;
      if (item.reserved !== actualReserved) {
        return { ...item, reserved: actualReserved };
      }
      return item;
    });
    const hasChanges = updatedInventory.some((item, i) => item.reserved !== inventory[i].reserved);
    if (hasChanges) {
      setInventory(updatedInventory);
      localStorage.setItem('upcrm-inventory', JSON.stringify(updatedInventory));
    }
  }, [tasks]);

  const handleCreate = () => {
    setEditingTask(null);
    setFormData({
      title: '', description: '', status: 'new', priority: 'medium',
      clientId: null, clientName: '', clientPhone: '', addresses: [], employeeId: null, employeeName: '',
      dueDate: '', warehouseId: null, warehouseName: '', services: [], products: []
    });
    setClientSearch('');
    setEmployeeSearch('');
    setServiceSearch('');
    setProductSearch('');
    setAddressSearch('');
    setSelectedWarehouseId(null);
    setAvailableProducts([]);
    setShowModal(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setFormData({ ...task });
    setClientSearch(task.clientName);
    setEmployeeSearch(task.employeeName);
    setServiceSearch('');
    setProductSearch('');
    setAddressSearch('');
    setSelectedWarehouseId(task.warehouseId || null);
    setAvailableProducts(task.warehouseId ? getWarehouseProducts(task.warehouseId) : []);
    setShowModal(true);
  };

  const handleDelete = (id: number) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    const hasProducts = task.products && task.products.length > 0;
    const isActiveTask = task.status !== 'completed' && task.status !== 'cancelled' && task.status !== 'overdue';
    
    if (hasProducts && isActiveTask) {
      setTaskToDelete(task);
      setReturnToStock(true);
      setShowDeleteConfirm(true);
    } else {
      setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const confirmDelete = () => {
    if (!taskToDelete) return;

    if (returnToStock && taskToDelete.products) {
      const currentInventory = loadInventory();
      taskToDelete.products.forEach(product => {
        const existingItem = currentInventory.find(
          inv => inv.productId === product.id && inv.warehouseId === taskToDelete.warehouseId
        );
        if (existingItem) {
          existingItem.quantity += product.quantity;
          existingItem.reserved = Math.max(0, existingItem.reserved - product.quantity);
        } else {
          currentInventory.push({
            productId: product.id,
            productName: product.name,
            warehouseId: taskToDelete.warehouseId || 1,
            warehouseName: taskToDelete.warehouseName || 'Основной склад',
            quantity: product.quantity,
            reserved: 0,
            price: product.price
          });
        }
      });
      localStorage.setItem('upcrm-inventory', JSON.stringify(currentInventory));
    }

    setTasks(tasks.filter(t => t.id !== taskToDelete.id));
    logAction('Удалена задача', { id: taskToDelete.id, title: taskToDelete.title, returnToStock });
    setShowDeleteConfirm(false);
    setTaskToDelete(null);
  };

  const handleSave = () => {
    if (!formData.title) return;

    let taskToSave = { ...formData };
    const isCompleting = !editingTask?.status && formData.status === 'completed';
    const isUncompleting = editingTask?.status === 'completed' && formData.status !== 'completed';

    if (isCompleting && formData.products && formData.products.length > 0) {
      const spentSerials: { id: number; productId: number; productName: string; serialNumbers: string[]; date: string; reason: string; quantity: number; warehouseName: string; invoiceId: number; }[] = JSON.parse(localStorage.getItem('upcrm-spent-serials') || '[]');
      const updatedInventory = [...inventory];
      formData.products.forEach(product => {
        if ((product.serialNumbers || []).length > 0) {
          spentSerials.push({
            id: Date.now() + Math.random(),
            productId: product.id,
            productName: product.name,
            serialNumbers: product.serialNumbers || [],
            date: new Date().toISOString().split('T')[0],
            reason: 'Задача завершена',
            quantity: product.quantity,
            warehouseName: formData.warehouseName || '',
            invoiceId: 0
          });
        }
        const invItem = updatedInventory.find(i => i.productId === product.id && i.warehouseId === formData.warehouseId);
        if (invItem) {
          invItem.quantity = Math.max(0, invItem.quantity - product.quantity);
          invItem.reserved = Math.max(0, invItem.reserved - product.quantity);
          if (product.serialNumbers?.length) {
            invItem.serialNumbers = (invItem.serialNumbers || []).filter(sn => !(product.serialNumbers || []).includes(sn));
          }
        }
      });
      setSpentSerials(spentSerials);
      setInventory(updatedInventory);
      localStorage.setItem('upcrm-spent-serials', JSON.stringify(spentSerials));
      localStorage.setItem('upcrm-inventory', JSON.stringify(updatedInventory));
    }

    if (isUncompleting) {
      const spentSerials: { id: number; productId: number; productName: string; serialNumbers: string[]; date: string; reason: string; quantity: number; warehouseName: string; invoiceId: number; }[] = JSON.parse(localStorage.getItem('upcrm-spent-serials') || '[]');
      const taskProducts = editingTask?.products || [];
      const updatedInventory = [...inventory];
      taskProducts.forEach(product => {
        const invItem = updatedInventory.find(i => i.productId === product.id && i.warehouseId === editingTask?.warehouseId);
        if (invItem) {
          invItem.quantity += product.quantity;
          invItem.reserved += product.quantity;
          if (product.serialNumbers?.length) {
            const existingSN = invItem.serialNumbers || [];
            const toAdd = product.serialNumbers.filter(s => !existingSN.includes(s));
            invItem.serialNumbers = [...existingSN, ...toAdd];
          }
        }
      });
      const filteredSerials = spentSerials.filter(s => s.invoiceId !== (editingTask?.id || 0) || s.reason !== 'Задача завершена');
      setSpentSerials(filteredSerials);
      setInventory(updatedInventory);
      localStorage.setItem('upcrm-spent-serials', JSON.stringify(filteredSerials));
      localStorage.setItem('upcrm-inventory', JSON.stringify(updatedInventory));
    }

    if (editingTask) {
      setTasks(tasks.map(t => t.id === editingTask.id ? { ...t, ...taskToSave } as Task : t));
      logAction('Изменена задача', { id: editingTask.id, title: taskToSave.title, status: taskToSave.status });
    } else {
      const newTask: Task = {
        id: Date.now(),
        title: taskToSave.title || '',
        description: taskToSave.description || '',
        status: taskToSave.status || 'new',
        priority: taskToSave.priority || 'medium',
        clientId: taskToSave.clientId ?? null,
        clientName: taskToSave.clientName || '',
        clientPhone: taskToSave.clientPhone || '',
        addresses: taskToSave.addresses || [],
        employeeId: taskToSave.employeeId ?? null,
        employeeName: taskToSave.employeeName || '',
        dueDate: taskToSave.dueDate || '',
        warehouseId: taskToSave.warehouseId ?? null,
        warehouseName: taskToSave.warehouseName || '',
        services: taskToSave.services || [],
        products: taskToSave.products || [],
        createdDate: new Date().toISOString().split('T')[0]
      };
      setTasks([...tasks, newTask]);
      logAction('Создана задача', { id: newTask.id, title: newTask.title, client: newTask.clientName, status: newTask.status });
    }
    setShowModal(false);
  };

  const handleStatusChange = (taskId: number, newStatus: Task['status']) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === newStatus) return;

    let nextSpentSerials: { id: number; productId: number; productName: string; serialNumbers: string[]; date: string; reason: string; quantity: number; warehouseName: string; invoiceId: number; }[] = JSON.parse(localStorage.getItem('upcrm-spent-serials') || '[]');
    let nextInventory: InventoryItem[] = JSON.parse(localStorage.getItem('upcrm-inventory') || '[]');

    const isCompleting = newStatus === 'completed' && task.status !== 'completed';
    const isUncompleting = task.status === 'completed' && newStatus !== 'completed';

    if (isCompleting && task.products && task.products.length > 0) {
      task.products.forEach(product => {
        if ((product.serialNumbers || []).length > 0) {
          nextSpentSerials = [...nextSpentSerials, {
            id: Date.now() + Math.random(),
            productId: product.id,
            productName: product.name,
            serialNumbers: product.serialNumbers || [],
            date: new Date().toISOString().split('T')[0],
            reason: 'Задача завершена',
            quantity: product.quantity,
            warehouseName: task.warehouseName || '',
            invoiceId: task.id,
          }];
        }
        const invItem = nextInventory.find(i => i.productId === product.id && i.warehouseId === task.warehouseId);
        if (invItem) {
          invItem.quantity = Math.max(0, invItem.quantity - product.quantity);
          invItem.reserved = Math.max(0, invItem.reserved - product.quantity);
          if (product.serialNumbers?.length) {
            invItem.serialNumbers = (invItem.serialNumbers || []).filter(sn => !(product.serialNumbers || []).includes(sn));
          }
        }
      });
      localStorage.setItem('upcrm-spent-serials', JSON.stringify(nextSpentSerials));
      localStorage.setItem('upcrm-inventory', JSON.stringify(nextInventory));
    }

    if (isUncompleting) {
      (task.products || []).forEach(product => {
        const invItem = nextInventory.find(i => i.productId === product.id && i.warehouseId === task.warehouseId);
        if (invItem) {
          invItem.quantity += product.quantity;
          invItem.reserved += product.quantity;
          if (product.serialNumbers?.length) {
            const existingSN = invItem.serialNumbers || [];
            const toAdd = product.serialNumbers.filter(s => !existingSN.includes(s));
            invItem.serialNumbers = [...existingSN, ...toAdd];
          }
        }
      });
      nextSpentSerials = nextSpentSerials.filter(s => !(s.invoiceId === task.id && s.reason === 'Задача завершена'));
      localStorage.setItem('upcrm-spent-serials', JSON.stringify(nextSpentSerials));
      localStorage.setItem('upcrm-inventory', JSON.stringify(nextInventory));
    }

    const updatedTasks = tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t);
    setTasks(updatedTasks);
    setInventory(nextInventory);
    logAction('Изменён статус задачи', { id: task.id, title: task.title, from: task.status, to: newStatus });
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: number) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', String(taskId)); } catch {}
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverColumn(null);
  };

  const handleDragOverColumn = (e: React.DragEvent<HTMLDivElement>, status: Task['status']) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== status) setDragOverColumn(status);
  };

  const handleDragLeaveColumn = (e: React.DragEvent<HTMLDivElement>, status: Task['status']) => {
    if (e.currentTarget === e.target && dragOverColumn === status) {
      setDragOverColumn(null);
    }
  };

  const handleDropOnColumn = (e: React.DragEvent<HTMLDivElement>, status: Task['status']) => {
    e.preventDefault();
    const taskId = draggedTaskId ?? Number(e.dataTransfer.getData('text/plain'));
    setDraggedTaskId(null);
    setDragOverColumn(null);
    if (Number.isFinite(taskId) && taskId > 0) {
      handleStatusChange(taskId, status);
    }
  };

  const handleArchive = (taskId: number) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, archived: true } : t));
  };

  const handleUnarchive = (taskId: number) => {
    setTasks(tasks.map(t => t.id === taskId ? { ...t, archived: false } : t));
  };

  const addService = (service: Product) => {
    setFormData({
      ...formData,
      services: [...(formData.services || []), { id: service.id, name: service.name, price: service.price }]
    });
    setServiceSearch('');
  };

  const removeService = (index: number) => {
    setFormData({
      ...formData,
      services: (formData.services || []).filter((_, i) => i !== index)
    });
  };

  const addProduct = (product: Product, _existingSerials: string[] = [], quantity: number = 1) => {
    setFormData({
      ...formData,
      products: [...(formData.products || []), { id: product.id, name: product.name, price: product.price, quantity, serialNumbers: [] }]
    });
    setProductSearch('');
  };

  const openSerialModal = (productId: number, _existingSerials: string[] = []) => {
    const product = (formData.products || []).find(p => p.id === productId);
    if (product) {
      setPendingProduct({ id: product.id, name: product.name, price: product.price });
      setSerialSearch('');
      setShowSerialModal(true);
    }
  };

  const updateProductSerialNumbers = (productId: number, serials: string[]) => {
    setFormData({
      ...formData,
      products: (formData.products || []).map(p => p.id === productId ? { ...p, serialNumbers: serials } : p)
    });
  };

  const findTaskUsingSerial = (serial: string, currentTaskId: number, productId: number, warehouseId: number | null): Task | null => {
    if (!warehouseId) return null;
    return tasks.find(t =>
      t.id !== currentTaskId &&
      t.warehouseId === warehouseId &&
      t.status !== 'completed' && !t.archived &&
      (t.products || []).some(p => p.id === productId && (p.serialNumbers || []).includes(serial))
    ) || null;
  };

  const getSerialsUsedInCurrentTask = (productId: number): string[] => {
    return (formData.products || [])
      .filter(p => p.id === productId)
      .flatMap(p => p.serialNumbers || []);
  };

  const getAvailableSerials = (productId: number, warehouseId: number | null): string[] => {
    if (!warehouseId) return [];
    const invItem = inventory.find(i => i.productId === productId && i.warehouseId === warehouseId);
    const invSerials = invItem?.serialNumbers || [];
    const usedInOtherTasks = new Set<string>();
    tasks.forEach(t => {
      if (t.id === editingTask?.id) return;
      if (t.warehouseId !== warehouseId) return;
      if (t.status === 'completed' || t.status === 'cancelled' || t.archived) return;
      (t.products || []).forEach(p => {
        if (p.id === productId) {
          (p.serialNumbers || []).forEach(sn => usedInOtherTasks.add(sn));
        }
      });
    });
    const usedInThisTask = new Set(getSerialsUsedInCurrentTask(productId));
    return invSerials.filter(sn => !usedInOtherTasks.has(sn) && !usedInThisTask.has(sn));
  };

  const selectSerial = (sn: string) => {
    if (!pendingProduct) return;
    const conflict = findTaskUsingSerial(sn, editingTask?.id || 0, pendingProduct.id, selectedWarehouseId);
    if (conflict) {
      alert(`Серийный номер "${sn}" уже зарезервирован в задаче #${conflict.id} "${conflict.title || 'без названия'}".`);
      return;
    }
    updateProductSerialNumbers(pendingProduct.id, [sn]);
    setPendingProduct(null);
    setSerialSearch('');
    setShowSerialModal(false);
  };

  const removeSerialFromProduct = (productId: number) => {
    updateProductSerialNumbers(productId, []);
  };

  const confirmAddProduct = () => {
    if (!pendingProduct) return;
    const product = (formData.products || []).find(p => p.id === pendingProduct.id);
    const newSerials = serialNumbers;
    const oldSerials = product?.serialNumbers || [];

    for (const sn of newSerials) {
      if (oldSerials.includes(sn)) continue;
      const conflict = findTaskUsingSerial(sn, editingTask?.id || 0, pendingProduct.id, selectedWarehouseId);
      if (conflict) {
        alert(`Серийный номер "${sn}" уже зарезервирован в задаче #${conflict.id} "${conflict.title || 'без названия'}". Сначала удалите его оттуда.`);
        return;
      }
    }

    updateProductSerialNumbers(pendingProduct.id, newSerials);
    setPendingProduct(null);
    setSerialNumbers([]);
    setShowSerialModal(false);
  };

  const removeProduct = (index: number) => {
    const product = formData.products?.[index];
    if (product && selectedWarehouseId) {
      const updatedInventory = inventory.map(item => {
        if (item.productId === product.id && item.warehouseId === selectedWarehouseId) {
          return {
            ...item,
            reserved: Math.max(0, item.reserved - 1)
          };
        }
        return item;
      });
      setInventory(updatedInventory);
      localStorage.setItem('upcrm-inventory', JSON.stringify(updatedInventory));
    }
    setFormData({
      ...formData,
      products: (formData.products || []).filter((_, i) => i !== index)
    });
  };

  const addAddress = () => {
    if ((formData.addresses || []).length < 5 && addressSearch.trim()) {
      setFormData({
        ...formData,
        addresses: [...(formData.addresses || []), addressSearch.trim()]
      });
      setAddressSearch('');
      setShowAddressDropdown(false);
    }
  };

  const removeAddress = (index: number) => {
    setFormData({
      ...formData,
      addresses: (formData.addresses || []).filter((_, i) => i !== index)
    });
  };

  const startEditAddress = (index: number, currentValue: string) => {
    setEditingAddressIndex(index);
    setEditingAddressValue(currentValue);
  };

  const saveEditAddress = () => {
    if (editingAddressIndex !== null && editingAddressValue.trim()) {
      const newAddresses = [...(formData.addresses || [])];
      newAddresses[editingAddressIndex] = editingAddressValue.trim();
      setFormData({ ...formData, addresses: newAddresses });
    }
    setEditingAddressIndex(null);
    setEditingAddressValue('');
  };

  const cancelEditAddress = () => {
    setEditingAddressIndex(null);
    setEditingAddressValue('');
  };

  const handleAddressSearch = async (query: string) => {
    const datalist = document.getElementById('task-address-suggestions') as HTMLDataListElement;
    const options = datalist ? Array.from(datalist.options).map(o => o.value) : [];
    const exactMatch = options.find(opt => opt === query);

    if (exactMatch) {
      if ((formData.addresses || []).length < 5) {
        setFormData({
          ...formData,
          addresses: [...(formData.addresses || []), exactMatch]
        });
        setAddressSearch('');
        setAddressSuggestions([]);
      }
      return;
    }

    setAddressSearch(query);
    if (query.length >= 3) {
      setAddressLoading(true);
      try {
        const response = await fetch('http://localhost:3001/api/dadata/address', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query })
        });

        if (!response.ok) {
          setAddressLoading(false);
          return;
        }

        const data = await response.json();

        if (data.suggestions) {
          const suggestions = data.suggestions.map((s: { value: string }) => s.value);
          setAddressSuggestions(suggestions);
          const datalistEl = document.getElementById('task-address-suggestions');
          if (datalistEl) {
            datalistEl.innerHTML = '';
            data.suggestions.forEach((s: { value: string }) => {
              const option = document.createElement('option');
              option.value = s.value;
              datalistEl.appendChild(option);
            });
          }
        }
      } catch (e) {
        console.error('Address search error:', e);
      } finally {
        setAddressLoading(false);
      }
    } else {
      setAddressSuggestions([]);
    }
  };

  const getEffectiveStatus = (task: Task): Task['status'] => {
    const today = new Date().toISOString().split('T')[0];
    if (task.status !== 'completed' && task.status !== 'cancelled' && task.dueDate && task.dueDate < today) {
      return 'overdue';
    }
    return task.status;
  };

  const filteredTasks = tasks.filter(task => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      task.title.toLowerCase().includes(q) ||
      task.description.toLowerCase().includes(q) ||
      task.employeeName.toLowerCase().includes(q) ||
      task.clientName.toLowerCase().includes(q);
    if (showArchive) {
      return matchSearch && task.archived === true;
    }
    if (task.archived) return false;
    const effStatus = getEffectiveStatus(task);
    const matchStatus = statusFilter === 'Все' || statusLabels[effStatus] === statusFilter;
    const matchEmployee = employeeFilter === 'Все' || task.employeeName === employeeFilter;
    return matchSearch && matchStatus && matchEmployee;
  });

  const getTasksByStatus = (status: Task['status']) => filteredTasks.filter(t => getEffectiveStatus(t) === status);

  const getStatusBadge = (status: Task['status']) => {
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
        <span className="status-indicator" style={{ backgroundColor: statusColors[status] }}></span>
        {statusLabels[status]}
      </span>
    );
  };

  const getPriorityBadge = (priority: Task['priority']) => (
    <span style={{ color: priorityColors[priority], fontSize: '12px', fontWeight: 500 }}>
      {priorityLabels[priority]}
    </span>
  );

  return (
    <div className="module-page">
      <div className="page-header" style={{ display: 'grid', gridTemplateColumns: '1fr auto', gridTemplateRows: 'auto auto', rowGap: '4px', columnGap: '16px', alignItems: 'center' }}>
        <h1 style={{ gridColumn: 1, gridRow: 1 }}>Задачи</h1>
        <p className="module-subtitle" style={{ gridColumn: 1, gridRow: 2, margin: 0 }}>Управление задачами</p>
        <div className="header-actions" style={{ gridColumn: 2, gridRow: 2 }}>
          <button className="btn btn-primary" onClick={handleCreate}>+ Создать</button>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Поиск задач..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="filter-select">
          <option value="Все">Все статусы</option>
          {Object.values(statusLabels).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)} className="filter-select">
          <option value="Все">Все сотрудники</option>
          {employees.map(e => <option key={e.id} value={e.name}>{e.name}</option>)}
        </select>
        <button
          className={`btn ${showArchive ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setShowArchive(!showArchive)}
        >
          <i className="fas fa-archive"></i> Архив
        </button>
        <div className="view-toggle">
          <button
            className={`btn btn-outline ${displayMode === 'horizontal' ? 'active' : ''}`}
            onClick={() => setDisplayMode('horizontal')}
            title="Горизонтально"
          >
            <i className="fas fa-columns"></i>
          </button>
          <button
            className={`btn btn-outline ${displayMode === 'vertical' ? 'active' : ''}`}
            onClick={() => setDisplayMode('vertical')}
            title="Вертикально"
          >
            <i className="fas fa-list"></i>
          </button>
        </div>
      </div>

      {displayMode === 'horizontal' ? (
        <div className="kanban">
          {showArchive ? (
            <div className="kanban-column">
              <h3>Архив <span className="count">({filteredTasks.length})</span></h3>
              <div className="kanban-tasks">
                {filteredTasks.map(task => (
                  <div className="task-card" key={task.id} onClick={() => handleEdit(task)}>
                    <div className="task-header">
                      {getStatusBadge(task.status)}
                      {getPriorityBadge(task.priority)}
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); handleUnarchive(task.id); }}
                        title="Восстановить из архива"
                        aria-label="Восстановить из архива"
                        style={{
                          marginLeft: 'auto',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--border)',
                          background: 'var(--hover-bg)',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          fontSize: '11px',
                          fontWeight: 500,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = 'rgba(16,185,129,0.12)';
                          e.currentTarget.style.borderColor = '#10b981';
                          e.currentTarget.style.color = '#10b981';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'var(--hover-bg)';
                          e.currentTarget.style.borderColor = 'var(--border)';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }}
                      >
                        <i className="fas fa-undo"></i> Восстановить
                      </button>
                    </div>
                    <div className="task-title">{task.title}</div>
                    {task.description && <div className="task-description">{task.description}</div>}
                    <div className="task-meta">
                      <span><i className="fas fa-user"></i> {task.employeeName || '—'}</span>
                      <span><i className="fas fa-calendar"></i> {task.dueDate || '—'}</span>
                    </div>
                  </div>
                ))}
                {filteredTasks.length === 0 && <p className="empty-column">Архив пуст</p>}
              </div>
            </div>
          ) : (
            <>
              {(['new', 'inProgress', 'overdue', 'completed', 'cancelled'] as Task['status'][]).map(key => {
                const label = statusLabels[key];
                const columnTasks = getTasksByStatus(key);
                const isDragOver = dragOverColumn === key;
                return (
                  <div
                    className={`kanban-column${isDragOver ? ' kanban-column--drag-over' : ''}`}
                    key={key}
                    onDragOver={e => handleDragOverColumn(e, key)}
                    onDragEnter={e => handleDragOverColumn(e, key)}
                    onDragLeave={e => handleDragLeaveColumn(e, key)}
                    onDrop={e => handleDropOnColumn(e, key)}
                  >
                    <h3>{label} <span className="count">({columnTasks.length})</span></h3>
                    <div className="kanban-tasks">
                      {columnTasks.map(task => {
                        const servicesSum = (task.services || []).reduce((sum, s) => sum + (s.price || 0), 0);
                        const productsSum = (task.products || []).reduce((sum, p) => sum + ((p.price || 0) * (p.quantity || 1)), 0);
                        const totalSum = servicesSum + productsSum;
                        const isDragging = draggedTaskId === task.id;
                        return (
                          <div
                            className={`task-card${isDragging ? ' task-card--dragging' : ''}`}
                            key={task.id}
                            draggable
                            onDragStart={e => handleDragStart(e, task.id)}
                            onDragEnd={handleDragEnd}
                            onClick={() => { if (!draggedTaskId) handleEdit(task); }}
                          >
                            <div className="task-header">
                              <span className="drag-handle" title="Перетащите для изменения статуса" aria-label="Перетащите для изменения статуса">
                                <i className="fas fa-grip-vertical"></i>
                              </span>
                              <span className="status-indicator" style={{ backgroundColor: statusColors[key] }}></span>
                              {getPriorityBadge(task.priority)}
                              <button className="btn-icon btn-delete" onClick={e => { e.stopPropagation(); handleDelete(task.id); }} title="Удалить">
                                <i className="fas fa-trash"></i>
                              </button>
                            </div>
                            <div className="task-title">{task.title}</div>
                            {task.description && <div className="task-description">{task.description}</div>}
                            <div className="task-meta">
                              <span><i className="fas fa-user"></i> {task.employeeName || '—'}</span>
                              <span><i className="fas fa-calendar"></i> {task.dueDate || '—'}</span>
                            </div>
                            {totalSum > 0 && (
                              <div className="task-total">
                                <i className="fas fa-ruble-sign"></i> {totalSum.toLocaleString()} ₽
                                {key === 'completed' && !task.archived && (
                                  <button
                                    type="button"
                                    onClick={e => { e.stopPropagation(); handleArchive(task.id); }}
                                    title="Архивировать"
                                    aria-label="Архивировать задачу"
                                    style={{
                                      marginLeft: '10px',
                                      padding: '4px 10px',
                                      borderRadius: '8px',
                                      border: '1px solid var(--border)',
                                      background: 'var(--hover-bg)',
                                      color: 'var(--text-muted)',
                                      cursor: 'pointer',
                                      fontSize: '11px',
                                      fontWeight: 500,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      transition: 'all 0.15s',
                                    }}
                                    onMouseEnter={e => {
                                      e.currentTarget.style.background = 'rgba(245,158,11,0.12)';
                                      e.currentTarget.style.borderColor = '#f59e0b';
                                      e.currentTarget.style.color = '#f59e0b';
                                    }}
                                    onMouseLeave={e => {
                                      e.currentTarget.style.background = 'var(--hover-bg)';
                                      e.currentTarget.style.borderColor = 'var(--border)';
                                      e.currentTarget.style.color = 'var(--text-muted)';
                                    }}
                                  >
                                    <i className="fas fa-archive"></i> Архивировать
                                  </button>
                                )}
                              </div>
                            )}
                            {totalSum === 0 && key === 'completed' && !task.archived && (
                              <div style={{ marginTop: '10px' }}>
                                <button
                                  type="button"
                                  onClick={e => { e.stopPropagation(); handleArchive(task.id); }}
                                  title="Архивировать"
                                  aria-label="Архивировать задачу"
                                  style={{
                                    padding: '4px 10px',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border)',
                                    background: 'var(--hover-bg)',
                                    color: 'var(--text-muted)',
                                    cursor: 'pointer',
                                    fontSize: '11px',
                                    fontWeight: 500,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    transition: 'all 0.15s',
                                  }}
                                  onMouseEnter={e => {
                                    e.currentTarget.style.background = 'rgba(245,158,11,0.12)';
                                    e.currentTarget.style.borderColor = '#f59e0b';
                                    e.currentTarget.style.color = '#f59e0b';
                                  }}
                                  onMouseLeave={e => {
                                    e.currentTarget.style.background = 'var(--hover-bg)';
                                    e.currentTarget.style.borderColor = 'var(--border)';
                                    e.currentTarget.style.color = 'var(--text-muted)';
                                  }}
                                >
                                  <i className="fas fa-archive"></i> Архивировать
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {columnTasks.length === 0 && <p className="empty-column">Нет задач</p>}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Статус</th>
                <th>Приоритет</th>
                <th>Название</th>
                <th>Клиент</th>
                <th>Сотрудник</th>
                <th>Срок</th>
                <th style={{ width: '60px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(task => {
                const effStatus = getEffectiveStatus(task);
                return (
                  <tr key={task.id} onClick={() => handleEdit(task)} style={{ cursor: 'pointer' }}>
                    <td>
                      <span className="status-indicator" style={{ backgroundColor: statusColors[effStatus] }}></span>
                      {statusLabels[effStatus]}
                    </td>
                    <td>{getPriorityBadge(task.priority)}</td>
                    <td>{task.title}</td>
                    <td>{task.clientName || '—'}</td>
                    <td>{task.employeeName || '—'}</td>
                    <td>{task.dueDate || '—'}</td>
                    <td>
                      <button className="btn-icon btn-delete" onClick={e => { e.stopPropagation(); handleDelete(task.id); }} title="Удалить">
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredTasks.length === 0 && (
                <tr><td colSpan={7} className="empty-row">Задачи не найдены</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content task-modal" onClick={e => e.stopPropagation()}>
            <h2>{editingTask ? 'Редактировать задачу' : 'Новая задача'}</h2>

            <div className="form-group">
              <label>Название *</label>
              <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Введите название задачи" />
            </div>

            <div className="form-group">
              <label>Описание</label>
              <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Описание задачи" rows={2} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Статус</label>
                <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as Task['status']})}>
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Приоритет</label>
                <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value as Task['priority']})}>
                  {Object.entries(priorityLabels).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Клиент</label>
              <input
                type="text"
                value={clientSearch}
                onChange={e => { setClientSearch(e.target.value); setShowClientDropdown(true); }}
                onFocus={() => setShowClientDropdown(true)}
                placeholder="Выберите или найдите клиента..."
              />
              {showClientDropdown && (
                <div className="dropdown-list" style={{ maxHeight: '250px' }}>
                  {filteredClients.length > 0 ? filteredClients.map(c => (
                    <div key={c.id} onClick={() => { setFormData({...formData, clientId: c.id, clientName: c.company}); setClientSearch(c.company); setShowClientDropdown(false); }}>
                      <div style={{ fontWeight: 500 }}>{c.company}</div>
                      <div style={{ fontSize: '11px', color: '#888' }}>ИНН: {c.inn}</div>
                    </div>
                  )) : <div className="dropdown-empty">Клиенты не найдены</div>}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Телефон клиента</label>
              <input
                type="tel"
                value={formData.clientPhone || ''}
                onChange={e => setFormData({...formData, clientPhone: e.target.value})}
                placeholder="+7 (___) ___-__-__"
              />
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Адреса ({formData.addresses?.length || 0}/5)</label>
              <div className="addresses-list">
                {formData.addresses?.map((addr, i) => (
                  <div key={i} className="address-item">
                    {editingAddressIndex === i ? (
                      <input
                        type="text"
                        value={editingAddressValue}
                        onChange={e => setEditingAddressValue(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveEditAddress();
                          if (e.key === 'Escape') cancelEditAddress();
                        }}
                        onBlur={saveEditAddress}
                        autoFocus
                        style={{ flex: 1, padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '13px' }}
                        list="task-address-suggestions"
                      />
                    ) : (
                      <span onClick={() => startEditAddress(i, addr)} style={{ flex: 1, cursor: 'pointer' }}>{addr}</span>
                    )}
                    <button type="button" onClick={() => removeAddress(i)}><i className="fas fa-times"></i></button>
                  </div>
                ))}
              </div>
              {(formData.addresses?.length || 0) < 5 && (
                <div className="address-input-row">
                  <input
                    type="text"
                    value={addressSearch}
                    onChange={e => handleAddressSearch(e.target.value)}
                    placeholder="Начните вводить адрес..."
                    list="task-address-suggestions"
                    style={{ flex: 1 }}
                  />
                  <datalist id="task-address-suggestions"></datalist>
                  <button type="button" onClick={addAddress} disabled={!addressSearch.trim() || addressLoading}>
                    {addressLoading ? '...' : '+'}
                  </button>
                </div>
              )}
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Сотрудник</label>
              <input
                type="text"
                value={employeeSearch}
                onChange={e => { setEmployeeSearch(e.target.value); setShowEmployeeDropdown(true); }}
                onFocus={() => setShowEmployeeDropdown(true)}
                placeholder="Выберите или найдите сотрудника..."
              />
              {showEmployeeDropdown && (
                <div className="dropdown-list" style={{ maxHeight: '200px' }}>
                  {filteredEmployees.length > 0 ? filteredEmployees.map(e => (
                    <div key={e.id} onClick={() => { setFormData({...formData, employeeId: e.id, employeeName: e.name}); setEmployeeSearch(e.name); setShowEmployeeDropdown(false); }}>
                      {e.name}
                    </div>
                  )) : <div className="dropdown-empty">Сотрудники не найдены</div>}
                </div>
              )}
            </div>

            <div className="form-group">
              <label>Дата выполнения</label>
              <input type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Услуги</label>
              <div className="items-list">
                {formData.services?.map((s, i) => (
                  <div key={i} className="item-row">
                    <span>{s.name}</span>
                    <span className="item-price">{s.price.toLocaleString()} ₽</span>
                    <button type="button" onClick={() => removeService(i)}><i className="fas fa-times"></i></button>
                  </div>
                ))}
              </div>
              <div className="item-input-row">
                <input type="text" value={serviceSearch} onChange={e => { setServiceSearch(e.target.value); setShowServiceDropdown(true); }} onFocus={() => setShowServiceDropdown(true)} placeholder="Добавить услугу..." />
                <button type="button" onClick={() => setShowServiceDropdown(!showServiceDropdown)}>▼</button>
              </div>
              {showServiceDropdown && (
                <div className="dropdown-list" style={{ maxHeight: '200px' }}>
                  {serviceItems.length > 0 ? serviceItems.map(s => (
                    <div key={s.id} onClick={() => { addService(s); setShowServiceDropdown(false); }}>
                      <div style={{ fontWeight: 500 }}>{s.name}</div>
                      <div style={{ fontSize: '11px', color: '#888' }}>{s.price.toLocaleString()} ₽</div>
                    </div>
                  )) : <div className="dropdown-empty">Услуги не найдены</div>}
                </div>
              )}
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Склад *</label>
              <input
                type="text"
                value={formData.warehouseName || ''}
                onChange={e => { setFormData({ ...formData, warehouseId: null, warehouseName: e.target.value }); setShowWarehouseDropdown(true); }}
                onFocus={() => setShowWarehouseDropdown(true)}
                placeholder="Выберите склад..."
                style={{ cursor: 'pointer' }}
                readOnly
              />
              {showWarehouseDropdown && (
                <div className="dropdown-list" style={{ maxHeight: '200px' }} onClick={e => e.stopPropagation()}>
                  {warehouses.length > 0 ? warehouses.map(w => (
                    <div key={w.id} onClick={() => handleWarehouseSelect(w)}>
                      {w.name} {w.type === 'virtual' && '(виртуальный)'}
                    </div>
                  )) : <div className="dropdown-empty">Нет складов</div>}
                </div>
              )}
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Товары{selectedWarehouseId ? ` (со склада: ${formData.warehouseName})` : ' (сначала выберите склад)'}</label>
              <div className="items-list">
                {formData.products?.map((p, i) => {
                  const invItem = inventory.find(inv => inv.productId === p.id && inv.warehouseId === selectedWarehouseId);
                  const hasSerials = (invItem && invItem.serialNumbers && invItem.serialNumbers.length > 0) || (p.serialNumbers && p.serialNumbers.length > 0);
                  return (
                    <div key={i} className="item-row">
                      <span>{p.name}{p.serialNumbers && p.serialNumbers.length > 0 && ` (${p.serialNumbers.length} шт.)`}</span>
                      <span className="item-price">{p.price.toLocaleString()} ₽</span>
                      {hasSerials && (
                        <button type="button" onClick={() => openSerialModal(p.id, invItem?.serialNumbers || [])} title="Выбрать серийные номера" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent)', padding: '0 4px' }}>
                          <i className="fas fa-plus"></i>
                        </button>
                      )}
                      <button type="button" onClick={() => removeProduct(i)}><i className="fas fa-times"></i></button>
                    </div>
                  );
                })}
              </div>
              {selectedWarehouseId && (
                <div className="item-input-row">
                  <input type="text" value={productSearch} onChange={e => { setProductSearch(e.target.value); setShowProductDropdown(true); }} onFocus={() => setShowProductDropdown(true)} placeholder="Добавить товар..." />
                  <button type="button" onClick={() => setShowProductDropdown(!showProductDropdown)}>▼</button>
                </div>
              )}
              {showProductDropdown && selectedWarehouseId && (
                <div className="dropdown-list" style={{ maxHeight: '200px' }} onClick={e => e.stopPropagation()}>
                  {(() => {
                    const warehouseId = selectedWarehouseId || formData.warehouseId;
                    const catalogPriceMap: Record<number, number> = {};
                    productItems.forEach(p => { catalogPriceMap[p.id] = p.price; });
                    const invByProduct: Record<number, InventoryItem> = {};
                    inventory.forEach(inv => {
                      const wid = typeof inv.warehouseId === 'string' ? parseInt(inv.warehouseId) : inv.warehouseId;
                      if (wid === Number(warehouseId) && inv.quantity > 0) {
                        if (!invByProduct[inv.productId] || inv.quantity > invByProduct[inv.productId].quantity) {
                          invByProduct[inv.productId] = inv;
                        }
                      }
                    });
                    const allProducts = Object.keys(invByProduct).map(pid => {
                      const inv = invByProduct[Number(pid)];
                      const p = productItems.find(x => x.id === inv.productId);
                      return {
                        productId: inv.productId,
                        productName: inv.productName,
                        warehouseId: Number(warehouseId),
                        warehouseName: formData.warehouseName || '',
                        quantity: inv.quantity,
                        reserved: inv.reserved,
                        price: catalogPriceMap[inv.productId] ?? (p ? p.price : inv.price),
                        serialNumbers: inv.serialNumbers || [],
                      };
                    });

                    const filtered = allProducts.filter((inv: any) =>
                      !productSearch || inv.productName.toLowerCase().includes(productSearch.toLowerCase())
                    );

                    return filtered.length > 0 ? filtered.map((inv: any) => (
                      <div key={inv.productId} onClick={() => { handleProductSelectFromWarehouse(inv); setShowProductDropdown(false); }}>
                        <div style={{ fontWeight: 500 }}>{inv.productName}</div>
                        <div style={{ fontSize: '11px', color: '#888' }}>Доступно: {inv.quantity - inv.reserved} × {inv.price.toLocaleString()} ₽</div>
                      </div>
                    )) : <div className="dropdown-empty">Товары не найдены на складе</div>;
                  })()}
                </div>
              )}
            </div>

            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={handleSave}>Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showSerialModal && pendingProduct && (() => {
        const productInForm = (formData.products || []).find(p => p.id === pendingProduct.id);
        const currentSerial = productInForm?.serialNumbers?.[0] || null;
        const available = getAvailableSerials(pendingProduct.id, selectedWarehouseId);
        const q = serialSearch.trim().toLowerCase();
        const filtered = q ? available.filter(sn => sn.toLowerCase().includes(q)) : available;
        return (
          <div className="modal-overlay">
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <h2>Серийный номер</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '12px', fontSize: '14px' }}>
                Товар: <strong>{pendingProduct.name}</strong><br/>
                Склад: <strong>{warehouses.find(w => w.id === selectedWarehouseId)?.name || 'не выбран'}</strong>
              </p>

              {currentSerial ? (
                <div style={{ background: '#d1fae5', border: '1px solid #10b981', padding: '10px 12px', borderRadius: '6px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '14px', fontWeight: 600, color: '#065f46' }}>
                    ✓ Выбран: {currentSerial}
                  </span>
                  <button
                    type="button"
                    onClick={() => { removeSerialFromProduct(pendingProduct.id); setPendingProduct(null); setSerialSearch(''); setShowSerialModal(false); }}
                    style={{ background: '#fee2e2', color: '#991b1b', border: 'none', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}
                  >
                    ✕ Убрать
                  </button>
                </div>
              ) : (
                <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '6px', marginBottom: '12px', color: 'var(--text-muted)', fontSize: '13px', border: '1px solid var(--divider)' }}>
                  Серийный номер не выбран — выберите из списка ниже
                </div>
              )}

              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                  Поиск серийных номеров:
                </div>
                <input
                  type="text"
                  value={serialSearch}
                  onChange={e => setSerialSearch(e.target.value)}
                  placeholder="🔍 Введите часть номера..."
                  autoFocus
                  style={{ width: '100%', padding: '10px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg)', color: 'var(--text)', fontSize: '14px' }}
                />
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Доступно: <strong>{filtered.length}</strong> {q && `из ${available.length}`} {available.length === 0 && ' (нет свободных)'}
              </div>
              <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg)' }}>
                {filtered.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                    {q ? `По запросу "${serialSearch}" ничего не найдено` : 'Нет доступных серийных номеров'}
                  </div>
                ) : (
                  filtered.map(sn => (
                    <div
                      key={sn}
                      onClick={() => selectSerial(sn)}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--hover-bg, rgba(99,102,241,0.1))')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      style={{ padding: '10px 12px', cursor: 'pointer', borderBottom: '1px solid var(--divider)', fontFamily: 'monospace', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'background 0.15s' }}
                    >
                      <span style={{ fontWeight: 500 }}>{sn}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>свободно →</span>
                    </div>
                  ))
                )}
              </div>

              <div style={{ marginTop: '12px', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', gap: '12px' }}>
                <span><i className="fas fa-info-circle" style={{ marginRight: '4px' }}></i>Можно выбрать только 1 серийный номер</span>
              </div>

              <div className="form-actions" style={{ marginTop: '16px', borderTop: '1px solid var(--divider)', paddingTop: '12px' }}>
                <button className="btn btn-outline" onClick={() => setShowSerialModal(false)}>Закрыть</button>
              </div>
            </div>
          </div>
        );
      })()}

      {showDeleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <h2>Удалить задачу?</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Задача содержит товары. Вернуть их на склад?
            </p>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={returnToStock} onChange={e => setReturnToStock(e.target.checked)} />
                Вернуть товары на склад ({taskToDelete?.warehouseName || 'основной склад'})
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setShowDeleteConfirm(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={confirmDelete}>Удалить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}