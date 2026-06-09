import { useState, useEffect, useRef } from 'react';
import '../ModulePage.css';
import './Clients.css';
import { SignatureStampOverlay, type StampPosition, type DocType } from '../../components/SignatureStampOverlay';
import {
  getSignaturePosition,
  getStampPosition,
  setSignaturePosition,
  setStampPosition,
  loadCompanyInfo as loadCompanyInfoLite,
} from '../../utils/companyInfo';

interface Client {
  id: number;
  company: string;
  contactPerson: string;
  inn: string;
  kpp: string;
  phones: string[];
  emails: string[];
  address: string;
  status: 'Лид' | 'Активный' | 'Неактивный';
  note: string;
  ltv: number;
  dealsCount: number;
}

const defaultClients: Client[] = [
  { id: 1, company: 'ООО "ТехноДом"', contactPerson: 'Иванов А.С.', inn: '7712345678', kpp: '771201001', phones: ['+7 495 123-45-67', '+7 495 123-45-68'], emails: ['info@technodom.ru'], address: 'Москва, ул. Ленина, 1', status: 'Активный', note: 'Крупный клиент', ltv: 125000, dealsCount: 5 },
  { id: 2, company: 'ИП Петров', contactPerson: 'Петров И.И.', inn: '5032076247', kpp: '', phones: ['+7 912 345-67-89'], emails: ['petrov@ya.ru'], address: 'Санкт-Петербург, Невский пр., 22', status: 'Активный', note: '', ltv: 45000, dealsCount: 2 },
  { id: 3, company: 'ЗАО "Вектор"', contactPerson: 'Сидоров В.П.', inn: '7701234567', kpp: '770101001', phones: ['+7 495 987-65-43', '+7 495 987-65-44', '+7 495 987-65-45'], emails: ['vector@company.com', 'info@vector.ru'], address: 'Москва, ул. Тверская, 15', status: 'Лид', note: 'Новая компания', ltv: 0, dealsCount: 0 },
  { id: 4, company: 'ООО "СтройИнвест"', contactPerson: 'Козлов М.Н.', inn: '7707083893', kpp: '770701001', phones: ['+7 495 111-22-33'], emails: ['invest@stroy.ru'], address: 'Екатеринбург, ул. Ленина, 50', status: 'Неактивный', note: 'Переехали', ltv: 85000, dealsCount: 3 },
];

const addresses = [
  'Москва, ул. Ленина, 1', 'Москва, ул. Тверская, 15', 'Москва, ул. Арбат, 30',
  'Санкт-Петербург, Невский пр., 22', 'Санкт-Петербург, Московский пр., 100',
  'Екатеринбург, ул. Ленина, 50', 'Казань, ул. Баумана, 25',
  'Новосибирск, ул. Красная, 80', 'Сочи, Морской пер., 5',
];

function loadClients(): Client[] {
  try {
    const saved = localStorage.getItem('upcrm-clients');
    if (saved) return JSON.parse(saved);
  } catch {}
  return defaultClients;
}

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
}

function loadCompanyInfo(): CompanyInfo {
  try {
    const s = localStorage.getItem('upcrm-company-info');
    if (s) {
      const parsed = JSON.parse(s);
      return { ...{
        name: 'UpCRM Tech', companyType: 'ooo' as const, inn: '', kpp: '', ogrn: '', ogrnip: '',
        address: '', phone: '', email: '', bankName: '', bankBik: '', bankAccount: '',
        corrAccount: '', director: '', accountant: '', taxSystem: 'osn' as const,
      }, ...parsed };
    }
  } catch {}
  return {
    name: 'UpCRM Tech', companyType: 'ooo', inn: '', kpp: '', ogrn: '', ogrnip: '',
    address: '', phone: '', email: '', bankName: '', bankBik: '', bankAccount: '',
    corrAccount: '', director: '', accountant: '', taxSystem: 'osn',
  };
}

function numberToRussianWords(n: number): string {
  if (n === 0) return 'Ноль рублей 00 копеек';
  const rubles = Math.floor(n);
  const kopecks = Math.round((n - rubles) * 100);
  const units = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const unitsF = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const teens = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const hundreds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
  const getForm = (num: number, fs: string[]): string => {
    const lt = num % 100;
    const l = num % 10;
    if (lt >= 11 && lt <= 19) return fs[2];
    if (l === 1) return fs[0];
    if (l >= 2 && l <= 4) return fs[1];
    return fs[2];
  };
  const three = (num: number, fem: boolean): string => {
    if (num === 0) return '';
    const h = Math.floor(num / 100);
    const t = Math.floor((num % 100) / 10);
    const u = num % 10;
    let r = '';
    if (h > 0) r += hundreds[h] + ' ';
    if (t === 1) {
      r += teens[u] + ' ';
    } else {
      if (t > 0) r += tens[t] + ' ';
      if (u > 0) r += (fem && u <= 2 ? unitsF[u] : units[u]) + ' ';
    }
    return r.trim();
  };
  const groups: { v: number; f: string[]; fem: boolean }[] = [
    { v: Math.floor(rubles / 1_000_000_000) % 1000, f: ['миллиард', 'миллиарда', 'миллиардов'], fem: false },
    { v: Math.floor(rubles / 1_000_000) % 1000, f: ['миллион', 'миллиона', 'миллионов'], fem: false },
    { v: Math.floor(rubles / 1000) % 1000, f: ['тысяча', 'тысячи', 'тысяч'], fem: true },
    { v: rubles % 1000, f: ['рубль', 'рубля', 'рублей'], fem: false },
  ];
  let result = '';
  for (const g of groups) {
    if (g.v === 0) continue;
    const w = three(g.v, g.fem);
    if (w) result += w + ' ';
    result += getForm(g.v, g.f) + ' ';
  }
  result = result.trim() || 'Ноль';
  result = result.charAt(0).toUpperCase() + result.slice(1);
  const kopForm = getForm(kopecks, ['копейка', 'копейки', 'копеек']);
  return `${result} ${kopecks.toString().padStart(2, '0')} ${kopForm}`;
}

interface Task {
  id: number;
  title: string;
  status: 'new' | 'inProgress' | 'completed' | 'cancelled' | 'overdue';
  archived?: boolean;
  clientId: number | null;
  clientName: string;
  clientPhone: string;
  services: { id: number; name: string; price: number }[];
  products: { id: number; name: string; price: number; quantity: number }[];
}

function loadTasks(): Task[] {
  try {
    const s = localStorage.getItem('upcrm-tasks');
    if (s) return JSON.parse(s);
  } catch {}
  return [];
}

interface InvoiceItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
}

interface Invoice {
  id: number;
  number: string;
  date: string;
  clientId: number | null;
  clientName: string;
  clientInn: string;
  clientKpp: string;
  clientAddress: string;
  clientPhones: string;
  taskId: number;
  taskTitle: string;
  items: InvoiceItem[];
  total: number;
  status: 'Выставлен' | 'Оплачен' | 'Отменён';
  companySnapshot: CompanyInfo;
  archived?: boolean;
}

function loadInvoices(): Invoice[] {
  try {
    const s = localStorage.getItem('upcrm-invoices');
    if (s) {
      const arr: Invoice[] = JSON.parse(s);
      return arr.map(i => ({ ...i, archived: i.archived ?? false }));
    }
  } catch {}
  return [];
}

function saveInvoices(invs: Invoice[]) {
  localStorage.setItem('upcrm-invoices', JSON.stringify(invs));
}

interface UPD {
  id: number;
  number: string;
  date: string;
  status: 'Выставлен' | 'Подписан' | 'Отменён';
  clientId: number | null;
  clientName: string;
  clientInn: string;
  clientKpp: string;
  clientAddress: string;
  clientPhones: string;
  baseInvoiceId: number;
  baseInvoiceNumber: string;
  items: InvoiceItem[];
  total: number;
  companySnapshot: CompanyInfo;
  archived?: boolean;
}

function loadUpds(): UPD[] {
  try {
    const s = localStorage.getItem('upcrm-upds');
    if (s) {
      const arr: UPD[] = JSON.parse(s);
      return arr.map(u => ({ ...u, archived: u.archived ?? false }));
    }
  } catch {}
  return [];
}

function saveUpds(items: UPD[]) {
  localStorage.setItem('upcrm-upds', JSON.stringify(items));
}

function nextUpdNumber(items: UPD[]): string {
  const year = new Date().getFullYear();
  const prefix = `УПД-${year}-`;
  const yearItems = items.filter(u => u.number.startsWith(prefix));
  const maxN = yearItems.reduce((max, u) => {
    const m = u.number.match(/^УПД-\d{4}-(\d+)$/);
    const n = m ? parseInt(m[1], 10) : 0;
    return n > max ? n : max;
  }, 0);
  return `${prefix}${String(maxN + 1).padStart(4, '0')}`;
}

interface Act {
  id: number;
  number: string;
  date: string;
  status: 'Подписан' | 'Отменён';
  clientId: number | null;
  clientName: string;
  clientInn: string;
  clientKpp: string;
  clientAddress: string;
  clientPhones: string;
  baseInvoiceId: number;
  baseInvoiceNumber: string;
  services: { name: string; quantity: number; price: number; total: number }[];
  total: number;
  companySnapshot: CompanyInfo;
  archived?: boolean;
}

function loadActs(): Act[] {
  try {
    const s = localStorage.getItem('upcrm-acts');
    if (s) {
      const arr: Act[] = JSON.parse(s);
      return arr.map(a => ({ ...a, archived: a.archived ?? false }));
    }
  } catch {}
  return [];
}

function saveActs(items: Act[]) {
  localStorage.setItem('upcrm-acts', JSON.stringify(items));
}

function nextActNumber(items: Act[]): string {
  const year = new Date().getFullYear();
  const prefix = `АКТ-${year}-`;
  const yearItems = items.filter(a => a.number.startsWith(prefix));
  const maxN = yearItems.reduce((max, a) => {
    const m = a.number.match(/^АКТ-\d{4}-(\d+)$/);
    const n = m ? parseInt(m[1], 10) : 0;
    return n > max ? n : max;
  }, 0);
  return `${prefix}${String(maxN + 1).padStart(4, '0')}`;
}

const TASK_STATUS_LABELS: Record<Task['status'], string> = {
  new: 'Новая',
  inProgress: 'В работе',
  completed: 'Завершена',
  cancelled: 'Отменена',
  overdue: 'Просрочена',
};

const TASK_STATUS_COLORS: Record<Task['status'], string> = {
  new: '#3b82f6',
  inProgress: '#f59e0b',
  completed: '#10b981',
  cancelled: '#6b7280',
  overdue: '#ef4444',
};

function generateInvoiceNumber(invoices: Invoice[]): string {
  const year = new Date().getFullYear();
  const yearInvoices = invoices.filter(i => i.number.startsWith(`СЧ-${year}-`));
  const max = yearInvoices.reduce((m, i) => {
    const n = parseInt(i.number.split('-')[2] || '0', 10);
    return n > m ? n : m;
  }, 0);
  return `СЧ-${year}-${String(max + 1).padStart(4, '0')}`;
}

export default function Clients() {
  const [clients, setClients] = useState<Client[]>(loadClients);

  useEffect(() => {
    localStorage.setItem('upcrm-clients', JSON.stringify(clients));
  }, [clients]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Все');
  const [sortBy, setSortBy] = useState<'company' | 'contact' | 'inn' | 'status' | 'deals' | 'ltv'>('company');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [showModal, setShowModal] = useState(false);
  const [clientsView, setClientsView] = useState<'client' | 'documents' | 'archive' | 'edo'>('client');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState<Partial<Client>>({
    company: '', contactPerson: '', inn: '', kpp: '', phones: [''], emails: [''], address: '', status: 'Лид', note: ''
  });
  const [innLoading, setInnLoading] = useState(false);

  const [invoices, setInvoices] = useState<Invoice[]>(loadInvoices);
  const [upds, setUpds] = useState<UPD[]>(loadUpds);
  const [acts, setActs] = useState<Act[]>(loadActs);
  const [showTaskSelector, setShowTaskSelector] = useState(false);
  const [taskSelectorSearch, setTaskSelectorSearch] = useState('');
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);
  const [showInvoiceMenu, setShowInvoiceMenu] = useState(false);
  const [comingSoon, setComingSoon] = useState<string | null>(null);
  const [showUpdMenu, setShowUpdMenu] = useState(false);
  const [showInvoicePicker, setShowInvoicePicker] = useState(false);
  const [invoicePickerSearch, setInvoicePickerSearch] = useState('');
  const [viewingUpd, setViewingUpd] = useState<UPD | null>(null);
  const [updToDelete, setUpdToDelete] = useState<UPD | null>(null);
  const [showActMenu, setShowActMenu] = useState(false);
  const [showActInvoicePicker, setShowActInvoicePicker] = useState(false);
  const [actPickerSearch, setActPickerSearch] = useState('');
  const [viewingAct, setViewingAct] = useState<Act | null>(null);
  const [actToDelete, setActToDelete] = useState<Act | null>(null);
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
  const [docFilter, setDocFilter] = useState<'all' | 'invoices' | 'upds' | 'acts'>('all');
  const [docSortBy, setDocSortBy] = useState<'number' | 'date' | 'client' | 'total' | 'status'>('date');
  const [docSortOrder, setDocSortOrder] = useState<'asc' | 'desc'>('desc');
  const [docPeriod, setDocPeriod] = useState<'all' | 'today' | 'week' | 'month' | 'year' | 'custom'>('all');
  const [docPeriodFrom, setDocPeriodFrom] = useState<string>('');
  const [docPeriodTo, setDocPeriodTo] = useState<string>('');
  const [showSignatureStamp, setShowSignatureStamp] = useState<Record<DocType, boolean>>({ invoice: true, upd: true, act: true });
  const [editSignatureStamp, setEditSignatureStamp] = useState<Record<DocType, boolean>>({ invoice: false, upd: false, act: false });
  const [sigStampVersion, setSigStampVersion] = useState(0);
  const invoiceDocRef = useRef<HTMLDivElement>(null);
  const updDocRef = useRef<HTMLDivElement>(null);
  const actDocRef = useRef<HTMLDivElement>(null);

  const handleDocSort = (col: 'number' | 'date' | 'client' | 'total' | 'status') => {
    if (docSortBy === col) {
      setDocSortOrder(docSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setDocSortBy(col);
      setDocSortOrder(col === 'number' || col === 'date' || col === 'client' ? 'asc' : 'desc');
    }
  };

  const getDocPeriodRange = (): { from: string | null; to: string | null } => {
    if (docPeriod === 'all') return { from: null, to: null };
    if (docPeriod === 'custom') return { from: docPeriodFrom || null, to: docPeriodTo || null };
    const today = new Date();
    const fmt = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${dd}`;
    };
    const to = fmt(today);
    if (docPeriod === 'today') return { from: to, to };
    const start = new Date(today);
    if (docPeriod === 'week') start.setDate(today.getDate() - 6);
    else if (docPeriod === 'month') start.setDate(today.getDate() - 29);
    else if (docPeriod === 'year') start.setDate(today.getDate() - 364);
    return { from: fmt(start), to };
  };

  useEffect(() => {
    saveInvoices(invoices);
  }, [invoices]);

  useEffect(() => {
    saveUpds(upds);
  }, [upds]);

  useEffect(() => {
    saveActs(acts);
  }, [acts]);

  const getDocRef = (docType: DocType): React.RefObject<HTMLDivElement> => {
    if (docType === 'invoice') return invoiceDocRef;
    if (docType === 'upd') return updDocRef;
    return actDocRef;
  };

  const getDocWidth = (docType: DocType): number => {
    const ref = getDocRef(docType);
    return ref.current?.clientWidth || 720;
  };

  const updateSignaturePos = (docType: DocType, pos: StampPosition) => {
    setSignaturePosition(docType, pos);
    setSigStampVersion(v => v + 1);
  };

  const updateStampPos = (docType: DocType, pos: StampPosition) => {
    setStampPosition(docType, pos);
    setSigStampVersion(v => v + 1);
  };

  const filteredClients = clients
    .filter(c => {
      const matchSearch = search === '' || 
        c.company.toLowerCase().includes(search.toLowerCase()) ||
        c.inn.includes(search) ||
        c.contactPerson.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'Все' || c.status === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) => {
      const sign = sortOrder === 'asc' ? 1 : -1;
      switch (sortBy) {
        case 'company': return sign * a.company.localeCompare(b.company);
        case 'contact': return sign * a.contactPerson.localeCompare(b.contactPerson);
        case 'inn': return sign * a.inn.localeCompare(b.inn);
        case 'status': return sign * a.status.localeCompare(b.status);
        case 'deals': return sign * (a.dealsCount - b.dealsCount);
        case 'ltv': return sign * (a.ltv - b.ltv);
        default: return sign * a.company.localeCompare(b.company);
      }
    });

  const handleSortClick = (field: 'company' | 'contact' | 'inn' | 'status' | 'deals' | 'ltv') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'deals' || field === 'ltv' ? 'desc' : 'asc');
    }
  };

  const handleAdd = () => {
    setEditingClient(null);
    setFormData({ company: '', contactPerson: '', inn: '', kpp: '', phones: [''], emails: [''], address: '', status: 'Лид', note: '' });
    setShowModal(true);
  };

const handleEdit = (client: Client) => {
    setEditingClient(client);
    setFormData({ ...client });
    setShowModal(true);
  };

  const handleSave = () => {
    if (editingClient) {
      setClients(clients.map(c => c.id === editingClient.id ? { ...c, ...formData } as Client : c));
    } else {
      const newClient: Client = {
        id: Date.now(),
        company: formData.company || '',
        contactPerson: formData.contactPerson || '',
        inn: formData.inn || '',
        kpp: formData.kpp || '',
        phones: formData.phones?.filter(p => p) || [''],
        emails: formData.emails?.filter(e => e) || [''],
        address: formData.address || '',
        status: formData.status as Client['status'] || 'Лид',
        note: formData.note || '',
        ltv: 0,
        dealsCount: 0,
      };
      setClients([...clients, newClient]);
    }
    setShowModal(false);
  };

  const handleDelete = (client: Client) => {
    setClientToDelete(client);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (clientToDelete) {
      setClients(clients.filter(c => c.id !== clientToDelete.id));
    }
    setShowDeleteModal(false);
    setClientToDelete(null);
  };

  const handleInnBlur = async () => {
    const inn = formData.inn?.replace(/\s/g, '');
    console.log('handleInnBlur called, inn:', inn);
    if (inn && inn.length >= 10 && inn.length <= 12) {
      setInnLoading(true);
      console.log('Making request to backend...');
      try {
        const response = await fetch('http://localhost:3001/api/dadata/party', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: inn })
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
          console.error('DaData API error:', response.status);
          setInnLoading(false);
          return;
        }
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.suggestions && data.suggestions.length > 0) {
          const party = data.suggestions[0].data;
          console.log('Party data:', party);
          
          let companyName = '';
          let contactPersonName = '';
          
          // Если это ИП (физ лицо)
          if (party.fio) {
            companyName = `${party.fio.surname || ''} ${party.fio.name || ''} ${party.fio.patronymic || ''}`.trim();
            contactPersonName = companyName;
          } 
          // Если это юрлицо
          else if (party.name) {
            companyName = party.name.short || party.name.full || party.name.full_with_opf || '';
            contactPersonName = party.management?.name || '';
          }
          
          console.log('Company name:', companyName);
          
          const fullAddress = [
            party.address?.data?.postal_code,
            party.address?.data?.region_with_type || party.address?.data?.region,
            party.address?.data?.city_with_type || party.address?.data?.settlement_with_type,
            party.address?.data?.street_with_type,
            party.address?.data?.house ? `д. ${party.address.data.house}` : '',
            party.address?.data?.flat ? `кв. ${party.address.data.flat}` : ''
          ].filter(Boolean).join(', ');
          
          setFormData({
            ...formData,
            company: companyName || formData.company,
            kpp: party.kpp || '',
            address: fullAddress || formData.address,
            contactPerson: contactPersonName || formData.contactPerson
          });
          console.log('FormData updated');
        } else {
          console.log('No suggestions found');
        }
      } catch (e) {
        console.error('DaData error:', e);
      } finally {
        setInnLoading(false);
      }
    } else {
      console.log('INN too short:', inn);
    }
  };

  const addPhone = () => {
    if (formData.phones && formData.phones.length < 3) {
      setFormData({ ...formData, phones: [...formData.phones, ''] });
    }
  };

  const addEmail = () => {
    if (formData.emails && formData.emails.length < 3) {
      setFormData({ ...formData, emails: [...formData.emails, ''] });
    }
  };

  const exportCSV = () => {
    const headers = ['Компания', 'Контактное лицо', 'ИНН', 'КПП', 'Телефоны', 'Email', 'Адрес', 'Статус', 'LTV', 'Сделок', 'Примечание'];
    const rows = clients.map(c => [
      c.company, c.contactPerson, c.inn, c.kpp, c.phones.join('; '), c.emails.join('; '), c.address, c.status, c.ltv, c.dealsCount, c.note
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'clients.csv';
    link.click();
  };

  const importCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').slice(1);
      const newClients = lines.map(line => {
        const [company, contactPerson, inn, kpp, phones, emails, address, status, note] = line.split(',');
        return {
          id: Date.now() + Math.random(),
          company: company.replace('\ufeff', ''),
          contactPerson, inn, kpp, address,
          phones: phones?.split('; ') || [''],
          emails: emails?.split('; ') || [''],
          status: (status as Client['status']) || 'Лид',
          note, ltv: 0, dealsCount: 0,
        };
      }).filter(c => c.company);
      setClients([...clients, ...newClients as Client[]]);
    };
    reader.readAsText(file);
  };

  const handleCreateUpdFromInvoice = (inv: Invoice) => {
    const newUpd: UPD = {
      id: Date.now(),
      number: nextUpdNumber(upds),
      date: new Date().toISOString().split('T')[0],
      status: 'Выставлен',
      clientId: inv.clientId,
      clientName: inv.clientName,
      clientInn: inv.clientInn,
      clientKpp: inv.clientKpp,
      clientAddress: inv.clientAddress,
      clientPhones: inv.clientPhones,
      baseInvoiceId: inv.id,
      baseInvoiceNumber: inv.number,
      items: inv.items,
      total: inv.total,
      companySnapshot: inv.companySnapshot,
    };
    setUpds([...upds, newUpd]);
    setShowInvoicePicker(false);
    setInvoicePickerSearch('');
    setViewingUpd(newUpd);
  };

  const handleCreateActFromInvoice = (inv: Invoice) => {
    const servicesOnly = inv.items.filter(i => i.name.startsWith('[Услуга]')).map(i => ({
      name: i.name.replace(/^\[Услуга\]\s*/, ''),
      quantity: i.quantity,
      price: i.price,
      total: i.total,
    }));
    if (servicesOnly.length === 0) {
      alert('В выбранном счёте нет услуг. Акт выполненных работ оформляется только на основании услуг.');
      return;
    }
    const total = servicesOnly.reduce((s, x) => s + x.total, 0);
    const newAct: Act = {
      id: Date.now(),
      number: nextActNumber(acts),
      date: new Date().toISOString().split('T')[0],
      status: 'Подписан',
      clientId: inv.clientId,
      clientName: inv.clientName,
      clientInn: inv.clientInn,
      clientKpp: inv.clientKpp,
      clientAddress: inv.clientAddress,
      clientPhones: inv.clientPhones,
      baseInvoiceId: inv.id,
      baseInvoiceNumber: inv.number,
      services: servicesOnly,
      total,
      companySnapshot: inv.companySnapshot,
    };
    setActs([...acts, newAct]);
    setShowActInvoicePicker(false);
    setActPickerSearch('');
    setViewingAct(newAct);
  };

  return (
    <div className="module-page">
      <h1>Клиенты</h1>
      <p className="module-subtitle">База контактов и LTV</p>

      <div className="clients-toolbar">
        <div className="toolbar-row" style={{ marginBottom: '12px' }}>
          <button onClick={() => setClientsView('client')} className={clientsView === 'client' ? 'tab active' : 'tab'}>
            <i className="fas fa-user-plus"></i> Клиент
          </button>
          <button onClick={() => setClientsView('documents')} className={clientsView === 'documents' ? 'tab active' : 'tab'}>
            <i className="fas fa-file-alt"></i> Документы
          </button>
          <button onClick={() => setClientsView('edo')} className={clientsView === 'edo' ? 'tab active' : 'tab'}>
            <i className="fas fa-exchange-alt"></i> ЭДО
          </button>
        </div>
        {clientsView === 'client' && (
          <div className="toolbar-row">
            <input type="text" placeholder="Поиск..." value={search} onChange={e => setSearch(e.target.value)} className="search-input" style={{ flex: 1, minWidth: '180px' }} />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="filter-select">
              <option value="Все">Все статусы</option>
              <option value="Лид">Лид</option>
              <option value="Активный">Активный</option>
              <option value="Неактивный">Неактивный</option>
            </select>
            <button onClick={exportCSV} className="btn btn-outline">Экспорт CSV</button>
            <label className="btn btn-outline import-btn">
              Импорт CSV
              <input type="file" accept=".csv" onChange={importCSV} hidden />
            </label>
            <button onClick={handleAdd} className="btn btn-primary">+ Добавить</button>
          </div>
        )}
      </div>

      {clientsView === 'client' ? (
      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('company')}>
                Компания {sortBy === 'company' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('contact')}>
                Контактное лицо {sortBy === 'contact' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('inn')}>
                ИНН / КПП {sortBy === 'inn' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th>Телефон</th>
              <th>Email</th>
              <th>Адрес</th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('status')}>
                Статус {sortBy === 'status' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('ltv')}>
                LTV {sortBy === 'ltv' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => handleSortClick('deals')}>
                Сделки {sortBy === 'deals' ? (sortOrder === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th style={{width: 40}}></th>
            </tr>
          </thead>
          <tbody>
            {filteredClients.map(client => (
              <tr key={client.id} onClick={() => handleEdit(client)}>
                <td>{client.company}</td>
                <td>{client.contactPerson}</td>
                <td>{client.inn}{client.kpp && ` / ${client.kpp}`}</td>
                <td>{client.phones.filter(p => p).join(', ')}</td>
                <td>{client.emails.filter(e => e).join(', ')}</td>
                <td>{client.address}</td>
                <td><span className={`status-badge ${client.status.toLowerCase()}`}>{client.status}</span></td>
                <td>{client.ltv.toLocaleString()} ₽</td>
                <td>{client.dealsCount}</td>
                <td onClick={(e) => { e.stopPropagation(); handleDelete(client); }} className="delete-cell"><i className="fas fa-trash"></i></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      ) : clientsView === 'documents' ? (
        <div>
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowInvoiceMenu(!showInvoiceMenu)} className="btn btn-primary">
                  <i className="fas fa-file-invoice-dollar" style={{ marginRight: '6px' }}></i> Счет <i className="fas fa-angle-down" style={{ marginLeft: '6px' }}></i>
                </button>
                {showInvoiceMenu && (
                  <>
                    <div onClick={() => { setShowInvoiceMenu(false); setShowTaskSelector(true); }} style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '200px', overflow: 'hidden', cursor: 'pointer' }}>
                      <div style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <i className="fas fa-plus" style={{ color: 'var(--accent-primary)', width: '14px' }}></i>
                        Выставить счет
                      </div>
                    </div>
                    <div onClick={() => setShowInvoiceMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowUpdMenu(!showUpdMenu)} className="btn btn-outline">
                  <i className="fas fa-file-contract" style={{ marginRight: '6px' }}></i> УПД <i className="fas fa-angle-down" style={{ marginLeft: '6px' }}></i>
                </button>
                {showUpdMenu && (
                  <>
                    <div onClick={() => { setShowUpdMenu(false); setShowInvoicePicker(true); }} style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '220px', overflow: 'hidden', cursor: 'pointer' }}>
                      <div style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <i className="fas fa-link" style={{ color: 'var(--accent-primary)', width: '14px' }}></i>
                        На основании
                      </div>
                    </div>
                    <div onClick={() => setShowUpdMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowActMenu(!showActMenu)} className="btn btn-outline">
                  <i className="fas fa-file-signature" style={{ marginRight: '6px' }}></i> АКТ <i className="fas fa-angle-down" style={{ marginLeft: '6px' }}></i>
                </button>
                {showActMenu && (
                  <>
                    <div onClick={() => { setShowActMenu(false); setShowActInvoicePicker(true); }} style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '220px', overflow: 'hidden', cursor: 'pointer' }}>
                      <div style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <i className="fas fa-link" style={{ color: 'var(--accent-primary)', width: '14px' }}></i>
                        На основании
                      </div>
                    </div>
                    <div onClick={() => setShowActMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
              <button onClick={() => { setClientsView('archive'); setSelectedDocs(new Set()); }} className="btn btn-outline">
                <i className="fas fa-archive" style={{ marginRight: '6px' }}></i> Архив
                <span style={{ marginLeft: '6px', fontSize: '11px', opacity: 0.85 }}>
                  ({invoices.filter(i => i.archived).length + upds.filter(u => u.archived).length + acts.filter(a => a.archived).length})
                </span>
              </button>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowFilterMenu(!showFilterMenu)} className={docFilter !== 'all' ? 'btn btn-primary' : 'btn btn-outline'}>
                  <i className="fas fa-filter" style={{ marginRight: '6px' }}></i>
                  {docFilter === 'all' ? 'Все' : docFilter === 'invoices' ? 'Счета' : docFilter === 'upds' ? 'УПД' : 'АКТы'}
                  <span style={{ marginLeft: '6px', fontSize: '11px', opacity: 0.85 }}>
                    ({(() => {
                      const ai = invoices.filter(i => !i.archived).length;
                      const au = upds.filter(u => !u.archived).length;
                      const aa = acts.filter(a => !a.archived).length;
                      return docFilter === 'all' ? ai + au + aa : docFilter === 'invoices' ? ai : docFilter === 'upds' ? au : aa;
                    })()})
                  </span>
                  <i className="fas fa-angle-down" style={{ marginLeft: '6px', fontSize: '10px' }}></i>
                </button>
                {showFilterMenu && (
                  <>
                    <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '200px', overflow: 'hidden' }}>
                      {([
                        { v: 'all', label: 'Все', count: invoices.filter(i => !i.archived).length + upds.filter(u => !u.archived).length + acts.filter(a => !a.archived).length, icon: 'fa-layer-group', color: 'var(--text-muted)' },
                        { v: 'invoices', label: 'Счета', count: invoices.filter(i => !i.archived).length, icon: 'fa-file-invoice-dollar', color: '#3b82f6' },
                        { v: 'upds', label: 'УПД', count: upds.filter(u => !u.archived).length, icon: 'fa-file-contract', color: '#8b5cf6' },
                        { v: 'acts', label: 'АКТы', count: acts.filter(a => !a.archived).length, icon: 'fa-file-signature', color: '#10b981' },
                      ] as const).map(opt => (
                        <div key={opt.v} onClick={() => { setDocFilter(opt.v); setShowFilterMenu(false); }} style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', cursor: 'pointer', background: docFilter === opt.v ? 'var(--hover-bg)' : 'transparent' }} onMouseEnter={e => { if (docFilter !== opt.v) e.currentTarget.style.background = 'var(--hover-bg)'; }} onMouseLeave={e => { if (docFilter !== opt.v) e.currentTarget.style.background = 'transparent'; }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <i className={`fas ${opt.icon}`} style={{ color: opt.color, width: '14px' }}></i>
                            <span style={{ fontWeight: docFilter === opt.v ? 600 : 400 }}>{opt.label}</span>
                          </div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--hover-bg)', padding: '2px 8px', borderRadius: '10px', minWidth: '28px', textAlign: 'center' }}>{opt.count}</span>
                        </div>
                      ))}
                    </div>
                    <div onClick={() => setShowFilterMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={() => setShowPeriodMenu(!showPeriodMenu)} className="btn btn-outline">
                  <i className="fas fa-calendar-alt" style={{ marginRight: '6px' }}></i>
                  {docPeriod === 'all' ? 'Период' : docPeriod === 'today' ? 'Сегодня' : docPeriod === 'week' ? 'Неделя' : docPeriod === 'month' ? 'Месяц' : docPeriod === 'year' ? 'Год' : 'Произвольный'}
                  <i className="fas fa-angle-down" style={{ marginLeft: '6px', fontSize: '10px' }}></i>
                </button>
                {docPeriod === 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 10px', background: 'var(--hover-bg)', borderRadius: '6px', fontSize: '12px', border: '1px solid var(--divider)' }}>
                    <i className="fas fa-calendar-alt" style={{ color: 'var(--accent-primary)', fontSize: '11px' }}></i>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>с</span>
                      <input type="date" value={docPeriodFrom} onChange={e => setDocPeriodFrom(e.target.value)} style={{ padding: '3px 6px', border: '1px solid var(--divider)', borderRadius: '4px', background: 'var(--card-bg)', color: 'var(--text-primary)', fontSize: '12px', width: '130px' }} />
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>по</span>
                      <input type="date" value={docPeriodTo} onChange={e => setDocPeriodTo(e.target.value)} style={{ padding: '3px 6px', border: '1px solid var(--divider)', borderRadius: '4px', background: 'var(--card-bg)', color: 'var(--text-primary)', fontSize: '12px', width: '130px' }} />
                    </label>
                    {(docPeriodFrom || docPeriodTo) && (
                      <button onClick={() => { setDocPeriodFrom(''); setDocPeriodTo(''); }} title="Сбросить даты" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}>
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                  </div>
                )}
                {showPeriodMenu && (
                  <>
                    <div style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '200px', overflow: 'hidden' }}>
                      {([
                        { v: 'all', label: 'Все периоды', icon: 'fa-infinity' },
                        { v: 'today', label: 'Сегодня', icon: 'fa-calendar-day' },
                        { v: 'week', label: 'Неделя (7 дн.)', icon: 'fa-calendar-week' },
                        { v: 'month', label: 'Месяц (30 дн.)', icon: 'fa-calendar' },
                        { v: 'year', label: 'Год (365 дн.)', icon: 'fa-calendar' },
                        { v: 'custom', label: 'Произвольный…', icon: 'fa-calendar-plus' },
                      ] as const).map(opt => (
                        <div key={opt.v} onClick={() => { setDocPeriod(opt.v); setShowPeriodMenu(false); }} style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', background: docPeriod === opt.v ? 'var(--hover-bg)' : 'transparent' }} onMouseEnter={e => { if (docPeriod !== opt.v) e.currentTarget.style.background = 'var(--hover-bg)'; }} onMouseLeave={e => { if (docPeriod !== opt.v) e.currentTarget.style.background = 'transparent'; }}>
                          <i className={`fas ${opt.icon}`} style={{ color: docPeriod === opt.v ? 'var(--accent-primary)' : 'var(--text-muted)', width: '14px' }}></i>
                          {opt.label}
                        </div>
                      ))}
                    </div>
                    <div onClick={() => setShowPeriodMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px', textAlign: 'center' }}>
                    {(() => {
                      const _range = getDocPeriodRange();
                      const _inPeriod = (d: string) => {
                        if (!_range.from && !_range.to) return true;
                        if (_range.from && d < _range.from) return false;
                        if (_range.to && d > _range.to) return false;
                        return true;
                      };
                      const _rowKeys: string[] = [];
                      if (docFilter === 'all' || docFilter === 'invoices') {
                        invoices.filter(i => !i.archived && _inPeriod(i.date)).forEach(i => _rowKeys.push(`invoice-${i.id}`));
                      }
                      if (docFilter === 'all' || docFilter === 'upds') {
                        upds.filter(u => !u.archived && _inPeriod(u.date)).forEach(u => _rowKeys.push(`upd-${u.id}`));
                      }
                      if (docFilter === 'all' || docFilter === 'acts') {
                        acts.filter(a => !a.archived && _inPeriod(a.date)).forEach(a => _rowKeys.push(`act-${a.id}`));
                      }
                      const allSelected = _rowKeys.length > 0 && _rowKeys.every(k => selectedDocs.has(k));
                      const someSelected = _rowKeys.some(k => selectedDocs.has(k));
                      return (
                        <input
                          type="checkbox"
                          checked={allSelected}
                          ref={el => { if (el) el.indeterminate = !allSelected && someSelected; }}
                          onChange={() => {
                            if (allSelected) {
                              const next = new Set(selectedDocs);
                              _rowKeys.forEach(k => next.delete(k));
                              setSelectedDocs(next);
                            } else {
                              const next = new Set(selectedDocs);
                              _rowKeys.forEach(k => next.add(k));
                              setSelectedDocs(next);
                            }
                          }}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      );
                    })()}
                  </th>
                  <th onClick={() => handleDocSort('number')} style={{ cursor: 'pointer', userSelect: 'none' }}>Номер {docSortBy === 'number' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('date')} style={{ cursor: 'pointer', userSelect: 'none' }}>Дата {docSortBy === 'date' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('client')} style={{ cursor: 'pointer', userSelect: 'none' }}>Клиент {docSortBy === 'client' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th>Основание</th>
                  <th onClick={() => handleDocSort('total')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right' }}>Сумма {docSortBy === 'total' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Статус {docSortBy === 'status' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th style={{ width: '140px', textAlign: 'center' }}>Действие</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  type Row =
                    | { kind: 'invoice'; data: Invoice }
                    | { kind: 'upd'; data: UPD }
                    | { kind: 'act'; data: Act };
                  const range = getDocPeriodRange();
                  const inPeriod = (d: string) => {
                    if (!range.from && !range.to) return true;
                    if (range.from && d < range.from) return false;
                    if (range.to && d > range.to) return false;
                    return true;
                  };
                  const rows: Row[] = [];
                  if (docFilter === 'all' || docFilter === 'invoices') {
                    invoices.filter(i => !i.archived && inPeriod(i.date)).forEach(i => rows.push({ kind: 'invoice', data: i }));
                  }
                  if (docFilter === 'all' || docFilter === 'upds') {
                    upds.filter(u => !u.archived && inPeriod(u.date)).forEach(u => rows.push({ kind: 'upd', data: u }));
                  }
                  if (docFilter === 'all' || docFilter === 'acts') {
                    acts.filter(a => !a.archived && inPeriod(a.date)).forEach(a => rows.push({ kind: 'act', data: a }));
                  }
                  rows.sort((a, b) => {
                    const getVal = (r: Row): string | number => {
                      if (docSortBy === 'number') return r.data.number;
                      if (docSortBy === 'date') return r.data.date;
                      if (docSortBy === 'client') return (r.data.clientName || '').toLowerCase();
                      if (docSortBy === 'total') return r.data.total;
                      if (docSortBy === 'status') return r.data.status;
                      return r.data.id;
                    };
                    const va = getVal(a);
                    const vb = getVal(b);
                    if (typeof va === 'number' && typeof vb === 'number') {
                      return docSortOrder === 'asc' ? va - vb : vb - va;
                    }
                    const sa = String(va);
                    const sb = String(vb);
                    return docSortOrder === 'asc' ? sa.localeCompare(sb, 'ru') : sb.localeCompare(sa, 'ru');
                  });
                  if (rows.length === 0) {
                    const hasAny = invoices.length > 0 || upds.length > 0 || acts.length > 0;
                    const hasPeriod = docPeriod !== 'all' || docPeriodFrom || docPeriodTo;
                    const emptyMsg = !hasAny
                      ? 'Нет документов. Нажмите «Счет → Выставить счет» чтобы создать первый.'
                      : hasPeriod
                        ? `Нет документов за выбранный период${docPeriod === 'custom' ? ' (' + (docPeriodFrom || '...') + ' — ' + (docPeriodTo || '...') + ')' : ''}.`
                        : docFilter === 'upds' ? 'Нет УПД. Нажмите «УПД → На основании» чтобы создать первый.'
                        : docFilter === 'acts' ? 'Нет актов. Нажмите «АКТ → На основании» чтобы создать первый.'
                        : 'Нет счетов. Нажмите «Счет → Выставить счет» чтобы создать первый.';
                    return <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>{emptyMsg}</td></tr>;
                  }
                  return rows.map(row => {
                    const selKey = `${row.kind}-${row.data.id}`;
                    const isSelected = selectedDocs.has(selKey);
                    if (row.kind === 'invoice') {
                      const inv = row.data;
                      return (
                        <tr key={'inv-' + inv.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{inv.number}</td>
                          <td>{new Date(inv.date).toLocaleDateString('ru-RU')}</td>
                          <td>{inv.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>—</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{inv.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: inv.status === 'Оплачен' ? 'rgba(16,185,129,0.15)' : inv.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(59,130,246,0.15)',
                              color: inv.status === 'Оплачен' ? '#10b981' : inv.status === 'Отменён' ? '#6b7280' : '#3b82f6',
                            }}>{inv.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingInvoice(inv)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              {inv.status === 'Выставлен' && (
                                <button onClick={() => setInvoices(invoices.map(x => x.id === inv.id ? { ...x, status: 'Оплачен' } : x))} className="btn-icon" title="Отметить как оплаченный" style={{ color: '#10b981' }}><i className="fas fa-check-circle"></i></button>
                              )}
                              <button onClick={() => setInvoices(invoices.map(x => x.id === inv.id ? { ...x, archived: true } : x))} className="btn-icon" title="Архивировать" style={{ color: '#f59e0b' }}><i className="fas fa-archive"></i></button>
                              <button onClick={() => setInvoiceToDelete(inv)} className="btn-icon delete" title="Удалить"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    } else if (row.kind === 'upd') {
                      const u = row.data;
                      return (
                        <tr key={'upd-' + u.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{u.number}</td>
                          <td>{new Date(u.date).toLocaleDateString('ru-RU')}</td>
                          <td>{u.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Счёт № {u.baseInvoiceNumber}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{u.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: u.status === 'Подписан' ? 'rgba(16,185,129,0.15)' : u.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(139,92,246,0.15)',
                              color: u.status === 'Подписан' ? '#10b981' : u.status === 'Отменён' ? '#6b7280' : '#8b5cf6',
                            }}>{u.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingUpd(u)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              {u.status === 'Выставлен' && (
                                <button onClick={() => setUpds(upds.map(x => x.id === u.id ? { ...x, status: 'Подписан' } : x))} className="btn-icon" title="Отметить как подписанный" style={{ color: '#10b981' }}><i className="fas fa-check-circle"></i></button>
                              )}
                              <button onClick={() => setUpds(upds.map(x => x.id === u.id ? { ...x, archived: true } : x))} className="btn-icon" title="Архивировать" style={{ color: '#f59e0b' }}><i className="fas fa-archive"></i></button>
                              <button onClick={() => setUpdToDelete(u)} className="btn-icon delete" title="Удалить"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    } else {
                      const a = row.data;
                      return (
                        <tr key={'act-' + a.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{a.number}</td>
                          <td>{new Date(a.date).toLocaleDateString('ru-RU')}</td>
                          <td>{a.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Счёт № {a.baseInvoiceNumber}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{a.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: a.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(16,185,129,0.15)',
                              color: a.status === 'Отменён' ? '#6b7280' : '#10b981',
                            }}>{a.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingAct(a)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              {a.status === 'Подписан' && (
                                <button onClick={() => setActs(acts.map(x => x.id === a.id ? { ...x, status: 'Отменён' } : x))} className="btn-icon" title="Отметить как отменённый" style={{ color: '#6b7280' }}><i className="fas fa-ban"></i></button>
                              )}
                              {a.status === 'Отменён' && (
                                <button onClick={() => setActs(acts.map(x => x.id === a.id ? { ...x, status: 'Подписан' } : x))} className="btn-icon" title="Восстановить" style={{ color: '#10b981' }}><i className="fas fa-undo"></i></button>
                              )}
                              <button onClick={() => setActs(acts.map(x => x.id === a.id ? { ...x, archived: true } : x))} className="btn-icon" title="Архивировать" style={{ color: '#f59e0b' }}><i className="fas fa-archive"></i></button>
                              <button onClick={() => setActToDelete(a)} className="btn-icon delete" title="Удалить"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  });
                })()}
              </tbody>
            </table>
          </div>
          {selectedDocs.size > 0 && (
            <div style={{ position: 'sticky', bottom: '16px', marginTop: '16px', display: 'flex', justifyContent: 'center', zIndex: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 18px', background: 'var(--card-bg)', border: '1px solid var(--accent-primary)', borderRadius: '10px', boxShadow: '0 6px 20px rgba(0,0,0,0.15)' }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}><i className="fas fa-check-square" style={{ color: 'var(--accent-primary)', marginRight: '6px' }}></i>Выбрано: {selectedDocs.size}</span>
                <div style={{ width: '1px', height: '20px', background: 'var(--divider)' }}></div>
                <button onClick={() => {
                  const next = { invoices: [...invoices], upds: [...upds], acts: [...acts] };
                  selectedDocs.forEach(k => {
                    const [kind, idStr] = k.split('-');
                    const id = parseInt(idStr, 10);
                    if (kind === 'invoice') next.invoices = next.invoices.map(x => x.id === id ? { ...x, archived: true } : x);
                    else if (kind === 'upd') next.upds = next.upds.map(x => x.id === id ? { ...x, archived: true } : x);
                    else if (kind === 'act') next.acts = next.acts.map(x => x.id === id ? { ...x, archived: true } : x);
                  });
                  setInvoices(next.invoices);
                  setUpds(next.upds);
                  setActs(next.acts);
                  setSelectedDocs(new Set());
                }} className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '13px', background: '#f59e0b' }}>
                  <i className="fas fa-archive" style={{ marginRight: '6px' }}></i> Архивировать
                </button>
                <button onClick={() => setSelectedDocs(new Set())} className="btn btn-outline" style={{ padding: '6px 14px', fontSize: '13px' }}>
                  <i className="fas fa-times" style={{ marginRight: '6px' }}></i> Снять выделение
                </button>
              </div>
            </div>
          )}
        </div>
      ) : clientsView === 'archive' ? (
        <div>
          <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <button onClick={() => { setClientsView('documents'); setSelectedDocs(new Set()); }} className="btn btn-outline">
                <i className="fas fa-arrow-left" style={{ marginRight: '6px' }}></i> К документам
              </button>
              <div style={{ position: 'relative' }}>
                <button onClick={() => setShowFilterMenu(!showFilterMenu)} className={docFilter !== 'all' ? 'btn btn-primary' : 'btn btn-outline'}>
                  <i className="fas fa-filter" style={{ marginRight: '6px' }}></i>
                  {docFilter === 'all' ? 'Все' : docFilter === 'invoices' ? 'Счета' : docFilter === 'upds' ? 'УПД' : 'АКТы'}
                  <span style={{ marginLeft: '6px', fontSize: '11px', opacity: 0.85 }}>
                    ({(() => {
                      const ai = invoices.filter(i => i.archived).length;
                      const au = upds.filter(u => u.archived).length;
                      const aa = acts.filter(a => a.archived).length;
                      return docFilter === 'all' ? ai + au + aa : docFilter === 'invoices' ? ai : docFilter === 'upds' ? au : aa;
                    })()})
                  </span>
                  <i className="fas fa-angle-down" style={{ marginLeft: '6px', fontSize: '10px' }}></i>
                </button>
                {showFilterMenu && (
                  <>
                    <div style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '200px', overflow: 'hidden' }}>
                      {([
                        { v: 'all', label: 'Все', count: invoices.filter(i => i.archived).length + upds.filter(u => u.archived).length + acts.filter(a => a.archived).length, icon: 'fa-layer-group', color: 'var(--text-muted)' },
                        { v: 'invoices', label: 'Счета', count: invoices.filter(i => i.archived).length, icon: 'fa-file-invoice-dollar', color: '#3b82f6' },
                        { v: 'upds', label: 'УПД', count: upds.filter(u => u.archived).length, icon: 'fa-file-contract', color: '#8b5cf6' },
                        { v: 'acts', label: 'АКТы', count: acts.filter(a => a.archived).length, icon: 'fa-file-signature', color: '#10b981' },
                      ] as const).map(opt => (
                        <div key={opt.v} onClick={() => { setDocFilter(opt.v); setShowFilterMenu(false); }} style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', cursor: 'pointer', background: docFilter === opt.v ? 'var(--hover-bg)' : 'transparent' }} onMouseEnter={e => { if (docFilter !== opt.v) e.currentTarget.style.background = 'var(--hover-bg)'; }} onMouseLeave={e => { if (docFilter !== opt.v) e.currentTarget.style.background = 'transparent'; }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <i className={`fas ${opt.icon}`} style={{ color: opt.color, width: '14px' }}></i>
                            <span style={{ fontWeight: docFilter === opt.v ? 600 : 400 }}>{opt.label}</span>
                          </div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'var(--hover-bg)', padding: '2px 8px', borderRadius: '10px', minWidth: '28px', textAlign: 'center' }}>{opt.count}</span>
                        </div>
                      ))}
                    </div>
                    <div onClick={() => setShowFilterMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={() => setShowPeriodMenu(!showPeriodMenu)} className="btn btn-outline">
                  <i className="fas fa-calendar-alt" style={{ marginRight: '6px' }}></i>
                  {docPeriod === 'all' ? 'Период' : docPeriod === 'today' ? 'Сегодня' : docPeriod === 'week' ? 'Неделя' : docPeriod === 'month' ? 'Месяц' : docPeriod === 'year' ? 'Год' : 'Произвольный'}
                  <i className="fas fa-angle-down" style={{ marginLeft: '6px', fontSize: '10px' }}></i>
                </button>
                {docPeriod === 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 10px', background: 'var(--hover-bg)', borderRadius: '6px', fontSize: '12px', border: '1px solid var(--divider)' }}>
                    <i className="fas fa-calendar-alt" style={{ color: 'var(--accent-primary)', fontSize: '11px' }}></i>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>с</span>
                      <input type="date" value={docPeriodFrom} onChange={e => setDocPeriodFrom(e.target.value)} style={{ padding: '3px 6px', border: '1px solid var(--divider)', borderRadius: '4px', background: 'var(--card-bg)', color: 'var(--text-primary)', fontSize: '12px', width: '130px' }} />
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ color: 'var(--text-muted)' }}>по</span>
                      <input type="date" value={docPeriodTo} onChange={e => setDocPeriodTo(e.target.value)} style={{ padding: '3px 6px', border: '1px solid var(--divider)', borderRadius: '4px', background: 'var(--card-bg)', color: 'var(--text-primary)', fontSize: '12px', width: '130px' }} />
                    </label>
                    {(docPeriodFrom || docPeriodTo) && (
                      <button onClick={() => { setDocPeriodFrom(''); setDocPeriodTo(''); }} title="Сбросить даты" style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center' }}>
                        <i className="fas fa-times"></i>
                      </button>
                    )}
                  </div>
                )}
                {showPeriodMenu && (
                  <>
                    <div style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, background: 'var(--card-bg)', border: '1px solid var(--divider)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, minWidth: '200px', overflow: 'hidden' }}>
                      {([
                        { v: 'all', label: 'Все периоды', icon: 'fa-infinity' },
                        { v: 'today', label: 'Сегодня', icon: 'fa-calendar-day' },
                        { v: 'week', label: 'Неделя (7 дн.)', icon: 'fa-calendar-week' },
                        { v: 'month', label: 'Месяц (30 дн.)', icon: 'fa-calendar' },
                        { v: 'year', label: 'Год (365 дн.)', icon: 'fa-calendar' },
                        { v: 'custom', label: 'Произвольный…', icon: 'fa-calendar-plus' },
                      ] as const).map(opt => (
                        <div key={opt.v} onClick={() => { setDocPeriod(opt.v); setShowPeriodMenu(false); }} style={{ padding: '10px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', background: docPeriod === opt.v ? 'var(--hover-bg)' : 'transparent' }} onMouseEnter={e => { if (docPeriod !== opt.v) e.currentTarget.style.background = 'var(--hover-bg)'; }} onMouseLeave={e => { if (docPeriod !== opt.v) e.currentTarget.style.background = 'transparent'; }}>
                          <i className={`fas ${opt.icon}`} style={{ color: docPeriod === opt.v ? 'var(--accent-primary)' : 'var(--text-muted)', width: '14px' }}></i>
                          {opt.label}
                        </div>
                      ))}
                    </div>
                    <div onClick={() => setShowPeriodMenu(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }}></div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: '40px', textAlign: 'center' }}>
                    {(() => {
                      const _range = getDocPeriodRange();
                      const _inPeriod = (d: string) => {
                        if (!_range.from && !_range.to) return true;
                        if (_range.from && d < _range.from) return false;
                        if (_range.to && d > _range.to) return false;
                        return true;
                      };
                      const _rowKeys: string[] = [];
                      if (docFilter === 'all' || docFilter === 'invoices') {
                        invoices.filter(i => i.archived && _inPeriod(i.date)).forEach(i => _rowKeys.push(`invoice-${i.id}`));
                      }
                      if (docFilter === 'all' || docFilter === 'upds') {
                        upds.filter(u => u.archived && _inPeriod(u.date)).forEach(u => _rowKeys.push(`upd-${u.id}`));
                      }
                      if (docFilter === 'all' || docFilter === 'acts') {
                        acts.filter(a => a.archived && _inPeriod(a.date)).forEach(a => _rowKeys.push(`act-${a.id}`));
                      }
                      const allSelected = _rowKeys.length > 0 && _rowKeys.every(k => selectedDocs.has(k));
                      const someSelected = _rowKeys.some(k => selectedDocs.has(k));
                      return (
                        <input
                          type="checkbox"
                          checked={allSelected}
                          ref={el => { if (el) el.indeterminate = !allSelected && someSelected; }}
                          onChange={() => {
                            if (allSelected) {
                              const next = new Set(selectedDocs);
                              _rowKeys.forEach(k => next.delete(k));
                              setSelectedDocs(next);
                            } else {
                              const next = new Set(selectedDocs);
                              _rowKeys.forEach(k => next.add(k));
                              setSelectedDocs(next);
                            }
                          }}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                        />
                      );
                    })()}
                  </th>
                  <th onClick={() => handleDocSort('number')} style={{ cursor: 'pointer', userSelect: 'none' }}>Номер {docSortBy === 'number' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('date')} style={{ cursor: 'pointer', userSelect: 'none' }}>Дата {docSortBy === 'date' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('client')} style={{ cursor: 'pointer', userSelect: 'none' }}>Клиент {docSortBy === 'client' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th>Основание</th>
                  <th onClick={() => handleDocSort('total')} style={{ cursor: 'pointer', userSelect: 'none', textAlign: 'right' }}>Сумма {docSortBy === 'total' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th onClick={() => handleDocSort('status')} style={{ cursor: 'pointer', userSelect: 'none' }}>Статус {docSortBy === 'status' && <i className={`fas fa-sort-${docSortOrder === 'asc' ? 'up' : 'down'}`} style={{ marginLeft: '4px', color: 'var(--accent-primary)' }}></i>}</th>
                  <th style={{ width: '120px', textAlign: 'center' }}>Действие</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  type Row =
                    | { kind: 'invoice'; data: Invoice }
                    | { kind: 'upd'; data: UPD }
                    | { kind: 'act'; data: Act };
                  const range = getDocPeriodRange();
                  const inPeriod = (d: string) => {
                    if (!range.from && !range.to) return true;
                    if (range.from && d < range.from) return false;
                    if (range.to && d > range.to) return false;
                    return true;
                  };
                  const rows: Row[] = [];
                  if (docFilter === 'all' || docFilter === 'invoices') {
                    invoices.filter(i => i.archived && inPeriod(i.date)).forEach(i => rows.push({ kind: 'invoice', data: i }));
                  }
                  if (docFilter === 'all' || docFilter === 'upds') {
                    upds.filter(u => u.archived && inPeriod(u.date)).forEach(u => rows.push({ kind: 'upd', data: u }));
                  }
                  if (docFilter === 'all' || docFilter === 'acts') {
                    acts.filter(a => a.archived && inPeriod(a.date)).forEach(a => rows.push({ kind: 'act', data: a }));
                  }
                  rows.sort((a, b) => {
                    const getVal = (r: Row): string | number => {
                      if (docSortBy === 'number') return r.data.number;
                      if (docSortBy === 'date') return r.data.date;
                      if (docSortBy === 'client') return (r.data.clientName || '').toLowerCase();
                      if (docSortBy === 'total') return r.data.total;
                      if (docSortBy === 'status') return r.data.status;
                      return r.data.id;
                    };
                    const va = getVal(a);
                    const vb = getVal(b);
                    if (typeof va === 'number' && typeof vb === 'number') {
                      return docSortOrder === 'asc' ? va - vb : vb - va;
                    }
                    const sa = String(va);
                    const sb = String(vb);
                    return docSortOrder === 'asc' ? sa.localeCompare(sb, 'ru') : sb.localeCompare(sa, 'ru');
                  });
                  if (rows.length === 0) {
                    const hasAnyArchived = invoices.some(i => i.archived) || upds.some(u => u.archived) || acts.some(a => a.archived);
                    const hasPeriod = docPeriod !== 'all' || docPeriodFrom || docPeriodTo;
                    const emptyMsg = !hasAnyArchived
                      ? 'Архив пуст. Архивированные документы будут появляться здесь.'
                      : hasPeriod
                        ? `Нет архивных документов за выбранный период${docPeriod === 'custom' ? ' (' + (docPeriodFrom || '...') + ' — ' + (docPeriodTo || '...') + ')' : ''}.`
                        : 'Нет документов этого типа в архиве.';
                    return <tr><td colSpan={8} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>{emptyMsg}</td></tr>;
                  }
                  return rows.map(row => {
                    const selKey = `${row.kind}-${row.data.id}`;
                    const isSelected = selectedDocs.has(selKey);
                    if (row.kind === 'invoice') {
                      const inv = row.data;
                      return (
                        <tr key={'inv-' + inv.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{inv.number}</td>
                          <td>{new Date(inv.date).toLocaleDateString('ru-RU')}</td>
                          <td>{inv.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Задача: {inv.taskTitle || '—'}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{inv.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: inv.status === 'Оплачен' ? 'rgba(16,185,129,0.15)' : inv.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(59,130,246,0.15)',
                              color: inv.status === 'Оплачен' ? '#10b981' : inv.status === 'Отменён' ? '#6b7280' : '#3b82f6',
                            }}>{inv.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingInvoice(inv)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              <button onClick={() => setInvoices(invoices.map(x => x.id === inv.id ? { ...x, archived: false } : x))} className="btn-icon" title="Восстановить" style={{ color: '#10b981' }}><i className="fas fa-undo"></i></button>
                              <button onClick={() => setInvoiceToDelete(inv)} className="btn-icon delete" title="Удалить навсегда"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    } else if (row.kind === 'upd') {
                      const u = row.data;
                      return (
                        <tr key={'upd-' + u.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{u.number}</td>
                          <td>{new Date(u.date).toLocaleDateString('ru-RU')}</td>
                          <td>{u.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Счёт № {u.baseInvoiceNumber}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{u.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: u.status === 'Подписан' ? 'rgba(16,185,129,0.15)' : u.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(139,92,246,0.15)',
                              color: u.status === 'Подписан' ? '#10b981' : u.status === 'Отменён' ? '#6b7280' : '#8b5cf6',
                            }}>{u.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingUpd(u)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              <button onClick={() => setUpds(upds.map(x => x.id === u.id ? { ...x, archived: false } : x))} className="btn-icon" title="Восстановить" style={{ color: '#10b981' }}><i className="fas fa-undo"></i></button>
                              <button onClick={() => setUpdToDelete(u)} className="btn-icon delete" title="Удалить навсегда"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    } else {
                      const a = row.data;
                      return (
                        <tr key={'act-' + a.id} style={{ background: isSelected ? 'var(--hover-bg)' : 'transparent' }}>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={isSelected} onChange={() => { const next = new Set(selectedDocs); if (isSelected) next.delete(selKey); else next.add(selKey); setSelectedDocs(next); }} style={{ cursor: 'pointer', width: '16px', height: '16px' }} />
                          </td>
                          <td style={{ fontWeight: 600 }}>{a.number}</td>
                          <td>{new Date(a.date).toLocaleDateString('ru-RU')}</td>
                          <td>{a.clientName}</td>
                          <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Счёт № {a.baseInvoiceNumber}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>{a.total.toLocaleString('ru-RU')} ₽</td>
                          <td>
                            <span style={{
                              display: 'inline-block', padding: '3px 10px', borderRadius: '12px',
                              fontSize: '11px', fontWeight: 600, textTransform: 'uppercase',
                              background: a.status === 'Отменён' ? 'rgba(107,114,128,0.15)' : 'rgba(16,185,129,0.15)',
                              color: a.status === 'Отменён' ? '#6b7280' : '#10b981',
                            }}>{a.status}</span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button onClick={() => setViewingAct(a)} className="btn-icon" title="Просмотр"><i className="fas fa-eye"></i></button>
                              <button onClick={() => setActs(acts.map(x => x.id === a.id ? { ...x, archived: false } : x))} className="btn-icon" title="Восстановить" style={{ color: '#10b981' }}><i className="fas fa-undo"></i></button>
                              <button onClick={() => setActToDelete(a)} className="btn-icon delete" title="Удалить навсегда"><i className="fas fa-trash"></i></button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                  });
                })()}
              </tbody>
            </table>
          </div>
          {selectedDocs.size > 0 && (
            <div style={{ position: 'sticky', bottom: '16px', marginTop: '16px', display: 'flex', justifyContent: 'center', zIndex: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 18px', background: 'var(--card-bg)', border: '1px solid #10b981', borderRadius: '10px', boxShadow: '0 6px 20px rgba(0,0,0,0.15)' }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}><i className="fas fa-check-square" style={{ color: '#10b981', marginRight: '6px' }}></i>Выбрано: {selectedDocs.size}</span>
                <div style={{ width: '1px', height: '20px', background: 'var(--divider)' }}></div>
                <button onClick={() => {
                  const next = { invoices: [...invoices], upds: [...upds], acts: [...acts] };
                  selectedDocs.forEach(k => {
                    const [kind, idStr] = k.split('-');
                    const id = parseInt(idStr, 10);
                    if (kind === 'invoice') next.invoices = next.invoices.map(x => x.id === id ? { ...x, archived: false } : x);
                    else if (kind === 'upd') next.upds = next.upds.map(x => x.id === id ? { ...x, archived: false } : x);
                    else if (kind === 'act') next.acts = next.acts.map(x => x.id === id ? { ...x, archived: false } : x);
                  });
                  setInvoices(next.invoices);
                  setUpds(next.upds);
                  setActs(next.acts);
                  setSelectedDocs(new Set());
                }} className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '13px', background: '#10b981' }}>
                  <i className="fas fa-undo" style={{ marginRight: '6px' }}></i> Восстановить
                </button>
                <button onClick={() => setSelectedDocs(new Set())} className="btn btn-outline" style={{ padding: '6px 14px', fontSize: '13px' }}>
                  <i className="fas fa-times" style={{ marginRight: '6px' }}></i> Снять выделение
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="table-card" style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <i className="fas fa-exchange-alt" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.4 }}></i>
          <h3 style={{ marginBottom: '8px', color: 'var(--text-primary)' }}>ЭДО</h3>
          <p style={{ fontSize: '14px' }}>Раздел в разработке. Здесь будет электронный документооборот с клиентами.</p>
        </div>
      )}

      {showTaskSelector && (() => {
        const allTasks = loadTasks();
        const allowed = allTasks.filter(t =>
          !t.archived && t.status !== 'cancelled' &&
          (t.status === 'new' || t.status === 'inProgress' || t.status === 'completed' || t.status === 'overdue') &&
          (taskSelectorSearch === '' || t.title.toLowerCase().includes(taskSelectorSearch.toLowerCase()) || t.clientName.toLowerCase().includes(taskSelectorSearch.toLowerCase()))
        );
        const handleSelect = (task: Task) => {
          const client = clients.find(c => c.id === task.clientId);
          const items: InvoiceItem[] = [];
          task.services.forEach(s => items.push({ name: `[Услуга] ${s.name}`, quantity: 1, price: s.price, total: s.price }));
          task.products.forEach(p => items.push({ name: `[Товар] ${p.name}`, quantity: p.quantity, price: p.price, total: p.price * p.quantity }));
          const total = items.reduce((s, i) => s + i.total, 0);
          if (total === 0) {
            alert('В выбранной задаче нет товаров или услуг для выставления счёта.');
            return;
          }
          const newInv: Invoice = {
            id: Date.now(),
            number: generateInvoiceNumber(invoices),
            date: new Date().toISOString().split('T')[0],
            clientId: client?.id ?? null,
            clientName: client?.company || task.clientName || 'Не указан',
            clientInn: client?.inn || '',
            clientKpp: client?.kpp || '',
            clientAddress: client?.address || '',
            clientPhones: client?.phones?.join(', ') || task.clientPhone || '',
            taskId: task.id,
            taskTitle: task.title,
            items, total,
            status: 'Выставлен',
            companySnapshot: loadCompanyInfo(),
          };
          setInvoices([...invoices, newInv]);
          setShowTaskSelector(false);
          setTaskSelectorSearch('');
        };
        return (
          <div className="modal-overlay" onClick={() => { setShowTaskSelector(false); setTaskSelectorSearch(''); }}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px' }}>
              <div className="modal-header">
                <h3><i className="fas fa-file-invoice-dollar" style={{ color: 'var(--accent-primary)', marginRight: '8px' }}></i> Выбрать задачу для счёта</h3>
                <button className="modal-close" onClick={() => { setShowTaskSelector(false); setTaskSelectorSearch(''); }}>&times;</button>
              </div>
              <input type="text" placeholder="Поиск по названию задачи или клиенту..." value={taskSelectorSearch} onChange={e => setTaskSelectorSearch(e.target.value)} className="search-input" style={{ width: '100%', marginBottom: '16px' }} autoFocus />
              <div style={{ maxHeight: '50vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {allowed.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                    <i className="fas fa-inbox" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.4, display: 'block' }}></i>
                    Нет доступных задач. Задачи со статусом «Отменена» или в архиве не участвуют.
                  </div>
                ) : allowed.map(t => {
                  const sum = t.services.reduce((s, x) => s + x.price, 0) + t.products.reduce((s, x) => s + x.price * x.quantity, 0);
                  return (
                    <div key={t.id} onClick={() => handleSelect(t)} style={{ padding: '12px 14px', background: 'var(--hover-bg)', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'var(--hover-bg)'; e.currentTarget.style.borderColor = 'var(--divider)'; }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, marginBottom: '4px' }}>{t.title}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.clientName}</div>
                      </div>
                      <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '10px', background: TASK_STATUS_COLORS[t.status] + '22', color: TASK_STATUS_COLORS[t.status], fontWeight: 600 }}>{TASK_STATUS_LABELS[t.status]}</span>
                      <div style={{ fontWeight: 700, minWidth: '90px', textAlign: 'right' }}>{sum.toLocaleString('ru-RU')} ₽</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
                <button onClick={() => { setShowTaskSelector(false); setTaskSelectorSearch(''); }} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              </div>
            </div>
          </div>
        );
      })()}

      {viewingInvoice && (() => {
        const inv = viewingInvoice;
        const c = inv.companySnapshot;
        const isOsn = c.taxSystem === 'osn' || !c.taxSystem;
        const baseWithoutVat = isOsn ? inv.total / 1.2 : inv.total;
        const vatAmount = isOsn ? inv.total - baseWithoutVat : 0;
        const totalWords = numberToRussianWords(inv.total);
        const statusBadge = inv.status === 'Оплачен'
          ? { bg: 'rgba(16,185,129,0.15)', color: '#10b981', text: 'ОПЛАЧЕН' }
          : inv.status === 'Отменён'
          ? { bg: 'rgba(239,68,68,0.15)', color: '#ef4444', text: 'ОТМЕНЁН' }
          : { bg: 'rgba(59,130,246,0.15)', color: '#3b82f6', text: 'ВЫСТАВЛЕН' };
        return (
          <div className="modal-overlay" onClick={() => setViewingInvoice(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '820px', width: '95%', padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  Счёт на оплату № {inv.number}
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '10px', background: statusBadge.bg, color: statusBadge.color }}>{statusBadge.text}</span>
                </h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', userSelect: 'none', color: 'var(--text-secondary)' }} title="Показывать подпись и печать при печати">
                    <input type="checkbox" checked={showSignatureStamp.invoice} onChange={e => setShowSignatureStamp(prev => ({ ...prev, invoice: e.target.checked }))} />
                    <i className="fas fa-signature" style={{ color: showSignatureStamp.invoice ? 'var(--accent-primary)' : 'var(--text-muted)' }}></i>
                    <span>Подпись и печать</span>
                  </label>
                  {showSignatureStamp.invoice && (loadCompanyInfoLite()?.signatureImage || loadCompanyInfoLite()?.stampImage) && (
                    <button onClick={() => setEditSignatureStamp(prev => ({ ...prev, invoice: !prev.invoice }))} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', background: editSignatureStamp.invoice ? 'var(--accent-primary)' : undefined, color: editSignatureStamp.invoice ? 'white' : undefined, borderColor: editSignatureStamp.invoice ? 'var(--accent-primary)' : undefined }} title="Перетащите изображения мышью для настройки позиции">
                      <i className="fas fa-arrows-alt" style={{ marginRight: '6px' }}></i> {editSignatureStamp.invoice ? 'Готово' : 'Расположить'}
                    </button>
                  )}
                  <button onClick={() => window.print()} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '13px' }}>
                    <i className="fas fa-print" style={{ marginRight: '6px' }}></i> Печать
                  </button>
                  <button onClick={() => setViewingInvoice(null)} className="modal-close">&times;</button>
                </div>
              </div>
              <div style={{ padding: '24px', maxHeight: '80vh', overflowY: 'auto', background: 'var(--bg-app)' }}>
                <div className="invoice-doc" ref={invoiceDocRef} data-doc-type="invoice" style={{ position: 'relative', background: 'var(--card-bg)', padding: '36px 40px', borderRadius: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', fontFamily: 'Arial, sans-serif', color: 'var(--text-primary)' }}>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid var(--accent-primary)', paddingBottom: '18px', marginBottom: '20px', gap: '20px' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {c.logo && <img src={c.logo} alt="logo" style={{ maxHeight: '50px', maxWidth: '120px', marginBottom: '8px', display: 'block' }} />}
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>Продавец</div>
                      <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '2px' }}>{c.name || '—'}</div>
                      {c.inn && (
                        <div style={{ fontSize: '12px' }}>
                          ИНН {c.inn}
                          {c.companyType !== 'ip' && c.kpp ? ` / КПП ${c.kpp}` : ''}
                          {c.companyType === 'ip' && c.ogrnip ? ` / ОГРНИП ${c.ogrnip}` : ''}
                          {c.companyType !== 'ip' && c.ogrn ? ` / ОГРН ${c.ogrn}` : ''}
                        </div>
                      )}
                      {c.address && <div style={{ fontSize: '12px' }}>{c.address}</div>}
                      {c.phone && <div style={{ fontSize: '12px' }}>Тел.: {c.phone}</div>}
                      {c.email && <div style={{ fontSize: '12px' }}>{c.email}</div>}
                    </div>
                    <div style={{ textAlign: 'right', flex: '0 0 auto', minWidth: '240px' }}>
                      <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--accent-primary)', letterSpacing: '1px' }}>СЧЁТ</div>
                      <div style={{ fontSize: '15px', fontWeight: 600, marginTop: '4px' }}>№ {inv.number}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>от {new Date(inv.date).toLocaleDateString('ru-RU')}</div>
                      {(c.bankName || c.bankBik || c.bankAccount) && (
                        <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed var(--divider)', fontSize: '11px', lineHeight: 1.5, textAlign: 'right' }}>
                          {c.bankName && <div><strong>Банк получателя:</strong> {c.bankName}</div>}
                          {c.bankBik && <div><strong>БИК:</strong> {c.bankBik}</div>}
                          {c.bankAccount && <div><strong>Р/с:</strong> {c.bankAccount}</div>}
                          {c.corrAccount && <div><strong>Корр/счёт:</strong> {c.corrAccount}</div>}
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>Покупатель</div>
                      <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '2px' }}>{inv.clientName || '—'}</div>
                      {inv.clientInn && <div style={{ fontSize: '12px' }}>ИНН {inv.clientInn}{inv.clientKpp ? ` / КПП ${inv.clientKpp}` : ''}</div>}
                      {inv.clientAddress && <div style={{ fontSize: '12px' }}>{inv.clientAddress}</div>}
                      {inv.clientPhones && <div style={{ fontSize: '12px' }}>Тел.: {inv.clientPhones}</div>}
                    </div>
                    {inv.taskTitle && (
                      <div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px' }}>Основание</div>
                        <div style={{ fontSize: '13px' }}>Сделка: <strong>{inv.taskTitle}</strong></div>
                      </div>
                    )}
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ background: 'var(--hover-bg)' }}>
                        <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)', width: '32px' }}>№</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', border: '1px solid var(--divider)' }}>Наименование товара / услуги</th>
                        <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)', width: '60px' }}>Кол-во</th>
                        <th style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)', width: '50px' }}>Ед.</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid var(--divider)', width: '90px' }}>Цена</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid var(--divider)', width: '100px' }}>Сумма</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inv.items.map((it, i) => (
                        <tr key={i}>
                          <td style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)' }}>{i + 1}</td>
                          <td style={{ padding: '8px 10px', border: '1px solid var(--divider)' }}>{it.name}</td>
                          <td style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)' }}>{it.quantity}</td>
                          <td style={{ padding: '8px 6px', textAlign: 'center', border: '1px solid var(--divider)' }}>шт</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid var(--divider)' }}>{it.price.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', border: '1px solid var(--divider)', fontWeight: 600 }}>{it.total.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                    <div style={{ minWidth: '320px', fontSize: '13px' }}>
                      {isOsn && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span>Сумма без НДС:</span>
                          <strong>{baseWithoutVat.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</strong>
                        </div>
                      )}
                      {isOsn ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                            <span>НДС (20%):</span>
                            <strong>{vatAmount.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', marginTop: '6px', background: 'var(--accent-primary)', color: 'white', borderRadius: '6px', fontSize: '15px', fontWeight: 700 }}>
                            <span>Итого с НДС:</span>
                            <span>{inv.total.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                            <span>НДС:</span>
                            <span>Не облагается</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', marginTop: '6px', background: 'var(--accent-primary)', color: 'white', borderRadius: '6px', fontSize: '15px', fontWeight: 700 }}>
                            <span>Итого:</span>
                            <span>{inv.total.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div style={{ background: 'var(--hover-bg)', padding: '10px 14px', borderRadius: '6px', marginBottom: '24px', fontSize: '12px', fontStyle: 'italic' }}>
                    Всего к оплате: <strong style={{ fontStyle: 'normal' }}>{totalWords}</strong>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginTop: '32px', fontSize: '12px' }}>
                    <div>
                      <div style={{ marginBottom: '20px' }}>{c.director ? `Руководитель: ${c.director}` : 'Руководитель: _____________'}</div>
                      <div style={{ borderTop: '1px solid var(--text-muted)', paddingTop: '4px', width: '200px', textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>(подпись)</div>
                    </div>
                    <div>
                      <div style={{ marginBottom: '20px' }}>{c.accountant ? `Главный бухгалтер: ${c.accountant}` : 'Главный бухгалтер: _____________'}</div>
                      <div style={{ borderTop: '1px solid var(--text-muted)', paddingTop: '4px', width: '200px', textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>(подпись)</div>
                    </div>
                  </div>

                  {c.director && c.accountant === undefined && (
                    <div style={{ marginTop: '20px', textAlign: 'right', fontSize: '11px', color: 'var(--text-muted)' }}>
                      М.П.
                    </div>
                  )}

                  {(() => {
                    const info = loadCompanyInfoLite();
                    if (!info || !showSignatureStamp.invoice) return null;
                    const docWidth = invoiceDocRef.current?.clientWidth || 720;
                    return (
                      <>
                        {info.signatureImage && (
                          <SignatureStampOverlay
                            kind="signature"
                            image={info.signatureImage}
                            position={getSignaturePosition('invoice')}
                            docType="invoice"
                            editable={editSignatureStamp.invoice}
                            containerWidthPx={docWidth}
                            onPositionChange={(p) => updateSignaturePos('invoice', p)}
                          />
                        )}
                        {info.stampImage && (
                          <SignatureStampOverlay
                            kind="stamp"
                            image={info.stampImage}
                            position={getStampPosition('invoice')}
                            docType="invoice"
                            editable={editSignatureStamp.invoice}
                            containerWidthPx={docWidth}
                            onPositionChange={(p) => updateStampPos('invoice', p)}
                          />
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {invoiceToDelete && (
        <div className="modal-overlay" onClick={() => setInvoiceToDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Удалить счёт?</h3>
              <button className="modal-close" onClick={() => setInvoiceToDelete(null)}>&times;</button>
            </div>
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
              <i className="fas fa-exclamation-triangle" style={{ fontSize: '40px', color: '#f59e0b', marginBottom: '12px' }}></i>
              <p>Счёт <strong>{invoiceToDelete.number}</strong> будет удалён безвозвратно.</p>
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
              <button onClick={() => setInvoiceToDelete(null)} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              <button onClick={() => { setInvoices(invoices.filter(x => x.id !== invoiceToDelete.id)); setInvoiceToDelete(null); }} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', background: '#ef4444' }}>Удалить</button>
            </div>
          </div>
        </div>
      )}

      {comingSoon && (
        <div className="modal-overlay" onClick={() => setComingSoon(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>{comingSoon}</h3>
              <button className="modal-close" onClick={() => setComingSoon(null)}>&times;</button>
            </div>
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
              <i className="fas fa-clock" style={{ fontSize: '40px', color: 'var(--accent-primary)', marginBottom: '12px' }}></i>
              <p style={{ fontSize: '15px', marginBottom: '6px' }}>Раздел «{comingSoon}» появится в ближайшее время.</p>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Сейчас доступны только счета на оплату и УПД.</p>
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
              <button onClick={() => setComingSoon(null)} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Понятно</button>
            </div>
          </div>
        </div>
      )}

      {showInvoicePicker && (() => {
        const sorted = [...invoices].sort((a, b) => b.id - a.id);
        const filtered = invoicePickerSearch === '' ? sorted : sorted.filter(i =>
          i.number.toLowerCase().includes(invoicePickerSearch.toLowerCase()) ||
          i.clientName.toLowerCase().includes(invoicePickerSearch.toLowerCase())
        );
        return (
          <div className="modal-overlay" onClick={() => { setShowInvoicePicker(false); setInvoicePickerSearch(''); }}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
              <div className="modal-header">
                <h3><i className="fas fa-link" style={{ color: 'var(--accent-primary)', marginRight: '8px' }}></i> Выбрать счёт для УПД</h3>
                <button className="modal-close" onClick={() => { setShowInvoicePicker(false); setInvoicePickerSearch(''); }}>&times;</button>
              </div>
              <input
                type="text"
                placeholder="Поиск по номеру счёта или клиенту..."
                value={invoicePickerSearch}
                onChange={e => setInvoicePickerSearch(e.target.value)}
                className="search-input"
                style={{ width: '100%', marginBottom: '16px' }}
                autoFocus
              />
              <div style={{ maxHeight: '50vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filtered.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                    <i className="fas fa-inbox" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.4, display: 'block' }}></i>
                    {invoices.length === 0 ? 'Нет доступных счетов. Сначала создайте счёт.' : 'По запросу ничего не найдено.'}
                  </div>
                ) : filtered.map(inv => (
                  <div key={inv.id} onClick={() => handleCreateUpdFromInvoice(inv)} style={{ padding: '12px 14px', background: 'var(--hover-bg)', borderRadius: '8px', cursor: 'pointer', border: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'var(--hover-bg)'; e.currentTarget.style.borderColor = 'var(--divider)'; }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, marginBottom: '4px' }}>Счёт № {inv.number}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{inv.clientName} · {new Date(inv.date).toLocaleDateString('ru-RU')}</div>
                    </div>
                    <div style={{ fontWeight: 700, minWidth: '90px', textAlign: 'right' }}>{inv.total.toLocaleString('ru-RU')} ₽</div>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
                <button onClick={() => { setShowInvoicePicker(false); setInvoicePickerSearch(''); }} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              </div>
            </div>
          </div>
        );
      })()}

      {viewingUpd && (() => {
        const u = viewingUpd;
        const c = u.companySnapshot;
        const isOsn = c.taxSystem === 'osn' || !c.taxSystem;
        const baseVatRate = isOsn ? 0.2 : 0;
        const baseWithoutVat = isOsn ? u.total / 1.2 : u.total;
        const vatAmount = isOsn ? u.total - baseWithoutVat : 0;
        const totalWords = numberToRussianWords(u.total);
        const statusBadge = u.status === 'Подписан'
          ? { bg: 'rgba(16,185,129,0.15)', color: '#10b981', text: 'ПОДПИСАН' }
          : u.status === 'Отменён'
          ? { bg: 'rgba(239,68,68,0.15)', color: '#ef4444', text: 'ОТМЕНЁН' }
          : { bg: 'rgba(139,92,246,0.15)', color: '#8b5cf6', text: 'ВЫСТАВЛЕН' };
        const fmt = (n: number) => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (
          <div className="modal-overlay" onClick={() => setViewingUpd(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '900px', width: '95%', padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  УПД № {u.number}
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '10px', background: statusBadge.bg, color: statusBadge.color }}>{statusBadge.text}</span>
                </h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', userSelect: 'none', color: 'var(--text-secondary)' }} title="Показывать подпись и печать при печати">
                    <input type="checkbox" checked={showSignatureStamp.upd} onChange={e => setShowSignatureStamp(prev => ({ ...prev, upd: e.target.checked }))} />
                    <i className="fas fa-signature" style={{ color: showSignatureStamp.upd ? 'var(--accent-primary)' : 'var(--text-muted)' }}></i>
                    <span>Подпись и печать</span>
                  </label>
                  {showSignatureStamp.upd && (loadCompanyInfoLite()?.signatureImage || loadCompanyInfoLite()?.stampImage) && (
                    <button onClick={() => setEditSignatureStamp(prev => ({ ...prev, upd: !prev.upd }))} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', background: editSignatureStamp.upd ? 'var(--accent-primary)' : undefined, color: editSignatureStamp.upd ? 'white' : undefined, borderColor: editSignatureStamp.upd ? 'var(--accent-primary)' : undefined }} title="Перетащите изображения мышью для настройки позиции">
                      <i className="fas fa-arrows-alt" style={{ marginRight: '6px' }}></i> {editSignatureStamp.upd ? 'Готово' : 'Расположить'}
                    </button>
                  )}
                  <button onClick={() => window.print()} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '13px' }}>
                    <i className="fas fa-print" style={{ marginRight: '6px' }}></i> Печать
                  </button>
                  <button onClick={() => setViewingUpd(null)} className="modal-close">&times;</button>
                </div>
              </div>
              <div style={{ padding: '24px', maxHeight: '80vh', overflowY: 'auto', background: 'var(--bg-app)' }}>
                <div className="upd-doc" ref={updDocRef} data-doc-type="upd" style={{ position: 'relative', background: 'var(--card-bg)', padding: '32px 36px', borderRadius: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', fontFamily: 'Arial, sans-serif', color: 'var(--text-primary)', fontSize: '12px' }}>

                  <div style={{ textAlign: 'center', borderBottom: '2px solid var(--accent-primary)', paddingBottom: '14px', marginBottom: '18px' }}>
                    <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.5px', textTransform: 'uppercase' }}>Универсальный передаточный документ</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '8px' }}>
                      <div style={{ textAlign: 'left', fontSize: '11px' }}>
                        <div><strong>Статус:</strong> 1 (счёт-фактура и передаточный документ)</div>
                        <div style={{ marginTop: '2px' }}>Исправление № — от —</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '15px', fontWeight: 700 }}>№ {u.number}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>от {new Date(u.date).toLocaleDateString('ru-RU')}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Продавец</div>
                      <div style={{ fontSize: '13px', fontWeight: 700 }}>{c.name || '—'}</div>
                      {c.inn && <div>ИНН {c.inn}{c.companyType !== 'ip' && c.kpp ? ` / КПП ${c.kpp}` : ''}</div>}
                      {c.companyType === 'ip' && c.ogrnip && <div>ОГРНИП {c.ogrnip}</div>}
                      {c.companyType !== 'ip' && c.ogrn && <div>ОГРН {c.ogrn}</div>}
                      {c.address && <div>{c.address}</div>}
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Покупатель</div>
                      <div style={{ fontSize: '13px', fontWeight: 700 }}>{u.clientName || '—'}</div>
                      {u.clientInn && <div>ИНН {u.clientInn}{u.clientKpp ? ` / КПП ${u.clientKpp}` : ''}</div>}
                      {u.clientAddress && <div>{u.clientAddress}</div>}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '14px' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Грузоотправитель</div>
                      <div style={{ fontSize: '11px' }}>{c.name || '—'}{c.inn ? `, ИНН ${c.inn}${c.companyType !== 'ip' && c.kpp ? ` / КПП ${c.kpp}` : ''}` : ''}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Совпадает с продавцом</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px' }}>Грузополучатель</div>
                      <div style={{ fontSize: '11px' }}>{u.clientName || '—'}{u.clientInn ? `, ИНН ${u.clientInn}${u.clientKpp ? ` / КПП ${u.clientKpp}` : ''}` : ''}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Совпадает с покупателем</div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--hover-bg)', padding: '8px 12px', borderRadius: '4px', marginBottom: '12px', fontSize: '11px' }}>
                    <strong>Документ-основание:</strong> Счёт № {u.baseInvoiceNumber} от {new Date(u.date).toLocaleDateString('ru-RU')} &nbsp;|&nbsp; <strong>Валюта:</strong> Российский рубль (643)
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px', fontSize: '11px' }}>
                    <thead>
                      <tr style={{ background: 'var(--hover-bg)' }}>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '24px' }}>№</th>
                        <th rowSpan={2} style={{ padding: '6px 6px', border: '1px solid var(--divider)', textAlign: 'left' }}>Наименование товара (описание выполненных работ, оказанных услуг)</th>
                        <th colSpan={2} style={{ padding: '4px 4px', border: '1px solid var(--divider)' }}>Единица измерения</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '50px' }}>Кол-во</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '70px' }}>Цена за ед.</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '85px' }}>Стоимость без НДС</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '46px' }}>НДС ставка</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '70px' }}>Сумма НДС</th>
                        <th rowSpan={2} style={{ padding: '6px 4px', border: '1px solid var(--divider)', width: '85px' }}>Стоимость с НДС</th>
                      </tr>
                      <tr style={{ background: 'var(--hover-bg)' }}>
                        <th style={{ padding: '4px 4px', border: '1px solid var(--divider)', width: '30px' }}>код ОКЕИ</th>
                        <th style={{ padding: '4px 4px', border: '1px solid var(--divider)', width: '40px' }}>усл.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {u.items.map((it, i) => {
                        const lineBase = isOsn ? it.total / 1.2 : it.total;
                        const lineVat = isOsn ? it.total - lineBase : 0;
                        return (
                          <tr key={i}>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>{i + 1}</td>
                            <td style={{ padding: '6px 6px', border: '1px solid var(--divider)' }}>{it.name}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'center', fontSize: '10px' }}>796</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>шт</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>{it.quantity}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(isOsn ? lineBase / it.quantity : it.price)}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(lineBase)}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>{isOsn ? '20%' : '—'}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{isOsn ? fmt(lineVat) : '—'}</td>
                            <td style={{ padding: '6px 4px', border: '1px solid var(--divider)', textAlign: 'right', fontWeight: 600 }}>{fmt(it.total)}</td>
                          </tr>
                        );
                      })}
                      <tr style={{ background: 'var(--hover-bg)', fontWeight: 700 }}>
                        <td colSpan={4} style={{ padding: '8px 6px', border: '1px solid var(--divider)', textAlign: 'right' }}>Итого:</td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>{u.items.reduce((s, it) => s + it.quantity, 0)}</td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)' }}></td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(baseWithoutVat)}</td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)', textAlign: 'center' }}>{isOsn ? '20%' : '—'}</td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{isOsn ? fmt(vatAmount) : '—'}</td>
                        <td style={{ padding: '8px 4px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(u.total)}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div style={{ background: 'var(--hover-bg)', padding: '10px 14px', borderRadius: '4px', marginBottom: '14px', fontSize: '11px', fontStyle: 'italic' }}>
                    Всего к оплате: <strong style={{ fontStyle: 'normal' }}>{totalWords}</strong>
                  </div>

                  <div style={{ marginTop: '20px', fontSize: '11px' }}>
                    <div style={{ marginBottom: '14px' }}>Дата отгрузки (передачи): <strong>{new Date(u.date).toLocaleDateString('ru-RU')}</strong></div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '24px' }}>
                      <div>
                        <div style={{ marginBottom: '6px' }}>{c.director ? c.director : 'Руководитель'} _________________</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>(подпись)</div>
                      </div>
                      <div>
                        <div style={{ marginBottom: '6px' }}>{c.accountant || 'Главный бухгалтер'} _________________</div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>(подпись)</div>
                      </div>
                    </div>

                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                        <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Наименование экономического субъекта:</div>
                        <div style={{ fontWeight: 600 }}>{c.name || '—'}</div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>ИНН {c.inn}{c.companyType !== 'ip' && c.kpp ? ` / КПП ${c.kpp}` : ''}</div>
                      </div>
                      <div style={{ width: '80px', height: '80px', border: '1px dashed var(--text-muted)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: 'var(--text-muted)' }}>М.П.</div>
                    </div>

                    {(() => {
                      const info = loadCompanyInfoLite();
                      if (!info || !showSignatureStamp.upd) return null;
                      const docWidth = updDocRef.current?.clientWidth || 720;
                      return (
                        <>
                          {info.signatureImage && (
                            <SignatureStampOverlay
                              kind="signature"
                              image={info.signatureImage}
                              position={getSignaturePosition('upd')}
                              docType="upd"
                              editable={editSignatureStamp.upd}
                              containerWidthPx={docWidth}
                              onPositionChange={(p) => updateSignaturePos('upd', p)}
                            />
                          )}
                          {info.stampImage && (
                            <SignatureStampOverlay
                              kind="stamp"
                              image={info.stampImage}
                              position={getStampPosition('upd')}
                              docType="upd"
                              editable={editSignatureStamp.upd}
                              containerWidthPx={docWidth}
                              onPositionChange={(p) => updateStampPos('upd', p)}
                            />
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {updToDelete && (
        <div className="modal-overlay" onClick={() => setUpdToDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Удалить УПД?</h3>
              <button className="modal-close" onClick={() => setUpdToDelete(null)}>&times;</button>
            </div>
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
              <i className="fas fa-exclamation-triangle" style={{ fontSize: '40px', color: '#f59e0b', marginBottom: '12px' }}></i>
              <p>УПД <strong>{updToDelete.number}</strong> будет удалён безвозвратно.</p>
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
              <button onClick={() => setUpdToDelete(null)} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              <button onClick={() => { setUpds(upds.filter(x => x.id !== updToDelete.id)); setUpdToDelete(null); }} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', background: '#ef4444' }}>Удалить</button>
            </div>
          </div>
        </div>
      )}

      {showActInvoicePicker && (() => {
        const sorted = [...invoices].sort((a, b) => b.id - a.id);
        const filtered = actPickerSearch === '' ? sorted : sorted.filter(i =>
          i.number.toLowerCase().includes(actPickerSearch.toLowerCase()) ||
          i.clientName.toLowerCase().includes(actPickerSearch.toLowerCase())
        );
        return (
          <div className="modal-overlay" onClick={() => { setShowActInvoicePicker(false); setActPickerSearch(''); }}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
              <div className="modal-header">
                <h3><i className="fas fa-link" style={{ color: 'var(--accent-primary)', marginRight: '8px' }}></i> Выбрать счёт для Акта</h3>
                <button className="modal-close" onClick={() => { setShowActInvoicePicker(false); setActPickerSearch(''); }}>&times;</button>
              </div>
              <input
                type="text"
                placeholder="Поиск по номеру счёта или клиенту..."
                value={actPickerSearch}
                onChange={e => setActPickerSearch(e.target.value)}
                className="search-input"
                style={{ width: '100%', marginBottom: '16px' }}
                autoFocus
              />
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px', padding: '8px 10px', background: 'var(--hover-bg)', borderRadius: '6px' }}>
                <i className="fas fa-info-circle" style={{ marginRight: '6px' }}></i>
                Акт оформляется только на основании услуг. Товары из счёта в акт не попадут.
              </div>
              <div style={{ maxHeight: '45vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {filtered.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '13px' }}>
                    <i className="fas fa-inbox" style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.4, display: 'block' }}></i>
                    {invoices.length === 0 ? 'Нет доступных счетов. Сначала создайте счёт с услугами.' : 'По запросу ничего не найдено.'}
                  </div>
                ) : filtered.map(inv => {
                  const servicesCount = inv.items.filter(i => i.name.startsWith('[Услуга]')).length;
                  const hasNoServices = servicesCount === 0;
                  return (
                    <div key={inv.id} onClick={() => { if (!hasNoServices) handleCreateActFromInvoice(inv); else alert('В этом счёте нет услуг. Акт оформляется только на основании услуг.'); }} style={{ padding: '12px 14px', background: 'var(--hover-bg)', borderRadius: '8px', cursor: hasNoServices ? 'not-allowed' : 'pointer', border: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', opacity: hasNoServices ? 0.5 : 1 }}
                      onMouseEnter={e => { if (!hasNoServices) { e.currentTarget.style.background = 'var(--card-bg)'; e.currentTarget.style.borderColor = 'var(--accent-primary)'; } }}
                      onMouseLeave={e => { if (!hasNoServices) { e.currentTarget.style.background = 'var(--hover-bg)'; e.currentTarget.style.borderColor = 'var(--divider)'; } }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, marginBottom: '4px' }}>Счёт № {inv.number}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {inv.clientName} · {new Date(inv.date).toLocaleDateString('ru-RU')}
                          {hasNoServices && <span style={{ marginLeft: '8px', color: '#f59e0b' }}>(нет услуг)</span>}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, minWidth: '90px', textAlign: 'right' }}>{inv.total.toLocaleString('ru-RU')} ₽</div>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
                <button onClick={() => { setShowActInvoicePicker(false); setActPickerSearch(''); }} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              </div>
            </div>
          </div>
        );
      })()}

      {viewingAct && (() => {
        const a = viewingAct;
        const c = a.companySnapshot;
        const isOsn = c.taxSystem === 'osn' || !c.taxSystem;
        const baseVat = isOsn ? a.total / 1.2 : a.total;
        const vatAmount = isOsn ? a.total - baseVat : 0;
        const totalWords = numberToRussianWords(a.total);
        const fmt = (n: number) => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return (
          <div className="modal-overlay" onClick={() => setViewingAct(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '820px', width: '95%', padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--divider)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                  Акт № {a.number}
                  <span style={{ fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '10px', background: a.status === 'Отменён' ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)', color: a.status === 'Отменён' ? '#ef4444' : '#10b981' }}>{a.status.toUpperCase()}</span>
                </h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', cursor: 'pointer', userSelect: 'none', color: 'var(--text-secondary)' }} title="Показывать подпись и печать при печати">
                    <input type="checkbox" checked={showSignatureStamp.act} onChange={e => setShowSignatureStamp(prev => ({ ...prev, act: e.target.checked }))} />
                    <i className="fas fa-signature" style={{ color: showSignatureStamp.act ? 'var(--accent-primary)' : 'var(--text-muted)' }}></i>
                    <span>Подпись и печать</span>
                  </label>
                  {showSignatureStamp.act && (loadCompanyInfoLite()?.signatureImage || loadCompanyInfoLite()?.stampImage) && (
                    <button onClick={() => setEditSignatureStamp(prev => ({ ...prev, act: !prev.act }))} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px', background: editSignatureStamp.act ? 'var(--accent-primary)' : undefined, color: editSignatureStamp.act ? 'white' : undefined, borderColor: editSignatureStamp.act ? 'var(--accent-primary)' : undefined }} title="Перетащите изображения мышью для настройки позиции">
                      <i className="fas fa-arrows-alt" style={{ marginRight: '6px' }}></i> {editSignatureStamp.act ? 'Готово' : 'Расположить'}
                    </button>
                  )}
                  <button onClick={() => window.print()} className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '13px' }}>
                    <i className="fas fa-print" style={{ marginRight: '6px' }}></i> Печать
                  </button>
                  <button onClick={() => setViewingAct(null)} className="modal-close">&times;</button>
                </div>
              </div>
              <div style={{ padding: '24px', maxHeight: '80vh', overflowY: 'auto', background: 'var(--bg-app)' }}>
                <div className="act-doc" ref={actDocRef} data-doc-type="act" style={{ position: 'relative', background: 'var(--card-bg)', padding: '36px 40px', borderRadius: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', fontFamily: 'Arial, sans-serif', color: 'var(--text-primary)' }}>

                  <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                    <div style={{ fontSize: '20px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Акт выполненных работ (оказанных услуг)</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>к Счёту № {a.baseInvoiceNumber} от {new Date(a.date).toLocaleDateString('ru-RU')}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '14px', borderBottom: '2px solid var(--accent-primary)', paddingBottom: '14px' }}>
                      <div style={{ textAlign: 'left', fontSize: '13px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Дата составления:</div>
                        <div style={{ fontWeight: 600 }}>«{new Date(a.date).getDate()}» {new Date(a.date).toLocaleString('ru-RU', { month: 'long' })} {new Date(a.date).getFullYear()} г.</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Номер:</div>
                        <div style={{ fontSize: '16px', fontWeight: 700 }}>№ {a.number}</div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px', fontWeight: 700 }}>Заказчик</div>
                      <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '2px' }}>{a.clientName || '—'}</div>
                      {a.clientInn && <div style={{ fontSize: '12px' }}>ИНН {a.clientInn}{a.clientKpp ? ` / КПП ${a.clientKpp}` : ''}</div>}
                      {a.clientAddress && <div style={{ fontSize: '12px' }}>{a.clientAddress}</div>}
                      {a.clientPhones && <div style={{ fontSize: '12px' }}>Тел.: {a.clientPhones}</div>}
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '6px', fontWeight: 700 }}>Исполнитель</div>
                      <div style={{ fontSize: '14px', fontWeight: 700, marginBottom: '2px' }}>{c.name || '—'}</div>
                      {c.inn && <div style={{ fontSize: '12px' }}>ИНН {c.inn}{c.companyType !== 'ip' && c.kpp ? ` / КПП ${c.kpp}` : ''}</div>}
                      {c.companyType === 'ip' && c.ogrnip && <div style={{ fontSize: '12px' }}>ОГРНИП {c.ogrnip}</div>}
                      {c.companyType !== 'ip' && c.ogrn && <div style={{ fontSize: '12px' }}>ОГРН {c.ogrn}</div>}
                      {c.address && <div style={{ fontSize: '12px' }}>{c.address}</div>}
                      {c.phone && <div style={{ fontSize: '12px' }}>Тел.: {c.phone}</div>}
                      {c.bankName && <div style={{ fontSize: '12px' }}>Р/с {c.bankAccount || '—'} в {c.bankName}</div>}
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px', fontSize: '13px', textAlign: 'justify' }}>
                    Заказчик и Исполнитель составили настоящий Акт о нижеследующем: Исполнитель оказал Заказчику, а Заказчик принял следующие услуги:
                  </div>

                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ background: 'var(--hover-bg)' }}>
                        <th style={{ padding: '8px 6px', border: '1px solid var(--divider)', width: '32px' }}>№</th>
                        <th style={{ padding: '8px 10px', border: '1px solid var(--divider)', textAlign: 'left' }}>Наименование работы (услуги)</th>
                        <th style={{ padding: '8px 6px', border: '1px solid var(--divider)', width: '50px' }}>Кол-во</th>
                        <th style={{ padding: '8px 6px', border: '1px solid var(--divider)', width: '50px' }}>Ед.</th>
                        <th style={{ padding: '8px 10px', border: '1px solid var(--divider)', width: '90px', textAlign: 'right' }}>Цена</th>
                        <th style={{ padding: '8px 10px', border: '1px solid var(--divider)', width: '100px', textAlign: 'right' }}>Сумма</th>
                      </tr>
                    </thead>
                    <tbody>
                      {a.services.map((s, i) => (
                        <tr key={i}>
                          <td style={{ padding: '8px 6px', border: '1px solid var(--divider)', textAlign: 'center' }}>{i + 1}</td>
                          <td style={{ padding: '8px 10px', border: '1px solid var(--divider)' }}>{s.name}</td>
                          <td style={{ padding: '8px 6px', border: '1px solid var(--divider)', textAlign: 'center' }}>{s.quantity}</td>
                          <td style={{ padding: '8px 6px', border: '1px solid var(--divider)', textAlign: 'center' }}>усл.</td>
                          <td style={{ padding: '8px 10px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(s.price)}</td>
                          <td style={{ padding: '8px 10px', border: '1px solid var(--divider)', textAlign: 'right', fontWeight: 600 }}>{fmt(s.total)}</td>
                        </tr>
                      ))}
                      <tr style={{ background: 'var(--hover-bg)', fontWeight: 700 }}>
                        <td colSpan={2} style={{ padding: '8px 10px', border: '1px solid var(--divider)', textAlign: 'right' }}>Итого:</td>
                        <td style={{ padding: '8px 6px', border: '1px solid var(--divider)', textAlign: 'center' }}>{a.services.reduce((s, x) => s + x.quantity, 0)}</td>
                        <td style={{ padding: '8px 6px', border: '1px solid var(--divider)' }}></td>
                        <td style={{ padding: '8px 10px', border: '1px solid var(--divider)' }}></td>
                        <td style={{ padding: '8px 10px', border: '1px solid var(--divider)', textAlign: 'right' }}>{fmt(a.total)}</td>
                      </tr>
                    </tbody>
                  </table>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                    <div style={{ minWidth: '320px', fontSize: '13px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                        <span>Итого без НДС:</span>
                        <strong>{fmt(baseVat)} ₽</strong>
                      </div>
                      {isOsn ? (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                            <span>В том числе НДС (20%):</span>
                            <strong>{fmt(vatAmount)} ₽</strong>
                          </div>
                        </>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                          <span>НДС:</span>
                          <span>Не облагается</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', marginTop: '6px', background: 'var(--accent-primary)', color: 'white', borderRadius: '6px', fontSize: '15px', fontWeight: 700 }}>
                        <span>Всего к оплате:</span>
                        <span>{fmt(a.total)} ₽</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: 'var(--hover-bg)', padding: '12px 16px', borderRadius: '6px', marginBottom: '20px', fontSize: '13px', fontStyle: 'italic' }}>
                    Всего к оплате: <strong style={{ fontStyle: 'normal' }}>{totalWords}</strong>
                  </div>

                  <div style={{ marginBottom: '24px', fontSize: '13px', textAlign: 'justify', lineHeight: 1.5 }}>
                    Вышеуказанные услуги выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам оказания услуг не имеет.
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginTop: '32px', fontSize: '12px' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', fontWeight: 700 }}>Заказчик</div>
                      <div style={{ marginBottom: '4px' }}>{a.clientName || '—'}</div>
                      <div style={{ marginBottom: '20px' }}>_____________________ / {c.director ? 'Уполномоченное лицо' : ''}</div>
                      <div style={{ borderTop: '1px solid var(--text-muted)', paddingTop: '4px', width: '200px', textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>(подпись, ФИО)</div>
                      <div style={{ marginTop: '12px', width: '60px', height: '60px', border: '1px dashed var(--text-muted)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: 'var(--text-muted)' }}>М.П.</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', fontWeight: 700 }}>Исполнитель</div>
                      <div style={{ marginBottom: '4px' }}>{c.name || '—'}</div>
                      <div style={{ marginBottom: '20px' }}>_____________________ / {c.director || '—'}</div>
                      <div style={{ borderTop: '1px solid var(--text-muted)', paddingTop: '4px', width: '200px', textAlign: 'center', fontSize: '10px', color: 'var(--text-muted)' }}>(подпись, ФИО)</div>
                      <div style={{ marginTop: '12px', width: '60px', height: '60px', border: '1px dashed var(--text-muted)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', color: 'var(--text-muted)' }}>М.П.</div>
                    </div>
                  </div>

                  {(() => {
                    const info = loadCompanyInfoLite();
                    if (!info || !showSignatureStamp.act) return null;
                    const docWidth = actDocRef.current?.clientWidth || 720;
                    return (
                      <>
                        {info.signatureImage && (
                          <SignatureStampOverlay
                            kind="signature"
                            image={info.signatureImage}
                            position={getSignaturePosition('act')}
                            docType="act"
                            editable={editSignatureStamp.act}
                            containerWidthPx={docWidth}
                            onPositionChange={(p) => updateSignaturePos('act', p)}
                          />
                        )}
                        {info.stampImage && (
                          <SignatureStampOverlay
                            kind="stamp"
                            image={info.stampImage}
                            position={getStampPosition('act')}
                            docType="act"
                            editable={editSignatureStamp.act}
                            containerWidthPx={docWidth}
                            onPositionChange={(p) => updateStampPos('act', p)}
                          />
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {actToDelete && (
        <div className="modal-overlay" onClick={() => setActToDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3>Удалить Акт?</h3>
              <button className="modal-close" onClick={() => setActToDelete(null)}>&times;</button>
            </div>
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
              <i className="fas fa-exclamation-triangle" style={{ fontSize: '40px', color: '#f59e0b', marginBottom: '12px' }}></i>
              <p>Акт <strong>{actToDelete.number}</strong> будет удалён безвозвратно.</p>
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid var(--divider)' }}>
              <button onClick={() => setActToDelete(null)} className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }}>Отмена</button>
              <button onClick={() => { setActs(acts.filter(x => x.id !== actToDelete.id)); setActToDelete(null); }} className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', background: '#ef4444' }}>Удалить</button>
            </div>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editingClient ? 'Редактирование' : 'Новый клиент'}</h2>
            <div className="form-grid">
              <div className="form-group">
                <label>Компания *</label>
                <input type="text" value={formData.company} onChange={e => setFormData({ ...formData, company: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Контактное лицо / ФИО</label>
                <input type="text" value={formData.contactPerson} onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} />
              </div>
              <div className="form-group">
                <label>ИНН *</label>
                <div className="inn-search">
                  <input type="text" value={formData.inn} onChange={e => setFormData({ ...formData, inn: e.target.value })} maxLength={12} placeholder="ИНН организации или ИП" />
                  <button type="button" onClick={handleInnBlur} disabled={innLoading || !formData.inn} className="btn btn-outline">
                    {innLoading ? '...' : 'Найти'}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label>КПП</label>
                <input type="text" value={formData.kpp} onChange={e => setFormData({ ...formData, kpp: e.target.value })} maxLength={9} />
              </div>
              <div className="form-group">
                <label>Телефоны</label>
                {formData.phones?.map((phone, i) => (
                  <input key={i} type="text" value={phone} onChange={e => {
                    const phones = [...(formData.phones || [])];
                    phones[i] = e.target.value;
                    setFormData({ ...formData, phones });
                  }} placeholder={`Телефон ${i + 1}`} />
                ))}
                {formData.phones && formData.phones.length < 3 && <button onClick={addPhone} className="add-field-btn">+ Добавить телефон</button>}
              </div>
              <div className="form-group">
                <label>Email</label>
                {formData.emails?.map((email, i) => (
                  <input key={i} type="email" value={email} onChange={e => {
                    const emails = [...(formData.emails || [])];
                    emails[i] = e.target.value;
                    setFormData({ ...formData, emails });
                  }} placeholder={`Email ${i + 1}`} />
                ))}
                {formData.emails && formData.emails.length < 3 && <button onClick={addEmail} className="add-field-btn">+ Добавить email</button>}
              </div>
              <div className="form-group full-width">
                <label>Адрес</label>
                <input list="addresses" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="Начните вводить адрес..." />
                <datalist id="addresses">
                  {addresses.map(a => <option key={a} value={a} />)}
                </datalist>
              </div>
              <div className="form-group">
                <label>Статус</label>
                <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as Client['status'] })}>
                  <option value="Лид">Лид</option>
                  <option value="Активный">Активный</option>
                  <option value="Неактивный">Неактивный</option>
                </select>
              </div>
              <div className="form-group full-width">
                <label>Примечание</label>
                <textarea value={formData.note} onChange={e => setFormData({ ...formData, note: e.target.value })} rows={3} />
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
              <p>Вы уверены, что хотите удалить "{clientToDelete?.company}"?</p>
            </div>
            <div className="modal-actions">
              <button onClick={() => setShowDeleteModal(false)} className="btn btn-outline">Отмена</button>
              <button onClick={confirmDelete} className="btn btn-danger">Удалить</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}