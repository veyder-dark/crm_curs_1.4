export type DocType = 'invoice' | 'upd' | 'act';

export interface StampPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CompanyInfoLite {
  signatureImage?: string;
  stampImage?: string;
  signaturePositions?: Record<DocType, StampPosition>;
  stampPositions?: Record<DocType, StampPosition>;
}

export const DEFAULT_SIGNATURE_POS: Record<DocType, StampPosition> = {
  invoice: { x: 60, y: 240, width: 60, height: 22 },
  upd: { x: 60, y: 250, width: 60, height: 22 },
  act: { x: 60, y: 240, width: 60, height: 22 },
};
export const DEFAULT_STAMP_POS: Record<DocType, StampPosition> = {
  invoice: { x: 140, y: 240, width: 35, height: 35 },
  upd: { x: 140, y: 250, width: 35, height: 35 },
  act: { x: 140, y: 240, width: 35, height: 35 },
};

export function loadCompanyInfo(): CompanyInfoLite | null {
  try {
    const s = localStorage.getItem('upcrm-company-info');
    if (!s) return null;
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export function saveCompanyInfoField<K extends keyof CompanyInfoLite>(key: K, value: CompanyInfoLite[K]) {
  const current = loadCompanyInfo() || ({} as CompanyInfoLite);
  const updated = { ...current, [key]: value };
  localStorage.setItem('upcrm-company-info', JSON.stringify(updated));
}

export function getSignaturePosition(docType: DocType): StampPosition {
  const info = loadCompanyInfo();
  return info?.signaturePositions?.[docType] || DEFAULT_SIGNATURE_POS[docType];
}

export function getStampPosition(docType: DocType): StampPosition {
  const info = loadCompanyInfo();
  return info?.stampPositions?.[docType] || DEFAULT_STAMP_POS[docType];
}

export function setSignaturePosition(docType: DocType, pos: StampPosition) {
  const info = loadCompanyInfo() || ({} as CompanyInfoLite);
  const positions = { ...DEFAULT_SIGNATURE_POS, ...(info.signaturePositions || {}), [docType]: pos };
  saveCompanyInfoField('signaturePositions', positions);
}

export function setStampPosition(docType: DocType, pos: StampPosition) {
  const info = loadCompanyInfo() || ({} as CompanyInfoLite);
  const positions = { ...DEFAULT_STAMP_POS, ...(info.stampPositions || {}), [docType]: pos };
  saveCompanyInfoField('stampPositions', positions);
}
