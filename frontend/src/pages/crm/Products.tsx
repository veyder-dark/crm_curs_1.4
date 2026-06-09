import { useState, useEffect } from 'react';
import '../ModulePage.css';
import './Products.css';

interface Item {
  id: number;
  name: string;
  barcode?: string;
  groupId?: number;
  price: number;
  unit: string;
  manufacturer?: string;
  description: string;
  active: boolean;
  type: 'product' | 'service' | 'group';
  parentId?: number;
  archive: boolean;
  color?: string;
}

const defaultItems: Item[] = [
  { id: 1, name: 'Сайты', price: 0, unit: '', description: 'Группа для сайтов', active: true, type: 'group', archive: false },
  { id: 2, name: 'Создание сайта', price: 25000, unit: 'услуга', description: 'Разработка сайта', active: true, type: 'service', archive: false },
  { id: 3, name: 'SEO продвижение', price: 15000, unit: 'мес', description: 'Продвижение сайта', active: true, type: 'service', archive: false },
  { id: 4, name: 'Хостинг', price: 1200, unit: 'год', description: 'Хостинг', active: true, type: 'product', archive: false },
  { id: 5, name: 'Домен .ru', price: 600, unit: 'год', description: 'Домен', active: true, type: 'product', archive: false },
];

function loadItems(): Item[] {
  try {
    const saved = localStorage.getItem('upcrm-products');
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultItems;
}

export default function Products() {
  const [items, setItems] = useState<Item[]>(loadItems);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [showArchive] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [modalType, setModalType] = useState<'product' | 'service' | 'group'>('product');
  const [activeTab, setActiveTab] = useState<'products' | 'services' | 'groups' | 'archive'>('products');
  const [sortBy, setSortBy] = useState<'name' | 'group' | 'price'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [previewItem, setPreviewItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState<Partial<Item>>({
    name: '', barcode: '', groupId: undefined, price: 0, unit: 'шт', manufacturer: '', description: '', active: true, color: '#3b82f6'
  });

  useEffect(() => {
    localStorage.setItem('upcrm-products', JSON.stringify(items));
  }, [items]);

  const groups = items.filter(i => i.type === 'group' && !i.archive);
  const isProductsTab = activeTab === 'products';
  const isServicesTab = activeTab === 'services';
  const isGroupsTab = activeTab === 'groups';
  const isArchiveTab = activeTab === 'archive';
  
  const filteredItems = items
    .filter(i => {
      const isArchive = isArchiveTab;
      const matchArchive = isArchive ? i.archive : !i.archive;
      const matchSearch = search === '' || i.name.toLowerCase().includes(search.toLowerCase());
      const matchGroup = groupFilter === 'all' || i.groupId === Number(groupFilter) || (i.type === 'group' && groupFilter === 'all');
      let matchType = true;
      switch (true) {
        case isProductsTab: matchType = i.type === 'product'; break;
        case isServicesTab: matchType = i.type === 'service'; break;
        case isGroupsTab: matchType = i.type === 'group'; break;
        case isArchiveTab: matchType = i.type !== 'service'; break;
      }
      return matchSearch && matchGroup && matchArchive && matchType;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'name') {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === 'price') {
        comparison = a.price - b.price;
      } else if (sortBy === 'group') {
        const groupA = groups.find(g => g.id === a.groupId)?.name || '';
        const groupB = groups.find(g => g.id === b.groupId)?.name || '';
        comparison = groupA.localeCompare(groupB);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleAdd = (type: 'product' | 'service' | 'group') => {
    setModalType(type);
    setEditingItem(null);
    setFormData({
      name: '', barcode: '', groupId: undefined, price: 0, unit: 'шт', manufacturer: '', description: '', active: true, color: '#3b82f6'
    });
    setShowModal(true);
  };

  const handleEdit = (item: Item) => {
    setModalType(item.type);
    setEditingItem(item);
    setFormData({ ...item });
    setShowModal(true);
  };

  const handleSave = () => {
    if (editingItem) {
      setItems(items.map(i => i.id === editingItem.id ? { ...i, ...formData } as Item : i));
    } else {
      const newItem: Item = {
        id: Date.now(),
        name: formData.name || '',
        barcode: formData.barcode,
        groupId: formData.groupId,
        price: formData.price || 0,
        unit: formData.unit || 'шт',
        manufacturer: formData.manufacturer,
        description: formData.description || '',
        active: formData.active ?? true,
        type: modalType,
        parentId: formData.parentId,
        archive: false,
        color: formData.color,
      };
      setItems([...items, newItem]);
    }
    setShowModal(false);
  };

  const handleDelete = (item: Item) => {
    setItemToDelete(item);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      setItems(items.map(i => i.id === itemToDelete.id ? { ...i, archive: true } : i));
    }
    setShowDeleteModal(false);
    setItemToDelete(null);
  };

  const handleRestore = (item: Item) => {
    setItems(items.map(i => i.id === item.id ? { ...i, archive: false } : i));
  };

  const exportCSV = () => {
    const headers = ['Название', 'Тип', 'Цена', 'Ед.изм', 'Штрихкод', 'Производитель', 'Описание', 'Активен'];
    const rows = items.filter(i => !showArchive || i.archive).map(i => {
      const typeMap = { group: '1', product: '2', service: '3' };
      return [i.name, typeMap[i.type], i.price, i.unit, i.barcode || '', i.manufacturer || '', i.description, i.active ? 'Да' : 'Нет'];
    });
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'products.csv';
    link.click();
  };

  const importCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').slice(1);
      const typeMap: Record<string, Item['type']> = { '1': 'group', '2': 'product', '3': 'service' };
      const newItems = lines.map(line => {
        const [name, type, price, unit, barcode, manufacturer, description, active] = line.split(',');
        return {
          id: Date.now() + Math.random(),
          name: name.replace('\ufeff', ''),
          type: typeMap[type] || 'product',
          price: Number(price) || 0,
          unit: unit || 'шт',
          barcode, manufacturer, description,
          active: active === 'Да',
          archive: false,
        };
      }).filter(i => i.name);
      setItems([...items, ...newItems as Item[]]);
    };
    reader.readAsText(file);
  };

  const getIcon = (type: Item['type']) => {
    switch (type) {
      case 'product': return '📦';
      case 'service': return '🔧';
      case 'group': return '📁';
    }
  };

  const getIconClass = (type: Item['type']) => {
    switch (type) {
      case 'product': return 'icon-product';
      case 'service': return 'icon-service';
      case 'group': return 'icon-group';
    }
  };

  return (
    <div className="module-page">
      <h1>Номенклатура</h1>
      <p className="module-subtitle">Справочник товаров и услуг</p>

      <div className="tabs">
        <button className={`tab ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>
          <i className="fas fa-box"></i> Товары
        </button>
        <button className={`tab ${activeTab === 'services' ? 'active' : ''}`} onClick={() => setActiveTab('services')}>
          <i className="fas fa-tools"></i> Услуги
        </button>
        <button className={`tab ${activeTab === 'groups' ? 'active' : ''}`} onClick={() => setActiveTab('groups')}>
          <i className="fas fa-folder"></i> Группы
        </button>
        <button className={`tab ${activeTab === 'archive' ? 'active' : ''}`} onClick={() => setActiveTab('archive')}>
          <i className="fas fa-archive"></i> Архив
        </button>
      </div>

      {activeTab !== 'archive' && (
        <div className="products-toolbar">
          <div className="toolbar-row">
            <input type="text" placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)} className="search-input" style={{ flex: 1, minWidth: '180px' }} />
            <select value={groupFilter} onChange={e => setGroupFilter(e.target.value)} className="filter-select">
              <option value="all">Все группы</option>
              {groups.map(g => <option key={g.id} value={String(g.id)}>{g.name}</option>)}
            </select>
            <button onClick={exportCSV} className="btn btn-outline">Экспорт CSV</button>
            <label className="btn btn-outline import-btn">
              Импорт CSV
              <input type="file" accept=".csv" onChange={importCSV} hidden />
            </label>
            <div className="dropdown-add">
              <button onClick={() => setShowAddMenu(!showAddMenu)} className="btn btn-primary">+ Добавить <i className="fas fa-angle-down" style={{marginLeft: '8px'}}></i></button>
              {showAddMenu && (
                <div className="dropdown-menu">
                  <div onClick={() => { handleAdd('product'); setShowAddMenu(false); }}><i className="fas fa-box"></i> Товар</div>
                  <div onClick={() => { handleAdd('service'); setShowAddMenu(false); }}><i className="fas fa-tools"></i> Услуга</div>
                  <div onClick={() => { handleAdd('group'); setShowAddMenu(false); }}><i className="fas fa-folder"></i> Группа</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {(isProductsTab || isServicesTab || isArchiveTab) && (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '50px' }}>№</th>
                <th className="sortable" onClick={() => { setSortBy('name'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                  Товар {sortBy === 'name' && <i className={`fas fa-sort-${sortOrder}`}></i>}
                </th>
                <th className="sortable" onClick={() => { setSortBy('group'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                  Группа {sortBy === 'group' && <i className={`fas fa-sort-${sortOrder}`}></i>}
                </th>
                <th className="sortable" onClick={() => { setSortBy('price'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                  Цена {sortBy === 'price' && <i className={`fas fa-sort-${sortOrder}`}></i>}
                </th>
                <th>Ед. изм.</th>
                <th>Активен</th>
                <th>Действие</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.filter(i => i.type !== 'group').map((item, idx) => {
                const group = groups.find(g => g.id === item.groupId);
                return (
                  <tr key={item.id} className={!item.active ? 'inactive-row' : ''} onClick={() => setPreviewItem(item)}>
                    <td>{idx + 1}</td>
                    <td>
                      <div className="product-cell">
                        <span className={`item-icon-small ${getIconClass(item.type)}`}>{getIcon(item.type)}</span>
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td>
                      {group ? (
                        <div className="group-cell">
                          <span className="group-color" style={{ background: group.color || '#3b82f6' }}></span>
                          <span>{group.name}</span>
                        </div>
                      ) : <span className="text-muted">-</span>}
                    </td>
                    <td>{item.price.toLocaleString()} ₽</td>
                    <td>{item.unit || '-'}</td>
                    <td>
                      <label className="switch">
                        <input 
                          type="checkbox" 
                          checked={item.active} 
                          onChange={(e) => {
                            setItems(items.map(i => i.id === item.id ? { ...i, active: e.target.checked } : i));
                          }}
                        />
                        <span className="slider"></span>
                      </label>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button onClick={(e) => { e.stopPropagation(); handleEdit(item); }} className="btn-icon" title="Редактировать">
                          <i className="fas fa-edit"></i>
                        </button>
                        {isArchiveTab ? (
                          <button onClick={(e) => { e.stopPropagation(); handleRestore(item); }} className="btn-icon restore" title="Восстановить">
                            <i className="fas fa-trash-restore"></i>
                          </button>
                        ) : (
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(item); }} className="btn-icon delete" title="Удалить">
                            <i className="fas fa-trash"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {(isGroupsTab) && (
        <div className="nomenclature-grid">
          {filteredItems.filter(i => i.type === 'group').map(group => (
            <div className="item-card group" key={group.id} onClick={() => handleEdit(group)}>
              <div className={`item-icon ${getIconClass(group.type)}`} style={{ background: group.color ? `${group.color}20` : undefined }}>
                <span className="color-dot" style={{ background: group.color || '#3b82f6' }}></span>
                <i className="fas fa-folder" style={{ color: group.color || '#3b82f6' }}></i>
              </div>
              <div className="item-info">
                <h3>{group.name}</h3>
                <p>{group.description}</p>
                {!group.active && <span className="inactive-badge">Неактивен</span>}
              </div>
              {isArchiveTab ? (
                <button onClick={(e) => { e.stopPropagation(); handleRestore(group); }} className="restore-btn">Восстановить</button>
              ) : (
                <button onClick={(e) => { e.stopPropagation(); handleDelete(group); }} className="delete-btn"><i className="fas fa-trash"></i></button>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingItem ? 'Редактирование' : modalType === 'product' ? 'Новый товар' : modalType === 'service' ? 'Новая услуга' : 'Новая группа'}</h2>
            <div className="form-grid">
              <div className="form-group">
                <label>Название *</label>
                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              
              {modalType === 'product' && (
                <>
                  <div className="form-group">
                    <label>Штрих-код</label>
                    <input type="text" value={formData.barcode} onChange={e => setFormData({ ...formData, barcode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Группа</label>
                    <select value={formData.groupId || ''} onChange={e => setFormData({ ...formData, groupId: e.target.value ? Number(e.target.value) : undefined })}>
                      <option value="">Нет</option>
                      {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Цена *</label>
                    <input type="number" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label>Ед. измерения</label>
                    <select value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })}>
                      <option value="шт">шт.</option>
                      <option value="кг">кг</option>
                      <option value="метр">метр</option>
                      <option value="литр">литр</option>
                      <option value="час">час</option>
                      <option value="год">год</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Производитель</label>
                    <input type="text" value={formData.manufacturer} onChange={e => setFormData({ ...formData, manufacturer: e.target.value })} />
                  </div>
                </>
              )}

              {modalType === 'service' && (
                <>
                  <div className="form-group">
                    <label>Цена *</label>
                    <input type="number" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label>Ед. измерения</label>
                    <select value={formData.unit} onChange={e => setFormData({ ...formData, unit: e.target.value })}>
                      <option value="услуга">услуга</option>
                      <option value="час">час</option>
                      <option value="шт">шт.</option>
                    </select>
                  </div>
                </>
              )}

              {modalType === 'group' && (
                <>
                  <div className="form-group">
                    <label>Цвет</label>
                    <div className="color-picker">
                      <input type="color" value={formData.color || '#3b82f6'} onChange={e => setFormData({ ...formData, color: e.target.value })} />
                      <span className="color-preview" style={{ background: formData.color || '#3b82f6' }}></span>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Родительская группа</label>
                    <select value={formData.parentId || ''} onChange={e => setFormData({ ...formData, parentId: e.target.value ? Number(e.target.value) : undefined })}>
                      <option value="">Главное меню</option>
                      {groups.filter(g => g.id !== editingItem?.id).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                    </select>
                  </div>
                </>
              )}

              <div className="form-group full-width">
                <label>Описание</label>
                <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} />
              </div>

              <div className="form-group">
                <label className="active-toggle">
                  <input type="checkbox" checked={formData.active} onChange={e => setFormData({ ...formData, active: e.target.checked })} />
                  Активен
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
              <p>Вы уверены, что хотите удалить "{itemToDelete?.name}"?</p>
              <p className="delete-hint">Товар будет перемещён в архив.</p>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowDeleteModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={confirmDelete} className="btn btn-danger">Удалить</button>
            </div>
          </div>
        </div>
      )}

      {previewItem && (
        <div className="modal-overlay">
          <div className="modal preview-modal" onClick={e => e.stopPropagation()}>
            <div className="preview-header">
              <div className={`preview-icon ${getIconClass(previewItem.type)}`}>
                {getIcon(previewItem.type)}
              </div>
              <div className="preview-title">
                <h2>{previewItem.name}</h2>
                <span className={`status-badge ${previewItem.active ? 'активный' : 'неактивный'}`}>
                  {previewItem.active ? 'Активен' : 'Неактивен'}
                </span>
              </div>
              <button className="close-btn" onClick={() => setPreviewItem(null)}>
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="preview-content">
              <div className="preview-grid">
                <div className="preview-field">
                  <label>Группа</label>
                  {groups.find(g => g.id === previewItem.groupId) ? (
                    <div className="group-cell">
                      <span className="group-color" style={{ background: groups.find(g => g.id === previewItem.groupId)?.color || '#3b82f6' }}></span>
                      <span>{groups.find(g => g.id === previewItem.groupId)?.name}</span>
                    </div>
                  ) : <span className="text-muted">-</span>}
                </div>
                <div className="preview-field">
                  <label>Цена</label>
                  <span className="price">{previewItem.price.toLocaleString()} ₽ {previewItem.unit !== 'шт' && `/${previewItem.unit}`}</span>
                </div>
                <div className="preview-field">
                  <label>Ед. измерения</label>
                  <span>{previewItem.unit || '-'}</span>
                </div>
                {previewItem.barcode && (
                  <div className="preview-field">
                    <label>Штрих-код</label>
                    <span>{previewItem.barcode}</span>
                  </div>
                )}
                {previewItem.manufacturer && (
                  <div className="preview-field">
                    <label>Производитель</label>
                    <span>{previewItem.manufacturer}</span>
                  </div>
                )}
              </div>
              {previewItem.description && (
                <div className="preview-field full-width">
                  <label>Описание</label>
                  <p>{previewItem.description}</p>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button onClick={() => setPreviewItem(null)} className="btn btn-outline">Закрыть</button>
              <button onClick={() => { setPreviewItem(null); handleEdit(previewItem); }} className="btn btn-primary">
                <i className="fas fa-edit"></i> Редактировать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}