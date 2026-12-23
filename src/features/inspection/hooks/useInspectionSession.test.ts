import { act, renderHook, waitFor } from '@testing-library/react-native';

import { createRepositories } from '@/data/repositories';
import { createFixedClock } from '@/lib/clock';
import { IDS } from '@/test-utils/domain-fixtures';
import { createTestDatabase } from '@/test-utils/test-database';

import { createInspectionService, type InspectionService } from '../services/InspectionService';
import {
  createInspectionSessionService,
  type InspectionSessionService,
} from '../services/InspectionSessionService';
import {
  createInspectionSessionStore,
  createMemorySessionStorage,
} from '../services/inspectionSessionStore';

import { useInspectionSession, useInspectionSessionSummary } from './useInspectionSession';

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: () => ({ remove: () => undefined }),
}));
let mockService: InspectionService;
let mockSessions: InspectionSessionService;
jest.mock('../services', () => ({
  ...jest.requireActual('../services/InspectionService'),
  getInspectionService: () => mockService,
  getInspectionSessionService: () => mockSessions,
}));

const hiveId = (n: number) => `00000000-0000-4000-8000-0000000000a${n}`;

function setup(storage = createMemorySessionStorage()) {
  const clock = createFixedClock('2026-12-23T09:00:00Z');
  const repos = createRepositories(createTestDatabase(), clock);
  for (const number of [1, 2, 3]) {
    repos.hives.create({
      id: hiveId(number),
      businessId: IDS.business,
      apiaryId: IDS.apiary,
      number,
      name: null,
      status: 'active',
      notes: null,
    });
  }
  let next = 0;
  const createId = () => `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`;
  mockService = createInspectionService({ ...repos, clock, createId });
  mockSessions = createInspectionSessionService({
    store: createInspectionSessionStore(storage),
    ...repos,
    clock,
    createId: () => IDS.session,
  });
  return { repos, storage };
}

describe('useInspectionSession', () => {
  it('arılıkta oturum açar; kaydedilen denetim oturuma işlenir ve form sıradaki kovana geçer', async () => {
    const { repos } = setup();
    const { result } = await renderHook(() => useInspectionSession({ apiaryId: IDS.apiary }));
    await waitFor(() => expect(result.current.form.hive?.number).toBe(1));
    expect(result.current.progress).toMatchObject({ done: 0, total: 3, position: 1 });

    await act(async () => result.current.form.change({ broodFrames: 5 }));
    await act(async () => {
      result.current.form.submit();
    });

    await waitFor(() => expect(result.current.form.hive?.number).toBe(2));
    expect(result.current.form.values.broodFrames).toBeNull();
    expect(result.current.progress).toMatchObject({ done: 1, inspected: 1, position: 2 });
    expect(repos.inspections.listBySession(IDS.session)).toEqual([
      expect.objectContaining({ hiveId: hiveId(1), broodFrames: 5, sessionId: IDS.session }),
    ]);
  });

  it('QR ile okunan kovana geçer; oturumda olmayan kovan için uyarı verir', async () => {
    setup();
    mockSessions.start(IDS.apiary);

    const { result, rerender } = await renderHook(
      (params: { hiveId?: string }) => useInspectionSession(params),
      { initialProps: { hiveId: hiveId(3) } },
    );
    await waitFor(() => expect(result.current.form.hive?.number).toBe(3));

    await rerender({ hiveId: '00000000-0000-4000-8000-0000000000ff' });
    await waitFor(() => expect(result.current.notice).toBe('not_in_session'));
    expect(result.current.form.hive?.number).toBe(3);
    await act(async () => result.current.dismissNotice());
    expect(result.current.notice).toBeNull();
  });

  it('kovanı olmayan arılıkta uyarı verir, oturum açılmaz', async () => {
    setup();
    const { result } = await renderHook(() => useInspectionSession({ apiaryId: IDS.apiary2 }));
    await waitFor(() => expect(result.current.ready).toBe(true));
    expect(result.current.notice).toBe('no_hives');
    expect(result.current.session).toBeNull();
  });

  it('atlanan ve denetlenen kovanlar özette sırasıyla görünür; kapatınca oturum silinir', async () => {
    setup();
    mockSessions.start(IDS.apiary);
    mockSessions.skip();
    mockSessions.finish();

    const { result } = await renderHook(() => useInspectionSessionSummary());
    expect(result.current.rows.map((row) => [row.hive.number, row.status])).toEqual([
      [1, 'skipped'],
      [2, 'pending'],
      [3, 'pending'],
    ]);

    await act(async () => result.current.close());
    expect(result.current.session).toBeNull();
    expect(result.current.rows).toEqual([]);
  });
});
