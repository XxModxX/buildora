import type { BlueprintProject, UserProfile } from '../types/blueprint';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Wahhaj Al-Harthi',
  email: 'wahhaj@blueprint.om',
  role: 'Homeowner',
  defaultRegionId: 'oman-muscat',
  unit: 'metric',
  planTier: 'Pro Architect',
  aiCreditsRemaining: 42,
};

export const SEED_PROJECTS: BlueprintProject[] = [
  {
    id: 'proj-oman-home',
    name: 'Home — Al Mouj Villa',
    regionId: 'oman-muscat',
    projectType: 'Residential Villa',
    templateId: 'villa',
    customSpecs: '2-story Omani family home with Guest Majlis, 4 bedrooms, and modern kitchen',
    plot: {
      widthM: 20,
      lengthM: 24,
      isCornerPlot: false,
      floors: 2,
      parkingSlots: 2,
    },
    rooms: [
      // Ground Floor (Plot 20x24 -> Legal envelope X:[2..18], Y:[2..21])
      { id: 'r-g1', label: 'Guest Majlis', type: 'majlis', floor: 0, x: 2.5, y: 12, width: 6, height: 5, doorWall: 'bottom' },
      { id: 'r-g2', label: 'Family Living', type: 'living', floor: 0, x: 8.5, y: 12, width: 6.5, height: 5, doorWall: 'bottom' },
      { id: 'r-g3', label: 'Kitchen', type: 'kitchen', floor: 0, x: 15, y: 12, width: 3, height: 5, doorWall: 'top' },
      { id: 'r-g4', label: 'Guest Bedroom', type: 'bedroom', floor: 0, x: 2.5, y: 7, width: 5, height: 5, doorWall: 'bottom' },
      { id: 'r-g5', label: 'Dining Hall', type: 'living', floor: 0, x: 7.5, y: 7, width: 6, height: 5, doorWall: 'bottom' },
      { id: 'r-g6', label: 'Guest Bath', type: 'bathroom', floor: 0, x: 13.5, y: 7, width: 2.5, height: 5, doorWall: 'left' },
      { id: 'r-g7', label: 'Utility Store', type: 'storage', floor: 0, x: 16, y: 7, width: 2, height: 5, doorWall: 'bottom' },
      // First Floor
      { id: 'r-f1', label: 'Master Suite', type: 'master-bedroom', floor: 1, x: 2.5, y: 11.5, width: 6.5, height: 5, doorWall: 'top' },
      { id: 'r-f2', label: 'Family Lounge', type: 'living', floor: 1, x: 9, y: 11.5, width: 5.5, height: 5, doorWall: 'top' },
      { id: 'r-f3', label: 'Master Bath', type: 'bathroom', floor: 1, x: 14.5, y: 11.5, width: 3.5, height: 5, doorWall: 'left' },
      { id: 'r-f4', label: 'Bedroom 2', type: 'bedroom', floor: 1, x: 2.5, y: 7, width: 5.5, height: 4.5, doorWall: 'bottom' },
      { id: 'r-f5', label: 'Bedroom 3', type: 'bedroom', floor: 1, x: 8, y: 7, width: 5.5, height: 4.5, doorWall: 'bottom' },
      { id: 'r-f6', label: 'Bath 2', type: 'bathroom', floor: 1, x: 13.5, y: 7, width: 4.5, height: 4.5, doorWall: 'bottom' },
    ],
    saved: true,
    collection: 'Residential',
    updatedAt: '2026-12-10',
    comments: [
      {
        id: 'c-1',
        author: 'BLUEPRINT AI Architect',
        role: 'Automated Pre-Compliance',
        text: 'All setbacks (3.0m front, 2.0m side/rear), room minimums, and 60% ground coverage pass Oman Building Code (Muscat).',
        timestamp: '2 days ago',
      },
      {
        id: 'c-2',
        author: 'Eng. Salim Al-Busaidi',
        role: 'Muscat Municipality Reviewer',
        text: 'Drawing verified via Baladiyeti Pre-Check. Ready for building permit issuance.',
        timestamp: 'Yesterday',
      },
    ],
    submission: {
      status: 'approved',
      authorityName: 'Muscat Municipality — Building Permits Portal (Baladiyeti)',
      referenceNumber: 'MCT-BP-2026-88412',
      submittedAt: '2026-12-09',
      approvedAt: '2026-12-10',
      approvalMessage:
        'Approved! Your architectural blueprint meets all Muscat Municipality building code regulations. Permit certificate MCT-BP-2026-88412 is ready.',
    },
  },
  {
    id: 'proj-oman-shops',
    name: 'Muttrah Retail Shops',
    regionId: 'oman-muscat',
    projectType: 'Commercial Retail',
    templateId: 'retail-shop',
    customSpecs: '3 commercial shops facing main road with rear storage and washrooms',
    plot: {
      widthM: 20,
      lengthM: 18,
      isCornerPlot: false,
      floors: 1,
      parkingSlots: 2, // Deliberately 1 short of required commercial parking -> demonstrates live compliance alert!
    },
    rooms: [
      // Shop 1 intentionally nudges slightly into the 3m front setback (y+h = 16 > 15) so user sees live Violation Alerts + Auto-Fix!
      { id: 's-1', label: 'Retail Shop 1', type: 'retail', floor: 0, x: 2, y: 9.5, width: 5.5, height: 6.5, doorWall: 'bottom' },
      { id: 's-2', label: 'Retail Shop 2', type: 'retail', floor: 0, x: 7.5, y: 9.5, width: 5.5, height: 5.5, doorWall: 'bottom' },
      { id: 's-3', label: 'Retail Shop 3', type: 'retail', floor: 0, x: 13, y: 9.5, width: 5, height: 5.5, doorWall: 'bottom' },
      { id: 's-4', label: 'Back Storage', type: 'storage', floor: 0, x: 2, y: 5, width: 10, height: 4.5, doorWall: 'bottom' },
      { id: 's-5', label: 'Staff Restroom', type: 'bathroom', floor: 0, x: 12, y: 5, width: 3, height: 4.5, doorWall: 'bottom' },
      { id: 's-6', label: 'Electrical Room', type: 'storage', floor: 0, x: 15, y: 5, width: 3, height: 4.5, doorWall: 'bottom' },
    ],
    saved: true,
    collection: 'Commercial',
    updatedAt: '2026-12-11',
    comments: [
      {
        id: 'c-s1',
        author: 'BLUEPRINT AI Architect',
        role: 'Compliance Alert',
        text: 'Detected front setback encroachment on Retail Shop 1 and insufficient commercial parking bays. Tap Auto-Fix in Checkup Screen to resolve.',
        timestamp: '1 hour ago',
      },
    ],
    submission: {
      status: 'draft',
      authorityName: 'Muscat Municipality — Building Permits Portal (Baladiyeti)',
    },
  },
  {
    id: 'proj-seeb-apt',
    name: 'Apartment — Seeb Suite',
    regionId: 'oman-muscat',
    projectType: 'Apartment Unit',
    templateId: 'house',
    customSpecs: 'Modern 2-bedroom apartment unit with open kitchen and balcony frontage',
    plot: {
      widthM: 16,
      lengthM: 18,
      isCornerPlot: false,
      floors: 1,
      parkingSlots: 2,
    },
    rooms: [
      { id: 'a-1', label: 'Living Room', type: 'living', floor: 0, x: 2.5, y: 9.5, width: 6, height: 5, doorWall: 'bottom' },
      { id: 'a-2', label: 'Open Kitchen', type: 'kitchen', floor: 0, x: 8.5, y: 9.5, width: 5, height: 5, doorWall: 'left' },
      { id: 'a-3', label: 'Master Bedroom', type: 'master-bedroom', floor: 0, x: 2.5, y: 4.5, width: 5, height: 5, doorWall: 'bottom' },
      { id: 'a-4', label: 'Bedroom 2', type: 'bedroom', floor: 0, x: 7.5, y: 4.5, width: 4, height: 5, doorWall: 'bottom' },
      { id: 'a-5', label: 'Bathroom', type: 'bathroom', floor: 0, x: 11.5, y: 4.5, width: 2, height: 5, doorWall: 'bottom' },
    ],
    saved: false,
    collection: 'Residential',
    updatedAt: '2026-12-08',
    comments: [],
    submission: {
      status: 'draft',
      authorityName: 'Muscat Municipality — Building Permits Portal (Baladiyeti)',
    },
  },
];
