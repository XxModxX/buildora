import { getRegionRuleSet } from '../data/regions';
import type {
  BlueprintProject,
  ComplianceReport,
  ComplianceViolation,
  Room,
} from '../types/blueprint';
import { roundHalf } from '../utils/units';

function roomsOverlap(a: Room, b: Room): boolean {
  if (a.floor !== b.floor || a.id === b.id) return false;
  const eps = 0.05;
  return (
    a.x < b.x + b.width - eps &&
    a.x + a.width > b.x + eps &&
    a.y < b.y + b.height - eps &&
    a.y + a.height > b.y + eps
  );
}

/**
 * Deterministic Building Code Compliance Engine.
 * Evaluates exact vector geometry against the active RegionRuleSet (Oman + Global).
 */
export function evaluateCompliance(project: BlueprintProject): ComplianceReport {
  const rules = getRegionRuleSet(project.regionId);
  const violations: ComplianceViolation[] = [];
  const isCommercial =
    project.projectType === 'Commercial Retail' ||
    project.projectType === 'Office Space' ||
    project.projectType === 'Mixed-Use Building';

  const sideLeft = rules.setbacks.sideM;
  const sideRight = project.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
  const rearTop = rules.setbacks.rearM;
  const frontBottom = rules.setbacks.frontM;

  const plotAreaSqm = project.plot.widthM * project.plot.lengthM;
  const groundRooms = project.rooms.filter((r) => r.floor === 0);
  const groundFootprintSqm = groundRooms.reduce((sum, r) => sum + r.width * r.height, 0);
  const builtUpAreaSqm = project.rooms.reduce((sum, r) => sum + r.width * r.height, 0);
  const builtUpRatio = plotAreaSqm > 0 ? groundFootprintSqm / plotAreaSqm : 0;

  let checkedRulesCount = 0;

  // 1. Setback Checks (per room)
  project.rooms.forEach((room) => {
    checkedRulesCount += 1;
    const breaches: string[] = [];
    if (room.x < sideLeft - 0.05) breaches.push(`left side (${room.x.toFixed(1)}m < ${sideLeft}m)`);
    if (room.x + room.width > project.plot.widthM - sideRight + 0.05) {
      const actual = Math.max(0, project.plot.widthM - (room.x + room.width));
      breaches.push(
        `${project.plot.isCornerPlot ? 'corner street' : 'right side'} (${actual.toFixed(1)}m < ${sideRight}m)`
      );
    }
    if (room.y < rearTop - 0.05) breaches.push(`rear (${room.y.toFixed(1)}m < ${rearTop}m)`);
    if (room.y + room.height > project.plot.lengthM - frontBottom + 0.05) {
      const actual = Math.max(0, project.plot.lengthM - (room.y + room.height));
      breaches.push(`front street (${actual.toFixed(1)}m < ${frontBottom}m)`);
    }

    if (breaches.length > 0) {
      violations.push({
        id: `v-sb-${room.id}`,
        ruleCode: `${rules.codePrefix}-SB01`,
        title: `Setback Violation — ${room.label}`,
        severity: 'error',
        message: `"${room.label}" encroaches into mandatory ${breaches.join(', ')} setback zone.`,
        clauseRef: `${rules.codeName} · Setback Regulations`,
        targetRoomId: room.id,
        floor: room.floor,
        autoFixable: true,
        fixType: 'setback',
      });
    }
  });

  // 2. Maximum Built-Up Area Ratio
  checkedRulesCount += 1;
  const maxAllowedRatio = isCommercial
    ? rules.maxBuiltUpRatioCommercial
    : rules.maxBuiltUpRatioResidential;
  if (builtUpRatio > maxAllowedRatio + 0.005) {
    violations.push({
      id: 'v-builtup-ratio',
      ruleCode: `${rules.codePrefix}-FAR02`,
      title: 'Maximum Ground Coverage Exceeded',
      severity: 'error',
      message: `Ground coverage is ${(builtUpRatio * 100).toFixed(1)}% of plot (${groundFootprintSqm.toFixed(1)} m²), exceeding the ${(maxAllowedRatio * 100).toFixed(0)}% limit.`,
      clauseRef: `${rules.codeName} · Plot Coverage Ratio`,
      autoFixable: true,
      fixType: 'built-up-ratio',
    });
  }

  // 3. Minimum Room Area & Dimension Checks
  project.rooms.forEach((room) => {
    checkedRulesCount += 1;
    const area = room.width * room.height;
    const minArea = rules.minRoomAreaSqm[room.type] ?? 3;
    const minWidth = rules.minRoomWidthM[room.type] ?? 1.2;
    const narrowest = Math.min(room.width, room.height);

    if (area < minArea - 0.1 || narrowest < minWidth - 0.05) {
      violations.push({
        id: `v-size-${room.id}`,
        ruleCode: `${rules.codePrefix}-RM03`,
        title: `Undersized Space — ${room.label}`,
        severity: 'error',
        message: `"${room.label}" is ${area.toFixed(1)} m² (min width ${narrowest.toFixed(1)}m); code requires at least ${minArea.toFixed(1)} m² and ${minWidth.toFixed(1)}m width.`,
        clauseRef: `${rules.codeName} · Minimum Habitable Dimensions`,
        targetRoomId: room.id,
        floor: room.floor,
        autoFixable: true,
        fixType: 'room-size',
      });
    }
  });

  // 4. Room Overlap / Structural Conflict Detection
  const seenPairs = new Set<string>();
  for (let i = 0; i < project.rooms.length; i++) {
    for (let j = i + 1; j < project.rooms.length; j++) {
      const a = project.rooms[i];
      const b = project.rooms[j];
      if (roomsOverlap(a, b)) {
        const key = `${a.id}-${b.id}`;
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          checkedRulesCount += 1;
          violations.push({
            id: `v-ov-${a.id}-${b.id}`,
            ruleCode: `${rules.codePrefix}-ST04`,
            title: `Wall Overlap — ${a.label} & ${b.label}`,
            severity: 'error',
            message: `"${a.label}" overlaps "${b.label}" on Floor ${a.floor === 0 ? 'GF' : `${a.floor}F`}. Adjust room positions to resolve structural wall clash.`,
            clauseRef: `${rules.codeName} · Geometric Integrity`,
            targetRoomId: b.id,
            floor: b.floor,
            autoFixable: true,
            fixType: 'overlap',
          });
        }
      }
    }
  }

  // 5. Natural Ventilation & Daylight Envelope Check
  const floorsPresent = Array.from(new Set(project.rooms.map((r) => r.floor)));
  floorsPresent.forEach((fl) => {
    const flRooms = project.rooms.filter((r) => r.floor === fl);
    if (flRooms.length === 0) return;
    const minX = Math.min(...flRooms.map((r) => r.x));
    const maxX = Math.max(...flRooms.map((r) => r.x + r.width));
    const minY = Math.min(...flRooms.map((r) => r.y));
    const maxY = Math.max(...flRooms.map((r) => r.y + r.height));

    flRooms.forEach((room) => {
      if (!rules.requiresExteriorVentilation.includes(room.type)) return;
      checkedRulesCount += 1;
      const touchesPerimeter =
        room.x <= minX + 0.1 ||
        room.x + room.width >= maxX - 0.1 ||
        room.y <= minY + 0.1 ||
        room.y + room.height >= maxY - 0.1;

      if (!touchesPerimeter) {
        violations.push({
          id: `v-vent-${room.id}`,
          ruleCode: `${rules.codePrefix}-VN05`,
          title: `Missing Exterior Window — ${room.label}`,
          severity: 'warning',
          message: `"${room.label}" is enclosed internally without exterior wall access for natural ventilation and daylight.`,
          clauseRef: `${rules.codeName} · Daylight & Ventilation`,
          targetRoomId: room.id,
          floor: room.floor,
          autoFixable: true,
          fixType: 'ventilation',
        });
      }
    });
  });

  // 6. Maximum Floors Allowed
  checkedRulesCount += 1;
  const maxFloors = isCommercial ? rules.maxFloorsCommercial : rules.maxFloorsResidential;
  if (project.plot.floors > maxFloors) {
    violations.push({
      id: 'v-max-floors',
      ruleCode: `${rules.codePrefix}-FL06`,
      title: 'Height / Floor Limit Exceeded',
      severity: 'error',
      message: `Project specifies ${project.plot.floors} floors, exceeding the maximum ${maxFloors} floors zoned for ${project.projectType}.`,
      clauseRef: `${rules.codeName} · Zoning Height Limits`,
      autoFixable: true,
      fixType: 'floors',
    });
  }

  // 7. Off-Street Parking Requirement
  checkedRulesCount += 1;
  const requiredParking = isCommercial
    ? Math.max(2, Math.ceil(builtUpAreaSqm / rules.parkingPerCommercialSqm))
    : rules.parkingPerUnit;
  if (project.plot.parkingSlots < requiredParking) {
    violations.push({
      id: 'v-parking',
      ruleCode: `${rules.codePrefix}-PK07`,
      title: 'Insufficient Parking Bays',
      severity: 'warning',
      message: `Design allocates ${project.plot.parkingSlots} parking bay(s); ${rules.municipality} requires at least ${requiredParking} bays.`,
      clauseRef: `${rules.codeName} · Off-Street Parking Standard`,
      autoFixable: true,
      fixType: 'parking',
    });
  }

  const errorCount = violations.filter((v) => v.severity === 'error').length;
  const warnCount = violations.filter((v) => v.severity === 'warning').length;
  const penalty = errorCount * 14 + warnCount * 6;
  const score = Math.max(12, Math.min(100, 100 - penalty));

  return {
    score,
    passed: errorCount === 0,
    builtUpAreaSqm,
    groundFootprintSqm,
    plotAreaSqm,
    builtUpRatio,
    violations,
    checkedRulesCount,
  };
}

/**
 * Automatically repairs a specific violation (or all violations) to restore full code compliance.
 */
export function autoFixViolation(
  project: BlueprintProject,
  violation: ComplianceViolation
): BlueprintProject {
  const rules = getRegionRuleSet(project.regionId);
  const sideLeft = rules.setbacks.sideM;
  const sideRight = project.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
  const rearTop = rules.setbacks.rearM;
  const frontBottom = rules.setbacks.frontM;
  const maxX = project.plot.widthM - sideRight;
  const maxY = project.plot.lengthM - frontBottom;

  const isCommercial =
    project.projectType === 'Commercial Retail' ||
    project.projectType === 'Office Space' ||
    project.projectType === 'Mixed-Use Building';

  const plot = { ...project.plot };
  let rooms = project.rooms.map((r) => ({ ...r }));

  if (violation.fixType === 'setback' && violation.targetRoomId) {
    rooms = rooms.map((r) => {
      if (r.id !== violation.targetRoomId) return r;
      let { x, y, width, height } = r;
      const availW = Math.max(2, maxX - sideLeft);
      const availH = Math.max(2, maxY - rearTop);
      width = roundHalf(Math.min(width, availW));
      height = roundHalf(Math.min(height, availH));
      if (x < sideLeft) x = sideLeft;
      if (y < rearTop) y = rearTop;
      if (x + width > maxX) x = roundHalf(Math.max(sideLeft, maxX - width));
      if (y + height > maxY) y = roundHalf(Math.max(rearTop, maxY - height));
      return { ...r, x, y, width, height };
    });
  } else if (violation.fixType === 'room-size' && violation.targetRoomId) {
    rooms = rooms.map((r) => {
      if (r.id !== violation.targetRoomId) return r;
      const minArea = rules.minRoomAreaSqm[r.type] ?? 4;
      const minW = rules.minRoomWidthM[r.type] ?? 1.5;
      let width = Math.max(r.width, minW);
      let height = Math.max(r.height, minW);
      if (width * height < minArea) {
        height = roundHalf(Math.ceil((minArea / width) * 2) / 2);
      }
      width = roundHalf(Math.min(width, maxX - sideLeft));
      height = roundHalf(Math.min(height, maxY - rearTop));
      const x = roundHalf(Math.min(r.x, Math.max(sideLeft, maxX - width)));
      const y = roundHalf(Math.min(r.y, Math.max(rearTop, maxY - height)));
      return { ...r, x, y, width, height };
    });
  } else if (violation.fixType === 'overlap' || violation.fixType === 'ventilation') {
    // Repack rooms on the affected floor cleanly side-by-side in 2 tidy rows inside setbacks
    const targetFloor = violation.floor ?? 0;
    const flRooms = rooms.filter((r) => r.floor === targetFloor);
    const otherRooms = rooms.filter((r) => r.floor !== targetFloor);

    const envW = Math.max(6, maxX - sideLeft);
    const envH = Math.max(6, maxY - rearTop);
    const half = Math.ceil(flRooms.length / 2);
    const topRow = flRooms.slice(0, half);
    const botRow = flRooms.slice(half);

    const repacked: Room[] = [];
    const layoutRow = (row: Room[], rowY: number, rowH: number) => {
      if (row.length === 0) return;
      const colW = roundHalf(envW / row.length);
      row.forEach((rm, idx) => {
        const w = idx === row.length - 1 ? roundHalf(envW - colW * idx) : colW;
        repacked.push({
          ...rm,
          x: roundHalf(sideLeft + colW * idx),
          y: roundHalf(rowY),
          width: Math.max(2, w),
          height: Math.max(2, roundHalf(rowH)),
        });
      });
    };

    const usedH = Math.min(envH, botRow.length > 0 ? Math.min(envH, 9.5) : 5);
    if (botRow.length === 0) {
      layoutRow(topRow, rearTop, usedH);
    } else {
      layoutRow(topRow, rearTop, usedH * 0.52);
      layoutRow(botRow, rearTop + roundHalf(usedH * 0.52), usedH * 0.48);
    }
    rooms = [...otherRooms, ...repacked];
  } else if (violation.fixType === 'built-up-ratio') {
    const maxAllowedRatio = isCommercial
      ? rules.maxBuiltUpRatioCommercial
      : rules.maxBuiltUpRatioResidential;
    const groundSqm = rooms
      .filter((r) => r.floor === 0)
      .reduce((s, r) => s + r.width * r.height, 0);
    const targetSqm = plot.widthM * plot.lengthM * maxAllowedRatio * 0.92;
    const linearScale = Math.sqrt(Math.min(0.95, targetSqm / Math.max(1, groundSqm)));
    rooms = rooms.map((r) => {
      if (r.floor !== 0) return r;
      const minW = rules.minRoomWidthM[r.type] ?? 1.5;
      const newW = roundHalf(Math.max(minW, r.width * linearScale));
      const newH = roundHalf(Math.max(minW, r.height * linearScale));
      return {
        ...r,
        x: roundHalf(sideLeft + (r.x - sideLeft) * linearScale),
        y: roundHalf(rearTop + (r.y - rearTop) * linearScale),
        width: newW,
        height: newH,
      };
    });
  } else if (violation.fixType === 'floors') {
    const maxFloors = isCommercial ? rules.maxFloorsCommercial : rules.maxFloorsResidential;
    plot.floors = maxFloors;
    rooms = rooms.filter((r) => r.floor < maxFloors);
  } else if (violation.fixType === 'parking') {
    const builtUpSqm = rooms.reduce((s, r) => s + r.width * r.height, 0);
    plot.parkingSlots = isCommercial
      ? Math.max(2, Math.ceil(builtUpSqm / rules.parkingPerCommercialSqm))
      : rules.parkingPerUnit;
  }

  return {
    ...project,
    plot,
    rooms,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function autoFixAllViolations(project: BlueprintProject): BlueprintProject {
  let current = project;
  for (let pass = 0; pass < 4; pass++) {
    const report = evaluateCompliance(current);
    if (report.violations.length === 0) break;
    for (const v of report.violations) {
      current = autoFixViolation(current, v);
    }
  }
  return current;
}
