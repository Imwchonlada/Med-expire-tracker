
export interface Medicine {
  id: string;
  issueDate: string; // Thai format or ISO
  productCode: string;
  name: string;
  quantity: number;
  unit: string;
  lotNumber: string;
  expiryDate: string; // DD/MM/YYYY (BE)
}

export enum ExpiryStatus {
  EXPIRED = 'BLACK',   // <= 0 days
  CRITICAL = 'RED',    // 1 - 7 days
  WARNING = 'ORANGE',  // 8 - 30 days
  CAUTION = 'YELLOW',  // 31 - 60 days
  STABLE = 'GREEN',    // 61 - 90 days
  GOOD = 'BLUE',       // 91 - 180 days
  SAFE = 'NEUTRAL'     // > 180 days (No color)
}

export interface ExpiryAnalysis {
  daysLeft: number;
  status: ExpiryStatus;
}
