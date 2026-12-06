import { formatDecimal } from '../../lib/format';

import { COORDINATE_DECIMALS, type Coordinates } from './LocationService';

// Elle girilen konum (TODO.md T2.1): konum izni verilmezse ya da telefon konumu bulamazsa
// arıcı enlem ve boylamı yazar. Türkçe klavyede ondalık ayıracı virgül olduğu için hem "39,93"
// hem "39.93" kabul edilir.

export type CoordinateField = 'latitude' | 'longitude';
export type ManualCoordinateError = 'required' | 'invalid' | 'out_of_range';

export interface ManualCoordinatesInput {
  latitude: string;
  longitude: string;
}

export type ManualCoordinatesResult =
  | { ok: true; coordinates: Coordinates }
  | { ok: false; errors: Partial<Record<CoordinateField, ManualCoordinateError>> };

const LIMITS: Record<CoordinateField, number> = { latitude: 90, longitude: 180 };
const NUMBER_PATTERN = /^[+-]?\d{1,3}(?:[.,]\d+)?$/;

function parseCoordinate(
  text: string,
  field: CoordinateField,
): { value: number } | { error: ManualCoordinateError } {
  const trimmed = text.trim();
  if (trimmed === '') return { error: 'required' };
  if (!NUMBER_PATTERN.test(trimmed)) return { error: 'invalid' };
  const value = Number(trimmed.replace(',', '.'));
  if (Math.abs(value) > LIMITS[field]) return { error: 'out_of_range' };
  return { value: Number(value.toFixed(COORDINATE_DECIMALS)) };
}

/** İki alanı birlikte doğrular; ikisi de boşsa "konum yok" anlamında `null` döner. */
export function parseManualCoordinates(
  input: ManualCoordinatesInput,
): ManualCoordinatesResult | null {
  if (input.latitude.trim() === '' && input.longitude.trim() === '') return null;
  const latitude = parseCoordinate(input.latitude, 'latitude');
  const longitude = parseCoordinate(input.longitude, 'longitude');
  if ('value' in latitude && 'value' in longitude) {
    return {
      ok: true,
      coordinates: { latitude: latitude.value, longitude: longitude.value, accuracyMeters: null },
    };
  }
  const errors: Partial<Record<CoordinateField, ManualCoordinateError>> = {};
  if ('error' in latitude) errors.latitude = latitude.error;
  if ('error' in longitude) errors.longitude = longitude.error;
  return { ok: false, errors };
}

/** Kayıtlı koordinatı forma geri yazmak için (düzenleme ekranı): Türkçe ondalık virgülle. */
export function formatCoordinate(value: number | null): string {
  return value === null ? '' : formatDecimal(value);
}
