import type { Apiary } from '../domain/entities/apiary';
import type { ApiaryFormView } from '../features/apiary/hooks/useApiaryForm';

import { IDS } from './domain-fixtures';
import { createDictationView } from './dictation-mock';

// Arılık ekranı ve bileşen testleri (T2.2) için örnek arılık ve `useApiaryForm` sonucunun sahtesi.

export function createApiary(overrides: Partial<Apiary> = {}): Apiary {
  return {
    id: IDS.apiary,
    businessId: IDS.business,
    name: 'Yayla Arılığı',
    climateProfileCode: null,
    latitude: null,
    longitude: null,
    locationSource: null,
    notes: null,
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

export function createApiaryFormView(overrides: Partial<ApiaryFormView> = {}): ApiaryFormView {
  return {
    values: { name: '', notes: '', climateProfileCode: null, location: { kind: 'none' } },
    errors: {},
    failed: false,
    ready: true,
    setName: jest.fn(),
    setNotes: jest.fn(),
    dictation: createDictationView(),
    setClimateProfile: jest.fn(),
    location: {
      value: { kind: 'none' },
      locating: false,
      failure: null,
      canAskAgain: true,
      consentVisible: false,
      request: jest.fn(),
      allow: jest.fn(),
      chooseManual: jest.fn(),
      closeConsent: jest.fn(),
      openSettings: jest.fn(),
      setLatitude: jest.fn(),
      setLongitude: jest.fn(),
      clear: jest.fn(),
    },
    submit: jest.fn(() => null),
    ...overrides,
  };
}
