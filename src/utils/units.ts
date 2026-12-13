import type { MeasurementUnit } from '../types/blueprint';

const METERS_TO_FEET = 3.28084;
const SQM_TO_SQFT = 10.7639;

export function formatLength(meters: number, unit: MeasurementUnit): string {
  if (unit === 'imperial') {
    const feet = meters * METERS_TO_FEET;
    return `${feet.toFixed(1)} ft`;
  }
  return `${meters.toFixed(1)} m`;
}

export function formatArea(sqm: number, unit: MeasurementUnit): string {
  if (unit === 'imperial') {
    const sqft = sqm * SQM_TO_SQFT;
    return `${Math.round(sqft).toLocaleString()} ft²`;
  }
  return `${sqm.toFixed(1)} m²`;
}

export function formatCurrency(amount: number, currencySymbol: string): string {
  const formatted = Math.round(amount).toLocaleString('en-US');
  if (currencySymbol === '$' || currencySymbol === '£') {
    return `${currencySymbol}${formatted}`;
  }
  return `${formatted} ${currencySymbol}`;
}

export function roundHalf(n: number): number {
  return Math.round(n * 2) / 2;
}
