import { contentFeedbackQueue } from '../db/schema';
import { createTestDatabase } from '../../test-utils/test-database';

import { createContentFeedbackQueueRepository } from './ContentFeedbackQueueRepository';

const A = '00000000-0000-4000-8000-0000000000f1';
const B = '00000000-0000-4000-8000-0000000000f2';
const C = '00000000-0000-4000-8000-0000000000f3';

function setup() {
  const db = createTestDatabase();
  return { db, repo: createContentFeedbackQueueRepository(db) };
}

describe('ContentFeedbackQueueRepository', () => {
  it('başta boştur', () => {
    const { repo } = setup();
    expect(repo.count()).toBe(0);
    expect(repo.peek()).toEqual([]);
  });

  it('geri bildirimleri eklenme sırasıyla, gövdesiyle birlikte döndürür', () => {
    const { repo } = setup();
    repo.enqueue({ id: B, reason: 'too_late' }, '2026-12-25T09:00:01.000Z');
    repo.enqueue({ id: A, reason: 'too_early' }, '2026-12-25T09:00:00.000Z');
    repo.enqueue({ id: C, reason: 'other' }, '2026-12-25T09:00:01.000Z');

    expect(repo.count()).toBe(3);
    expect(repo.peek()).toEqual([
      {
        id: A,
        payload: { id: A, reason: 'too_early' },
        enqueuedAt: '2026-12-25T09:00:00.000Z',
        attemptCount: 0,
        lastError: null,
      },
      expect.objectContaining({ id: B }),
      expect.objectContaining({ id: C }),
    ]);
    expect(repo.peek(1).map((entry) => entry.id)).toEqual([A]);
  });

  it('aynı kimlik ikinci kez eklenmez, ilk gövde kalır', () => {
    const { db, repo } = setup();
    repo.enqueue({ id: A, reason: 'too_early' }, '2026-12-25T09:00:00.000Z');
    repo.enqueue({ id: A, reason: 'other' }, '2026-12-25T10:00:00.000Z');

    expect(db.select().from(contentFeedbackQueue).all()).toHaveLength(1);
    expect(repo.peek()[0]?.payload).toEqual({ id: A, reason: 'too_early' });
  });

  it('başarısız denemeyi sayar ve son hatayı yazar', () => {
    const { repo } = setup();
    repo.enqueue({ id: A }, '2026-12-25T09:00:00.000Z');

    repo.markFailed(A, 'Sunucu hatası (500)');
    repo.markFailed(A, 'Sunucu hatası (503)');

    expect(repo.peek()[0]).toMatchObject({ attemptCount: 2, lastError: 'Sunucu hatası (503)' });
  });

  it('gönderileni siler, diğerleri kalır', () => {
    const { repo } = setup();
    repo.enqueue({ id: A }, '2026-12-25T09:00:00.000Z');
    repo.enqueue({ id: B }, '2026-12-25T09:00:01.000Z');

    repo.remove(A);
    repo.remove(C);

    expect(repo.peek().map((entry) => entry.id)).toEqual([B]);
  });
});
