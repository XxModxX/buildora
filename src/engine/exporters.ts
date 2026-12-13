import { jsPDF } from 'jspdf';
import { getRegionRuleSet } from '../data/regions';
import type {
  BlueprintProject,
  ComplianceReport,
  CostEstimate,
  MeasurementUnit,
} from '../types/blueprint';
import { formatArea, formatCurrency, formatLength } from '../utils/units';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'blueprint-project';
}

/**
 * Generates an Official Architectural Blueprint PDF Submission Sheet using jsPDF.
 */
export function exportBlueprintPDF(
  project: BlueprintProject,
  compliance: ComplianceReport,
  estimate: CostEstimate,
  unit: MeasurementUnit
): void {
  const rules = getRegionRuleSet(project.regionId);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  // Blueprint header banner
  doc.setFillColor(11, 51, 82);
  doc.rect(0, 0, 297, 26, 'F');
  doc.setTextColor(244, 249, 253);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('BLUEPRINT — OFFICIAL ARCHITECTURAL PERMIT SHEET', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Project: ${project.name}  |  Type: ${project.projectType}  |  Code: ${rules.codeName}  |  Authority: ${rules.municipality}`,
    14,
    20
  );

  // Compliance stamp badge (top right)
  doc.setFillColor(compliance.passed ? 45 : 244, compliance.passed ? 212 : 102, compliance.passed ? 150 : 102);
  doc.roundedRect(236, 5, 48, 15, 2, 2, 'F');
  doc.setTextColor(10, 34, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(compliance.passed ? 'CODE COMPLIANT' : 'REVIEW NEEDED', 260, 11.5, { align: 'center' });
  doc.setFontSize(8);
  doc.text(`Score: ${compliance.score}%`, 260, 16.5, { align: 'center' });

  // Left Canvas Box — Scaled 2D Architectural Ground Floor Drawing
  const boxX = 14;
  const boxY = 34;
  const boxW = 162;
  const boxH = 128;

  doc.setFillColor(10, 48, 78);
  doc.rect(boxX, boxY, boxW, boxH, 'F');
  doc.setDrawColor(197, 226, 246);
  doc.setLineWidth(0.4);
  doc.rect(boxX, boxY, boxW, boxH, 'S');

  const pad = 12;
  const scale = Math.min(
    (boxW - pad * 2) / project.plot.widthM,
    (boxH - pad * 2) / project.plot.lengthM
  );
  const drawW = project.plot.widthM * scale;
  const drawH = project.plot.lengthM * scale;
  const origX = boxX + (boxW - drawW) / 2;
  const origY = boxY + (boxH - drawH) / 2;

  // Plot boundary
  doc.setDrawColor(180, 220, 248);
  doc.setLineWidth(0.5);
  doc.rect(origX, origY, drawW, drawH, 'S');

  // Setback envelope
  const sideRight = project.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;
  doc.setDrawColor(110, 196, 255);
  doc.setLineDashPattern([2, 1.5], 0);
  doc.rect(
    origX + rules.setbacks.sideM * scale,
    origY + rules.setbacks.rearM * scale,
    (project.plot.widthM - rules.setbacks.sideM - sideRight) * scale,
    (project.plot.lengthM - rules.setbacks.rearM - rules.setbacks.frontM) * scale,
    'S'
  );
  doc.setLineDashPattern([], 0);

  // Ground floor rooms
  const groundRooms = project.rooms.filter((r) => r.floor === 0);
  groundRooms.forEach((rm) => {
    const rx = origX + rm.x * scale;
    const ry = origY + rm.y * scale;
    const rw = rm.width * scale;
    const rh = rm.height * scale;
    doc.setFillColor(21, 85, 132);
    doc.setDrawColor(244, 249, 253);
    doc.setLineWidth(0.6);
    doc.rect(rx, ry, rw, rh, 'FD');

    doc.setTextColor(244, 249, 253);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(rm.label, rx + rw / 2, ry + rh / 2 - 1, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text(
      `${formatLength(rm.width, unit)} × ${formatLength(rm.height, unit)}`,
      rx + rw / 2,
      ry + rh / 2 + 3.2,
      { align: 'center' }
    );
  });

  // North arrow & plot caption
  doc.setTextColor(197, 226, 246);
  doc.setFontSize(7.5);
  doc.text(
    `GROUND FLOOR PLAN  |  Plot: ${formatLength(project.plot.widthM, unit)} × ${formatLength(project.plot.lengthM, unit)} (${formatArea(compliance.plotAreaSqm, unit)})`,
    boxX + 4,
    boxY + boxH - 4
  );

  // Right Side Panel — Schedule, Compliance & Cost Summary
  const sideX = 184;
  doc.setTextColor(15, 50, 78);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Compliance & Area Summary', sideX, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  const summaryLines = [
    `Building Code: ${rules.codeName}`,
    `Total Built-Up Area: ${formatArea(compliance.builtUpAreaSqm, unit)}`,
    `Ground Coverage: ${(compliance.builtUpRatio * 100).toFixed(1)}%`,
    `Floors: ${project.plot.floors}  |  Parking Bays: ${project.plot.parkingSlots}`,
    `Setbacks: Front ${rules.setbacks.frontM}m, Side ${rules.setbacks.sideM}m, Rear ${rules.setbacks.rearM}m`,
    `Active Violations: ${compliance.violations.length}`,
  ];
  summaryLines.forEach((line, idx) => {
    doc.text(line, sideX, 48 + idx * 6);
  });

  // Room Schedule
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Room Schedule', sideX, 90);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  project.rooms.slice(0, 8).forEach((rm, idx) => {
    const flTag = rm.floor === 0 ? 'GF' : `${rm.floor}F`;
    doc.text(
      `[${flTag}] ${rm.label} — ${formatLength(rm.width, unit)} × ${formatLength(rm.height, unit)} (${formatArea(rm.width * rm.height, unit)})`,
      sideX,
      97 + idx * 5.2
    );
  });

  // Cost Summary Box
  doc.setFillColor(238, 246, 252);
  doc.roundedRect(sideX, 142, 99, 24, 2, 2, 'F');
  doc.setTextColor(11, 51, 82);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Estimated Turnkey Construction Cost', sideX + 4, 149);
  doc.setFontSize(13);
  doc.text(
    formatCurrency(estimate.totalEstimatedCost, estimate.currencySymbol),
    sideX + 4,
    157
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Est. Timeline: ${estimate.estimatedDurationMonths} months  |  Structural + Finishes + MEP`,
    sideX + 4,
    163
  );

  // Footer
  doc.setDrawColor(200, 215, 228);
  doc.line(14, 174, 283, 174);
  doc.setTextColor(90, 115, 136);
  doc.setFontSize(8);
  doc.text(
    `Generated by BLUEPRINT AI Architectural Compliance Engine  |  Date: ${project.updatedAt}  |  Ref: ${project.submission.referenceNumber ?? 'DRAFT'}`,
    14,
    181
  );

  doc.save(`${slugify(project.name)}-official-sheet.pdf`);
}

/**
 * Generates an authentic AutoCAD-compatible R12 DXF file with Plot, Setback, Wall & Label layers.
 */
export function exportBlueprintDXF(project: BlueprintProject): void {
  const rules = getRegionRuleSet(project.regionId);
  const sideRight = project.plot.isCornerPlot ? rules.setbacks.frontM : rules.setbacks.sideM;

  const lines: string[] = [
    '0', 'SECTION',
    '2', 'ENTITIES',
  ];

  const addRect = (layer: string, x: number, y: number, w: number, h: number) => {
    const pts: [number, number][] = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ];
    for (let i = 0; i < 4; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % 4];
      lines.push(
        '0', 'LINE',
        '8', layer,
        '10', x1.toFixed(3),
        '20', (project.plot.lengthM - y1).toFixed(3),
        '30', '0.0',
        '11', x2.toFixed(3),
        '21', (project.plot.lengthM - y2).toFixed(3),
        '31', '0.0'
      );
    }
  };

  // Plot & Setback envelope
  addRect('PLOT_BOUNDARY', 0, 0, project.plot.widthM, project.plot.lengthM);
  addRect(
    'SETBACK_ENVELOPE',
    rules.setbacks.sideM,
    rules.setbacks.rearM,
    project.plot.widthM - rules.setbacks.sideM - sideRight,
    project.plot.lengthM - rules.setbacks.rearM - rules.setbacks.frontM
  );

  // Rooms per floor (offset horizontally per floor in CAD space)
  project.rooms.forEach((rm) => {
    const floorOffset = rm.floor * (project.plot.widthM + 6);
    addRect(`WALLS_F${rm.floor}`, rm.x + floorOffset, rm.y, rm.width, rm.height);
    lines.push(
      '0', 'TEXT',
      '8', `LABELS_F${rm.floor}`,
      '10', (rm.x + floorOffset + 0.4).toFixed(3),
      '20', (project.plot.lengthM - (rm.y + rm.height / 2)).toFixed(3),
      '30', '0.0',
      '40', '0.45',
      '1', rm.label
    );
  });

  lines.push('0', 'ENDSEC', '0', 'EOF');
  downloadTextFile(`${slugify(project.name)}-cad.dxf`, lines.join('\n'), 'application/dxf');
}

/**
 * Exports a Contractor-ready Bill of Quantities (BOQ) CSV spreadsheet.
 */
export function exportContractorBOQ(project: BlueprintProject, estimate: CostEstimate): void {
  const header = 'Category,Material Item,Quantity,Unit,Unit Cost,Total Cost,Currency';
  const rows = estimate.materials.map(
    (m) =>
      `"${m.category}","${m.item}",${m.quantity},"${m.unit}",${m.unitCost},${m.totalCost},"${estimate.currency}"`
  );
  const summary = [
    '',
    `"Summary","Structural Works",,,,${Math.round(estimate.structuralCost)},"${estimate.currency}"`,
    `"Summary","Architectural Finishes",,,,${Math.round(estimate.finishingCost)},"${estimate.currency}"`,
    `"Summary","MEP (Electrical & Plumbing)",,,,${Math.round(estimate.mepCost)},"${estimate.currency}"`,
    `"Summary","Municipality Permit & Stamp",,,,${Math.round(estimate.permitAndConsultancyEstimate)},"${estimate.currency}"`,
    `"TOTAL","Estimated Turnkey Total",,,,${Math.round(estimate.totalEstimatedCost)},"${estimate.currency}"`,
  ];

  downloadTextFile(
    `${slugify(project.name)}-contractor-boq.csv`,
    [header, ...rows, ...summary].join('\n'),
    'text/csv;charset=utf-8'
  );
}
