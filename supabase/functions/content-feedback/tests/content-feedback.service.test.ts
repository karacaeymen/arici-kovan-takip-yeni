import { assertEquals, assertRejects } from '@std/assert';

import { createFixedClock } from '../../_shared/clock.ts';
import type { FeedbackRepository, FeedbackRow } from '../repositories/feedback.repository.ts';
import {
  createContentFeedbackService,
  type FeedbackInput,
} from '../services/content-feedback.service.ts';

const input: FeedbackInput = {
  id: '00000000-0000-4000-8000-0000000000f1',
  contentType: 'rule',
  contentKey: 'spring-check',
  reason: 'too_early',
  comment: 'Bizde mart sonunda yapılır',
  climateProfileCode: 'karadeniz_dogu',
  suggestedOn: '2027-03-01',
  createdAt: '2026-12-25T09:00:00.000Z',
};

function setup(insert?: FeedbackRepository['insert']) {
  const rows: FeedbackRow[] = [];
  const repository: FeedbackRepository = {
    insert:
      insert ??
      ((row) => {
        rows.push(row);
        return Promise.resolve();
      }),
  };
  const clock = createFixedClock('2026-12-25T10:00:00.000Z');
  return { rows, clock, service: createContentFeedbackService({ repository, clock }) };
}

Deno.test('kaydı veritabanı sütunlarına çevirip yazar', async () => {
  const { rows, service } = setup();
  assertEquals(await service.record(input), { kind: 'recorded', id: input.id });
  assertEquals(rows, [
    {
      id: input.id,
      content_type: 'rule',
      content_key: 'spring-check',
      reason: 'too_early',
      comment: 'Bizde mart sonunda yapılır',
      climate_profile_code: 'karadeniz_dogu',
      suggested_on: '2027-03-01',
      created_at: '2026-12-25T09:00:00.000Z',
    },
  ]);
});

Deno.test('kuyrukta beklemiş eski kayıt kabul edilir', async () => {
  const { rows, service } = setup();
  const result = await service.record({ ...input, createdAt: '2026-10-01T09:00:00.000Z' });
  assertEquals(result.kind, 'recorded');
  assertEquals(rows.length, 1);
});

Deno.test('bir güne kadar ileri saat kabul edilir, fazlası reddedilir ve yazılmaz', async () => {
  const { rows, service } = setup();
  assertEquals(
    (await service.record({ ...input, createdAt: '2026-12-26T10:00:00.000Z' })).kind,
    'recorded',
  );
  assertEquals(await service.record({ ...input, createdAt: '2026-12-26T10:00:01.000Z' }), {
    kind: 'created_in_future',
  });
  assertEquals(rows.length, 1);
});

Deno.test('veritabanı hatası yukarı iletilir', async () => {
  const { service } = setup(() => Promise.reject(new Error('content_feedback yazılamadı')));
  await assertRejects(() => service.record(input), Error, 'yazılamadı');
});
