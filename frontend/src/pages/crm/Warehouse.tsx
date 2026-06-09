import { useState, useEffect } from 'react';
import { logAction } from '../../utils/logger';
import '../ModulePage.css';

interface WarehouseItem { id: number; name: string; type: 'real' | 'virtual'; address: string; description: string; active: boolean; }
interface Supplier { id: number; name: string; inn: string; phone: string; email: string; active: boolean; }
interface Employee { id: number; name: string; position?: string; archive?: boolean; }
interface Product { id: number; name: string; unit: string; price: number; groupId?: number; groupName?: string; archive?: boolean; type?: string; }
interface InvoiceItem { id: number; productId: number; productName: string; unit: string; quantity: number; price: number; total: number; serialNumber?: string; serialNumbers?: string[]; }
interface PurchaseInvoice { id: number; number: string; date: string; supplierId?: number; supplierName?: string; warehouseId?: number; warehouseName?: string; responsibleId?: number; responsibleName?: string; items: InvoiceItem[]; total: number; status: 'draft' | 'confirmed'; }
interface InventoryItem { productId: number; productName: string; unit: string; quantity: number; reserved: number; warehouseId: number; price: number; serialNumbers: string[]; lastPurchasePrice?: number; }

function loadWarehouses(): WarehouseItem[] {
  try {
    const s = localStorage.getItem('upcrm-warehouses');
    if (s) {
      const items = JSON.parse(s);
      if (items.length === 0) {
        return [{ id: 1, name: 'Основной склад', type: 'real' as const, address: 'Москва, ул. Ленина 1', description: 'Главный склад', active: true }];
      }
      return items;
    } else {
      return [{ id: 1, name: 'Основной склад', type: 'real' as const, address: 'Москва, ул. Ленина 1', description: 'Главный склад', active: true }];
    }
  } catch { }
  return [{ id: 1, name: 'Основной склад', type: 'real' as const, address: 'Москва, ул. Ленина 1', description: 'Главный склад', active: true }];
}

function loadSuppliers(): Supplier[] {
  try {
    const s = localStorage.getItem('upcrm-suppliers');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

function loadInvoices(): PurchaseInvoice[] {
  try {
    const s = localStorage.getItem('upcrm-purchase-invoices');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

function loadInventory(): InventoryItem[] {
  try {
    const s = localStorage.getItem('upcrm-inventory');
    if (s) {
      const items = JSON.parse(s);
      return items.map((item: InventoryItem) => ({
        ...item,
        warehouseId: item.warehouseId || 1,
        serialNumbers: item.serialNumbers || []
      }));
    }
  } catch { }
  return [];
}

function getAvailableSerials(productId: number, warehouseId: number, inv: InventoryItem[]): string[] {
  const item = inv.find(i => i.productId === productId && i.warehouseId === warehouseId);
  return item?.serialNumbers || [];
}

type WriteOffReason = 'Продажа' | 'Утеря' | 'Порча' | 'Кража' | 'Прочее';

interface ExpenseInvoiceItem { id: number; productId: number; productName: string; unit: string; quantity: number; price: number; total: number; serialNumbers?: string[]; }
interface ExpenseInvoice { id: number; number: string; date: string; reason: WriteOffReason; warehouseId?: number; warehouseName?: string; responsibleId?: number; responsibleName?: string; items: ExpenseInvoiceItem[]; total: number; status: 'draft' | 'confirmed'; }

interface TransferItem { id: number; productId: number; productName: string; unit: string; quantity: number; price: number; total: number; serialNumbers?: string[]; }
interface TransferInvoice { id: number; number: string; date: string; fromWarehouseId?: number; fromWarehouseName?: string; toWarehouseId?: number; toWarehouseName?: string; items: TransferItem[]; total: number; status: 'draft' | 'confirmed'; }

interface InventoryDocItem { id: number; productId: number; productName: string; unit: string; expectedQty: number; actualQty: number; discrepancy: number; serialNumbers: string[]; }
interface InventoryDoc { id: number; number: string; date: string; warehouseId: number; warehouseName: string; responsibleId?: number; responsibleName?: string; items: InventoryDocItem[]; status: 'draft' | 'confirmed'; createdAt: string; }
interface SpentSerialRecord { id: number; productId: number; productName: string; serialNumbers: string[]; date: string; reason: string; quantity: number; warehouseName: string; invoiceId: number; }

function loadExpenseInvoices(): ExpenseInvoice[] {
  try {
    const s = localStorage.getItem('upcrm-expense-invoices');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

function loadTransferInvoices(): TransferInvoice[] {
  try {
    const s = localStorage.getItem('upcrm-transfer-invoices');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

function loadInventoryDocs(): InventoryDoc[] {
  try {
    const s = localStorage.getItem('upcrm-inventory-docs');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

function loadSpentSerials(): SpentSerialRecord[] {
  try {
    const s = localStorage.getItem('upcrm-spent-serials');
    if (s) return JSON.parse(s);
  } catch { }
  return [];
}

interface TaskSerialRef { serial: string; taskId: number; taskTitle: string; }
function loadTaskSerialsForProduct(productId: number, warehouseId: number): TaskSerialRef[] {
  try {
    const tasks = JSON.parse(localStorage.getItem('upcrm-tasks') || '[]');
    const refs: TaskSerialRef[] = [];
    tasks.forEach((t: any) => {
      if (t.status === 'completed' || t.archived) return;
      if (t.warehouseId !== warehouseId) return;
      (t.products || []).forEach((p: any) => {
        if (p.id !== productId) return;
        (p.serialNumbers || []).forEach((sn: string) => {
          refs.push({ serial: sn, taskId: t.id, taskTitle: t.title || 'без названия' });
        });
      });
    });
    return refs;
  } catch { return []; }
}

export default function Warehouse() {
  const [activeTab, setActiveTab] = useState<'documents' | 'products' | 'warehouses' | 'suppliers' | 'archive'>('documents');
  const [warehouses, setWarehouses] = useState<WarehouseItem[]>(loadWarehouses);
  const [suppliers, setSuppliers] = useState<Supplier[]>(loadSuppliers);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>(loadInventory);
  const [viewingProduct, setViewingProduct] = useState<InventoryItem | null>(null);
  const [serialInput, setSerialInput] = useState('');
  const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>(loadInvoices);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [warehouseForm, setWarehouseForm] = useState({ id: 0, name: '', type: 'real' as 'real' | 'virtual', address: '', description: '', active: true });
  const [warehouseAddressLoading, setWarehouseAddressLoading] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState<Partial<PurchaseInvoice>>({ number: '', date: new Date().toISOString().split('T')[0], supplierId: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
  const [draftInvoice, setDraftInvoice] = useState<Partial<PurchaseInvoice> | null>(null);
  const [editingProductItem, setEditingProductItem] = useState<number | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<PurchaseInvoice | null>(null);
  const [viewingExpenseInvoice, setViewingExpenseInvoice] = useState<ExpenseInvoice | null>(null);
  const [viewingTransferInvoice, setViewingTransferInvoice] = useState<TransferInvoice | null>(null);
  const [_hasChanges, setHasChanges] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [productPickerSearch, setProductPickerSearch] = useState('');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierForm, setSupplierForm] = useState({ id: 0, name: '', inn: '', phone: '', email: '', active: true });
  const [supplierInnLoading, setSupplierInnLoading] = useState(false);
  const [inventoryFilter, setInventoryFilter] = useState<number | 'all'>('all');
  const [inventorySortBy, setInventorySortBy] = useState<'name' | 'warehouse' | 'quantity' | 'reserved' | 'price' | 'sum' | null>(null);
  const [inventorySortOrder, setInventorySortOrder] = useState<'asc' | 'desc'>('asc');
  const [warehouseSortBy, setWarehouseSortBy] = useState<'name' | 'type' | 'address' | 'description' | null>(null);
  const [warehouseSortOrder, setWarehouseSortOrder] = useState<'asc' | 'desc'>('asc');
  const [supplierSortBy, setSupplierSortBy] = useState<'name' | 'inn' | 'phone' | 'email' | null>(null);
  const [supplierSortOrder, setSupplierSortOrder] = useState<'asc' | 'desc'>('asc');
  const [inventoryView, setInventoryView] = useState<'horizontal' | 'vertical'>(() => {
    try {
      const v = localStorage.getItem('upcrm-warehouse-products-view');
      return v === 'vertical' ? 'vertical' : 'horizontal';
    } catch {
      return 'horizontal';
    }
  });
  const [showSerialModal, setShowSerialModal] = useState(false);
  const [serialItemId, setSerialItemId] = useState<number | null>(null);
  const [serialNumbers, setSerialNumbers] = useState<string[]>([]);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState<Partial<ExpenseInvoice>>({ number: '', date: new Date().toISOString().split('T')[0], reason: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
  const [expenseInvoices, setExpenseInvoices] = useState<ExpenseInvoice[]>(loadExpenseInvoices);
  const [showExpenseProductPicker, setShowExpenseProductPicker] = useState(false);
  const [expenseProductSearch, setExpenseProductSearch] = useState('');
  const [showExpenseSerialModal, setShowExpenseSerialModal] = useState(false);
  const [expenseSerialItemId, setExpenseSerialItemId] = useState<number | null>(null);
  const [expenseSerialNumbers, setExpenseSerialNumbers] = useState<string[]>([]);
  const [showTransferSerialModal, setShowTransferSerialModal] = useState(false);
  const [transferSerialItemId, setTransferSerialItemId] = useState<number | null>(null);
  const [transferSerialNumbers, setTransferSerialNumbers] = useState<string[]>([]);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState<Partial<TransferInvoice>>({ number: '', date: new Date().toISOString().split('T')[0], fromWarehouseId: undefined, toWarehouseId: undefined, items: [], status: 'draft' });
  const [draftTransferForm, setDraftTransferForm] = useState<Partial<TransferInvoice> | null>(null);
  const [transferInvoices, setTransferInvoices] = useState<TransferInvoice[]>(loadTransferInvoices);
  const [showTransferProductPicker, setShowTransferProductPicker] = useState(false);
  const [transferProductSearch, setTransferProductSearch] = useState('');
  const [inventoryDocs, setInventoryDocs] = useState<InventoryDoc[]>(loadInventoryDocs);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [inventoryForm, setInventoryForm] = useState<Partial<InventoryDoc>>({});
  const [viewingInventoryDoc, setViewingInventoryDoc] = useState<InventoryDoc | null>(null);
  const [showInventorySerialModal, setShowInventorySerialModal] = useState(false);
  const [inventorySerialItemId, setInventorySerialItemId] = useState<number | null>(null);
  const [inventorySerialNumbers, setInventorySerialNumbers] = useState<string[]>([]);
  const [inventoryHasChanges, setInventoryHasChanges] = useState(false);
  const [spentSerials, setSpentSerials] = useState<SpentSerialRecord[]>(loadSpentSerials);
  const [docSearch, setDocSearch] = useState('');
  const [docSortBy, setDocSortBy] = useState<string>('');
  const [docSortOrder, setDocSortOrder] = useState<'asc' | 'desc'>('asc');

  const handleDocSort = (field: string) => {
    if (docSortBy === field) {
      setDocSortOrder(docSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setDocSortBy(field);
      setDocSortOrder('desc');
    }
  };

  const handleInventorySort = (field: 'name' | 'warehouse' | 'quantity' | 'reserved' | 'price' | 'sum') => {
    if (inventorySortBy === field) {
      setInventorySortOrder(inventorySortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setInventorySortBy(field);
      setInventorySortOrder('asc');
    }
  };

  const handleWarehouseSort = (field: 'name' | 'type' | 'address' | 'description') => {
    if (warehouseSortBy === field) {
      setWarehouseSortOrder(warehouseSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setWarehouseSortBy(field);
      setWarehouseSortOrder('asc');
    }
  };

  const handleSupplierSort = (field: 'name' | 'inn' | 'phone' | 'email') => {
    if (supplierSortBy === field) {
      setSupplierSortOrder(supplierSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSupplierSortBy(field);
      setSupplierSortOrder('asc');
    }
  };

  useEffect(() => {
    const se = localStorage.getItem('upcrm-employees');
    if (se) setEmployees(JSON.parse(se).filter((e: Employee) => !e.archive).map((e: Employee) => ({ id: e.id, name: e.name, position: e.position || '' })));
    const sp = localStorage.getItem('upcrm-products');
    if (sp) {
      const p = JSON.parse(sp);
      const all = p.filter((x: Product) => !x.archive && x.type === 'product');
      const g = p.filter((x: Product) => !x.archive && x.type === 'group');
      setProducts(all.map((x: Product) => {
        const grp = g.find((y: Product) => y.id === x.groupId);
        return { id: x.id, name: x.name, unit: x.unit || 'шт', price: x.price || 0, groupId: x.groupId, groupName: grp?.name };
      }));
    }
  }, []);

  useEffect(() => { localStorage.setItem('upcrm-purchase-invoices', JSON.stringify(purchaseInvoices)); }, [purchaseInvoices]);
  useEffect(() => { localStorage.setItem('upcrm-inventory', JSON.stringify(inventory)); }, [inventory]);
  useEffect(() => { localStorage.setItem('upcrm-warehouses', JSON.stringify(warehouses)); }, [warehouses]);
  useEffect(() => { localStorage.setItem('upcrm-warehouse-products-view', inventoryView); }, [inventoryView]);
  useEffect(() => { localStorage.setItem('upcrm-suppliers', JSON.stringify(suppliers)); }, [suppliers]);
  useEffect(() => { localStorage.setItem('upcrm-expense-invoices', JSON.stringify(expenseInvoices)); }, [expenseInvoices]);
  useEffect(() => { localStorage.setItem('upcrm-transfer-invoices', JSON.stringify(transferInvoices)); }, [transferInvoices]);
  useEffect(() => { localStorage.setItem('upcrm-inventory-docs', JSON.stringify(inventoryDocs)); }, [inventoryDocs]);
  useEffect(() => { localStorage.setItem('upcrm-spent-serials', JSON.stringify(spentSerials)); }, [spentSerials]);

  const handleWarehouseAddressSearch = async (q: string) => {
    if (q.length < 3) return;
    setWarehouseAddressLoading(true);
    try {
      const r = await fetch('http://localhost:3001/api/dadata/address', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q })
      });
      const d = await r.json();
      const dl = document.getElementById('warehouse-address-suggestions');
      if (dl) {
        dl.innerHTML = '';
        (d.suggestions || []).forEach((s: any) => {
          const o = document.createElement('option');
          o.value = s.value;
          dl.appendChild(o);
        });
      }
    } catch { }
    setWarehouseAddressLoading(false);
  };

  const handleSupplierInnSearch = async () => {
    const inn = supplierForm.inn?.replace(/\s/g, '');
    if (inn && inn.length >= 10 && inn.length <= 12) {
      setSupplierInnLoading(true);
      try {
        const response = await fetch('http://localhost:3001/api/dadata/party', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: inn })
        });
        
        if (!response.ok) {
          setSupplierInnLoading(false);
          return;
        }
        
        const data = await response.json();
        
        if (data.suggestions && data.suggestions.length > 0) {
          const party = data.suggestions[0].data;
          
          let companyName = '';
          if (party.fio) {
            companyName = `${party.fio.surname || ''} ${party.fio.name || ''} ${party.fio.patronymic || ''}`.trim();
          } else if (party.name) {
            companyName = party.name.full || party.name.short || '';
          }
          
          setSupplierForm(prev => ({
            ...prev,
            name: companyName || prev.name,
            phone: party.phone || prev.phone,
            email: party.email || prev.email
          }));
        }
      } catch { }
      setSupplierInnLoading(false);
    }
  };

  useEffect(() => { localStorage.setItem('upcrm-expense-invoices', JSON.stringify(expenseInvoices)); }, [expenseInvoices]);
  useEffect(() => { localStorage.setItem('upcrm-inventory', JSON.stringify(inventory)); }, [inventory]);

  const saveInventoryDoc = () => {
    if (!inventoryForm.warehouseId) { alert('Выберите склад'); return; }
    const wh = warehouses.find(w => w.id === inventoryForm.warehouseId);
    const emp = employees.find(e => e.id === inventoryForm.responsibleId);
    const number = inventoryForm.number || `ИН-${Date.now()}`;
    if (inventoryForm.id) {
      setInventoryDocs(inventoryDocs.map(d => d.id === inventoryForm.id ? { ...d, number, date: inventoryForm.date || d.date, warehouseId: inventoryForm.warehouseId!, warehouseName: wh?.name || d.warehouseName, responsibleId: inventoryForm.responsibleId, responsibleName: emp?.name, items: inventoryForm.items || [] } : d));
    } else {
      const newDoc: InventoryDoc = {
        id: Date.now(),
        number,
        date: inventoryForm.date || new Date().toISOString().split('T')[0],
        warehouseId: inventoryForm.warehouseId!,
        warehouseName: wh?.name || '',
        responsibleId: inventoryForm.responsibleId,
        responsibleName: emp?.name,
        items: inventoryForm.items || [],
        status: 'draft',
        createdAt: new Date().toISOString()
      };
      setInventoryDocs([...inventoryDocs, newDoc]);
      setInventoryForm({ ...inventoryForm, id: newDoc.id, number });
    }
    setInventoryHasChanges(false);
    alert('Документ сохранён');
  };

  const conductInventoryDoc = (doc?: InventoryDoc) => {
    const d = doc || inventoryForm;
    if (!d.id || !d.warehouseId) { alert('Документ не найден'); return; }
    if (!confirm('Провести инвентаризацию? Фактические остатки будут записаны на склад.')) return;
    const newInventory = [...inventory];
    const wh = warehouses.find(w => w.id === d.warehouseId);
    const invoiceId = d.id || Date.now();
    const existingSpentForInvoice = spentSerials.filter(s => s.invoiceId === invoiceId);
    const existingSerials = new Set(existingSpentForInvoice.flatMap(s => s.serialNumbers));
    const spentRecords: SpentSerialRecord[] = [];
    (d.items || []).forEach(item => {
      const idx = newInventory.findIndex(i => i.productId === item.productId && i.warehouseId === d.warehouseId);
      if (idx >= 0) {
        if (item.discrepancy < 0) {
          const serialsToSpent = (item.serialNumbers || []).filter(sn => !existingSerials.has(sn));
          if (serialsToSpent.length > 0) {
            const currentSerials = newInventory[idx].serialNumbers || [];
            const remainingSerials = currentSerials.filter(sn => !serialsToSpent.includes(sn));
            newInventory[idx] = { ...newInventory[idx], quantity: item.actualQty, serialNumbers: remainingSerials };
            spentRecords.push({
              id: Date.now() + Math.random(),
              productId: item.productId,
              productName: item.productName,
              serialNumbers: serialsToSpent,
              date: d.date || new Date().toISOString().split('T')[0],
              reason: 'Инвентаризация (недостача)',
              quantity: Math.abs(item.discrepancy),
              warehouseName: wh?.name || '',
              invoiceId: invoiceId
            });
          } else {
            newInventory[idx] = { ...newInventory[idx], quantity: item.actualQty };
          }
        } else if (item.discrepancy > 0) {
          newInventory[idx] = { ...newInventory[idx], quantity: item.actualQty, serialNumbers: [...(newInventory[idx].serialNumbers || []), ...(item.serialNumbers || [])] };
        } else {
          newInventory[idx] = { ...newInventory[idx], quantity: item.actualQty };
        }
      } else if (item.actualQty > 0) {
        newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.actualQty, reserved: 0, warehouseId: d.warehouseId!, price: 0, serialNumbers: item.serialNumbers || [] });
      }
    });
    setInventory(newInventory);
    if (spentRecords.length > 0) {
      setSpentSerials([...spentSerials, ...spentRecords]);
    }
    setInventoryDocs(inventoryDocs.map(inv => inv.id === d.id ? { ...inv, status: 'confirmed' as const } : inv));
    if (!doc) setInventoryForm({ ...inventoryForm, status: 'confirmed' });
    logAction('Проведена инвентаризация', {
      number: d.number,
      warehouse: wh?.name,
      items_count: d.items.length,
      spent_serials: spentRecords.length
    });
    alert('Инвентаризация проведена!');
  };

  const unconductInventoryDoc = () => {
    if (!inventoryForm.id) { alert('Документ не найден'); return; }
    if (!confirm('Распровести инвентаризацию?')) return;
    setInventoryDocs(inventoryDocs.map(inv => inv.id === inventoryForm.id ? { ...inv, status: 'draft' as const } : inv));
    setSpentSerials(spentSerials.filter(s => s.invoiceId !== inventoryForm.id));
    setInventoryForm({ ...inventoryForm, status: 'draft' });
    alert('Инвентаризация распроведена');
  };

  return (
    <div className="module-page">
      <h1>Склад</h1>
      <p className="module-subtitle">Журнал движения товаров</p>

      <div style={{ display: 'flex', gap: '4px', marginBottom: '24px', background: 'var(--hover-bg)', padding: '6px', borderRadius: '14px', border: '1px solid var(--sidebar-border)' }}>
        <button className={`tab ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')} style={{ flex: 1, justifyContent: 'center' }}>
          <i className="fas fa-file-alt"></i> Документы <span style={{ background: 'rgba(255,255,255,0.12)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px', marginLeft: '4px' }}>{purchaseInvoices.length + expenseInvoices.length + transferInvoices.length + inventoryDocs.length}</span>
        </button>
        <button className={`tab ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')} style={{ flex: 1, justifyContent: 'center' }}>
          <i className="fas fa-box"></i> Товары <span style={{ background: 'rgba(255,255,255,0.12)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px', marginLeft: '4px' }}>{inventory.length}</span>
        </button>
        <button className={`tab ${activeTab === 'warehouses' ? 'active' : ''}`} onClick={() => setActiveTab('warehouses')} style={{ flex: 1, justifyContent: 'center' }}>
          <i className="fas fa-warehouse"></i> Склады <span style={{ background: 'rgba(255,255,255,0.12)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px', marginLeft: '4px' }}>{warehouses.length}</span>
        </button>
        <button className={`tab ${activeTab === 'suppliers' ? 'active' : ''}`} onClick={() => setActiveTab('suppliers')} style={{ flex: 1, justifyContent: 'center' }}>
          <i className="fas fa-truck"></i> Поставщики <span style={{ background: 'rgba(255,255,255,0.12)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px', marginLeft: '4px' }}>{suppliers.length}</span>
        </button>
        <button className={`tab ${activeTab === 'archive' ? 'active' : ''}`} onClick={() => setActiveTab('archive')} style={{ flex: 1, justifyContent: 'center' }}>
          <i className="fas fa-archive"></i> Архив <span style={{ background: 'rgba(255,255,255,0.12)', padding: '1px 7px', borderRadius: '10px', fontSize: '11px', marginLeft: '4px' }}>{spentSerials.length}</span>
        </button>
      </div>

      {activeTab === 'documents' && (
        <div>
          {(() => {
            const totalDocs = purchaseInvoices.length + expenseInvoices.length + transferInvoices.length + inventoryDocs.length;
            const confirmedDocs = purchaseInvoices.filter(i => i.status === 'confirmed').length + expenseInvoices.filter(i => i.status === 'confirmed').length + transferInvoices.filter(i => i.status === 'confirmed').length;
            const draftDocs = totalDocs - confirmedDocs;
            const totalItems = inventory.reduce((s, i) => s + (i.quantity * (i.price || 0)), 0);
            return (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '20px' }}>
            <div style={{ background: 'var(--card-bg)', borderRadius: '14px', padding: '16px 20px', border: '1px solid var(--sidebar-border)', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Всего документов</span>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(59,130,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}><i className="fas fa-file-alt" style={{ fontSize: '14px' }}></i></div>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-primary)' }}>{totalDocs}</div>
            </div>
            <div style={{ background: 'var(--card-bg)', borderRadius: '14px', padding: '16px 20px', border: '1px solid var(--sidebar-border)', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Проведено</span>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(16,185,129,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}><i className="fas fa-check-circle" style={{ fontSize: '14px' }}></i></div>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 700, color: '#10b981' }}>{confirmedDocs}</div>
            </div>
            <div style={{ background: 'var(--card-bg)', borderRadius: '14px', padding: '16px 20px', border: '1px solid var(--sidebar-border)', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Черновики</span>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(245,158,11,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f59e0b' }}><i className="fas fa-pen" style={{ fontSize: '14px' }}></i></div>
              </div>
              <div style={{ fontSize: '28px', fontWeight: 700, color: '#f59e0b' }}>{draftDocs}</div>
            </div>
            <div style={{ background: 'var(--card-bg)', borderRadius: '14px', padding: '16px 20px', border: '1px solid var(--sidebar-border)', boxShadow: 'var(--shadow)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Остаток на складе</span>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(139,92,246,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6' }}><i className="fas fa-warehouse" style={{ fontSize: '14px' }}></i></div>
              </div>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#8b5cf6' }}>{totalItems >= 1000000 ? (totalItems / 1000000).toFixed(1).replace('.', ',') + 'M ₽' : totalItems >= 1000 ? (totalItems / 1000).toFixed(1).replace('.', ',') + 'K ₽' : totalItems.toLocaleString() + ' ₽'}</div>
            </div>
          </div>
            );
          })()}

          <div className="toolbar-row">
            <div className="search-box" style={{ width: '300px' }}>
              <input
                type="text"
                placeholder="Поиск..."
                value={docSearch}
                onChange={e => setDocSearch(e.target.value)}
                style={{ width: '100%', height: '36px', padding: '0 12px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--bg)', color: 'var(--text-primary)' }}
              />
            </div>
            <div style={{ marginLeft: 'auto' }} className="add-menu-container">
              <button className="btn btn-primary" onClick={() => setShowAddMenu(!showAddMenu)}>
                <i className="fas fa-plus"></i> Создать документ
              </button>
              {showAddMenu && (
                <div className="add-menu">
                  <button onClick={() => {
                    if (draftInvoice) setInvoiceForm(draftInvoice);
                    else setInvoiceForm({ number: '', date: new Date().toISOString().split('T')[0], supplierId: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                    setHasChanges(false);
                    setShowInvoiceModal(true);
                    setShowAddMenu(false);
                  }}>
                    <i className="fas fa-file-invoice"></i> Приходная накладная
                  </button>
                  <button onClick={() => {
                    setExpenseForm({ number: '', date: new Date().toISOString().split('T')[0], reason: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                    setShowExpenseModal(true);
                    setShowAddMenu(false);
                  }}>
                    <i className="fas fa-file-export"></i> Расходная накладная
                  </button>
                  <button onClick={() => {
                    if (draftTransferForm) setTransferForm(draftTransferForm);
                    else setTransferForm({ number: '', date: new Date().toISOString().split('T')[0], fromWarehouseId: undefined, toWarehouseId: undefined, items: [], status: 'draft' });
                    setShowTransferModal(true);
                    setShowAddMenu(false);
                  }}>
                    <i className="fas fa-exchange-alt"></i> Перемещение
                  </button>
                  <button onClick={() => {
                    setInventoryForm({ id: 0, number: '', date: new Date().toISOString().split('T')[0], warehouseId: undefined, items: [], status: 'draft' });
                    setInventoryHasChanges(false);
                    setShowInventoryModal(true);
                    setShowAddMenu(false);
                  }}>
                    <i className="fas fa-clipboard-list"></i> Инвентаризация
                  </button>
                </div>
              )}
            </div>
          </div>
          {(() => {
            const q = docSearch.toLowerCase();
            const filterBySearch = (inv: any) => {
              if (!q) return true;
              return (
                (inv.number || '').toLowerCase().includes(q) ||
                (inv.date || '').toLowerCase().includes(q) ||
                (inv.warehouseName || '').toLowerCase().includes(q) ||
                (inv.supplierName || '').toLowerCase().includes(q) ||
                (inv.responsibleName || '').toLowerCase().includes(q) ||
                (inv.reason || '').toLowerCase().includes(q) ||
                (inv.fromWarehouseName || '').toLowerCase().includes(q) ||
                (inv.toWarehouseName || '').toLowerCase().includes(q) ||
                (inv.items || []).some((i: any) => (i.productName || '').toLowerCase().includes(q))
              );
            };
            const TYPE_META: Record<string, { name: string; order: number }> = {
              purchase: { name: 'Приход', order: 0 },
              expense: { name: 'Расход', order: 1 },
              transfer: { name: 'Перемещение', order: 2 },
              inventory: { name: 'Инвентаризация', order: 3 }
            };
            const allDocsRaw = [
              ...purchaseInvoices.filter(filterBySearch).map(d => ({ ...d, _type: 'purchase' })),
              ...expenseInvoices.filter(filterBySearch).map(d => ({ ...d, _type: 'expense' })),
              ...transferInvoices.filter(filterBySearch).map(d => ({ ...d, _type: 'transfer' })),
              ...inventoryDocs.filter(filterBySearch).map(d => ({ ...d, _type: 'inventory' }))
            ];
            const getSortVal = (inv: any, field: string) => {
              switch (field) {
                case 'number': return inv.number || '';
                case 'date': return inv.date || '';
                case 'type': return TYPE_META[inv._type]?.name || '';
                case 'warehouse': return inv.warehouseName || inv.fromWarehouseName || '';
                case 'total': return inv.total || 0;
                default: return '';
              }
            };
            const sortedAllDocs = docSortBy
              ? [...allDocsRaw].sort((a, b) => {
                  const valA = getSortVal(a, docSortBy);
                  const valB = getSortVal(b, docSortBy);
                  if (typeof valA === 'number' && typeof valB === 'number') {
                    return docSortOrder === 'asc' ? valA - valB : valB - valA;
                  }
                  const cmp = String(valA) < String(valB) ? -1 : String(valA) > String(valB) ? 1 : 0;
                  return docSortOrder === 'asc' ? cmp : -cmp;
                })
              : [...allDocsRaw].sort((a, b) => (TYPE_META[a._type]?.order ?? 0) - (TYPE_META[b._type]?.order ?? 0));
            return (
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px' }}>№</th>
<th style={{ cursor: 'pointer' }} onClick={() => handleDocSort('number')}>Номер {docSortBy === 'number' ? (docSortOrder === 'asc' ? '▲' : '▼') : ''}</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleDocSort('date')}>Дата {docSortBy === 'date' ? (docSortOrder === 'asc' ? '▲' : '▼') : ''}</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleDocSort('type')}>Тип {docSortBy === 'type' ? (docSortOrder === 'asc' ? '▲' : '▼') : ''}</th>
                  <th>Статус</th>
                  <th style={{ cursor: 'pointer' }} onClick={() => handleDocSort('warehouse')}>Склад {docSortBy === 'warehouse' ? (docSortOrder === 'asc' ? '▲' : '▼') : ''}</th>
                  <th>Контрагент</th>
                  <th style={{ width: '80px' }}>Позиций</th>
                  <th style={{ cursor: 'pointer', width: '115px' }} onClick={() => handleDocSort('total')}>Сумма {docSortBy === 'total' ? (docSortOrder === 'asc' ? '▲' : '▼') : ''}</th>
                  <th style={{ width: '80px' }}>Действия</th>
                </tr>
              </thead>
              <tbody>
                {sortedAllDocs.map((inv: any, idx: number) => {
                  const meta = TYPE_META[inv._type];
                  const borderColor = inv._type === 'purchase' ? '#10b981' : inv._type === 'expense' ? '#ef4444' : inv._type === 'transfer' ? '#3b82f6' : '#f59e0b';
                  const badgeClass = inv._type === 'purchase' ? 'badge-success' : inv._type === 'expense' ? 'badge-danger' : inv._type === 'transfer' ? 'badge-info' : 'badge-warning';
                  const warehouseDisplay = inv._type === 'transfer'
                    ? `${inv.fromWarehouseName || warehouses.find(w => w.id === inv.fromWarehouseId)?.name || '-'} → ${inv.toWarehouseName || warehouses.find(w => w.id === inv.toWarehouseId)?.name || '-'}`
                    : inv.warehouseName || '-';
                  const counterpartyDisplay = inv._type === 'expense' ? (inv.reason || '-') : inv._type === 'inventory' ? (inv.responsibleName || '-') : inv._type === 'transfer' ? '—' : (inv.supplierName || '-');
                  return (
                  <tr key={`${inv._type}-${inv.id}`} style={{ borderLeft: `4px solid ${borderColor}` }}>
                    <td>{idx + 1}</td>
                    <td>{inv.number || '-'}</td>
                    <td>{inv.date}</td>
                    <td><span className={`badge ${badgeClass}`}>{meta?.name || inv._type}</span></td>
                    <td><span className="badge badge-info">{inv.status === 'draft' ? 'Черновик' : 'Проведён'}</span></td>
                    <td>{warehouseDisplay}</td>
                    <td>{counterpartyDisplay}</td>
                    <td>{inv.items?.length || 0}</td>
                    <td>{inv._type === 'inventory' ? '-' : `${(inv.total || 0).toLocaleString()} ₽`}</td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-icon" title="Просмотр" onClick={() => {
                          if (inv._type === 'purchase') setViewingInvoice(inv);
                          else if (inv._type === 'expense') setViewingExpenseInvoice(inv);
                          else if (inv._type === 'transfer') setViewingTransferInvoice(inv);
                          else setViewingInventoryDoc(inv);
                        }}>
                          <i className="fas fa-eye"></i>
                        </button>
                        <button className="btn-icon" title="Редактировать" onClick={() => {
                          if (inv._type === 'purchase') { setInvoiceForm(inv); setShowInvoiceModal(true); }
                          else if (inv._type === 'expense') { setExpenseForm(inv); setShowExpenseModal(true); }
                          else if (inv._type === 'transfer') { setTransferForm(inv); setShowTransferModal(true); }
                          else { setInventoryForm(inv); setInventoryHasChanges(false); setShowInventoryModal(true); }
                        }}>
                          <i className="fas fa-edit"></i>
                        </button>
                        <button className="btn-icon" title={inv.status === 'confirmed' ? 'Распровести' : 'Провести'} onClick={() => {
                          if (inv._type === 'purchase') {
                            if (inv.status === 'confirmed') {
                              const whId = inv.warehouseId || 1;
                              const items = inv.items || [];
                              const newInventory = inventory.map(item => {
                                const invItem = items.find((i: InvoiceItem) => i.productId === item.productId);
                                if (invItem && item.warehouseId === whId) {
                                  return { ...item, quantity: Math.max(0, item.quantity - invItem.quantity) };
                                }
                                return item;
                              }).filter(item => item.quantity > 0);
                              setInventory(newInventory);
                              setPurchaseInvoices(purchaseInvoices.map(i => i.id === inv.id ? { ...i, status: 'draft' as const } : i));
                            } else {
                              const whId = inv.warehouseId || 1;
                              const items = inv.items || [];
                              const newInventory = [...inventory];
                              items.forEach((item: InvoiceItem) => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                } else {
                                  newInventory.push({
                                    productId: item.productId,
                                    productName: item.productName,
                                    unit: item.unit,
                                    quantity: item.quantity,
                                    reserved: 0,
                                    warehouseId: whId,
                                    price: item.price,
                                    serialNumbers: item.serialNumbers || []
                                  });
                                }
                              });
                              setInventory(newInventory);
                              setPurchaseInvoices(purchaseInvoices.map(i => i.id === inv.id ? { ...i, status: 'confirmed' as const } : i));
                            }
                          } else if (inv._type === 'expense') {
                            if (inv.status === 'confirmed') {
                              const whId = inv.warehouseId || 1;
                              const items = inv.items || [];
                              const newInventory = [...inventory];
                              items.forEach((item: ExpenseInvoiceItem) => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                }
                              });
                              setInventory(newInventory);
                              setSpentSerials(spentSerials.filter(s => s.invoiceId !== inv.id));
                              setExpenseInvoices(expenseInvoices.map(i => i.id === inv.id ? { ...i, status: 'draft' as const } : i));
                            } else {
                              if (!inv.warehouseId) { alert('Выберите склад'); return; }
                              const whId = inv.warehouseId;
                              const items = inv.items || [];
                              for (const item of items) {
                                const invItem = inventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (!invItem || invItem.quantity < item.quantity) { alert(`Недостаточно товара "${item.productName}"`); return; }
                                if (item.serialNumbers && item.serialNumbers.length > 0) {
                                  const availableSerials = invItem.serialNumbers || [];
                                  for (const sn of item.serialNumbers) {
                                    if (!availableSerials.includes(sn)) { alert(`Серийный номер "${sn}" не найден на складе`); return; }
                                  }
                                }
                              }
                              const newInventory = inventory.map(item => {
                                const expItem = items.find((i: ExpenseInvoiceItem) => i.productId === item.productId);
                                if (expItem && item.warehouseId === whId) {
                                  let newSerials = item.serialNumbers || [];
                                  if (expItem.serialNumbers && expItem.serialNumbers.length > 0) {
                                    newSerials = (item.serialNumbers || []).filter(sn => !(expItem.serialNumbers || []).includes(sn));
                                  }
                                  return { ...item, quantity: Math.max(0, item.quantity - expItem.quantity), serialNumbers: newSerials };
                                }
                                return item;
                              }).filter(item => item.quantity > 0);
                              setInventory(newInventory);
                              const wh = warehouses.find(w => w.id === whId);
                              const existingSpentForInvoice = spentSerials.filter(s => s.invoiceId === inv.id);
                              const existingSerials = new Set(existingSpentForInvoice.flatMap((s: SpentSerialRecord) => s.serialNumbers));
                              const spentRecords: SpentSerialRecord[] = [];
                              items.forEach((item: ExpenseInvoiceItem) => {
                                if (item.serialNumbers && item.serialNumbers.length > 0) {
                                  const newSerials = item.serialNumbers.filter((sn: string) => !existingSerials.has(sn));
                                  if (newSerials.length > 0) {
                                    spentRecords.push({
                                      id: Date.now() + Math.random(),
                                      productId: item.productId,
                                      productName: item.productName,
                                      serialNumbers: newSerials,
                                      date: inv.date,
                                      reason: inv.reason || 'Прочее',
                                      quantity: item.quantity,
                                      warehouseName: wh?.name || '',
                                      invoiceId: inv.id
                                    });
                                  }
                                }
                              });
                              if (spentRecords.length > 0) {
                                setSpentSerials([...spentSerials, ...spentRecords]);
                              }
                              setExpenseInvoices(expenseInvoices.map(i => i.id === inv.id ? { ...i, status: 'confirmed' as const } : i));
                            }
                          } else if (inv._type === 'transfer') {
                            if (inv.status === 'confirmed') {
                              const whId = inv.fromWarehouseId || 1;
                              const items = inv.items || [];
                              const newInventory = [...inventory];
                              items.forEach((item: TransferItem) => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                } else {
                                  newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.quantity, reserved: 0, warehouseId: whId, price: item.price || 0, serialNumbers: item.serialNumbers || [] });
                                }
                              });
                              items.forEach((item: TransferItem) => {
                                const destItem = newInventory.find(i => i.productId === item.productId && i.warehouseId === inv.toWarehouseId);
                                if (destItem) {
                                  destItem.quantity = Math.max(0, destItem.quantity - item.quantity);
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    destItem.serialNumbers = (destItem.serialNumbers || []).filter(sn => !(item.serialNumbers || []).includes(sn));
                                  }
                                }
                              });
                              setInventory(newInventory);
                              setTransferInvoices(transferInvoices.map(i => i.id === inv.id ? { ...i, status: 'draft' as const } : i));
                            } else {
                              if (!inv.fromWarehouseId) { alert('Выберите склад отправитель'); return; }
                              if (!inv.toWarehouseId) { alert('Выберите склад получатель'); return; }
                              const fromWhId = inv.fromWarehouseId;
                              const items = inv.items || [];
                              for (const item of items) {
                                const invItem = inventory.find(i => i.productId === item.productId && i.warehouseId === fromWhId);
                                if (!invItem || invItem.quantity < item.quantity) { alert(`Недостаточно товара "${item.productName}"`); return; }
                                if (item.serialNumbers && item.serialNumbers.length > 0) {
                                  const availableSerials = invItem.serialNumbers || [];
                                  for (const sn of item.serialNumbers) {
                                    if (!availableSerials.includes(sn)) { alert(`Серийный номер "${sn}" не найден на складе`); return; }
                                  }
                                }
                              }
                              const newInventory = inventory.map(item => {
                                const transferItem = items.find((i: TransferItem) => i.productId === item.productId);
                                if (transferItem && item.warehouseId === fromWhId) {
                                  let newSerials = item.serialNumbers || [];
                                  if (transferItem.serialNumbers && transferItem.serialNumbers.length > 0) {
                                    newSerials = (item.serialNumbers || []).filter(sn => !(transferItem.serialNumbers || []).includes(sn));
                                  }
                                  return { ...item, quantity: Math.max(0, item.quantity - transferItem.quantity), serialNumbers: newSerials };
                                }
                                return item;
                              }).filter(item => item.quantity > 0);
                              items.forEach((item: TransferItem) => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === inv.toWarehouseId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                }
                                else { newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.quantity, reserved: 0, warehouseId: inv.toWarehouseId!, price: item.price || 0, serialNumbers: item.serialNumbers || [] }); }
                              });
                              const calculatedTotal = inv.items.reduce((s: number, i: TransferItem) => s + i.total, 0);
                              setInventory(newInventory);
                              setTransferInvoices(transferInvoices.map(i => i.id === inv.id ? { ...i, total: calculatedTotal, status: 'confirmed' as const } : i));
                            }
                          } else if (inv._type === 'inventory') {
                            if (inv.status === 'confirmed') {
                              setInventoryDocs(inventoryDocs.map(i => i.id === inv.id ? { ...i, status: 'draft' as const } : i));
                              setSpentSerials(spentSerials.filter(s => s.invoiceId !== inv.id));
                            } else {
                              if (!confirm('Провести инвентаризацию? Фактические остатки будут записаны на склад.')) return;
                              const newInventory = [...inventory];
                              const wh = warehouses.find(w => w.id === inv.warehouseId);
                              const invoiceId = inv.id;
                              const existingSpentForInvoice = spentSerials.filter(s => s.invoiceId === invoiceId);
                              const existingSerials = new Set(existingSpentForInvoice.flatMap((s: SpentSerialRecord) => s.serialNumbers));
                              const spentRecords: SpentSerialRecord[] = [];
                              inv.items.forEach((item: InventoryDocItem) => {
                                const i2 = newInventory.findIndex(i => i.productId === item.productId && i.warehouseId === inv.warehouseId);
                                if (i2 >= 0) {
                                  if (item.discrepancy < 0) {
                                    const serialsToSpent = (item.serialNumbers || []).filter(sn => !existingSerials.has(sn));
                                    if (serialsToSpent.length > 0) {
                                      const currentSerials = newInventory[i2].serialNumbers || [];
                                      const remainingSerials = currentSerials.filter(sn => !serialsToSpent.includes(sn));
                                      newInventory[i2] = { ...newInventory[i2], quantity: item.actualQty, serialNumbers: remainingSerials };
                                      spentRecords.push({
                                        id: Date.now() + Math.random(),
                                        productId: item.productId,
                                        productName: item.productName,
                                        serialNumbers: serialsToSpent,
                                        date: inv.date,
                                        reason: 'Инвентаризация (недостача)',
                                        quantity: Math.abs(item.discrepancy),
                                        warehouseName: wh?.name || '',
                                        invoiceId: invoiceId
                                      });
                                    } else {
                                      newInventory[i2] = { ...newInventory[i2], quantity: item.actualQty };
                                    }
                                  } else if (item.discrepancy > 0) {
                                    newInventory[i2] = { ...newInventory[i2], quantity: item.actualQty, serialNumbers: [...(newInventory[i2].serialNumbers || []), ...(item.serialNumbers || [])] };
                                  } else {
                                    newInventory[i2] = { ...newInventory[i2], quantity: item.actualQty };
                                  }
                                } else if (item.actualQty > 0) {
                                  newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.actualQty, reserved: 0, warehouseId: inv.warehouseId, price: 0, serialNumbers: item.serialNumbers || [] });
                                }
                              });
                              setInventory(newInventory);
                              if (spentRecords.length > 0) {
                                setSpentSerials([...spentSerials, ...spentRecords]);
                              }
                              setInventoryDocs(inventoryDocs.map(i => i.id === inv.id ? { ...i, status: 'confirmed' as const } : i));
                            }
                          }
                        }}>
                          <i className={`fas ${inv.status === 'confirmed' ? 'fa-undo' : 'fa-check'}`}></i>
                        </button>
                        <button className="btn-icon delete" title="Удалить" onClick={() => {
                          if (inv._type === 'purchase') {
                            const invToDelete = purchaseInvoices.find(i => i.id === inv.id);
                            if (invToDelete && invToDelete.status === 'confirmed') {
                              const whId = invToDelete.warehouseId || 1;
                              const items = invToDelete.items || [];
                              const newInventory = inventory.map(item => {
                                const invItem = items.find(i => i.productId === item.productId && item.warehouseId === whId);
                                if (invItem) {
                                  return { ...item, quantity: Math.max(0, item.quantity - invItem.quantity) };
                                }
                                return item;
                              }).filter(item => item.quantity > 0);
                              setInventory(newInventory);
                            }
                            setPurchaseInvoices(purchaseInvoices.filter(i => i.id !== inv.id));
                          } else if (inv._type === 'expense') {
                            const invToDelete = expenseInvoices.find(i => i.id === inv.id);
                            if (invToDelete && invToDelete.status === 'confirmed') {
                              const whId = invToDelete.warehouseId || 1;
                              const items = invToDelete.items || [];
                              const newInventory = [...inventory];
                              items.forEach(item => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                }
                              });
                              setInventory(newInventory);
                              setSpentSerials(spentSerials.filter(s => s.invoiceId !== inv.id));
                            }
                            setExpenseInvoices(expenseInvoices.filter(i => i.id !== inv.id));
                          } else if (inv._type === 'transfer') {
                            const invToDelete = transferInvoices.find(i => i.id === inv.id);
                            if (invToDelete && invToDelete.status === 'confirmed') {
                              const whId = invToDelete.fromWarehouseId || 1;
                              const items = invToDelete.items || [];
                              const newInventory = [...inventory];
                              items.forEach(item => {
                                const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                                if (existing) {
                                  existing.quantity += item.quantity;
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                                  }
                                } else {
                                  newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.quantity, reserved: 0, warehouseId: whId, price: item.price || 0, serialNumbers: item.serialNumbers || [] });
                                }
                              });
                              items.forEach(item => {
                                const destItem = newInventory.find(i => i.productId === item.productId && i.warehouseId === invToDelete.toWarehouseId);
                                if (destItem) {
                                  destItem.quantity = Math.max(0, destItem.quantity - item.quantity);
                                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                                    destItem.serialNumbers = (destItem.serialNumbers || []).filter(sn => !(item.serialNumbers || []).includes(sn));
                                  }
                                }
                              });
                              setInventory(newInventory);
                            }
                            setTransferInvoices(transferInvoices.filter(i => i.id !== inv.id));
                          } else if (inv._type === 'inventory') {
                            if (inv.status === 'confirmed') {
                              if (!confirm('Документ проведён. При удалении остатки на складе не изменятся. Продолжить?')) return;
                            }
                            setInventoryDocs(inventoryDocs.filter(i => i.id !== inv.id));
                          }
                        }}>
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
                {sortedAllDocs.length === 0 && (
                  <tr><td colSpan={9} className="empty-row">Документы не найдены</td></tr>
                )}
              </tbody>
            </table>
          </div>
            );
          })()}
        </div>
      )}

{activeTab === 'products' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ width: '240px', marginBottom: 0 }}>
              <select value={inventoryFilter} onChange={e => setInventoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', fontSize: '14px', width: '100%' }}>
                <option value="all">Все склады</option>
                {warehouses.filter(w => w.active).map(w => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {(() => {
                const filtered = inventory.filter(item => inventoryFilter === 'all' || item.warehouseId === inventoryFilter);
                const totalQty = filtered.reduce((s, i) => s + i.quantity, 0);
                const totalSum = filtered.reduce((s, i) => s + i.quantity * (i.price || 0), 0);
                return `${filtered.length} товаров · ${totalQty} ед. · на сумму ${totalSum.toLocaleString()} ₽`;
              })()}
            </span>
            <div style={{ marginLeft: 'auto', display: 'inline-flex', background: 'var(--hover-bg)', borderRadius: '10px', padding: '3px', border: '1px solid var(--border)' }} role="group" aria-label="Режим отображения">
              <button
                type="button"
                onClick={() => setInventoryView('horizontal')}
                title="Горизонтально (карточки)"
                aria-label="Горизонтальный вид"
                style={{
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  background: inventoryView === 'horizontal' ? 'var(--card-bg)' : 'transparent',
                  color: inventoryView === 'horizontal' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  boxShadow: inventoryView === 'horizontal' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s',
                  fontSize: '14px',
                }}
              >
                <i className="fas fa-th-large"></i>
              </button>
              <button
                type="button"
                onClick={() => setInventoryView('vertical')}
                title="Вертикально (таблица)"
                aria-label="Вертикальный вид"
                style={{
                  padding: '7px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  background: inventoryView === 'vertical' ? 'var(--card-bg)' : 'transparent',
                  color: inventoryView === 'vertical' ? 'var(--accent-primary)' : 'var(--text-muted)',
                  boxShadow: inventoryView === 'vertical' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  transition: 'all 0.15s',
                  fontSize: '14px',
                }}
              >
                <i className="fas fa-list"></i>
              </button>
            </div>
          </div>

          {inventory.filter(item => inventoryFilter === 'all' || item.warehouseId === inventoryFilter).length === 0 ? (
            <div style={{ background: 'var(--card-bg)', borderRadius: '20px', border: '1px solid var(--sidebar-border)', padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <i className="fas fa-boxes" style={{ fontSize: '40px', marginBottom: '12px', display: 'block' }}></i>
              <div style={{ fontSize: '16px', fontWeight: 500, marginBottom: '4px' }}>Нет товаров на складе</div>
              <div style={{ fontSize: '13px' }}>Добавьте товары через приходную накладную</div>
            </div>
          ) : inventoryView === 'horizontal' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '14px' }}>
              {inventory.filter(item => inventoryFilter === 'all' || item.warehouseId === inventoryFilter).map((item) => {
                const sum = item.quantity * (item.price || 0);
                const wh = warehouses.find(w => w.id === item.warehouseId);
                const qtyColor = item.quantity <= 3 ? '#ef4444' : item.quantity <= 10 ? '#f59e0b' : '#10b981';
                return (
                  <div key={`${item.productId}-${item.warehouseId}`} onClick={() => setViewingProduct(item)} style={{ background: 'var(--card-bg)', borderRadius: '16px', border: '1px solid var(--sidebar-border)', padding: '16px', boxShadow: 'var(--shadow)', display: 'flex', flexDirection: 'column', gap: '10px', transition: 'all 0.2s', cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', flex: 1, lineHeight: 1.3 }}>{item.productName}</div>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: qtyColor, marginLeft: '8px', marginTop: '4px', flexShrink: 0 }} title={`Остаток: ${item.quantity}`}></div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      <i className="fas fa-warehouse" style={{ marginRight: '4px' }}></i> {wh?.name || 'Без склада'}
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Остаток</div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: qtyColor }}>{item.quantity} {item.unit}</div>
                      </div>
                      {item.reserved > 0 && (
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Резерв</div>
                          <div style={{ fontSize: '15px', fontWeight: 700, color: '#f59e0b' }}>{item.reserved} {item.unit}</div>
                        </div>
                      )}
                    </div>
                    <div style={{ borderTop: '1px solid var(--divider)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Цена</div>
                        <div style={{ fontSize: '14px', fontWeight: 600 }}>{(item.price || 0).toLocaleString()} ₽</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '2px' }}>Сумма</div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-primary)' }}>{sum.toLocaleString()} ₽</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="table-card">
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '40px', textAlign: 'center' }}>№</th>
                    <th style={{ textAlign: 'left', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('name')}>
                      Товар {inventorySortBy === 'name' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'left', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('warehouse')}>
                      Склад {inventorySortBy === 'warehouse' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('quantity')}>
                      Остаток {inventorySortBy === 'quantity' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('reserved')}>
                      Резерв {inventorySortBy === 'reserved' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('price')}>
                      Цена {inventorySortBy === 'price' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                    <th style={{ textAlign: 'right', cursor: 'pointer', userSelect: 'none' }} onClick={() => handleInventorySort('sum')}>
                      Сумма {inventorySortBy === 'sum' ? (inventorySortOrder === 'asc' ? '▲' : '▼') : ''}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const filtered = inventory.filter(item => inventoryFilter === 'all' || item.warehouseId === inventoryFilter);
                    if (!inventorySortBy) return filtered;
                    const getSortVal = (item: InventoryItem): string | number => {
                      switch (inventorySortBy) {
                        case 'name': return item.productName.toLowerCase();
                        case 'warehouse': return (warehouses.find(w => w.id === item.warehouseId)?.name || '').toLowerCase();
                        case 'quantity': return item.quantity;
                        case 'reserved': return item.reserved;
                        case 'price': return item.price || 0;
                        case 'sum': return item.quantity * (item.price || 0);
                      }
                    };
                    return [...filtered].sort((a, b) => {
                      const va = getSortVal(a);
                      const vb = getSortVal(b);
                      if (typeof va === 'number' && typeof vb === 'number') {
                        return inventorySortOrder === 'asc' ? va - vb : vb - va;
                      }
                      const cmp = String(va).localeCompare(String(vb));
                      return inventorySortOrder === 'asc' ? cmp : -cmp;
                    });
                  })().map((item, idx) => {
                    const sum = item.quantity * (item.price || 0);
                    const wh = warehouses.find(w => w.id === item.warehouseId);
                    const qtyColor = item.quantity <= 3 ? '#ef4444' : item.quantity <= 10 ? '#f59e0b' : '#10b981';
                    return (
                      <tr key={`${item.productId}-${item.warehouseId}`} onClick={() => setViewingProduct(item)} style={{ cursor: 'pointer' }}>
                        <td style={{ textAlign: 'center', color: 'var(--text-muted)', fontWeight: 500 }}>{idx + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: qtyColor, flexShrink: 0 }} title={`Остаток: ${item.quantity}`}></div>
                            <span style={{ fontWeight: 500 }}>{item.productName}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{wh?.name || '—'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600, color: qtyColor }}>{item.quantity} {item.unit}</td>
                        <td style={{ textAlign: 'right', color: item.reserved > 0 ? '#f59e0b' : 'var(--text-muted)' }}>{item.reserved || 0}</td>
                        <td style={{ textAlign: 'right' }}>{(item.price || 0).toLocaleString()} ₽</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--accent-primary)' }}>{sum.toLocaleString()} ₽</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {(() => {
            const filtered = inventory.filter(item => inventoryFilter === 'all' || item.warehouseId === inventoryFilter);
            const totalSum = filtered.reduce((s, i) => s + i.quantity * (i.price || 0), 0);
            return filtered.length > 0 ? (
              <div style={{ marginTop: '16px', background: '#22c55e', color: 'white', borderRadius: '12px', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Итого по складу</span>
                <span style={{ fontWeight: 700, fontSize: '16px' }}>{totalSum.toLocaleString()} ₽</span>
              </div>
            ) : null;
          })()}
        </div>
      )}

      {viewingProduct && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Карточка товара</h3>
              <button className="modal-close" onClick={() => { setViewingProduct(null); setSerialInput(''); }}>&times;</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Наименование</div>
                <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)' }}>{viewingProduct.productName}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Склад</div>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>
                    <i className="fas fa-warehouse" style={{ marginRight: '6px', color: 'var(--text-muted)' }}></i>
                    {warehouses.find(w => w.id === viewingProduct.warehouseId)?.name || '—'}
                  </div>
                </div>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Единица</div>
                  <div style={{ fontSize: '14px', fontWeight: 600 }}>{viewingProduct.unit || 'шт'}</div>
                </div>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Остаток</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: viewingProduct.quantity <= 3 ? '#ef4444' : viewingProduct.quantity <= 10 ? '#f59e0b' : '#10b981' }}>
                    {viewingProduct.quantity} <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500 }}>{viewingProduct.unit || 'шт'}</span>
                  </div>
                </div>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Резерв</div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: viewingProduct.reserved > 0 ? '#f59e0b' : 'var(--text-muted)' }}>
                    {viewingProduct.reserved || 0} <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 500 }}>{viewingProduct.unit || 'шт'}</span>
                  </div>
                </div>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Цена</div>
                  <div style={{ fontSize: '16px', fontWeight: 600 }}>{(viewingProduct.price || 0).toLocaleString()} ₽</div>
                </div>
                <div style={{ background: 'var(--hover-bg)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Сумма</div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--accent-primary)' }}>{(viewingProduct.quantity * (viewingProduct.price || 0)).toLocaleString()} ₽</div>
                </div>
              </div>
              {(() => {
                const taskSerials = loadTaskSerialsForProduct(viewingProduct.productId, viewingProduct.warehouseId);
                const invSerials = viewingProduct.serialNumbers || [];
                const orphanSerials = taskSerials.filter(ts => !invSerials.includes(ts.serial));
                const usedInvSerials = taskSerials.filter(ts => invSerials.includes(ts.serial));
                const freeCount = invSerials.length - usedInvSerials.length;
                const reservedCount = usedInvSerials.length;
                return (
                  <div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <span>Серийные номера</span>
                      <span style={{ display: 'inline-flex', gap: '6px' }}>
                        <span style={{ background: '#d1fae5', color: '#065f46', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 600 }}>Свободно: {freeCount}</span>
                        <span style={{ background: '#fef3c7', color: '#92400e', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 600 }}>В резерве: {reservedCount}</span>
                        {orphanSerials.length > 0 && (
                          <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 600 }}>Orphan: {orphanSerials.length}</span>
                        )}
                      </span>
                    </div>

                    {invSerials.length === 0 ? (
                      <div style={{ background: 'var(--hover-bg)', borderRadius: '10px', padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                        <i className="fas fa-barcode" style={{ fontSize: '24px', display: 'block', marginBottom: '6px', opacity: 0.4 }}></i>
                        Нет серийных номеров на складе
                      </div>
                    ) : (
                      <div style={{ background: 'var(--hover-bg)', borderRadius: '10px', padding: '10px', maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {invSerials.map((sn, idx) => {
                          const inTask = taskSerials.find(ts => ts.serial === sn);
                          return (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', background: 'var(--card-bg)', borderRadius: '8px', fontSize: '13px', fontFamily: 'monospace' }}>
                              <span style={{ color: 'var(--text-muted)', fontSize: '11px', minWidth: '24px' }}>#{idx + 1}</span>
                              <span style={{ flex: 1, fontWeight: 500 }}>{sn}</span>
                              {inTask && (
                                <span style={{ fontSize: '11px', color: '#92400e', background: '#fef3c7', padding: '2px 8px', borderRadius: '10px', whiteSpace: 'nowrap' }} title={`Задача: ${inTask.taskTitle}`}>
                                  <i className="fas fa-lock" style={{ marginRight: '4px' }}></i>резерв #{inTask.taskId}
                                </span>
                              )}
                              <button
                                onClick={() => { navigator.clipboard.writeText(sn); }}
                                style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', padding: '3px 8px', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '11px' }}
                                title="Копировать"
                              >
                                <i className="fas fa-copy"></i>
                              </button>
                              <button
                                onClick={() => {
                                  if (inTask) {
                                    alert(`Нельзя удалить: серийник "${sn}" зарезервирован в задаче #${inTask.taskId}. Сначала уберите его из задачи.`);
                                    return;
                                  }
                                  if (!confirm(`Удалить серийник "${sn}" со склада?`)) return;
                                  const newSerials = invSerials.filter((_, i) => i !== idx);
                                  const newInventory = inventory.map(item => {
                                    if (item.productId === viewingProduct.productId && item.warehouseId === viewingProduct.warehouseId) {
                                      return { ...item, serialNumbers: newSerials, quantity: Math.max(0, item.quantity - 1) };
                                    }
                                    return item;
                                  });
                                  setInventory(newInventory);
                                  localStorage.setItem('upcrm-inventory', JSON.stringify(newInventory));
                                  setViewingProduct({ ...viewingProduct, serialNumbers: newSerials, quantity: Math.max(0, viewingProduct.quantity - 1) });
                                }}
                                style={{ background: 'transparent', border: '1px solid var(--border)', borderRadius: '6px', padding: '3px 8px', cursor: 'pointer', color: '#ef4444', fontSize: '11px' }}
                                title="Удалить со склада"
                              >
                                <i className="fas fa-trash"></i>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {orphanSerials.length > 0 && (
                      <div style={{ marginTop: '10px' }}>
                        <div style={{ fontSize: '11px', color: '#991b1b', marginBottom: '6px', fontWeight: 600 }}>
                          <i className="fas fa-exclamation-triangle" style={{ marginRight: '4px' }}></i>
                          В задачах, но НЕ на складе (orphan)
                        </div>
                        <div style={{ background: '#fef2f2', borderRadius: '10px', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {orphanSerials.map((ts, idx) => (
                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', background: 'white', borderRadius: '6px', fontSize: '12px', fontFamily: 'monospace' }}>
                              <i className="fas fa-unlink" style={{ color: '#ef4444' }}></i>
                              <span style={{ flex: 1, fontWeight: 500 }}>{ts.serial}</span>
                              <span style={{ fontSize: '10px', color: '#92400e', background: '#fef3c7', padding: '2px 6px', borderRadius: '8px' }} title={ts.taskTitle}>в задаче #{ts.taskId}</span>
                              <button
                                onClick={() => {
                                  const newSerials = [...invSerials, ts.serial];
                                  const newInventory = inventory.map(item => {
                                    if (item.productId === viewingProduct.productId && item.warehouseId === viewingProduct.warehouseId) {
                                      return { ...item, serialNumbers: newSerials, quantity: item.quantity + 1 };
                                    }
                                    return item;
                                  });
                                  setInventory(newInventory);
                                  localStorage.setItem('upcrm-inventory', JSON.stringify(newInventory));
                                  setViewingProduct({ ...viewingProduct, serialNumbers: newSerials, quantity: viewingProduct.quantity + 1 });
                                }}
                                style={{ background: '#10b981', border: 'none', borderRadius: '6px', padding: '3px 8px', cursor: 'pointer', color: 'white', fontSize: '11px', fontWeight: 600 }}
                                title="Добавить на склад"
                              >
                                <i className="fas fa-undo" style={{ marginRight: '4px' }}></i>вернуть
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button
                  onClick={() => {
                    const serials = (viewingProduct.serialNumbers || []).join('\n');
                    navigator.clipboard.writeText(serials);
                    alert('Серийные номера скопированы в буфер обмена');
                  }}
                  className="btn btn-outline"
                  disabled={!viewingProduct.serialNumbers || viewingProduct.serialNumbers.length === 0}
                >
                  <i className="fas fa-copy" style={{ marginRight: '6px' }}></i>
                  Копировать все
                </button>
                <button onClick={() => { setViewingProduct(null); setSerialInput(''); }} className="btn btn-primary">Закрыть</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'warehouses' && (
        <div>
          <div className="toolbar-row" style={{ marginBottom: '16px' }}>
            <div style={{ marginLeft: 'auto' }}>
              <button className="btn btn-primary" onClick={() => { setWarehouseForm({ id: 0, name: '', type: 'real', address: '', description: '', active: true }); setShowWarehouseModal(true); }}>
                <i className="fas fa-plus"></i> Добавить склад
              </button>
            </div>
          </div>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '50px' }}>№</th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleWarehouseSort('name')}>
                    Название {warehouseSortBy === 'name' ? (warehouseSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleWarehouseSort('type')}>
                    Тип {warehouseSortBy === 'type' ? (warehouseSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleWarehouseSort('address')}>
                    Адрес {warehouseSortBy === 'address' ? (warehouseSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleWarehouseSort('description')}>
                    Описание {warehouseSortBy === 'description' ? (warehouseSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ width: '80px' }}>Активен</th>
                  <th style={{ width: '100px' }}>Действие</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  if (!warehouseSortBy) return warehouses;
                  const getSortVal = (w: Warehouse): string => {
                    switch (warehouseSortBy) {
                      case 'name': return w.name.toLowerCase();
                      case 'type': return w.type;
                      case 'address': return (w.address || '').toLowerCase();
                      case 'description': return (w.description || '').toLowerCase();
                    }
                  };
                  return [...warehouses].sort((a, b) => {
                    const cmp = getSortVal(a).localeCompare(getSortVal(b));
                    return warehouseSortOrder === 'asc' ? cmp : -cmp;
                  });
                })().map((w, i) => (
                  <tr key={w.id}>
                    <td>{i + 1}</td>
                    <td>{w.name}</td>
                    <td>{w.type === 'real' ? 'Реальный' : 'Виртуальный'}</td>
                    <td>{w.address || '-'}</td>
                    <td>{w.description || '-'}</td>
                    <td>
                      <label className="switch">
                        <input type="checkbox" checked={w.active} onChange={e => setWarehouses(warehouses.map(wh => wh.id === w.id ? { ...wh, active: e.target.checked } : wh))} />
                        <span className="slider"></span>
                      </label>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-icon" onClick={() => { setWarehouseForm(w); setShowWarehouseModal(true); }}>
                          <i className="fas fa-edit"></i>
                        </button>
                        <button className="btn-icon delete" onClick={() => setWarehouses(warehouses.filter(wh => wh.id !== w.id))}>
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'suppliers' && (
        <div>
          <div className="toolbar-row" style={{ marginBottom: '16px' }}>
            <div style={{ marginLeft: 'auto' }}>
              <button className="btn btn-primary" onClick={() => { setSupplierForm({ id: 0, name: '', inn: '', phone: '', email: '', active: true }); setShowSupplierModal(true); }}>
                <i className="fas fa-plus"></i> Добавить поставщика
              </button>
            </div>
          </div>
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px', textAlign: 'center' }}>№</th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSupplierSort('name')}>
                    Название {supplierSortBy === 'name' ? (supplierSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSupplierSort('inn')}>
                    ИНН {supplierSortBy === 'inn' ? (supplierSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSupplierSort('phone')}>
                    Телефон {supplierSortBy === 'phone' ? (supplierSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSupplierSort('email')}>
                    Email {supplierSortBy === 'email' ? (supplierSortOrder === 'asc' ? '▲' : '▼') : ''}
                  </th>
                  <th>Активен</th>
                  <th>Действие</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  if (!supplierSortBy) return suppliers;
                  const getSortVal = (s: Supplier): string => {
                    switch (supplierSortBy) {
                      case 'name': return s.name.toLowerCase();
                      case 'inn': return s.inn || '';
                      case 'phone': return s.phone || '';
                      case 'email': return s.email || '';
                    }
                  };
                  return [...suppliers].sort((a, b) => {
                    const cmp = getSortVal(a).localeCompare(getSortVal(b));
                    return supplierSortOrder === 'asc' ? cmp : -cmp;
                  });
                })().map((s, idx) => (
                  <tr key={s.id}>
                    <td style={{ textAlign: 'center', color: 'var(--text-muted)', fontWeight: 500 }}>{idx + 1}</td>
                    <td>{s.name}</td>
                    <td>{s.inn}</td>
                    <td>{s.phone}</td>
                    <td>{s.email}</td>
                    <td>
                      <label className="switch">
                        <input type="checkbox" checked={s.active} onChange={e => setSuppliers(suppliers.map(sup => sup.id === s.id ? { ...sup, active: e.target.checked } : sup))} />
                        <span className="slider"></span>
                      </label>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button className="btn-icon" onClick={() => { setSupplierForm(s); setShowSupplierModal(true); }}>
                          <i className="fas fa-edit"></i>
                        </button>
                        <button className="btn-icon delete" onClick={() => setSuppliers(suppliers.filter(sup => sup.id !== s.id))}>
                          <i className="fas fa-trash"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

{activeTab === 'archive' && (
        <div>
          <h3 style={{ marginBottom: '16px' }}>Списанные серийные номера</h3>
          {spentSerials.length === 0 ? (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr><th>Дата</th><th>Товар</th><th>Кол-во</th><th>Причина</th><th>Склад</th><th>Серийные номера</th></tr>
                </thead>
                <tbody>
                  <tr><td colSpan={6} className="empty-row">Нет списанных серийных номеров</td></tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr><th style={{width:'100px'}}>Дата</th><th>Товар</th><th style={{width:'70px'}}>Кол-во</th><th style={{width:'100px'}}>Причина</th><th style={{width:'130px'}}>Склад</th><th>Серийные номера</th></tr>
                </thead>
                <tbody>
                  {spentSerials.map((record) => (
                    <tr key={record.id}>
                      <td>{record.date}</td>
                      <td>{record.productName}</td>
                      <td>{record.quantity}</td>
                      <td>{record.reason}</td>
                      <td>{record.warehouseName}</td>
                      <td style={{fontFamily:'monospace', fontSize:'12px'}}>{record.serialNumbers.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-outline" onClick={() => { if(confirm('Очистить историю списанных номеров?')) setSpentSerials([]); }}>Очистить историю</button>
          </div>
        </div>
      )}

      {showWarehouseModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>{warehouseForm.id ? 'Редактирование склада' : 'Добавление склада'}</h3>
              <button className="modal-close" onClick={() => setShowWarehouseModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Название</label>
                <input type="text" value={warehouseForm.name} onChange={e => setWarehouseForm({ ...warehouseForm, name: e.target.value })} placeholder="Введите название" />
              </div>
              <div className="form-group">
                <label>Тип</label>
                <select value={warehouseForm.type} onChange={e => setWarehouseForm({ ...warehouseForm, type: e.target.value as 'real' | 'virtual' })}>
                  <option value="real">Реальный</option>
                  <option value="virtual">Виртуальный</option>
                </select>
              </div>
              <div className="form-group">
                <label>Адрес {warehouseAddressLoading && <span className="loading-spinner">поиск...</span>}</label>
                <input type="text" value={warehouseForm.address} onChange={e => { setWarehouseForm({ ...warehouseForm, address: e.target.value }); handleWarehouseAddressSearch(e.target.value); }} placeholder="Начните вводить адрес" list="warehouse-address-suggestions" />
                <datalist id="warehouse-address-suggestions"></datalist>
              </div>
              <div className="form-group">
                <label>Описание</label>
                <textarea value={warehouseForm.description} onChange={e => setWarehouseForm({ ...warehouseForm, description: e.target.value })} placeholder="Введите описание" rows={3} />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={warehouseForm.active} onChange={e => setWarehouseForm({ ...warehouseForm, active: e.target.checked })} />
                  Активен
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowWarehouseModal(false)} className="btn btn-outline">Выход</button>
              <button onClick={() => {
                if (warehouseForm.name) {
                  if (warehouseForm.id) {
                    setWarehouses(warehouses.map(w => w.id === warehouseForm.id ? { ...w, name: warehouseForm.name, type: warehouseForm.type, address: warehouseForm.address, description: warehouseForm.description, active: warehouseForm.active } : w));
                  } else {
                    setWarehouses([...warehouses, { id: Math.max(...warehouses.map(w => w.id), 0) + 1, name: warehouseForm.name, type: warehouseForm.type, address: warehouseForm.address || '', description: warehouseForm.description || '', active: warehouseForm.active }]);
                  }
                  setShowWarehouseModal(false);
                }
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showSupplierModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{supplierForm.id ? 'Редактирование поставщика' : 'Добавление поставщика'}</h3>
              <button className="modal-close" onClick={() => setShowSupplierModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Название</label>
                <input type="text" value={supplierForm.name} onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })} placeholder="ООО Название" />
              </div>
              <div className="form-group">
                <label>ИНН</label>
                <div className="inn-search">
                  <input type="text" value={supplierForm.inn} onChange={e => setSupplierForm({ ...supplierForm, inn: e.target.value })} placeholder="7707083893" maxLength={12} />
                  <button type="button" onClick={handleSupplierInnSearch} disabled={supplierInnLoading || !supplierForm.inn} className="btn btn-outline">
                    {supplierInnLoading ? '...' : 'Найти'}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>Телефон</label>
                <input type="text" value={supplierForm.phone} onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })} placeholder="+7 495 123-45-67" />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={supplierForm.email} onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })} placeholder="info@example.com" />
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={supplierForm.active} onChange={e => setSupplierForm({ ...supplierForm, active: e.target.checked })} />
                  Активен
                </label>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowSupplierModal(false)} className="btn btn-outline">Выход</button>
              <button onClick={() => {
                if (supplierForm.name) {
                  if (supplierForm.id) {
                    setSuppliers(suppliers.map(s => s.id === supplierForm.id ? { ...s, name: supplierForm.name, inn: supplierForm.inn, phone: supplierForm.phone, email: supplierForm.email, active: supplierForm.active } : s));
                  } else {
                    setSuppliers([...suppliers, { id: Math.max(...suppliers.map(s => s.id), 0) + 1, name: supplierForm.name, inn: supplierForm.inn || '', phone: supplierForm.phone || '', email: supplierForm.email || '', active: supplierForm.active }]);
                  }
                  setShowSupplierModal(false);
                }
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showInvoiceModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Приходная накладная</h3>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={invoiceForm.number || ''} onChange={e => { setInvoiceForm({ ...invoiceForm, number: e.target.value }); setHasChanges(true); }} placeholder="ПР-0001" />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="date" value={invoiceForm.date || ''} onChange={e => { setInvoiceForm({ ...invoiceForm, date: e.target.value }); setHasChanges(true); }} />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад</label>
                  <select value={invoiceForm.warehouseId || ''} onChange={e => { setInvoiceForm({ ...invoiceForm, warehouseId: e.target.value ? Number(e.target.value) : undefined }); setHasChanges(true); }}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Поставщик</label>
                  <select value={invoiceForm.supplierId || ''} onChange={e => { setInvoiceForm({ ...invoiceForm, supplierId: e.target.value ? Number(e.target.value) : undefined }); setHasChanges(true); }}>
                    <option value="">Выберите...</option>
                    {suppliers.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Ответственный</label>
                  <select value={invoiceForm.responsibleId || ''} onChange={e => { setInvoiceForm({ ...invoiceForm, responsibleId: e.target.value ? Number(e.target.value) : undefined }); setHasChanges(true); }}>
                    <option value="">Выберите...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="invoice-items">
                <div className="items-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <button className="btn btn-secondary" onClick={() => { setEditingProductItem(null); setShowProductPicker(true); }}>
                    <i className="fas fa-plus"></i> Добавить
                  </button>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th style={{ minWidth: '280px' }}>Наименование</th>
                      <th style={{ width: '120px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '140px' }}>Цена закупки</th>
                      <th style={{ width: '115px' }}>Сумма</th>
                      <th style={{ width: '120px' }}>Серийный номер</th>
                      <th style={{ width: '60px' }}>Действие</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(invoiceForm.items || []).map((item, index) => (
                      <tr key={item.id}>
                        <td>{index + 1}</td>
                        <td>
                          <span style={{ cursor: 'pointer', padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', display: 'inline-block', width: '360px', minWidth: '360px' }} onClick={() => { setEditingProductItem(item.id); setShowProductPicker(true); }}>
                            {item.productName}
                          </span>
                        </td>
                        <td>
                          <input type="number" min="1" value={item.quantity} onChange={e => { const q = Number(e.target.value); const ni = (invoiceForm.items || []).map(i => i.id === item.id ? { ...i, quantity: q, total: q * i.price } : i); setInvoiceForm({ ...invoiceForm, items: ni, total: ni.reduce((s, i) => s + i.total, 0) }); setHasChanges(true); }} className="input-small" />
                        </td>
                        <td>{item.unit}</td>
                        <td>
                          <input type="number" min="0" value={item.price} onChange={e => { const p = Number(e.target.value); const ni = (invoiceForm.items || []).map(i => i.id === item.id ? { ...i, price: p, total: p * i.quantity } : i); setInvoiceForm({ ...invoiceForm, items: ni, total: ni.reduce((s, i) => s + i.total, 0) }); setHasChanges(true); }} className="input-small" />
                        </td>
                        <td>{item.total.toLocaleString()} ₽</td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => { setSerialItemId(item.id); setSerialNumbers(item.serialNumbers || (item.serialNumber ? [item.serialNumber] : [])); setShowSerialModal(true); }} style={{ padding: '4px 12px' }}>
                            {item.serialNumbers?.length || (item.serialNumber ? 1 : 0) || '+'}
                          </button>
                        </td>
                        <td>
                          <button className="btn-icon delete" onClick={() => { const ni = (invoiceForm.items || []).filter(i => i.id !== item.id); setInvoiceForm({ ...invoiceForm, items: ni, total: ni.reduce((s, i) => s + i.total, 0) }); setHasChanges(true); }}>
                            <i className="fas fa-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right', borderTop: '3px solid #fff' }}><strong>Итого:</strong></td>
                      <td style={{ background: '#22c55e', color: '#fff', borderTop: '3px solid #fff' }}><strong>{(invoiceForm.total || 0).toLocaleString()} ₽</strong></td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => { setDraftInvoice(invoiceForm); setShowInvoiceModal(false); }} className="btn btn-outline">Выход</button>
              <button onClick={() => {
                if (!invoiceForm.warehouseId) {
                  alert('Пожалуйста, выберите склад');
                  return;
                }
                const sup = suppliers.find(s => s.id === invoiceForm.supplierId);
                const wh = warehouses.find(w => w.id === invoiceForm.warehouseId);
                const emp = employees.find(e => e.id === invoiceForm.responsibleId);
                
                if (invoiceForm.id) {
                  // Редактирование - обновляем существующую накладную
                  setPurchaseInvoices(purchaseInvoices.map(inv => inv.id === invoiceForm.id ? {
                    ...inv,
                    number: invoiceForm.number || inv.number,
                    date: invoiceForm.date || inv.date,
                    supplierId: invoiceForm.supplierId,
                    supplierName: sup?.name,
                    warehouseId: invoiceForm.warehouseId,
                    warehouseName: wh?.name,
                    responsibleId: invoiceForm.responsibleId,
                    responsibleName: emp?.name,
                    items: invoiceForm.items || [],
                    total: invoiceForm.total || 0,
                  } : inv));
                } else {
                  // Новая накладная
                  const newInv: PurchaseInvoice = {
                    id: Date.now(),
                    number: invoiceForm.number || `ПР-${Date.now()}`,
                    date: invoiceForm.date || new Date().toISOString().split('T')[0],
                    supplierId: invoiceForm.supplierId,
                    supplierName: sup?.name,
                    warehouseId: invoiceForm.warehouseId,
                    warehouseName: wh?.name,
                    responsibleId: invoiceForm.responsibleId,
                    responsibleName: emp?.name,
                    items: invoiceForm.items || [],
                    total: invoiceForm.total || 0,
                    status: 'draft'
                  };
                  setPurchaseInvoices([...purchaseInvoices, newInv]);
                }
                
                setDraftInvoice(null);
                setInvoiceForm({ number: '', date: new Date().toISOString().split('T')[0], supplierId: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                setHasChanges(false);
                setShowInvoiceModal(false);
              }} className="btn btn-outline">Сохранить</button>
              {invoiceForm.status === 'confirmed' ? (
                <button onClick={() => {
                  const whId = invoiceForm.warehouseId || 1;
                  const items = invoiceForm.items || [];
                  
// Убираем товары со склада и восстанавливаем закупочную цену
                  const newInventory = inventory.map(item => {
                    const invItem = items.find(i => i.productId === item.productId && i.warehouseId === whId);
                    if (invItem) {
                      const newQty = Math.max(0, item.quantity - invItem.quantity);
                      return {
                        ...item,
                        quantity: newQty,
                        price: newQty > 0 && item.lastPurchasePrice !== undefined ? item.lastPurchasePrice : item.price,
                      };
                    }
                    return item;
                  }).filter(item => item.quantity > 0);
                  setInventory(newInventory);
                  logAction('Распроведена приходная накладная', {
                    number: invoiceForm.number,
                    warehouse: warehouses.find(w => w.id === whId)?.name,
                    items_count: items.length
                  });

                  // Меняем статус на черновик
                  if (invoiceForm.id) {
                    setPurchaseInvoices(purchaseInvoices.map(inv => inv.id === invoiceForm.id ? { ...inv, status: 'draft' as const } : inv));
                  }
                  
                  setInvoiceForm({ ...invoiceForm, status: 'draft' });
                }} className="btn btn-warning">Распровести</button>
              ) : (
                <button onClick={() => {
                  if (!invoiceForm.warehouseId) {
                    alert('Пожалуйста, выберите склад перед проведением документа');
                    return;
                  }
                  const sup = suppliers.find(s => s.id === invoiceForm.supplierId);
                  const wh = warehouses.find(w => w.id === invoiceForm.warehouseId);
                  const emp = employees.find(e => e.id === invoiceForm.responsibleId);
                  const whId = invoiceForm.warehouseId;
                  const items = invoiceForm.items || [];
                  logAction('Проведена приходная накладная', {
                    number: invoiceForm.number,
                    warehouse: wh?.name,
                    supplier: sup?.name,
                    items_count: items.length,
                    total: items.reduce((s, i) => s + i.total, 0)
                  });
                  
                  // Добавляем товары в остатки с пересчётом средней закупочной цены
                  const newInventory = [...inventory];
                  items.forEach(item => {
                    const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                    if (existing) {
                      const oldQty = existing.quantity;
                      const oldPrice = existing.price || 0;
                      const newQty = item.quantity;
                      const invoicePrice = item.price || 0;
                      const totalQty = oldQty + newQty;
                      const avgPrice = totalQty > 0 ? Math.round((oldQty * oldPrice + newQty * invoicePrice) / totalQty) : invoicePrice;
                      existing.quantity = totalQty;
                      existing.lastPurchasePrice = oldPrice;
                      existing.price = avgPrice;
                      if (item.serialNumbers && item.serialNumbers.length > 0) {
                        existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                      }
                    } else {
                      newInventory.push({
                        productId: item.productId,
                        productName: item.productName,
                        unit: item.unit,
                        quantity: item.quantity,
                        reserved: 0,
                        warehouseId: whId,
                        price: item.price || 0,
                        serialNumbers: item.serialNumbers || []
                      });
                    }
                  });
                  setInventory(newInventory);
                  
                  // Сохраняем накладную как проведённую
                  const existingIds = purchaseInvoices.map(inv => inv.id);
                  if (invoiceForm.id && existingIds.includes(invoiceForm.id)) {
                    setPurchaseInvoices(purchaseInvoices.map(inv => inv.id === invoiceForm.id ? {
                      ...inv,
                      number: invoiceForm.number || inv.number,
                      date: invoiceForm.date || inv.date,
                      supplierId: invoiceForm.supplierId,
                      supplierName: sup?.name,
                      warehouseId: invoiceForm.warehouseId,
                      warehouseName: wh?.name,
                      responsibleId: invoiceForm.responsibleId,
                      responsibleName: emp?.name,
                      items: invoiceForm.items || [],
                      total: invoiceForm.total || 0,
                      status: 'confirmed' as const
                    } : inv));
                  } else {
                    const newInv: PurchaseInvoice = {
                      id: Date.now(),
                      number: invoiceForm.number || `ПР-${Date.now()}`,
                      date: invoiceForm.date || new Date().toISOString().split('T')[0],
                      supplierId: invoiceForm.supplierId,
                      supplierName: sup?.name,
                      warehouseId: invoiceForm.warehouseId,
                      warehouseName: wh?.name,
                      responsibleId: invoiceForm.responsibleId,
                      responsibleName: emp?.name,
                      items: invoiceForm.items || [],
                      total: invoiceForm.total || 0,
                      status: 'confirmed'
                    };
                    setPurchaseInvoices([...purchaseInvoices, newInv]);
                  }
                  
                  setDraftInvoice(null);
                  setInvoiceForm({ number: '', date: new Date().toISOString().split('T')[0], supplierId: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                  setHasChanges(false);
                  setShowInvoiceModal(false);
                }} className="btn btn-primary">Провести</button>
              )}
            </div>
          </div>
        </div>
      )}

      {showProductPicker && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <h3 style={{ margin: 0 }}>Выбор товара</h3>
              <button className="modal-close" onClick={() => setShowProductPicker(false)} style={{ position: 'static' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '0', display: 'flex', flexDirection: 'column', maxHeight: '70vh' }}>
              <div style={{ padding: '16px' }}>
                <div className="search-box">
                  <input type="text" placeholder="Поиск товара..." value={productPickerSearch} onChange={e => setProductPickerSearch(e.target.value)} style={{ width: '100%', height: '32px', padding: '0 12px', fontSize: '14px' }} />
                </div>
              </div>
              <div className="product-picker-list" style={{ flex: '1', overflowY: 'auto', padding: '0 16px 16px' }}>
                {products.filter(p => p.name.toLowerCase().includes(productPickerSearch.toLowerCase())).map(p => (
                  <div key={p.id} className="picker-item" onClick={() => {
                    const whId = invoiceForm.warehouseId;
                    const invItem = whId ? inventory.find(i => i.productId === p.id && i.warehouseId === whId) : null;
                    const defaultPrice = invItem ? invItem.price : 0;
                    if (editingProductItem !== null) {
                      const ni = (invoiceForm.items || []).map(i => i.id === editingProductItem ? { ...i, productId: p.id, productName: p.name, unit: p.unit, price: defaultPrice, total: defaultPrice * i.quantity } : i);
                      setInvoiceForm({ ...invoiceForm, items: ni, total: ni.reduce((s, i) => s + i.total, 0) });
                      setEditingProductItem(null);
                    } else {
                      const ni: InvoiceItem = { id: Date.now(), productId: p.id, productName: p.name, unit: p.unit, quantity: 1, price: defaultPrice, total: defaultPrice };
                      const ex = (invoiceForm.items || []).find(i => i.productId === p.id);
                      if (ex) {
                        const ni2 = (invoiceForm.items || []).map(i => i.productId === p.id ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price } : i);
                        setInvoiceForm({ ...invoiceForm, items: ni2, total: ni2.reduce((s, i) => s + i.total, 0) });
                      } else {
                        setInvoiceForm({ ...invoiceForm, items: [...(invoiceForm.items || []), ni], total: (invoiceForm.total || 0) + defaultPrice });
                      }
                    }
                    setHasChanges(true);
                    setShowProductPicker(false);
                  }}>
                    <span className="picker-item-name">{p.name}</span>
                    <span className="picker-item-group">{p.groupName || '-'}</span>
                    <span className="picker-item-price">{p.price.toLocaleString()} ₽/{p.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {viewingInvoice && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Приходная накладная</h3>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={viewingInvoice.number} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="text" value={viewingInvoice.date} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад</label>
                  <input type="text" value={viewingInvoice.warehouseName || ''} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Поставщик</label>
                  <input type="text" value={viewingInvoice.supplierName || ''} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Ответственный</label>
                  <input type="text" value={viewingInvoice.responsibleName || ''} readOnly />
                </div>
              </div>

              <div className="invoice-items">
                <div className="items-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <span className={`badge ${viewingInvoice.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                    {viewingInvoice.status === 'draft' ? 'Черновик' : 'Проведён'}
                  </span>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th style={{ minWidth: '280px' }}>Наименование</th>
                      <th style={{ width: '120px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '140px' }}>Цена закупки</th>
                      <th style={{ width: '115px' }}>Сумма</th>
                      <th style={{ width: '120px' }}>Серийный номер</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingInvoice.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>{item.quantity}</td>
                        <td>{item.unit}</td>
                        <td>{item.price.toLocaleString()} ₽</td>
                        <td>{item.total.toLocaleString()} ₽</td>
                        <td>{item.serialNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right' }}><strong>Итого:</strong></td>
                      <td><strong>{viewingInvoice.total.toLocaleString()} ₽</strong></td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingInvoice(null)} className="btn btn-outline">Закрыть</button>
            </div>
          </div>
        </div>
      )}
      
      {viewingExpenseInvoice && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Расходная накладная</h3>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={viewingExpenseInvoice.number} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="text" value={viewingExpenseInvoice.date} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Причина списания</label>
                  <input type="text" value={viewingExpenseInvoice.reason} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад</label>
                  <input type="text" value={viewingExpenseInvoice.warehouseName || ''} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Ответственный</label>
                  <input type="text" value={viewingExpenseInvoice.responsibleName || ''} readOnly />
                </div>
              </div>
              <div className="invoice-items">
                <div className="items-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <span className={`badge ${viewingExpenseInvoice.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                    {viewingExpenseInvoice.status === 'draft' ? 'Черновик' : 'Проведён'}
                  </span>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th style={{ minWidth: '280px' }}>Наименование</th>
                      <th style={{ width: '120px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '100px' }}>Цена</th>
                      <th style={{ width: '115px' }}>Сумма</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingExpenseInvoice.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>{item.quantity}</td>
                        <td>{item.unit}</td>
                        <td>{item.price.toLocaleString()} ₽</td>
                        <td>{item.total.toLocaleString()} ₽</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right' }}><strong>Итого:</strong></td>
                      <td style={{ background: '#22c55e', color: '#fff' }}><strong>{viewingExpenseInvoice.total.toLocaleString()} ₽</strong></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingExpenseInvoice(null)} className="btn btn-outline">Закрыть</button>
            </div>
          </div>
        </div>
      )}
      
      {viewingTransferInvoice && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Перемещение товаров</h3>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={viewingTransferInvoice.number} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="text" value={viewingTransferInvoice.date} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад отправитель</label>
                  <input type="text" value={viewingTransferInvoice.fromWarehouseName || warehouses.find(w => w.id === viewingTransferInvoice.fromWarehouseId)?.name || ''} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад получатель</label>
                  <input type="text" value={viewingTransferInvoice.toWarehouseName || warehouses.find(w => w.id === viewingTransferInvoice.toWarehouseId)?.name || ''} readOnly />
                </div>
              </div>
              <div className="invoice-items">
                <div className="items-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <span className={`badge ${viewingTransferInvoice.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                    {viewingTransferInvoice.status === 'draft' ? 'Черновик' : 'Проведён'}
                  </span>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th style={{ minWidth: '280px' }}>Наименование</th>
                      <th style={{ width: '120px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '100px' }}>Цена</th>
                      <th style={{ width: '115px' }}>Сумма</th>
                      <th style={{ width: '140px' }}>Серийный номер</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(viewingTransferInvoice.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>{item.quantity}</td>
                        <td>{item.unit}</td>
                        <td>{(item.price || 0).toLocaleString()} ₽</td>
                        <td>{(item.total || 0).toLocaleString()} ₽</td>
                        <td>{(item.serialNumbers || []).join(', ') || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right', borderTop: '3px solid #fff' }}><strong>Итого:</strong></td>
                      <td style={{ background: '#22c55e', color: '#fff', borderTop: '3px solid #fff' }}><strong>{(viewingTransferInvoice.items || []).reduce((s, i) => s + i.total, 0).toLocaleString()} ₽</strong></td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingTransferInvoice(null)} className="btn btn-outline">Закрыть</button>
            </div>
          </div>
        </div>
      )}
      
      {showSerialModal && (() => {
        const currentItem = (invoiceForm.items || []).find(i => i.id === serialItemId);
        const maxSerials = currentItem?.quantity || 0;
        return (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px', width: '90%' }}>
            <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <h3 style={{ margin: 0 }}>Серийные номера (максимум: {maxSerials})</h3>
              <button className="modal-close" onClick={() => setShowSerialModal(false)} style={{ position: 'static' }}>&times;</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              {serialNumbers.map((sn, idx) => (
                <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    type="text"
                    value={sn}
                    onChange={e => {
                      const newSerials = [...serialNumbers];
                      newSerials[idx] = e.target.value;
                      setSerialNumbers(newSerials);
                    }}
                    placeholder={`Серийный номер ${idx + 1}`}
                    style={{ flex: 1 }}
                  />
                  <button className="btn btn-icon delete" onClick={() => setSerialNumbers(serialNumbers.filter((_, i) => i !== idx))}>
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              ))}
              {serialNumbers.length < maxSerials && (
                <button className="btn btn-outline" onClick={() => setSerialNumbers([...serialNumbers, ''])} style={{ marginTop: '8px' }}>
                  <i className="fas fa-plus"></i> Добавить
                </button>
              )}
              {serialNumbers.length >= maxSerials && (
                <p style={{ marginTop: '8px', color: 'var(--text-muted)', fontSize: '12px' }}>Достигнут максимум серийных номеров ({maxSerials})</p>
              )}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowSerialModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={() => {
                const ni = (invoiceForm.items || []).map(i => i.id === serialItemId ? { ...i, serialNumbers: serialNumbers.filter(sn => sn.trim()) } : i);
                setInvoiceForm({ ...invoiceForm, items: ni });
                setHasChanges(true);
                setShowSerialModal(false);
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
        );
      })()}

      {showExpenseModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Расходная накладная</h3>
              <button className="modal-close" onClick={() => setShowExpenseModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={expenseForm.number || ''} onChange={e => setExpenseForm({ ...expenseForm, number: e.target.value })} placeholder="РО-0001" />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="date" value={expenseForm.date || ''} onChange={e => setExpenseForm({ ...expenseForm, date: e.target.value })} />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Причина списания</label>
                  <select value={expenseForm.reason || ''} onChange={e => setExpenseForm({ ...expenseForm, reason: e.target.value as WriteOffReason })}>
                    <option value="">Выберите...</option>
                    <option value="Продажа">Продажа</option>
                    <option value="Утеря">Утеря</option>
                    <option value="Порча">Порча</option>
                    <option value="Кража">Кража</option>
                    <option value="Прочее">Прочее</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад</label>
                  <select value={expenseForm.warehouseId || ''} onChange={e => setExpenseForm({ ...expenseForm, warehouseId: e.target.value ? Number(e.target.value) : undefined })}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Ответственный</label>
                  <select value={expenseForm.responsibleId || ''} onChange={e => setExpenseForm({ ...expenseForm, responsibleId: e.target.value ? Number(e.target.value) : undefined })}>
                    <option value="">Выберите...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="invoice-items">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <button className="btn btn-secondary" onClick={() => {
                    if (!expenseForm.warehouseId) {
                      alert('Пожалуйста, сначала выберите склад списания');
                      return;
                    }
                    setExpenseProductSearch('');
                    setShowExpenseProductPicker(true);
                  }}>
                    <i className="fas fa-plus"></i> Добавить
                  </button>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th>Наименование</th>
                      <th style={{ width: '100px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '100px' }}>Цена</th>
                      <th style={{ width: '100px' }}>Сумма</th>
                      <th style={{ width: '100px' }}>Серийные номера</th>
                      <th style={{ width: '60px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(expenseForm.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>
                          <input type="number" min="1" value={item.quantity} onChange={e => {
                            const q = Number(e.target.value);
                            const ni = (expenseForm.items || []).map(i => i.id === item.id ? { ...i, quantity: q, total: q * i.price } : i);
                            const newTotal = ni.reduce((s, i) => s + i.total, 0);
                            setExpenseForm({ ...expenseForm, items: ni, total: newTotal });
                          }} className="input-small" />
                        </td>
                        <td>{item.unit}</td>
                        <td>
                          <input type="number" min="0" value={item.price} onChange={e => {
                            const p = Number(e.target.value);
                            const ni = (expenseForm.items || []).map(i => i.id === item.id ? { ...i, price: p, total: p * i.quantity } : i);
                            const newTotal = ni.reduce((s, i) => s + i.total, 0);
                            setExpenseForm({ ...expenseForm, items: ni, total: newTotal });
                          }} className="input-small" />
                        </td>
                        <td>{item.total.toLocaleString()} ₽</td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => { setExpenseSerialItemId(item.id); setExpenseSerialNumbers(item.serialNumbers || []); setShowExpenseSerialModal(true); }} style={{ padding: '4px 12px' }}>
                            {item.serialNumbers?.length || 0 || '+'}
                          </button>
                        </td>
                        <td>
                          <button className="btn-icon delete" onClick={() => {
                            const ni = (expenseForm.items || []).filter(i => i.id !== item.id);
                            const newTotal = ni.reduce((s, i) => s + i.total, 0);
                            setExpenseForm({ ...expenseForm, items: ni, total: newTotal });
                          }}>
                            <i className="fas fa-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'right' }}><strong>Итого:</strong></td>
                      <td style={{ background: '#22c55e', color: '#fff' }}><strong>{(expenseForm.total || 0).toLocaleString()} ₽</strong></td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => { setShowExpenseModal(false); }} className="btn btn-outline">Закрыть</button>
              <button onClick={() => {
                const wh = warehouses.find(w => w.id === expenseForm.warehouseId);
                const emp = employees.find(e => e.id === expenseForm.responsibleId);
                const reason = expenseForm.reason || 'Прочее';
                const items = expenseForm.items || [];
                const calculatedTotal = items.reduce((s, i) => s + i.total, 0);
                if (expenseForm.id) {
                  setExpenseInvoices(expenseInvoices.map(inv => inv.id === expenseForm.id ? { ...inv, number: expenseForm.number || inv.number, date: expenseForm.date || inv.date, reason, warehouseId: expenseForm.warehouseId, warehouseName: wh?.name, responsibleId: expenseForm.responsibleId, responsibleName: emp?.name, items, total: calculatedTotal } : inv));
                } else {
                  const newInv: ExpenseInvoice = { id: Date.now(), number: expenseForm.number || `РО-${Date.now()}`, date: expenseForm.date || new Date().toISOString().split('T')[0], reason, warehouseId: expenseForm.warehouseId, warehouseName: wh?.name, responsibleId: expenseForm.responsibleId, responsibleName: emp?.name, items, total: calculatedTotal, status: 'draft' };
                  setExpenseInvoices([...expenseInvoices, newInv]);
                }
                setExpenseForm({ number: '', date: new Date().toISOString().split('T')[0], reason: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                setShowExpenseModal(false);
              }} className="btn btn-outline">Сохранить</button>
              <button onClick={() => {
                if (!expenseForm.warehouseId) { alert('Выберите склад'); return; }
                if (!expenseForm.reason) { alert('Выберите причину списания'); return; }
                if (!expenseForm.items?.length) { alert('Добавьте товар'); return; }
                const existingInvoice = expenseInvoices.find(inv => inv.id === expenseForm.id);
                if (existingInvoice?.status === 'confirmed') { alert('Накладная уже проведена. Распроведите её сначала.'); return; }
                const whId = expenseForm.warehouseId;
                const items = expenseForm.items;
                for (const item of items) {
                  const invItem = inventory.find(i => i.productId === item.productId && i.warehouseId === whId);
                  if (!invItem || invItem.quantity < item.quantity) { alert(`Недостаточно товара "${item.productName}"`); return; }
                }
                const newInventory = inventory.map(item => {
                  const expItem = items.find(i => i.productId === item.productId);
                  if (expItem && item.warehouseId === whId) {
                    let newSerials = item.serialNumbers || [];
                    if (expItem.serialNumbers && expItem.serialNumbers.length > 0) {
                      newSerials = (item.serialNumbers || []).filter(sn => !(expItem.serialNumbers || []).includes(sn));
                    }
                    return { ...item, quantity: Math.max(0, item.quantity - expItem.quantity), serialNumbers: newSerials };
                  }
                  return item;
                }).filter(item => item.quantity > 0);
                setInventory(newInventory);
                const wh = warehouses.find(w => w.id === expenseForm.warehouseId);
                const invoiceIdForSerials = expenseForm.id || Date.now();
                const existingSpentForInvoice = spentSerials.filter(s => s.invoiceId === invoiceIdForSerials);
                const existingSerials = new Set(existingSpentForInvoice.flatMap(s => s.serialNumbers));
                const spentRecords: SpentSerialRecord[] = [];
                items.forEach(item => {
                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                    const newSerials = item.serialNumbers.filter(sn => !existingSerials.has(sn));
                    if (newSerials.length > 0) {
                      spentRecords.push({
                        id: Date.now() + Math.random(),
                        productId: item.productId,
                        productName: item.productName,
                        serialNumbers: newSerials,
                        date: new Date().toISOString().split('T')[0],
                        reason: expenseForm.reason || 'Прочее',
                        quantity: item.quantity,
                        warehouseName: wh?.name || '',
                        invoiceId: invoiceIdForSerials
                      });
                    }
                  }
                });
                if (spentRecords.length > 0) {
                  setSpentSerials([...spentSerials, ...spentRecords]);
                }
                const emp = employees.find(e => e.id === expenseForm.responsibleId);
                const calculatedTotal = items.reduce((s, i) => s + i.total, 0);
                const existingExpenseIds = expenseInvoices.map(inv => inv.id);
                if (expenseForm.id && existingExpenseIds.includes(expenseForm.id)) {
                  setExpenseInvoices(expenseInvoices.map(inv => inv.id === expenseForm.id ? { ...inv, reason: expenseForm.reason || 'Прочее', warehouseId: expenseForm.warehouseId, warehouseName: wh?.name, responsibleId: expenseForm.responsibleId, responsibleName: emp?.name, items, total: calculatedTotal, status: 'confirmed' as const } : inv));
                } else {
                  const newInv: ExpenseInvoice = { id: Date.now(), number: expenseForm.number || `РО-${Date.now()}`, date: expenseForm.date || new Date().toISOString().split('T')[0], reason: expenseForm.reason || 'Прочее', warehouseId: expenseForm.warehouseId, warehouseName: wh?.name, responsibleId: expenseForm.responsibleId, responsibleName: emp?.name, items, total: calculatedTotal, status: 'confirmed' };
                  setExpenseInvoices([...expenseInvoices, newInv]);
                }
                setExpenseForm({ number: '', date: new Date().toISOString().split('T')[0], reason: undefined, warehouseId: undefined, responsibleId: undefined, items: [], total: 0, status: 'draft' });
                logAction('Проведена расходная накладная', {
                  reason: expenseForm.reason,
                  warehouse: wh?.name,
                  items_count: items.length,
                  total: calculatedTotal
                });
                setShowExpenseModal(false);
              }} className="btn btn-primary">Провести</button>
            </div>
          </div>
        </div>
      )}

      {showExpenseProductPicker && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
            <div className="modal-header">
              <h3>Выбор товара</h3>
              <button className="modal-close" onClick={() => setShowExpenseProductPicker(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '0' }}>
              <div style={{ padding: '16px' }}>
                <input type="text" placeholder="Поиск..." value={expenseProductSearch} onChange={e => setExpenseProductSearch(e.target.value)} style={{ width: '100%', height: '32px', padding: '0 12px' }} />
              </div>
              <div className="product-picker-list" style={{ maxHeight: '60vh', overflowY: 'auto', padding: '0 16px 16px' }}>
                {inventory.filter(item => item.quantity > 0 && (!expenseForm.warehouseId || item.warehouseId === expenseForm.warehouseId)).filter(item => item.productName.toLowerCase().includes(expenseProductSearch.toLowerCase())).map(item => (
                  <div key={item.productId} className="picker-item" onClick={() => {
                    const newItem: ExpenseInvoiceItem = { id: Date.now(), productId: item.productId, productName: item.productName, unit: item.unit, quantity: 1, price: item.price || 0, total: item.price || 0 };
                    const existing = expenseForm.items?.find(i => i.productId === item.productId);
                    if (existing) {
                      const ni = (expenseForm.items || []).map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price } : i);
                      const newTotal = ni.reduce((s, i) => s + i.total, 0);
                      setExpenseForm({ ...expenseForm, items: ni, total: newTotal });
                    } else {
                      const ni = [...(expenseForm.items || []), newItem];
                      const newTotal = ni.reduce((s, i) => s + i.total, 0);
                      setExpenseForm({ ...expenseForm, items: ni, total: newTotal });
                    }
                    setShowExpenseProductPicker(false);
                  }}>
                    <span className="picker-item-name">{item.productName}</span>
                    <span className="picker-item-group">{warehouses.find(w => w.id === item.warehouseId)?.name || '-'}</span>
                    <span className="picker-item-price">{item.quantity} {item.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {showTransferModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Перемещение товаров</h3>
              <button className="modal-close" onClick={() => {
                if (transferForm.items && transferForm.items.length > 0 && transferForm.status === 'draft') {
                  if (confirm('Сохранить черновик перемещения?')) {
                    setDraftTransferForm(transferForm);
                  }
                }
                setShowTransferModal(false);
              }}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'nowrap', alignItems: 'flex-end' }}>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Номер</label>
                  <input type="text" value={transferForm.number || ''} onChange={e => setTransferForm({ ...transferForm, number: e.target.value })} placeholder="ПЕ-0001" />
                  {transferForm.id && !transferForm.number && <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Номер: ПЕ-{transferForm.id}</span>}
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Дата</label>
                  <input type="date" value={transferForm.date || ''} onChange={e => setTransferForm({ ...transferForm, date: e.target.value })} />
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад отправитель</label>
                  <select value={transferForm.fromWarehouseId || ''} onChange={e => setTransferForm({ ...transferForm, fromWarehouseId: e.target.value ? Number(e.target.value) : undefined })}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name} {w.type === 'virtual' ? '(виртуальный)' : ''}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1' }}>
                  <label>Склад получатель</label>
                  <select value={transferForm.toWarehouseId || ''} onChange={e => setTransferForm({ ...transferForm, toWarehouseId: e.target.value ? Number(e.target.value) : undefined })}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name} {w.type === 'virtual' ? '(виртуальный)' : ''}</option>)}
                  </select>
                </div>
              </div>

              <div className="invoice-items">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>Позиции в документе</h4>
                  <button className="btn btn-secondary" onClick={() => {
                    if (!transferForm.fromWarehouseId) {
                      alert('Пожалуйста, сначала выберите склад отправитель');
                      return;
                    }
                    setTransferProductSearch('');
                    setShowTransferProductPicker(true);
                  }}>
                    <i className="fas fa-plus"></i> Добавить
                  </button>
                </div>
                <table className="data-table invoice-table" style={{ marginTop: '4px' }}>
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }}>№</th>
                      <th style={{ minWidth: '280px' }}>Наименование</th>
                      <th style={{ width: '100px' }}>Кол-во</th>
                      <th style={{ width: '70px' }}>Ед.изм.</th>
                      <th style={{ width: '100px' }}>Цена</th>
                      <th style={{ width: '115px' }}>Сумма</th>
                      <th style={{ width: '100px' }}>Серийные номера</th>
                      <th style={{ width: '60px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(transferForm.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>
                          <input type="number" min="1" value={item.quantity} onChange={e => {
                            const q = Number(e.target.value);
                            const ni = (transferForm.items || []).map(i => i.id === item.id ? { ...i, quantity: q, total: q * i.price } : i);
                            setTransferForm({ ...transferForm, items: ni });
                          }} className="input-small" />
                        </td>
                        <td>{item.unit}</td>
                        <td>
                          <input type="number" min="0" value={item.price} onChange={e => {
                            const p = Number(e.target.value);
                            const ni = (transferForm.items || []).map(i => i.id === item.id ? { ...i, price: p, total: p * i.quantity } : i);
                            setTransferForm({ ...transferForm, items: ni });
                          }} className="input-small" />
                        </td>
                        <td>{item.total.toLocaleString()} ₽</td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => { setTransferSerialItemId(item.id); setTransferSerialNumbers(item.serialNumbers || []); setShowTransferSerialModal(true); }} style={{ padding: '4px 12px' }}>
                            {item.serialNumbers?.length || 0 || '+'}
                          </button>
                        </td>
                        <td>
                          <button className="btn-icon delete" onClick={() => {
                            const ni = (transferForm.items || []).filter(i => i.id !== item.id);
                            setTransferForm({ ...transferForm, items: ni });
                          }}>
                            <i className="fas fa-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'right', borderTop: '3px solid #fff' }}><strong>Итого:</strong></td>
                      <td style={{ background: '#22c55e', color: '#fff', borderTop: '3px solid #fff' }}><strong>{(transferForm.items || []).reduce((s, i) => s + i.total, 0).toLocaleString()} ₽</strong></td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => {
                if (transferForm.items && transferForm.items.length > 0 && transferForm.status === 'draft') {
                  if (confirm('Сохранить черновик перемещения?')) {
                    setDraftTransferForm(transferForm);
                  }
                }
                setShowTransferModal(false);
              }} className="btn btn-outline">Закрыть</button>
              <button onClick={() => {
                if (!transferForm.fromWarehouseId) { alert('Выберите склад отправитель'); return; }
                if (!transferForm.toWarehouseId) { alert('Выберите склад получатель'); return; }
                const fromWh = warehouses.find(w => w.id === transferForm.fromWarehouseId);
                const toWh = warehouses.find(w => w.id === transferForm.toWarehouseId);
                const items = transferForm.items || [];
                const calculatedTotal = items.reduce((s, i) => s + i.total, 0);
                if (transferForm.id) {
                  setTransferInvoices(transferInvoices.map(inv => inv.id === transferForm.id ? { ...inv, number: transferForm.number || inv.number, date: transferForm.date || inv.date, fromWarehouseId: transferForm.fromWarehouseId, fromWarehouseName: fromWh?.name, toWarehouseId: transferForm.toWarehouseId, toWarehouseName: toWh?.name, items, total: calculatedTotal } : inv));
                } else {
                  const newInv: TransferInvoice = { id: Date.now(), number: transferForm.number || `ПЕ-${Date.now()}`, date: transferForm.date || new Date().toISOString().split('T')[0], fromWarehouseId: transferForm.fromWarehouseId, fromWarehouseName: fromWh?.name, toWarehouseId: transferForm.toWarehouseId, toWarehouseName: toWh?.name, items, total: calculatedTotal, status: 'draft' };
                  setTransferInvoices([...transferInvoices, newInv]);
                }
                setTransferForm({ number: '', date: new Date().toISOString().split('T')[0], fromWarehouseId: undefined, toWarehouseId: undefined, items: [], status: 'draft' });
                setShowTransferModal(false);
              }} className="btn btn-outline">Сохранить</button>
              <button onClick={() => {
                if (!transferForm.fromWarehouseId) { alert('Выберите склад отправитель'); return; }
                if (!transferForm.toWarehouseId) { alert('Выберите склад получатель'); return; }
                if (!transferForm.items?.length) { alert('Добавьте товар'); return; }
                const fromWhId = transferForm.fromWarehouseId;
                const toWh = warehouses.find(w => w.id === transferForm.toWarehouseId);
                const items = transferForm.items;
                for (const item of items) {
                  const invItem = inventory.find(i => i.productId === item.productId && i.warehouseId === fromWhId);
                  if (!invItem || invItem.quantity < item.quantity) { alert(`Недостаточно товара "${item.productName}" на складе`); return; }
                  if (item.serialNumbers && item.serialNumbers.length > 0) {
                    const availableSerials = invItem.serialNumbers || [];
                    for (const sn of item.serialNumbers) {
                      if (!availableSerials.includes(sn)) { alert(`Серийный номер "${sn}" не найден на складе`); return; }
                    }
                  }
                }
                const newInventory = inventory.map(item => {
                  const transferItem = items.find(i => i.productId === item.productId);
                  if (transferItem && item.warehouseId === fromWhId) {
                    let newSerials = item.serialNumbers || [];
                    if (transferItem.serialNumbers && transferItem.serialNumbers.length > 0) {
                      newSerials = (item.serialNumbers || []).filter(sn => !(transferItem.serialNumbers || []).includes(sn));
                    }
                    const newQty = Math.max(0, item.quantity - transferItem.quantity);
                    if (newQty > 0) {
                      return { ...item, quantity: newQty, serialNumbers: newSerials };
                    }
                    return { ...item, quantity: 0, serialNumbers: newSerials };
                  }
                  return item;
                });
                items.forEach(item => {
                  const existing = newInventory.find(i => i.productId === item.productId && i.warehouseId === transferForm.toWarehouseId);
                  if (existing) {
                    existing.quantity += item.quantity;
                    if (item.serialNumbers && item.serialNumbers.length > 0) {
                      existing.serialNumbers = [...(existing.serialNumbers || []), ...item.serialNumbers];
                    }
                  } else {
                    newInventory.push({ productId: item.productId, productName: item.productName, unit: item.unit, quantity: item.quantity, reserved: 0, warehouseId: transferForm.toWarehouseId!, price: item.price || 0, serialNumbers: item.serialNumbers || [] });
                  }
                });
                const calculatedTotal = items.reduce((s, i) => s + i.total, 0);
                setInventory(newInventory);
                const fromWh = warehouses.find(w => w.id === transferForm.fromWarehouseId);
                const existingTransferIds = transferInvoices.map(inv => inv.id);
                if (transferForm.id && existingTransferIds.includes(transferForm.id)) {
                  setTransferInvoices(transferInvoices.map(inv => inv.id === transferForm.id ? { ...inv, fromWarehouseName: fromWh?.name, toWarehouseName: toWh?.name, items, total: calculatedTotal, status: 'confirmed' as const } : inv));
                } else {
                  const newInv: TransferInvoice = { id: Date.now(), number: transferForm.number || `ПЕ-${Date.now()}`, date: transferForm.date || new Date().toISOString().split('T')[0], fromWarehouseId: transferForm.fromWarehouseId, fromWarehouseName: fromWh?.name, toWarehouseId: transferForm.toWarehouseId, toWarehouseName: toWh?.name, items, total: calculatedTotal, status: 'confirmed' };
                  setTransferInvoices([...transferInvoices, newInv]);
                }
                setTransferForm({ number: '', date: new Date().toISOString().split('T')[0], fromWarehouseId: undefined, toWarehouseId: undefined, items: [], status: 'draft' });
                logAction('Проведено перемещение товаров', {
                  from: fromWh?.name,
                  to: toWh?.name,
                  items_count: items.length,
                  total: calculatedTotal
                });
                setShowTransferModal(false);
              }} className="btn btn-primary">Провести</button>
            </div>
          </div>
        </div>
      )}

      {showExpenseSerialModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Серийные номера для списания</h3>
              <button className="modal-close" onClick={() => setShowExpenseSerialModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {(() => {
                const currentItem = (expenseForm.items || []).find(i => i.id === expenseSerialItemId);
                const availableSerials = getAvailableSerials(currentItem?.productId || 0, expenseForm.warehouseId || 0, inventory);
                const requiredQty = currentItem?.quantity || 0;
                return (
                  <>
                    <p style={{ marginBottom: '10px', color: 'var(--text-secondary)' }}>
                      Выберите серийные номера для списания. Доступно на складе: {availableSerials.length}
                    </p>
                    {availableSerials.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', padding: '20px', textAlign: 'center' }}>Нет серийных номеров на складе</p>
                    ) : (
                      <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px', padding: '8px' }}>
                        {availableSerials.map((sn, idx) => (
                          <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px', cursor: 'pointer', borderBottom: '1px solid var(--border)' }}>
                            <input
                              type="checkbox"
                              checked={expenseSerialNumbers.includes(sn)}
                              onChange={e => {
                                if (e.target.checked) {
                                  setExpenseSerialNumbers([...expenseSerialNumbers, sn]);
                                } else {
                                  setExpenseSerialNumbers(expenseSerialNumbers.filter(s => s !== sn));
                                }
                              }}
                            />
                            <span>{sn}</span>
                          </label>
                        ))}
                      </div>
                    )}
                    <p style={{ marginTop: '10px', fontSize: '13px' }}>
                      <strong>Товар:</strong> {currentItem?.productName}<br />
                      <strong>Требуется номеров:</strong> {requiredQty}<br />
                      <strong>Выбрано:</strong> {expenseSerialNumbers.length}
                    </p>
                    {expenseSerialNumbers.length > requiredQty && (
                      <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>Выбрано больше номеров чем требуется ({expenseSerialNumbers.length} из {requiredQty})</p>
                    )}
                  </>
                );
              })()}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowExpenseSerialModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={() => {
                if (expenseSerialItemId) {
                  const ni = (expenseForm.items || []).map(i => i.id === expenseSerialItemId ? { ...i, serialNumbers: expenseSerialNumbers } : i);
                  setExpenseForm({ ...expenseForm, items: ni });
                }
                setShowExpenseSerialModal(false);
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showTransferSerialModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>Серийные номера для перемещения</h3>
              <button className="modal-close" onClick={() => setShowTransferSerialModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {(() => {
                const currentItem = (transferForm.items || []).find(i => i.id === transferSerialItemId);
                const availableSerials = getAvailableSerials(currentItem?.productId || 0, transferForm.fromWarehouseId || 0, inventory);
                const requiredQty = currentItem?.quantity || 0;
                return (
                  <>
                    <p style={{ marginBottom: '10px', color: 'var(--text-secondary)' }}>
                      Выберите серийные номера для перемещения. Доступно на складе: {availableSerials.length}
                    </p>
                    {availableSerials.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', padding: '20px', textAlign: 'center' }}>Нет серийных номеров на складе</p>
                    ) : (
                      <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px', padding: '8px' }}>
                        {availableSerials.map((sn, idx) => (
                          <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px', cursor: 'pointer', borderBottom: '1px solid var(--border)' }}>
                            <input
                              type="checkbox"
                              checked={transferSerialNumbers.includes(sn)}
                              onChange={e => {
                                if (e.target.checked) {
                                  setTransferSerialNumbers([...transferSerialNumbers, sn]);
                                } else {
                                  setTransferSerialNumbers(transferSerialNumbers.filter(s => s !== sn));
                                }
                              }}
                            />
                            <span>{sn}</span>
                          </label>
                        ))}
                      </div>
                    )}
                    <p style={{ marginTop: '10px', fontSize: '13px' }}>
                      <strong>Товар:</strong> {currentItem?.productName}<br />
                      <strong>Требуется номеров:</strong> {requiredQty}<br />
                      <strong>Выбрано:</strong> {transferSerialNumbers.length}
                    </p>
                    {transferSerialNumbers.length > requiredQty && (
                      <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>Выбрано больше номеров чем требуется ({transferSerialNumbers.length} из {requiredQty})</p>
                    )}
                  </>
                );
              })()}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowTransferSerialModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={() => {
                if (transferSerialItemId) {
                  const ni = (transferForm.items || []).map(i => i.id === transferSerialItemId ? { ...i, serialNumbers: transferSerialNumbers } : i);
                  setTransferForm({ ...transferForm, items: ni });
                }
                setShowTransferSerialModal(false);
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {showTransferProductPicker && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '90%' }}>
            <div className="modal-header">
              <h3>Выбор товара со склада</h3>
              <button className="modal-close" onClick={() => setShowTransferProductPicker(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ padding: '0' }}>
              <div style={{ padding: '16px' }}>
                <input type="text" placeholder="Поиск..." value={transferProductSearch} onChange={e => setTransferProductSearch(e.target.value)} style={{ width: '100%', height: '32px', padding: '0 12px' }} />
              </div>
              <div className="product-picker-list" style={{ maxHeight: '60vh', overflowY: 'auto', padding: '0 16px 16px' }}>
                {inventory.filter(item => item.quantity > 0 && item.warehouseId === transferForm.fromWarehouseId).filter(item => item.productName.toLowerCase().includes(transferProductSearch.toLowerCase())).map(item => (
                  <div key={item.productId} className="picker-item" onClick={() => {
                    const newItem: TransferItem = { id: Date.now(), productId: item.productId, productName: item.productName, unit: item.unit, quantity: 1, price: item.price || 0, total: item.price || 0 };
                    const existing = transferForm.items?.find(i => i.productId === item.productId);
                    if (existing) {
                      const ni = (transferForm.items || []).map(i => i.productId === item.productId ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price } : i);
                      setTransferForm({ ...transferForm, items: ni });
                    } else {
                      setTransferForm({ ...transferForm, items: [...(transferForm.items || []), newItem] });
                    }
                    setShowTransferProductPicker(false);
                  }}>
                    <span className="picker-item-name">{item.productName}</span>
                    <span className="picker-item-group">{item.quantity} {item.unit}</span>
                    <span className="picker-item-price">{(item.price || 0).toLocaleString()} ₽</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showInventoryModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Инвентаризация {inventoryForm.number || ''}</h3>
              <span className={`badge ${inventoryForm.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                {inventoryForm.status === 'confirmed' ? 'Проведён' : 'Черновик'}
              </span>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '15px' }}>
                <div className="form-group" style={{ flex: '1', minWidth: '150px' }}>
                  <label>Номер</label>
                  <input type="text" value={inventoryForm.number || ''} onChange={e => { setInventoryForm({ ...inventoryForm, number: e.target.value }); setInventoryHasChanges(true); }} placeholder="ИН-0001" />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '150px' }}>
                  <label>Дата</label>
                  <input type="date" value={inventoryForm.date || ''} onChange={e => { setInventoryForm({ ...inventoryForm, date: e.target.value }); setInventoryHasChanges(true); }} />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '200px' }}>
                  <label>Склад</label>
                  <select value={inventoryForm.warehouseId || ''} onChange={e => {
                    const whId = Number(e.target.value);
                    const wh = warehouses.find(w => w.id === whId);
                    const whItems = inventory.filter(i => i.warehouseId === whId);
                    const items: InventoryDocItem[] = whItems.map(i => ({
                      id: Date.now() + Math.random(), productId: i.productId, productName: i.productName, unit: i.unit,
                      expectedQty: i.quantity, actualQty: i.quantity, discrepancy: 0, serialNumbers: []
                    }));
                    setInventoryForm({ ...inventoryForm, warehouseId: whId, warehouseName: wh?.name, items });
                    setInventoryHasChanges(true);
                  }}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '200px' }}>
                  <label>Ответственный</label>
                  <select value={inventoryForm.responsibleId || ''} onChange={e => { setInventoryForm({ ...inventoryForm, responsibleId: e.target.value ? Number(e.target.value) : undefined }); setInventoryHasChanges(true); }}>
                    <option value="">Выберите...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="invoice-items">
                <h4 style={{ marginBottom: '10px' }}>Позиции для пересчёта</h4>
                <table className="data-table invoice-table">
                  <thead>
                    <tr><th style={{ width: '40px' }}>№</th><th style={{ minWidth: '250px' }}>Наименование</th><th style={{ width: '100px' }}>Учётное кол-во</th><th style={{ width: '120px' }}>Факт. кол-во</th><th style={{ width: '100px' }}>Расхождение</th><th style={{ width: '70px' }}>Ед.</th><th style={{ width: '100px' }}>Серийные номера</th></tr>
                  </thead>
                  <tbody>
                    {(inventoryForm.items || []).map((item, idx) => (
                      <tr key={item.id}>
                        <td>{idx + 1}</td>
                        <td>{item.productName}</td>
                        <td>{item.expectedQty}</td>
                        <td>
                          <input type="number" min="0" value={item.actualQty} onChange={e => {
                            const qty = Number(e.target.value);
                            const ni = (inventoryForm.items || []).map(i => i.id === item.id ? { ...i, actualQty: qty, discrepancy: qty - i.expectedQty } : i);
                            setInventoryForm({ ...inventoryForm, items: ni });
                            setInventoryHasChanges(true);
                          }} className="input-small" style={{ width: '90px' }} />
                        </td>
                        <td>
                          <span style={{ color: item.discrepancy > 0 ? '#22c55e' : item.discrepancy < 0 ? '#ef4444' : 'inherit', fontWeight: 'bold' }}>
                            {item.discrepancy > 0 ? '+' : ''}{item.discrepancy}
                          </span>
                        </td>
                        <td>{item.unit}</td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => { setInventorySerialItemId(item.id); setInventorySerialNumbers(item.serialNumbers || []); setShowInventorySerialModal(true); }} style={{ padding: '4px 12px' }}>
                            {item.serialNumbers?.length || 0 || '+'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(!inventoryForm.items || inventoryForm.items.length === 0) && (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>
                    Выберите склад для загрузки товаров
                  </div>
                )}
              </div>
            </div>
            <div className="modal-actions">
              <button onClick={() => {
                if (inventoryHasChanges) {
                  if (!confirm('Есть несохранённые изменения. Сохранить?')) {
                    setShowInventoryModal(false);
                    return;
                  }
                  saveInventoryDoc();
                }
                setShowInventoryModal(false);
              }} className="btn btn-outline">Закрыть</button>
              <button onClick={() => saveInventoryDoc()} className="btn btn-outline">Сохранить</button>
              {inventoryForm.status !== 'confirmed' && (
                <button onClick={() => conductInventoryDoc()} className="btn btn-primary">Провести</button>
              )}
              {inventoryForm.status === 'confirmed' && (
                <button onClick={() => unconductInventoryDoc()} className="btn btn-secondary">Распровести</button>
              )}
            </div>
          </div>
        </div>
      )}

      {showInventorySerialModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px', width: '95%' }}>
            <div className="modal-header">
              <h3>Серийные номера</h3>
              <button className="modal-close" onClick={() => setShowInventorySerialModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {(() => {
                const currentItem = (inventoryForm.items || []).find(i => i.id === inventorySerialItemId);
                const availableSerials = getAvailableSerials(currentItem?.productId || 0, inventoryForm.warehouseId || 0, inventory);
                const discrepancy = currentItem?.discrepancy || 0;
                const actualQty = currentItem?.actualQty || 0;
                const expectedQty = currentItem?.expectedQty || 0;
                const extraCount = actualQty - expectedQty;
                const missingCount = expectedQty - actualQty;

                if (discrepancy < 0) {
                  return (
                    <>
                      <p style={{ marginBottom: '10px', color: 'var(--color-danger)' }}>
                        <i className="fas fa-exclamation-triangle" style={{ marginRight: '6px' }}></i>
                        Недостача: {missingCount} шт. Выберите серийные номера для списания.
                      </p>
                      {availableSerials.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', padding: '20px', textAlign: 'center' }}>Нет серийных номеров на складе для этого товара</p>
                      ) : (
                        <>
                          <p style={{ marginBottom: '10px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                            Доступно на складе: {availableSerials.length} | Требуется списать: {Math.min(missingCount, availableSerials.length)}
                          </p>
                          <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px', padding: '8px' }}>
                            {availableSerials.map((sn, idx) => (
                              <label key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px', cursor: 'pointer', borderBottom: '1px solid var(--border)' }}>
                                <input
                                  type="checkbox"
                                  checked={inventorySerialNumbers.includes(sn)}
                                  onChange={e => {
                                    if (e.target.checked) {
                                      setInventorySerialNumbers([...inventorySerialNumbers, sn]);
                                    } else {
                                      setInventorySerialNumbers(inventorySerialNumbers.filter(s => s !== sn));
                                    }
                                  }}
                                />
                                <span>{sn}</span>
                              </label>
                            ))}
                          </div>
                          <p style={{ marginTop: '10px', fontSize: '13px' }}>
                            <strong>Выбрано:</strong> {inventorySerialNumbers.length} из {Math.min(missingCount, availableSerials.length)}
                          </p>
                          {inventorySerialNumbers.length > missingCount && (
                            <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>Выбрано больше номеров чем требуется ({inventorySerialNumbers.length} из {missingCount})</p>
                          )}
                        </>
                      )}
                    </>
                  );
                } else if (discrepancy > 0) {
                  return (
                    <>
                      <p style={{ marginBottom: '10px', color: '#22c55e' }}>
                        <i className="fas fa-plus-circle" style={{ marginRight: '6px' }}></i>
                        Излишек: +{extraCount} шт. Введите серийные номера для добавляемых товаров.
                      </p>
                      <textarea
                        value={inventorySerialNumbers.join('\n')}
                        onChange={e => setInventorySerialNumbers(e.target.value.split('\n').filter(s => s.trim()))}
                        placeholder={`Введите серийные номера (один на строку)\nТребуется: ${extraCount} номеров`}
                        rows={10}
                        style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', resize: 'vertical' }}
                      />
                      <p style={{ marginTop: '10px', fontSize: '13px' }}>
                        <strong>Введено:</strong> {inventorySerialNumbers.length} из {extraCount}
                      </p>
                      {inventorySerialNumbers.length > extraCount && (
                        <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>Введено больше номеров чем требуется ({inventorySerialNumbers.length} из {extraCount})</p>
                      )}
                    </>
                  );
                } else {
                  return (
                    <>
                      <p style={{ marginBottom: '10px', color: 'var(--text-secondary)' }}>
                        <i className="fas fa-check-circle" style={{ marginRight: '6px' }}></i>
                        Фактическое количество совпадает с учётным. Серийные номера не требуются.
                      </p>
                      <textarea
                        value={inventorySerialNumbers.join('\n')}
                        onChange={e => setInventorySerialNumbers(e.target.value.split('\n').filter(s => s.trim()))}
                        placeholder="Введите серийные номера (один на строку)"
                        rows={10}
                        style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', resize: 'vertical' }}
                      />
                    </>
                  );
                }
              })()}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowInventorySerialModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={() => {
                if (inventorySerialItemId) {
                  const ni = (inventoryForm.items || []).map(i => i.id === inventorySerialItemId ? { ...i, serialNumbers: inventorySerialNumbers } : i);
                  setInventoryForm({ ...inventoryForm, items: ni });
                  setInventoryHasChanges(true);
                }
                setShowInventorySerialModal(false);
              }} className="btn btn-primary">Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {viewingInventoryDoc && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1200px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Инвентаризация {viewingInventoryDoc.number}</h3>
              <span className={`badge ${viewingInventoryDoc.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                {viewingInventoryDoc.status === 'confirmed' ? 'Проведён' : 'Черновик'}
              </span>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '15px' }}>
                <div><strong>Дата:</strong> {viewingInventoryDoc.date}</div>
                <div><strong>Склад:</strong> {viewingInventoryDoc.warehouseName}</div>
                <div><strong>Ответственный:</strong> {viewingInventoryDoc.responsibleName || '-'}</div>
              </div>
              <table className="data-table invoice-table">
                <thead>
                  <tr><th style={{ width: '40px' }}>№</th><th style={{ minWidth: '250px' }}>Наименование</th><th style={{ width: '100px' }}>Учётное</th><th style={{ width: '120px' }}>Факт.</th><th style={{ width: '100px' }}>Расхождение</th><th style={{ width: '70px' }}>Ед.</th><th style={{ width: '100px' }}>Серийные</th></tr>
                </thead>
                <tbody>
                  {viewingInventoryDoc.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.productName}</td>
                      <td>{item.expectedQty}</td>
                      <td>{item.actualQty}</td>
                      <td>
                        <span style={{ color: item.discrepancy > 0 ? '#22c55e' : item.discrepancy < 0 ? '#ef4444' : 'inherit', fontWeight: 'bold' }}>
                          {item.discrepancy > 0 ? '+' : ''}{item.discrepancy}
                        </span>
                      </td>
                      <td>{item.unit}</td>
                      <td>{(item.serialNumbers || []).length || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingInventoryDoc(null)} className="btn btn-outline">Закрыть</button>
              {viewingInventoryDoc.status === 'draft' && (
                <button onClick={() => { conductInventoryDoc(viewingInventoryDoc); setViewingInventoryDoc(null); }} className="btn btn-primary">Провести</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}