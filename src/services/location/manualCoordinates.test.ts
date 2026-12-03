import { formatCoordinate, parseManualCoordinates } from './manualCoordinates';

describe('parseManualCoordinates', () => {
  it('ikisi de boşsa konum yok sayılır', () => {
    expect(parseManualCoordinates({ latitude: ' ', longitude: '' })).toBeNull();
  });

  it.each([
    ['39,9334', '32,8597', 39.9334, 32.8597],
    ['39.9334', '32.8597', 39.9334, 32.8597],
    [' -33.86 ', '+151.2', -33.86, 151.2],
    ['39', '32', 39, 32],
    ['39.123456789', '32.987654321', 39.12346, 32.98765],
  ])('"%s", "%s" → %d, %d', (latitude, longitude, lat, lon) => {
    expect(parseManualCoordinates({ latitude, longitude })).toEqual({
      ok: true,
      coordinates: { latitude: lat, longitude: lon, accuracyMeters: null },
    });
  });

  it('biri boşsa o alan için required döner', () => {
    expect(parseManualCoordinates({ latitude: '39,9', longitude: '' })).toEqual({
      ok: false,
      errors: { longitude: 'required' },
    });
  });

  it.each(['abc', '39,9,1', '39.', '1234', '39 9'])('"%s" geçersizdir', (latitude) => {
    expect(parseManualCoordinates({ latitude, longitude: '32' })).toEqual({
      ok: false,
      errors: { latitude: 'invalid' },
    });
  });

  it('aralık dışı değerleri reddeder', () => {
    expect(parseManualCoordinates({ latitude: '91', longitude: '-181' })).toEqual({
      ok: false,
      errors: { latitude: 'out_of_range', longitude: 'out_of_range' },
    });
    expect(parseManualCoordinates({ latitude: '-90', longitude: '180' })).toMatchObject({
      ok: true,
    });
  });
});

describe('formatCoordinate', () => {
  it('ondalık virgülle yazar; konum yoksa boş', () => {
    expect(formatCoordinate(39.9334)).toBe('39,9334');
    expect(formatCoordinate(-33)).toBe('-33');
    expect(formatCoordinate(null)).toBe('');
  });
});
