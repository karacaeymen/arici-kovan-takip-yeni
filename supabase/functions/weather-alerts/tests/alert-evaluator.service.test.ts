import { assertEquals } from '@std/assert';

import {
  type ApiaryAlert,
  composeMessage,
  evaluateApiary,
  localDate,
} from '../services/alert-evaluator.service.ts';
import { NOW, payload } from './fakes.ts';

const now = new Date(NOW);
const base = { apiaryId: 'a1', apiaryName: 'Yayla', fetchedAt: new Date('2027-04-10T09:00:00Z') };
const evaluate = (p: unknown, extra: Partial<typeof base> = {}) =>
  evaluateApiary({ ...base, ...extra, payload: p }, now);

Deno.test('eşik altında uyarı yok', () => {
  assertEquals(evaluate(payload()), { kind: 'evaluated', alerts: [] });
});

Deno.test('don, sıcak ve rüzgâr eşikleri dahil', () => {
  const result = evaluate(payload({ min: 0, max: 35, gust: 60 }));
  assertEquals(result.kind, 'evaluated');
  if (result.kind !== 'evaluated') return;
  assertEquals(
    result.alerts.map((a) => [a.kind, a.value, a.date]),
    [
      ['frost', 0, '2027-04-11'],
      ['heat', 35, '2027-04-11'],
      ['wind', 60, '2027-04-11'],
    ],
  );
});

Deno.test('eşiğin hemen yanı uyarı vermez; bilinmeyen değer engel değil', () => {
  assertEquals(evaluate(payload({ min: 0.1, max: 34.9, gust: 59.9 })), {
    kind: 'evaluated',
    alerts: [],
  });
  assertEquals(evaluate(payload({ min: null, max: null, gust: null })), {
    kind: 'evaluated',
    alerts: [],
  });
});

Deno.test('kışın don uyarısı verilmez, rüzgâr verilir', () => {
  const winter = payload({ min: -5, gust: 70 }, '2027-01-11');
  winter.daily[0]!.date = '2027-01-10';
  const result = evaluateApiary(
    { ...base, fetchedAt: new Date('2027-01-10T09:00:00Z'), payload: winter },
    new Date('2027-01-10T15:00:00Z'),
  );
  assertEquals(result.kind === 'evaluated' && result.alerts.map((a) => a.kind), ['wind']);
});

Deno.test('24 saatten eski, bozuk ya da yarını olmayan tahmin atlanır', () => {
  assertEquals(evaluate(payload({ min: -2 }), { fetchedAt: new Date('2027-04-09T14:59:00Z') }), {
    kind: 'skipped',
    reason: 'stale',
  });
  assertEquals(evaluate({ daily: 'x' }), { kind: 'skipped', reason: 'invalid' });
  assertEquals(evaluate(payload({ min: -2 }, '2027-04-12')), {
    kind: 'skipped',
    reason: 'no_tomorrow',
  });
});

Deno.test('yarın tahminin saat dilimine göre hesaplanır', () => {
  // UTC 22:30 Türkiye'de ertesi günün 01:30'u: "yarın" iki gün sonrası olur.
  assertEquals(localDate(new Date('2027-04-10T22:30:00Z'), 10800, 1), '2027-04-12');
  assertEquals(localDate(new Date('2027-04-10T20:59:00Z'), 10800, 1), '2027-04-11');
});

const alert = (kind: ApiaryAlert['kind'], name: string, value: number): ApiaryAlert => ({
  apiaryId: name,
  apiaryName: name,
  kind,
  value,
  date: '2027-04-11',
});

Deno.test('mesaj: türler sırayla, en ciddisi önce, fazlası +N', () => {
  assertEquals(composeMessage([]), null);
  const message = composeMessage([
    alert('heat', 'Ova', 36.4),
    alert('frost', 'A', -1),
    alert('frost', 'B', -3.6),
    alert('frost', 'C', 0),
    alert('frost', 'D', -2),
    alert('wind', 'Tepe', 65),
  ]);
  assertEquals(message, {
    title: 'Yarın için hava uyarısı',
    body: 'Don: B (-4 °C), D (-2 °C), A (-1 °C) +1. Kuvvetli rüzgâr: Tepe (65 km/sa). Aşırı sıcak: Ova (36 °C).',
  });
});
