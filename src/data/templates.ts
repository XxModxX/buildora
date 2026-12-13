import type { ProjectType, TemplateId } from '../types/blueprint';

export interface ProjectTemplate {
  id: TemplateId;
  label: string;
  defaultProjectType: ProjectType;
  defaultPlot: { widthM: number; lengthM: number; floors: number; parkingSlots: number };
  defaultCounts: {
    bedrooms: number;
    bathrooms: number;
    includeMajlis: boolean;
    includeKitchen: boolean;
    retailUnits: number;
  };
  description: string;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'house',
    label: 'House',
    defaultProjectType: 'Residential Villa',
    defaultPlot: { widthM: 20, lengthM: 24, floors: 2, parkingSlots: 2 },
    defaultCounts: {
      bedrooms: 3,
      bathrooms: 3,
      includeMajlis: true,
      includeKitchen: true,
      retailUnits: 0,
    },
    description: 'Family house with Majlis, living hall, kitchen & bedrooms',
  },
  {
    id: 'villa',
    label: 'Villa',
    defaultProjectType: 'Residential Villa',
    defaultPlot: { widthM: 22, lengthM: 26, floors: 2, parkingSlots: 3 },
    defaultCounts: {
      bedrooms: 4,
      bathrooms: 4,
      includeMajlis: true,
      includeKitchen: true,
      retailUnits: 0,
    },
    description: 'Spacious Omani-style villa with guest Majlis & suites',
  },
  {
    id: 'retail-shop',
    label: 'Retail Shop',
    defaultProjectType: 'Commercial Retail',
    defaultPlot: { widthM: 20, lengthM: 18, floors: 1, parkingSlots: 4 },
    defaultCounts: {
      bedrooms: 0,
      bathrooms: 2,
      includeMajlis: false,
      includeKitchen: false,
      retailUnits: 3,
    },
    description: 'Commercial street-front shops with storage & parking',
  },
  {
    id: 'office',
    label: 'Office',
    defaultProjectType: 'Office Space',
    defaultPlot: { widthM: 18, lengthM: 18, floors: 1, parkingSlots: 3 },
    defaultCounts: {
      bedrooms: 0,
      bathrooms: 2,
      includeMajlis: false,
      includeKitchen: true,
      retailUnits: 0,
    },
    description: 'Executive office suite with meeting room & workstations',
  },
  {
    id: 'living-room',
    label: 'Living Room',
    defaultProjectType: 'Apartment Unit',
    defaultPlot: { widthM: 14, lengthM: 14, floors: 1, parkingSlots: 1 },
    defaultCounts: {
      bedrooms: 1,
      bathrooms: 1,
      includeMajlis: false,
      includeKitchen: true,
      retailUnits: 0,
    },
    description: 'Open living room & lounge suite layout',
  },
  {
    id: 'room',
    label: 'Room',
    defaultProjectType: 'Apartment Unit',
    defaultPlot: { widthM: 12, lengthM: 12, floors: 1, parkingSlots: 1 },
    defaultCounts: {
      bedrooms: 1,
      bathrooms: 1,
      includeMajlis: false,
      includeKitchen: false,
      retailUnits: 0,
    },
    description: 'Single studio or master bedroom suite plan',
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    defaultProjectType: 'Apartment Unit',
    defaultPlot: { widthM: 12, lengthM: 12, floors: 1, parkingSlots: 1 },
    defaultCounts: {
      bedrooms: 0,
      bathrooms: 1,
      includeMajlis: false,
      includeKitchen: true,
      retailUnits: 0,
    },
    description: 'Modern kitchen, dining & service zone blueprint',
  },
  {
    id: 'bathroom',
    label: 'Bathroom',
    defaultProjectType: 'Apartment Unit',
    defaultPlot: { widthM: 10, lengthM: 10, floors: 1, parkingSlots: 1 },
    defaultCounts: {
      bedrooms: 0,
      bathrooms: 2,
      includeMajlis: false,
      includeKitchen: false,
      retailUnits: 0,
    },
    description: 'Wet-area plumbing & accessible bathroom layout',
  },
];

export const PROJECT_TYPES: ProjectType[] = [
  'Residential Villa',
  'Commercial Retail',
  'Apartment Unit',
  'Office Space',
  'Mixed-Use Building',
];
