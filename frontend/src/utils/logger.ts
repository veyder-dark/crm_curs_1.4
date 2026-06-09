const API_BASE = 'http://localhost:3001';

function getCurrentUser(): string {
  try {
    const profile = localStorage.getItem('upcrm-user-profile');
    if (profile) {
      const p = JSON.parse(profile);
      return p.fullName || p.name || 'anonymous';
    }
  } catch {}
  return 'anonymous';
}

export async function logAction(action: string, details: Record<string, any> = {}): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/log/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ action, details, user: getCurrentUser() })
    });
  } catch (e) {
    console.warn('Failed to log action:', action, e);
  }
}

export interface LogFileInfo {
  name: string;
  date: string;
  size: number;
  modified: string;
}

export type LogType = 'action' | 'system' | 'error';

export async function listLogs(type: LogType): Promise<LogFileInfo[]> {
  try {
    const res = await fetch(`${API_BASE}/api/logs/${type}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.files || [];
  } catch {
    return [];
  }
}

export function downloadLogUrl(type: LogType, date: string): string {
  return `${API_BASE}/api/logs/${type}/${date}`;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(2)} МБ`;
}
