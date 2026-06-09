export interface Permissions {
  dashboard: { enabled: boolean; mode: 'full' | 'self' };
  tasks: {
    enabled: boolean;
    create: boolean;
    statuses: boolean;
    allEmployees: boolean;
    archiveAccess: boolean;
    changeStatus: boolean;
    delete: boolean;
    toArchive: boolean;
  };
  clients: {
    enabled: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
    importExport: boolean;
    documents: {
      enabled: boolean;
      create: boolean;
      view: boolean;
      edit: boolean;
      delete: boolean;
      cancel: boolean;
      archive: boolean;
      archiveAccess: boolean;
      restore: boolean;
    };
  };
  staff: {
    enabled: boolean;
    add: boolean;
    delete: boolean;
    edit: boolean;
    roles: boolean;
    archiveAccess: boolean;
    restore: boolean;
  };
  products: {
    enabled: boolean;
    add: boolean;
    edit: boolean;
    delete: boolean;
    archive: boolean;
    importExport: boolean;
  };
  warehouse: {
    enabled: boolean;
    documents: { enabled: boolean; create: boolean; view: boolean; edit: boolean; unpost: boolean; delete: boolean };
    products: { enabled: boolean; selectWarehouse: boolean };
    warehouses: { enabled: boolean; add: boolean; edit: boolean; disable: boolean; delete: boolean };
    suppliers: { enabled: boolean; add: boolean; edit: boolean; delete: boolean };
    archive: { enabled: boolean };
  };
  reports: { enabled: boolean; full: boolean; self: boolean };
  integration: { enabled: boolean; settings: boolean };
  settings: { enabled: boolean; edit: boolean };
}

export interface Role {
  id: number;
  name: string;
  isSystem: boolean;
  permissions: Permissions;
}

const allTrue = (): Permissions => ({
  dashboard: { enabled: true, mode: 'full' },
  tasks: {
    enabled: true, create: true, statuses: true, allEmployees: true,
    archiveAccess: true, changeStatus: true, delete: true, toArchive: true,
  },
  clients: {
    enabled: true, add: true, edit: true, delete: true, importExport: true,
    documents: {
      enabled: true, create: true, view: true, edit: true, delete: true,
      cancel: true, archive: true, archiveAccess: true, restore: true,
    },
  },
  staff: {
    enabled: true, add: true, delete: true, edit: true, roles: true,
    archiveAccess: true, restore: true,
  },
  products: {
    enabled: true, add: true, edit: true, delete: true,
    archive: true, importExport: true,
  },
  warehouse: {
    enabled: true,
    documents: { enabled: true, create: true, view: true, edit: true, unpost: true, delete: true },
    products: { enabled: true, selectWarehouse: true },
    warehouses: { enabled: true, add: true, edit: true, disable: true, delete: true },
    suppliers: { enabled: true, add: true, edit: true, delete: true },
    archive: { enabled: true },
  },
  reports: { enabled: true, full: true, self: true },
  integration: { enabled: true, settings: true },
  settings: { enabled: true, edit: true },
});

const managerPermissions = (): Permissions => ({
  dashboard: { enabled: true, mode: 'self' },
  tasks: {
    enabled: true, create: true, statuses: true, allEmployees: false,
    archiveAccess: false, changeStatus: true, delete: false, toArchive: true,
  },
  clients: {
    enabled: true, add: true, edit: true, delete: false, importExport: true,
    documents: {
      enabled: true, create: true, view: true, edit: true, delete: false,
      cancel: true, archive: true, archiveAccess: false, restore: false,
    },
  },
  staff: {
    enabled: true, add: false, delete: false, edit: false, roles: false,
    archiveAccess: false, restore: false,
  },
  products: {
    enabled: true, add: false, edit: false, delete: false,
    archive: false, importExport: false,
  },
  warehouse: {
    enabled: true,
    documents: { enabled: true, create: false, view: true, edit: false, unpost: false, delete: false },
    products: { enabled: true, selectWarehouse: true },
    warehouses: { enabled: true, add: false, edit: false, disable: false, delete: false },
    suppliers: { enabled: true, add: false, edit: false, delete: false },
    archive: { enabled: false },
  },
  reports: { enabled: true, full: false, self: true },
  integration: { enabled: true, settings: false },
  settings: { enabled: true, edit: false },
});

const masterPermissions = (): Permissions => ({
  dashboard: { enabled: true, mode: 'self' },
  tasks: {
    enabled: true, create: false, statuses: true, allEmployees: false,
    archiveAccess: false, changeStatus: true, delete: false, toArchive: false,
  },
  clients: {
    enabled: false, add: false, edit: false, delete: false, importExport: false,
    documents: {
      enabled: false, create: false, view: false, edit: false, delete: false,
      cancel: false, archive: false, archiveAccess: false, restore: false,
    },
  },
  staff: {
    enabled: false, add: false, delete: false, edit: false, roles: false,
    archiveAccess: false, restore: false,
  },
  products: {
    enabled: false, add: false, edit: false, delete: false,
    archive: false, importExport: false,
  },
  warehouse: {
    enabled: true,
    documents: { enabled: true, create: false, view: true, edit: false, unpost: false, delete: false },
    products: { enabled: true, selectWarehouse: true },
    warehouses: { enabled: false, add: false, edit: false, disable: false, delete: false },
    suppliers: { enabled: false, add: false, edit: false, delete: false },
    archive: { enabled: false },
  },
  reports: { enabled: false, full: false, self: false },
  integration: { enabled: false, settings: false },
  settings: { enabled: false, edit: false },
});

const ROLES_KEY = 'upcrm-roles';

const DEFAULT_ROLES: Role[] = [
  { id: 1, name: 'Сис. Админ', isSystem: true, permissions: allTrue() },
  { id: 2, name: 'Менеджер', isSystem: true, permissions: managerPermissions() },
  { id: 3, name: 'Мастер', isSystem: true, permissions: masterPermissions() },
];

export function loadRoles(): Role[] {
  try {
    const s = localStorage.getItem(ROLES_KEY);
    if (s) {
      const parsed = JSON.parse(s) as Role[];
      const merged = DEFAULT_ROLES.map(d => {
        const found = parsed.find(r => r.id === d.id);
        return found ? { ...d, ...found, isSystem: true } : d;
      });
      const custom = parsed.filter(r => !DEFAULT_ROLES.some(d => d.id === r.id));
      return [...merged, ...custom];
    }
  } catch {}
  return DEFAULT_ROLES;
}

export function saveRoles(roles: Role[]): void {
  localStorage.setItem(ROLES_KEY, JSON.stringify(roles));
}

export function getRoleById(id: number | undefined | null): Role | null {
  if (!id) return null;
  return loadRoles().find(r => r.id === id) || null;
}

export function getRoleNameById(id: number | undefined | null): string {
  const role = getRoleById(id);
  return role?.name || '—';
}

export function createRole(name: string, basePermissions?: Permissions): Role {
  const roles = loadRoles();
  const maxId = roles.reduce((m, r) => Math.max(m, r.id), 0);
  const newRole: Role = {
    id: maxId + 1,
    name: name.trim() || `Роль ${maxId + 1}`,
    isSystem: false,
    permissions: basePermissions || allTrue(),
  };
  saveRoles([...roles, newRole]);
  return newRole;
}

export function deleteRole(id: number): Role[] {
  const roles = loadRoles().filter(r => r.id !== id || r.isSystem);
  saveRoles(roles);
  return roles;
}

export function duplicateRole(id: number, newName?: string): Role | null {
  const roles = loadRoles();
  const src = roles.find(r => r.id === id);
  if (!src) return null;
  const maxId = roles.reduce((m, r) => Math.max(m, r.id), 0);
  const copy: Role = {
    id: maxId + 1,
    name: newName?.trim() || `${src.name} (копия)`,
    isSystem: false,
    permissions: JSON.parse(JSON.stringify(src.permissions)),
  };
  saveRoles([...roles, copy]);
  return copy;
}

export function getDefaultPermissions(): Permissions {
  return allTrue();
}

export const ROLE_ICONS: Record<string, string> = {
  'Сис. Админ': 'fa-crown',
  'Менеджер': 'fa-user-tie',
  'Мастер': 'fa-hard-hat',
};
