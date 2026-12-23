export interface GymHoliday {
  id: string;
  name: string;
  holidayOn: string;
  note: string | null;
}

export interface GymBranch {
  id: string;
  name: string;
  address: string;
  phone: string | null;
  isPrimary: boolean;
}

export interface GymConfiguration {
  gymId: string;
  gymName: string | null;
  description: string | null;
  contact: string | null;
  contactEmail: string | null;
  address: string | null;
  mapsUrl: string | null;
  timing: string | null;
  logoValue: string | null;
  phone: string | null;
  publicEmail: string | null;
  openingTime: string | null;
  closingTime: string | null;
  primaryColor: string;
  accentColor: string;
  policies: string | null;
  facilities: string[];
  settings: Record<string, string>;
  holidays: GymHoliday[];
  branches: GymBranch[];
  maxBranches: number | null;
}

export interface GymConfigurationUpdate {
  phone?: string | null;
  publicEmail?: string | null;
  openingTime?: string | null;
  closingTime?: string | null;
  primaryColor?: string;
  accentColor?: string;
  policies?: string | null;
  facilities?: string[];
  settings?: Record<string, string>;
}

export interface GymHolidayRequest {
  name: string;
  holidayOn: string;
  note?: string;
}

export interface GymBranchRequest {
  name: string;
  address: string;
  phone?: string;
  isPrimary?: boolean;
}
