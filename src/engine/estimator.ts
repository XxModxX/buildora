import { getRegionRuleSet } from '../data/regions';
import type { BlueprintProject, BOQItem, CostEstimate } from '../types/blueprint';

/**
 * Estimates turnkey construction cost and Bill of Quantities (BOQ) materials
 * calibrated to the active region's market rates (e.g. OMR/m² in Oman).
 */
export function estimateProjectCostAndMaterials(project: BlueprintProject): CostEstimate {
  const rules = getRegionRuleSet(project.regionId);
  const isCommercial =
    project.projectType === 'Commercial Retail' ||
    project.projectType === 'Office Space' ||
    project.projectType === 'Mixed-Use Building';

  const totalBuiltUpSqm = Math.max(
    18,
    project.rooms.reduce((sum, r) => sum + r.width * r.height, 0)
  );
  const wallLinearMeters = project.rooms.reduce(
    (sum, r) => sum + (r.width + r.height) * 1.35,
    0
  );

  const baseRatePerSqm = isCommercial
    ? rules.costPerSqmCommercial
    : rules.costPerSqmResidential;

  const baseConstruction = totalBuiltUpSqm * baseRatePerSqm;
  const structuralCost = baseConstruction * 0.44;
  const finishingCost = baseConstruction * 0.36;
  const mepCost = baseConstruction * 0.2;
  const permitAndConsultancyEstimate = baseConstruction * 0.035;
  const totalEstimatedCost =
    structuralCost + finishingCost + mepCost + permitAndConsultancyEstimate;

  // Quantity take-offs
  const concreteCubicM = Math.round(totalBuiltUpSqm * 0.34);
  const rebarTons = Number((totalBuiltUpSqm * 0.048).toFixed(1));
  const hollowBlocks = Math.round(wallLinearMeters * 3.1 * 12.5);
  const flooringSqm = Math.round(totalBuiltUpSqm * 1.08);
  const paintLiters = Math.round(wallLinearMeters * 3.1 * 0.38);
  const doorsCount = Math.max(2, project.rooms.length + 1);
  const windowsCount = Math.max(2, Math.round(project.rooms.length * 1.25));

  // Scale unit prices cleanly to local currency relative to OMR baseline
  const fx = rules.costPerSqmResidential / 165;

  const materials: BOQItem[] = [
    {
      category: 'Structure',
      item: 'Ready-Mix Concrete (C35)',
      quantity: concreteCubicM,
      unit: 'm³',
      unitCost: Math.round(28 * fx),
      totalCost: Math.round(concreteCubicM * 28 * fx),
    },
    {
      category: 'Structure',
      item: 'Reinforcement Steel (Rebar)',
      quantity: rebarTons,
      unit: 'tons',
      unitCost: Math.round(275 * fx),
      totalCost: Math.round(rebarTons * 275 * fx),
    },
    {
      category: 'Masonry',
      item: 'Hollow Concrete Blocks (20cm)',
      quantity: hollowBlocks,
      unit: 'blocks',
      unitCost: Number((0.26 * fx).toFixed(2)),
      totalCost: Math.round(hollowBlocks * 0.26 * fx),
    },
    {
      category: 'Finishes',
      item: 'Porcelain / Ceramic Flooring',
      quantity: flooringSqm,
      unit: 'm²',
      unitCost: Math.round(6.5 * fx),
      totalCost: Math.round(flooringSqm * 6.5 * fx),
    },
    {
      category: 'Finishes',
      item: 'Weather-Shield & Interior Paint',
      quantity: paintLiters,
      unit: 'liters',
      unitCost: Math.round(2.4 * fx),
      totalCost: Math.round(paintLiters * 2.4 * fx),
    },
    {
      category: 'Joinery',
      item: 'Architectural Doors & Frames',
      quantity: doorsCount,
      unit: 'sets',
      unitCost: Math.round(135 * fx),
      totalCost: Math.round(doorsCount * 135 * fx),
    },
    {
      category: 'Joinery',
      item: 'Double-Glazed Thermal Windows',
      quantity: windowsCount,
      unit: 'units',
      unitCost: Math.round(110 * fx),
      totalCost: Math.round(windowsCount * 110 * fx),
    },
  ];

  const estimatedDurationMonths = Math.max(
    4,
    Math.min(18, Math.round(4 + totalBuiltUpSqm / 45 + (project.plot.floors - 1) * 1.5))
  );

  return {
    currency: rules.currency,
    currencySymbol: rules.currencySymbol,
    totalBuiltUpSqm,
    structuralCost,
    finishingCost,
    mepCost,
    permitAndConsultancyEstimate,
    totalEstimatedCost,
    estimatedDurationMonths,
    materials,
  };
}
