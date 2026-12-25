import { createFixedClock } from '../../lib/clock';
import { IDS } from '../../test-utils/domain-fixtures';
import { createTestDatabase } from '../../test-utils/test-database';
import { getTableName } from 'drizzle-orm';

import {
  apiaries,
  businesses,
  contentFeedbackQueue,
  outbox,
  SYNC_TABLE_NAMES,
  syncState,
} from '../db/schema';

import { createRepositories } from './index';
import { USER_TABLES } from './LocalDataRepository';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));

function setup() {
  const db = createTestDatabase();
  const repos = createRepositories(db, createFixedClock('2026-12-04T08:00:00Z'));
  return { db, repos };
}

describe('LocalDataRepository', () => {
  it('kayıtları (silinmiş olanlar dahil), bekleyen değişiklikleri ve senkron imlecini siler', () => {
    const { db, repos } = setup();
    repos.businesses.create({ id: IDS.business, ownerId: IDS.user, name: 'Karaca Arıcılık' });
    repos.apiaries.create({
      id: IDS.apiary,
      businessId: IDS.business,
      name: 'Yayla',
      climateProfileCode: null,
      latitude: null,
      longitude: null,
      locationSource: null,
      notes: null,
    });
    repos.apiaries.remove(IDS.apiary);
    repos.syncState.saveCursor(42);
    repos.syncState.markSynced('2026-12-04T07:00:00.000Z');
    repos.contentFeedbackQueue.enqueue({ id: IDS.record }, '2026-12-04T07:00:00.000Z');
    expect(repos.outbox.count()).toBeGreaterThan(0);

    repos.localData.wipeAll();

    for (const table of [businesses, apiaries, outbox, syncState, contentFeedbackQueue]) {
      expect(db.select().from(table).all()).toEqual([]);
    }
    expect(repos.syncState.get()).toEqual({ cursor: 0, lastSyncedAt: null });
  });

  it('senkronlanan her tabloyu, outbox tablosunu ve senkron imlecini kapsar', () => {
    const names = USER_TABLES.map((table) => getTableName(table));
    expect(names).toEqual(
      expect.arrayContaining([
        ...SYNC_TABLE_NAMES,
        'outbox',
        'sync_state',
        'content_feedback_queue',
      ]),
    );
  });

  it('boş veritabanında da hata vermez', () => {
    const { repos } = setup();
    expect(() => repos.localData.wipeAll()).not.toThrow();
  });
});
