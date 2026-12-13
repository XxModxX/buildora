export type AppScreen =
  | 'signin'
  | 'home'
  | 'add-project'
  | 'studio'
  | 'checkup'
  | 'profile';

export type UserRole =
  | 'Homeowner'
  | 'Architect / Consultant'
  | 'Contractor'
  | 'Real Estate Developer';

export type MeasurementUnit = 'metric' | 'imperial';

export type RegionCodeId =
  | 'oman-muscat'
  | 'oman-dhofar'
  | 'ksa-sbc'
  | 'uae-dubai'
  | 'uk-regs'
  | 'usa-irc';

export type ProjectType =
  | 'Residential Villa'
  | 'Commercial Retail'
  | 'Apartment Unit'
  | 'Office Space'
  | 'Mixed-Use Building';

export type TemplateId =
  | 'room'
  | 'living-room'
  | 'bathroom'
  | 'house'
  | 'kitchen'
  | 'office'
  | 'villa'
  | 'retail-shop';

export type RoomType =
  | 'living'
  | 'majlis'
  | 'bedroom'
  | 'master-bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'office'
  | 'retail'
  | 'corridor'
  | 'storage'
  | 'parking';

export interface RegionRuleSet {
  id: RegionCodeId;
  country: string;
  municipality: string;
  codeName: string;
  codePrefix: string;
  currency: string;
  currencySymbol: string;
  defaultUnit: MeasurementUnit;
  costPerSqmResidential: number;
  costPerSqmCommercial: number;
  maxBuiltUpRatioResidential: number; // e.g., 0.60
  maxBuiltUpRatioCommercial: number; // e.g., 0.75
  setbacks: {
    frontM: number;
    sideM: number;
    rearM: number;
  };
  minRoomAreaSqm: Record<RoomType, number>;
  minRoomWidthM: Partial<Record<RoomType, number>>;
  maxFloorsResidential: number;
  maxFloorsCommercial: number;
  parkingPerUnit: number;
  parkingPerCommercialSqm: number;
  requiresExteriorVentilation: RoomType[];
  approvalAuthority: string;
}

export interface Room {
  id: string;
  label: string;
  type: RoomType;
  floor: number; // 0 = Ground, 1 = First, 2 = Second
  x: number; // meters from plot left edge
  y: number; // meters from plot top (rear) edge
  width: number; // meters
  height: number; // meters
  doorWall: 'top' | 'bottom' | 'left' | 'right';
}

export interface PlotSpec {
  widthM: number;
  lengthM: number;
  isCornerPlot: boolean;
  floors: number;
  parkingSlots: number;
}

export interface ComplianceViolation {
  id: string;
  ruleCode: string;
  title: string;
  severity: 'error' | 'warning';
  message: string;
  clauseRef: string;
  targetRoomId?: string;
  floor?: number;
  autoFixable: boolean;
  fixType:
    | 'setback'
    | 'room-size'
    | 'overlap'
    | 'ventilation'
    | 'built-up-ratio'
    | 'floors'
    | 'parking';
}

export interface ComplianceReport {
  score: number; // 0 - 100
  passed: boolean;
  builtUpAreaSqm: number;
  groundFootprintSqm: number;
  plotAreaSqm: number;
  builtUpRatio: number;
  violations: ComplianceViolation[];
  checkedRulesCount: number;
}

export interface BOQItem {
  category: string;
  item: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
}

export interface CostEstimate {
  currency: string;
  currencySymbol: string;
  totalBuiltUpSqm: number;
  structuralCost: number;
  finishingCost: number;
  mepCost: number;
  permitAndConsultancyEstimate: number;
  totalEstimatedCost: number;
  estimatedDurationMonths: number;
  materials: BOQItem[];
}

export interface CommentItem {
  id: string;
  author: string;
  role: string;
  text: string;
  timestamp: string;
}

export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'under-review'
  | 'approved';

export interface SubmissionRecord {
  status: SubmissionStatus;
  authorityName: string;
  referenceNumber?: string;
  submittedAt?: string;
  approvedAt?: string;
  approvalMessage?: string;
  contractorQuoteSent?: boolean;
  contractorQuoteAt?: string;
}

export interface BlueprintProject {
  id: string;
  name: string;
  regionId: RegionCodeId;
  projectType: ProjectType;
  templateId: TemplateId;
  customSpecs: string;
  plot: PlotSpec;
  rooms: Room[];
  saved: boolean;
  collection: string;
  updatedAt: string;
  comments: CommentItem[];
  submission: SubmissionRecord;
}

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  defaultRegionId: RegionCodeId;
  unit: MeasurementUnit;
  planTier: 'Free Starter' | 'Pro Architect' | 'Enterprise Office';
  aiCreditsRemaining: number;
}
