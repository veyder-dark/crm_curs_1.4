import { useState, useEffect } from 'react';
import './Inventory.css';

interface InventoryDocItem { productId: number; productName: string; unit: string; expectedQty: number; actualQty: number; discrepancy: number; }
interface InventoryDoc { id: number; number: string; date: string; warehouseId: number; warehouseName: string; responsibleId?: number; responsibleName?: string; items: InventoryDocItem[]; status: 'draft' | 'confirmed'; createdAt: string; }
interface WarehouseItem { id: number; name: string; type: 'real' | 'virtual'; address: string; active: boolean; }
interface Employee { id: number; name: string; archive?: boolean; }
interface InventoryItem { productId: number; productName: string; unit: string; quantity: number; warehouseId: number; price: number; }

function loadWarehouses(): WarehouseItem[] {
  try {
    const s = localStorage.getItem('upcrm-warehouses');
    if (s) { const items = JSON.parse(s); if (items.length > 0) return items; }
  } catch {}
  return [{ id: 1, name: 'Основной склад', type: 'real', address: '', active: true }];
}
function loadEmployees(): Employee[] {
  try {
    const s = localStorage.getItem('upcrm-employees');
    if (s) { const items = JSON.parse(s); return items.filter((e: Employee) => !e.archive); }
  } catch {}
  return [{ id: 1, name: 'Иванов Иван Иванович' }];
}
function loadInventory(): InventoryItem[] {
  try {
    const s = localStorage.getItem('upcrm-inventory');
    if (s) return JSON.parse(s);
  } catch {}
  return [];
}
function loadInventoryDocs(): InventoryDoc[] {
  try {
    const s = localStorage.getItem('upcrm-inventory-docs');
    if (s) return JSON.parse(s);
  } catch {}
  return [];
}

export default function Inventory() {
  const [warehouses] = useState<WarehouseItem[]>(loadWarehouses);
  const [employees] = useState<Employee[]>(loadEmployees);
  const [inventory] = useState<InventoryItem[]>(loadInventory);
  const [inventoryDocs, setInventoryDocs] = useState<InventoryDoc[]>(loadInventoryDocs);
  const [activeTab, setActiveTab] = useState<'documents' | 'completed'>('documents');
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState<Partial<InventoryDoc>>({});
  const [viewingDoc, setViewingDoc] = useState<InventoryDoc | null>(null);
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all');
  const [docSearch, setDocSearch] = useState('');

  useEffect(() => { localStorage.setItem('upcrm-inventory-docs', JSON.stringify(inventoryDocs)); }, [inventoryDocs]);

  const filteredDocs = inventoryDocs.filter(d => {
    if (activeTab === 'completed' && d.status !== 'confirmed') return false;
    if (activeTab === 'documents' && d.status !== 'draft') return false;
    if (warehouseFilter !== 'all' && d.warehouseId !== Number(warehouseFilter)) return false;
    if (docSearch && !d.number.toLowerCase().includes(docSearch.toLowerCase())) return false;
    return true;
  });

  const createNew = () => {
    setForm({ id: 0, number: '', date: new Date().toISOString().split('T')[0], warehouseId: undefined, items: [], status: 'draft' });
    setShowFormModal(true);
  };

  const selectWarehouse = (whId: number) => {
    const wh = warehouses.find(w => w.id === whId);
    const whItems = inventory.filter(i => i.warehouseId === whId);
    const items: InventoryDocItem[] = whItems.map(i => ({
      productId: i.productId, productName: i.productName, unit: i.unit,
      expectedQty: i.quantity, actualQty: i.quantity, discrepancy: 0
    }));
    setForm({ ...form, warehouseId: whId, warehouseName: wh?.name, items });
  };

  const updateItemActual = (productId: number, actualQty: number) => {
    const items = (form.items || []).map(i => {
      if (i.productId === productId) return { ...i, actualQty, discrepancy: actualQty - i.expectedQty };
      return i;
    });
    setForm({ ...form, items });
  };

  const saveDoc = () => {
    if (!form.warehouseId) { alert('Выберите склад'); return; }
    const wh = warehouses.find(w => w.id === form.warehouseId);
    const emp = employees.find(e => e.id === form.responsibleId);
    if (form.id) {
      setInventoryDocs(inventoryDocs.map(d => d.id === form.id ? { ...d, warehouseName: wh?.name || d.warehouseName, responsibleName: emp?.name || d.responsibleName, items: form.items || [] } : d));
    } else {
      const newDoc: InventoryDoc = {
        id: Date.now(),
        number: `ИН-${Date.now()}`,
        date: form.date || new Date().toISOString().split('T')[0],
        warehouseId: form.warehouseId!,
        warehouseName: wh?.name || '',
        responsibleId: form.responsibleId,
        responsibleName: emp?.name,
        items: form.items || [],
        status: 'draft',
        createdAt: new Date().toISOString()
      };
      setInventoryDocs([...inventoryDocs, newDoc]);
    }
    setShowFormModal(false);
  };

  const confirmDoc = (doc: InventoryDoc) => {
    if (!confirm('Провести инвентаризацию? Фактические остатки будут записаны в склад.')) return;
    const newInventory = [...inventory];
    doc.items.forEach(item => {
      const idx = newInventory.findIndex(i => i.productId === item.productId && i.warehouseId === doc.warehouseId);
      if (idx >= 0) {
        newInventory[idx] = { ...newInventory[idx], quantity: item.actualQty };
      }
    });
    localStorage.setItem('upcrm-inventory', JSON.stringify(newInventory));
    setInventoryDocs(inventoryDocs.map(d => d.id === doc.id ? { ...d, status: 'confirmed' as const } : d));
    alert('Инвентаризация проведена!');
  };

  const deleteDoc = (id: number) => {
    if (!confirm('Удалить документ?')) return;
    setInventoryDocs(inventoryDocs.filter(d => d.id !== id));
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1><i className="fas fa-clipboard-check"></i> Инвентаризация</h1>
        <button className="btn btn-primary" onClick={createNew}>
          <i className="fas fa-plus"></i> Создать инвентаризацию
        </button>
      </div>

      <div className="tab-bar">
        <button className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}>Документы</button>
        <button className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`} onClick={() => setActiveTab('completed')}>Проведённые</button>
      </div>

      <div className="filters-row">
        <select value={warehouseFilter} onChange={e => setWarehouseFilter(e.target.value)} className="filter-select">
          <option value="all">Все склады</option>
          {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <input type="text" placeholder="Поиск по номеру..." value={docSearch} onChange={e => setDocSearch(e.target.value)} className="search-input" />
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr><th>№</th><th>Дата</th><th>Склад</th><th>Позиций</th><th>Статус</th><th>Действия</th></tr>
          </thead>
          <tbody>
            {filteredDocs.length === 0 ? (
              <tr><td colSpan={6} className="empty-row">Нет документов</td></tr>
            ) : filteredDocs.map((doc) => (
              <tr key={doc.id}>
                <td>{doc.number}</td>
                <td>{doc.date}</td>
                <td>{doc.warehouseName}</td>
                <td>{doc.items.length}</td>
                <td><span className={`badge ${doc.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>{doc.status === 'confirmed' ? 'Проведён' : 'Черновик'}</span></td>
                <td>
                  <div className="action-buttons">
                    <button className="btn-icon" title="Просмотр" onClick={() => setViewingDoc(doc)}><i className="fas fa-eye"></i></button>
                    {doc.status === 'draft' && (
                      <>
                        <button className="btn-icon" title="Провести" onClick={() => confirmDoc(doc)}><i className="fas fa-check"></i></button>
                        <button className="btn-icon delete" title="Удалить" onClick={() => deleteDoc(doc.id)}><i className="fas fa-trash"></i></button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showFormModal && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1000px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Инвентаризация</h3>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: '1', minWidth: '150px' }}>
                  <label>Номер</label>
                  <input type="text" value={form.number || ''} readOnly />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '150px' }}>
                  <label>Дата</label>
                  <input type="date" value={form.date || ''} onChange={e => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '200px' }}>
                  <label>Склад</label>
                  <select value={form.warehouseId || ''} onChange={e => selectWarehouse(Number(e.target.value))}>
                    <option value="">Выберите...</option>
                    {warehouses.filter(w => w.active).map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ flex: '1', minWidth: '200px' }}>
                  <label>Ответственный</label>
                  <select value={form.responsibleId || ''} onChange={e => setForm({ ...form, responsibleId: e.target.value ? Number(e.target.value) : undefined })}>
                    <option value="">Выберите...</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>

              {form.items && form.items.length > 0 && (
                <div className="invoice-items" style={{ marginTop: '15px' }}>
                  <h4>Позиции для пересчёта</h4>
                  <table className="data-table">
                    <thead>
                      <tr><th>№</th><th>Товар</th><th>Ожидаемое кол-во</th><th>Факт. кол-во</th><th>Расхождение</th></tr>
                    </thead>
                    <tbody>
                      {form.items.map((item, idx) => (
                        <tr key={item.productId}>
                          <td>{idx + 1}</td>
                          <td>{item.productName}</td>
                          <td>{item.expectedQty} {item.unit}</td>
                          <td>
                            <input type="number" min="0" value={item.actualQty} onChange={e => updateItemActual(item.productId, Number(e.target.value))} className="input-small" style={{ width: '100px' }} />
                          </td>
                          <td>
                            <span style={{ color: item.discrepancy > 0 ? '#22c55e' : item.discrepancy < 0 ? '#ef4444' : 'inherit', fontWeight: 'bold' }}>
                              {item.discrepancy > 0 ? '+' : ''}{item.discrepancy} {item.unit}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowFormModal(false)} className="btn btn-outline">Закрыть</button>
              <button onClick={saveDoc} className="btn btn-primary" disabled={!form.warehouseId}>Сохранить</button>
            </div>
          </div>
        </div>
      )}

      {viewingDoc && (
        <div className="modal-overlay">
          <div className="modal modal-lg" style={{ maxWidth: '1000px', width: '95%' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Инвентаризация {viewingDoc.number}</h3>
              <span className={`badge ${viewingDoc.status === 'confirmed' ? 'badge-success' : 'badge-info'}`}>
                {viewingDoc.status === 'confirmed' ? 'Проведён' : 'Черновик'}
              </span>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', marginBottom: '15px' }}>
                <div><strong>Дата:</strong> {viewingDoc.date}</div>
                <div><strong>Склад:</strong> {viewingDoc.warehouseName}</div>
                <div><strong>Ответственный:</strong> {viewingDoc.responsibleName || '-'}</div>
              </div>
              <table className="data-table">
                <thead>
                  <tr><th>№</th><th>Товар</th><th>Ожидаемое</th><th>Фактическое</th><th>Расхождение</th></tr>
                </thead>
                <tbody>
                  {viewingDoc.items.map((item, idx) => (
                    <tr key={item.productId}>
                      <td>{idx + 1}</td>
                      <td>{item.productName}</td>
                      <td>{item.expectedQty} {item.unit}</td>
                      <td>{item.actualQty} {item.unit}</td>
                      <td>
                        <span style={{ color: item.discrepancy > 0 ? '#22c55e' : item.discrepancy < 0 ? '#ef4444' : '#666', fontWeight: 'bold' }}>
                          {item.discrepancy > 0 ? '+' : ''}{item.discrepancy} {item.unit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button onClick={() => setViewingDoc(null)} className="btn btn-outline">Закрыть</button>
              {viewingDoc.status === 'draft' && (
                <button onClick={() => { confirmDoc(viewingDoc); setViewingDoc(null); }} className="btn btn-primary">Провести</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}