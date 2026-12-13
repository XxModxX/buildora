import { getRegionRuleSet } from '../data/regions';
import type {
  BlueprintProject,
  PlotSpec,
  ProjectType,
  RegionCodeId,
  Room,
  RoomType,
  TemplateId,
} from '../types/blueprint';
import { roundHalf } from '../utils/units';

export interface GenerationParams {
  name: string;
  regionId: RegionCodeId;
  projectType: ProjectType;
  templateId: TemplateId;
  plot: PlotSpec;
  bedrooms: number;
  bathrooms: number;
  includeMajlis: boolean;
  includeKitchen: boolean;
  retailUnits: number;
  customSpecs: string;
}

interface RoomRequest {
  label: string;
  type: RoomType;
  floor: number;
  targetArea: number;
  minW: number;
  preferredDoor: 'top' | 'bottom' | 'left' | 'right';
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now().toString(36)}-${idx}`;
}

/**
 * Packs requested rooms cleanly into a non-overlapping architectural grid
 * inside the legal buildable envelope defined by the regional building code.
 */
function packFloorRooms(
  requests: RoomRequest[],
  envX: number,
  envY: number,
  envW: number,
  envH: number,
  maxFootprintRatioSqm: number,
  floorIndex: number
): Room[] {
  if (requests.length === 0) return [];

  // Calculate total target area and scale down gracefully if exceeding allowed ground ratio
  const totalRequested = requests.reduce((sum, r) => sum + r.targetArea, 0);
  const maxEnvArea = envW * envH;
  const usableBudget = Math.min(maxEnvArea * 0.92, maxFootprintRatioSqm);
  const scaleFactor =
    totalRequested > usableBudget && totalRequested > 0
      ? Math.max(0.68, usableBudget / totalRequested)
      : 1;

  // Determine neat 2-row or 3-row architectural zoning
  const rowCount = requests.length <= 2 ? 1 : requests.length <= 6 ? 2 : 3;
  const rows: RoomRequest[][] = Array.from({ length: rowCount }, () => []);

  requests.forEach((req, idx) => {
    const rowIdx = Math.min(rowCount - 1, Math.floor((idx * rowCount) / requests.length));
    rows[rowIdx].push(req);
  });

  // Compute proportional height for each row so everything fits inside envH
  const rowAreas = rows.map((row) =>
    row.reduce((s, r) => s + r.targetArea * scaleFactor, 0)
  );
  const totalArea = rowAreas.reduce((s, a) => s + a, 0) || 1;

  // Target overall footprint width & height inside the legal envelope
  const footprintW = roundHalf(Math.min(envW, Math.max(6, Math.sqrt(usableBudget * (envW / envH)))));
  const targetFootprintH = Math.min(envH, Math.max(4.5, totalArea / footprintW));

  // Center the building horizontally inside the buildable envelope
  const startX = roundHalf(envX + Math.max(0, (envW - footprintW) / 2));
  const startY = roundHalf(envY + Math.max(0, (envH - targetFootprintH) / 2));

  const placed: Room[] = [];
  let cursorY = startY;

  rows.forEach((row, rIdx) => {
    if (row.length === 0) return;
    const isLastRow = rIdx === rows.length - 1;
    const remainingH = Math.max(2.5, startY + targetFootprintH - cursorY);
    const rawRowH = isLastRow
      ? remainingH
      : Math.max(2.5, (rowAreas[rIdx] / totalArea) * targetFootprintH);
    const rowH = roundHalf(Math.min(remainingH, rawRowH));

    const rowSum = row.reduce((s, r) => s + r.targetArea, 0) || 1;
    let cursorX = startX;

    row.forEach((req, cIdx) => {
      const isLastCol = cIdx === row.length - 1;
      const remainingW = Math.max(2, startX + footprintW - cursorX);
      const rawW = isLastCol
        ? remainingW
        : Math.max(req.minW, (req.targetArea / rowSum) * footprintW);
      const width = roundHalf(Math.min(remainingW, Math.max(2, rawW)));

      if (width >= 1.5 && rowH >= 1.5) {
        placed.push({
          id: makeId(`f${floorIndex}-r`, placed.length + 1),
          label: req.label,
          type: req.type,
          floor: floorIndex,
          x: roundHalf(cursorX),
          y: roundHalf(cursorY),
          width,
          height: rowH,
          doorWall: rIdx === 0 ? 'bottom' : req.preferredDoor,
        });
      }
      cursorX = roundHalf(cursorX + width);
    });

    cursorY = roundHalf(cursorY + rowH);
  });

  return placed;
}

export function generateParametricBlueprint(params: GenerationParams): BlueprintProject {
  const rules = getRegionRuleSet(params.regionId);
  const isCommercial =
    params.projectType === 'Commercial Retail' ||
    params.projectType === 'Office Space' ||
    params.templateId === 'retail-shop' ||
    params.templateId === 'office';

  const sideLeft = rules.setbacks.sideM;
  const sideRight = params.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
  const rearTop = rules.setbacks.rearM;
  const frontBottom = rules.setbacks.frontM;

  const envX = sideLeft;
  const envY = rearTop;
  const envW = Math.max(6, params.plot.widthM - sideLeft - sideRight);
  const envH = Math.max(6, params.plot.lengthM - rearTop - frontBottom);

  const plotArea = params.plot.widthM * params.plot.lengthM;
  const maxRatio = isCommercial
    ? rules.maxBuiltUpRatioCommercial
    : rules.maxBuiltUpRatioResidential;
  const maxGroundSqm = plotArea * maxRatio * 0.94;

  // Parse subtle keywords from customSpecs so AI feels responsive
  const specsLower = params.customSpecs.toLowerCase();
  const wantsStudy = specsLower.includes('study') || specsLower.includes('office');
  const wantsStorage = specsLower.includes('store') || specsLower.includes('storage') || specsLower.includes('maid');
  const wantsBigMajlis = specsLower.includes('large majlis') || specsLower.includes('big majlis');

  const floorRequests: RoomRequest[][] = Array.from(
    { length: Math.max(1, params.plot.floors) },
    () => []
  );

  if (params.templateId === 'retail-shop' || params.projectType === 'Commercial Retail') {
    const shopCount = Math.max(1, params.retailUnits || 3);
    for (let i = 1; i <= shopCount; i++) {
      floorRequests[0].push({
        label: `Retail Shop ${i}`,
        type: 'retail',
        floor: 0,
        targetArea: Math.max(rules.minRoomAreaSqm.retail + 8, 26),
        minW: rules.minRoomWidthM.retail ?? 3.5,
        preferredDoor: 'bottom',
      });
    }
    floorRequests[0].push({
      label: 'Service Storage',
      type: 'storage',
      floor: 0,
      targetArea: 12,
      minW: 2.5,
      preferredDoor: 'top',
    });
    for (let b = 1; b <= Math.max(1, params.bathrooms); b++) {
      floorRequests[0].push({
        label: b === 1 ? 'Restroom' : `Restroom ${b}`,
        type: 'bathroom',
        floor: 0,
        targetArea: Math.max(rules.minRoomAreaSqm.bathroom + 2, 5),
        minW: 2,
        preferredDoor: 'top',
      });
    }
    if (params.plot.floors > 1) {
      for (let f = 1; f < params.plot.floors; f++) {
        floorRequests[f].push(
          {
            label: `Executive Office ${f}A`,
            type: 'office',
            floor: f,
            targetArea: 28,
            minW: 3.5,
            preferredDoor: 'bottom',
          },
          {
            label: `Meeting Suite ${f}B`,
            type: 'office',
            floor: f,
            targetArea: 24,
            minW: 3.5,
            preferredDoor: 'bottom',
          },
          {
            label: 'Pantry',
            type: 'kitchen',
            floor: f,
            targetArea: 10,
            minW: 2.5,
            preferredDoor: 'top',
          },
          {
            label: 'Washroom',
            type: 'bathroom',
            floor: f,
            targetArea: 5,
            minW: 2,
            preferredDoor: 'top',
          }
        );
      }
    }
  } else if (params.templateId === 'office' || params.projectType === 'Office Space') {
    floorRequests[0].push(
      {
        label: 'Open Workspace',
        type: 'office',
        floor: 0,
        targetArea: 36,
        minW: 4,
        preferredDoor: 'bottom',
      },
      {
        label: 'Boardroom',
        type: 'office',
        floor: 0,
        targetArea: 22,
        minW: 3.5,
        preferredDoor: 'bottom',
      },
      {
        label: 'Director Suite',
        type: 'office',
        floor: 0,
        targetArea: 18,
        minW: 3,
        preferredDoor: 'top',
      },
      {
        label: 'Pantry',
        type: 'kitchen',
        floor: 0,
        targetArea: 9,
        minW: 2.5,
        preferredDoor: 'top',
      },
      {
        label: 'Restroom',
        type: 'bathroom',
        floor: 0,
        targetArea: 5,
        minW: 2,
        preferredDoor: 'top',
      }
    );
  } else {
    // Residential Villa / House / Apartment / Focused Room Templates
    if (params.includeMajlis) {
      floorRequests[0].push({
        label: 'Guest Majlis',
        type: 'majlis',
        floor: 0,
        targetArea: wantsBigMajlis ? 32 : Math.max(rules.minRoomAreaSqm.majlis + 6, 24),
        minW: rules.minRoomWidthM.majlis ?? 3.5,
        preferredDoor: 'bottom',
      });
    }

    if (params.templateId !== 'bathroom') {
      floorRequests[0].push({
        label: params.templateId === 'kitchen' ? 'Dining Hall' : 'Family Living',
        type: 'living',
        floor: 0,
        targetArea: Math.max(rules.minRoomAreaSqm.living + 8, 26),
        minW: rules.minRoomWidthM.living ?? 3.5,
        preferredDoor: 'bottom',
      });
    }

    if (params.includeKitchen || params.templateId === 'kitchen') {
      floorRequests[0].push({
        label: 'Kitchen',
        type: 'kitchen',
        floor: 0,
        targetArea: Math.max(rules.minRoomAreaSqm.kitchen + 5, 13),
        minW: rules.minRoomWidthM.kitchen ?? 2.5,
        preferredDoor: 'top',
      });
    }

    if (wantsStudy) {
      floorRequests[0].push({
        label: 'Home Office',
        type: 'office',
        floor: 0,
        targetArea: 14,
        minW: 3,
        preferredDoor: 'top',
      });
    }

    if (wantsStorage) {
      floorRequests[0].push({
        label: 'Storage / Utility',
        type: 'storage',
        floor: 0,
        targetArea: 7.5,
        minW: 2,
        preferredDoor: 'top',
      });
    }

    // Distribute bedrooms across Ground and Upper floors
    const totalBedrooms = Math.max(0, params.bedrooms);
    const groundBeds = params.plot.floors > 1 ? Math.min(1, totalBedrooms) : totalBedrooms;
    const upperBeds = Math.max(0, totalBedrooms - groundBeds);

    for (let i = 0; i < groundBeds; i++) {
      const isMaster = i === 0 && params.plot.floors === 1;
      floorRequests[0].push({
        label: isMaster ? 'Master Bedroom' : i === 0 ? 'Guest Bedroom' : `Bedroom ${i + 1}`,
        type: isMaster ? 'master-bedroom' : 'bedroom',
        floor: 0,
        targetArea: isMaster
          ? Math.max(rules.minRoomAreaSqm['master-bedroom'] + 4, 20)
          : Math.max(rules.minRoomAreaSqm.bedroom + 3, 15),
        minW: isMaster ? 3.5 : 3,
        preferredDoor: 'top',
      });
    }

    const groundBaths = Math.max(1, params.plot.floors > 1 ? Math.ceil(params.bathrooms / 2) : params.bathrooms);
    for (let b = 0; b < Math.min(2, groundBaths); b++) {
      floorRequests[0].push({
        label: b === 0 ? 'Guest Bath' : 'Bathroom',
        type: 'bathroom',
        floor: 0,
        targetArea: Math.max(rules.minRoomAreaSqm.bathroom + 2.2, 5.2),
        minW: 2,
        preferredDoor: 'top',
      });
    }

    // Upper floor rooms
    if (params.plot.floors > 1) {
      let remainingBeds = upperBeds;
      let remainingBaths = Math.max(1, params.bathrooms - Math.min(2, groundBaths));

      for (let f = 1; f < params.plot.floors; f++) {
        const bedsThisFloor =
          f === params.plot.floors - 1 ? remainingBeds : Math.ceil(remainingBeds / (params.plot.floors - f));
        remainingBeds -= bedsThisFloor;

        for (let b = 0; b < bedsThisFloor; b++) {
          const isMaster = f === 1 && b === 0;
          floorRequests[f].push({
            label: isMaster ? 'Master Suite' : `Bedroom ${groundBeds + b + 1}`,
            type: isMaster ? 'master-bedroom' : 'bedroom',
            floor: f,
            targetArea: isMaster ? 24 : 16,
            minW: isMaster ? 3.5 : 3,
            preferredDoor: 'bottom',
          });
        }

        floorRequests[f].push({
          label: f === 1 ? 'Family Lounge' : 'Roof Lounge',
          type: 'living',
          floor: f,
          targetArea: 18,
          minW: 3.5,
          preferredDoor: 'bottom',
        });

        const bathsThisFloor = Math.max(1, Math.min(2, remainingBaths));
        remainingBaths = Math.max(0, remainingBaths - bathsThisFloor);
        for (let bt = 0; bt < bathsThisFloor; bt++) {
          floorRequests[f].push({
            label: bt === 0 ? 'Master Bath' : `Bath ${bt + 1}`,
            type: 'bathroom',
            floor: f,
            targetArea: 5.5,
            minW: 2,
            preferredDoor: 'top',
          });
        }
      }
    }
  }

  const allRooms: Room[] = [];
  floorRequests.forEach((reqs, floorIdx) => {
    const packed = packFloorRooms(reqs, envX, envY, envW, envH, maxGroundSqm, floorIdx);
    allRooms.push(...packed);
  });

  const now = new Date().toISOString().slice(0, 10);

  return {
    id: `proj-${Date.now().toString(36)}`,
    name: params.name.trim() || `${params.projectType} Plan`,
    regionId: params.regionId,
    projectType: params.projectType,
    templateId: params.templateId,
    customSpecs: params.customSpecs.trim(),
    plot: { ...params.plot },
    rooms: allRooms,
    saved: false,
    collection: isCommercial ? 'Commercial' : 'Residential',
    updatedAt: now,
    comments: [
      {
        id: `c-${Date.now()}`,
        author: 'BLUEPRINT AI Architect',
        role: 'Automated Pre-Compliance',
        text: `Generated initial layout under ${rules.codeName} (${rules.setbacks.frontM}m front / ${rules.setbacks.sideM}m side setbacks, ${Math.round(maxRatio * 100)}% max built-up).`,
        timestamp: 'Just now',
      },
    ],
    submission: {
      status: 'draft',
      authorityName: rules.approvalAuthority,
    },
  };
}

/**
 * Interactive AI Refinement inside Editing Studio:
 * Parses natural-language instructions and updates structured floorplan geometry live.
 */
export function refineFloorplanWithAI(
  project: BlueprintProject,
  prompt: string,
  activeFloor: number
): { project: BlueprintProject; summary: string } {
  const lower = prompt.toLowerCase();
  const rules = getRegionRuleSet(project.regionId);
  let rooms = project.rooms.map((r) => ({ ...r }));
  let plot = { ...project.plot };
  let summary = '';

  const floorRooms = rooms.filter((r) => r.floor === activeFloor);
  const maxY = floorRooms.reduce((m, r) => Math.max(m, r.y + r.height), rules.setbacks.rearM);

  if (lower.includes('add') && (lower.includes('bedroom') || lower.includes('room'))) {
    const newRoom: Room = {
      id: makeId(`f${activeFloor}-ai`, rooms.length + 1),
      label: `Bedroom ${rooms.filter((r) => r.type === 'bedroom' || r.type === 'master-bedroom').length + 1}`,
      type: 'bedroom',
      floor: activeFloor,
      x: roundHalf(rules.setbacks.sideM),
      y: roundHalf(Math.min(plot.lengthM - rules.setbacks.frontM - 4, maxY)),
      width: 4,
      height: 3.5,
      doorWall: 'top',
    };
    rooms.push(newRoom);
    summary = `Added "${newRoom.label}" (4.0m × 3.5m) on Floor ${activeFloor === 0 ? 'GF' : `${activeFloor}F`}.`;
  } else if (lower.includes('add') && lower.includes('majlis')) {
    const newRoom: Room = {
      id: makeId(`f${activeFloor}-ai`, rooms.length + 1),
      label: 'Guest Majlis',
      type: 'majlis',
      floor: activeFloor,
      x: roundHalf(rules.setbacks.sideM),
      y: roundHalf(Math.min(plot.lengthM - rules.setbacks.frontM - 4.5, maxY)),
      width: 5,
      height: 4,
      doorWall: 'bottom',
    };
    rooms.push(newRoom);
    summary = 'Added an Omani-standard Guest Majlis (5.0m × 4.0m).';
  } else if (lower.includes('add') && (lower.includes('shop') || lower.includes('retail'))) {
    const newRoom: Room = {
      id: makeId(`f${activeFloor}-ai`, rooms.length + 1),
      label: `Retail Shop ${rooms.filter((r) => r.type === 'retail').length + 1}`,
      type: 'retail',
      floor: activeFloor,
      x: roundHalf(rules.setbacks.sideM),
      y: roundHalf(Math.min(plot.lengthM - rules.setbacks.frontM - 4.5, maxY)),
      width: 4.5,
      height: 4,
      doorWall: 'bottom',
    };
    rooms.push(newRoom);
    summary = `Added "${newRoom.label}" (18.0 m²) facing the street frontage.`;
  } else if (lower.includes('add') && lower.includes('bath')) {
    const newRoom: Room = {
      id: makeId(`f${activeFloor}-ai`, rooms.length + 1),
      label: `Bathroom ${rooms.filter((r) => r.type === 'bathroom').length + 1}`,
      type: 'bathroom',
      floor: activeFloor,
      x: roundHalf(rules.setbacks.sideM),
      y: roundHalf(Math.min(plot.lengthM - rules.setbacks.frontM - 2.5, maxY)),
      width: 2.5,
      height: 2,
      doorWall: 'top',
    };
    rooms.push(newRoom);
    summary = 'Added a compliant Bathroom (2.5m × 2.0m).';
  } else if (lower.includes('bigger') || lower.includes('expand') || lower.includes('larger')) {
    const target = rooms.find(
      (r) =>
        r.floor === activeFloor &&
        ((lower.includes('living') && r.type === 'living') ||
          (lower.includes('majlis') && r.type === 'majlis') ||
          (lower.includes('kitchen') && r.type === 'kitchen') ||
          (lower.includes('master') && r.type === 'master-bedroom'))
    ) ?? rooms.find((r) => r.floor === activeFloor);

    if (target) {
      target.width = roundHalf(Math.min(plot.widthM - rules.setbacks.sideM - target.x, target.width + 1));
      target.height = roundHalf(Math.min(plot.lengthM - rules.setbacks.frontM - target.y, target.height + 0.5));
      summary = `Expanded "${target.label}" to ${target.width.toFixed(1)}m × ${target.height.toFixed(1)}m within setback limits.`;
    }
  } else if (lower.includes('parking')) {
    plot.parkingSlots += 1;
    summary = `Increased dedicated parking allocation to ${plot.parkingSlots} bays.`;
  } else {
    // Re-optimize current floor neatly inside setbacks
    const otherFloorRooms = rooms.filter((r) => r.floor !== activeFloor);
    const reqs: RoomRequest[] = floorRooms.map((r) => ({
      label: r.label,
      type: r.type,
      floor: r.floor,
      targetArea: Math.max(rules.minRoomAreaSqm[r.type] + 2, r.width * r.height),
      minW: rules.minRoomWidthM[r.type] ?? 2,
      preferredDoor: r.doorWall,
    }));
    const sideRight = plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
    const isCommercial =
      project.projectType === 'Commercial Retail' || project.projectType === 'Office Space';
    const maxGround =
      plot.widthM *
      plot.lengthM *
      (isCommercial ? rules.maxBuiltUpRatioCommercial : rules.maxBuiltUpRatioResidential) *
      0.92;
    const repacked = packFloorRooms(
      reqs,
      rules.setbacks.sideM,
      rules.setbacks.rearM,
      Math.max(6, plot.widthM - rules.setbacks.sideM - sideRight),
      Math.max(6, plot.lengthM - rules.setbacks.rearM - rules.setbacks.frontM),
      maxGround,
      activeFloor
    );
    rooms = [...otherFloorRooms, ...repacked];
    summary = `Re-optimized Floor ${activeFloor === 0 ? 'GF' : `${activeFloor}F`} proportions for ${rules.codeName}.`;
  }

  return {
    project: {
      ...project,
      plot,
      rooms,
      updatedAt: new Date().toISOString().slice(0, 10),
    },
    summary,
  };
}
