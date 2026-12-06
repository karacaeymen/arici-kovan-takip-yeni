import { renderHook, waitFor } from '@testing-library/react-native';

import { createReferenceCacheRepository } from '@/data/repositories/ReferenceCacheRepository';
import { createFixedClock } from '@/lib/clock';
import {
  createReferenceContentService,
  type ReferenceContentService,
} from '@/services/reference/ReferenceContentService';
import { createTestDatabase } from '@/test-utils/test-database';

import { CLIMATE_PROFILES_TABLE, useClimateProfiles } from './useClimateProfiles';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => {} }),
}));

let mockService: ReferenceContentService;
jest.mock('@/services/reference', () => ({
  getReferenceContentService: () => mockService,
}));

function setup() {
  const cache = createReferenceCacheRepository(createTestDatabase());
  mockService = createReferenceContentService({
    cache,
    client: { getManifest: jest.fn(), getTable: jest.fn() },
    clock: createFixedClock('2026-12-03T10:00:00Z'),
  });
  return cache;
}

describe('useClimateProfiles', () => {
  it('içerik yoksa boş liste verir', async () => {
    setup();
    const { result } = await renderHook(() => useClimateProfiles());
    expect(result.current).toEqual([]);
  });

  it('önbellekteki iklim profillerini sırasıyla seçeneğe çevirir; adı yoksa kodu gösterir', async () => {
    const cache = setup();
    cache.save(
      CLIMATE_PROFILES_TABLE,
      1,
      [
        { code: 'ic_anadolu', sortOrder: 1, data: { name: 'İç Anadolu' } },
        { code: 'ege', sortOrder: 2, data: {} },
      ],
      '2026-12-03T10:00:00Z',
    );

    const { result } = await renderHook(() => useClimateProfiles());

    await waitFor(() =>
      expect(result.current).toEqual([
        { code: 'ic_anadolu', label: 'İç Anadolu' },
        { code: 'ege', label: 'ege' },
      ]),
    );
  });
});
