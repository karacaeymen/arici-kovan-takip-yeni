import { contentFeedbackInputSchema, contentKeyOf, toFeedbackPayload } from './content-feedback';

const ID = '00000000-0000-4000-8000-0000000000f1';
const T0 = '2026-12-25T09:00:00.000Z';

describe('contentFeedbackInputSchema', () => {
  it('kural önerisi için tam formu kabul eder', () => {
    expect(
      contentFeedbackInputSchema.parse({
        content: { type: 'rule', ruleId: 'spring-check' },
        reason: 'too_early',
        comment: '  Bizde mart sonunda yapılır ',
        climateProfileCode: 'karadeniz_dogu',
        suggestedOn: '2027-03-01',
      }),
    ).toEqual({
      content: { type: 'rule', ruleId: 'spring-check' },
      reason: 'too_early',
      comment: 'Bizde mart sonunda yapılır',
      climateProfileCode: 'karadeniz_dogu',
      suggestedOn: '2027-03-01',
    });
  });

  it('isteğe bağlı alanlar boşsa null olur; boşluk olan not null olur', () => {
    for (const comment of [undefined, null, '', '   ']) {
      expect(
        contentFeedbackInputSchema.parse({
          content: { type: 'reference_item', table: 'nectar_flows', code: 'kekik' },
          reason: 'not_applicable',
          comment,
        }),
      ).toEqual({
        content: { type: 'reference_item', table: 'nectar_flows', code: 'kekik' },
        reason: 'not_applicable',
        comment: null,
        climateProfileCode: null,
        suggestedOn: null,
      });
    }
  });

  it.each([
    ['kural kimliği kebab-case değil', { content: { type: 'rule', ruleId: 'Spring Check' } }],
    ['bilinmeyen içerik türü', { content: { type: 'video', ruleId: 'spring-check' } }],
    ['referans kodu yok', { content: { type: 'reference_item', table: 'nectar_flows' } }],
    [
      'referans tablosu adı geçersiz',
      { content: { type: 'reference_item', table: 'Nectar', code: 'kekik' } },
    ],
    ['bilinmeyen neden', { reason: 'wrong' }],
    ['not 500 karakterden uzun', { comment: 'a'.repeat(501) }],
    ['iklim profili yerine konum', { climateProfileCode: '39.9,32.9' }],
    ['geçersiz gün', { suggestedOn: '2027-13-01' }],
  ])('reddeder: %s', (_name, override) => {
    const base = { content: { type: 'rule', ruleId: 'spring-check' }, reason: 'too_late' };
    expect(contentFeedbackInputSchema.safeParse({ ...base, ...override }).success).toBe(false);
  });

  it('500 karakterlik not kabul edilir', () => {
    const parsed = contentFeedbackInputSchema.parse({
      content: { type: 'rule', ruleId: 'spring-check' },
      reason: 'other',
      comment: 'a'.repeat(500),
    });
    expect(parsed.comment).toHaveLength(500);
  });
});

describe('contentKeyOf', () => {
  it('kuralda kural kimliği, referans öğesinde tablo:kod', () => {
    expect(contentKeyOf({ type: 'rule', ruleId: 'varroa-treatment' })).toBe('varroa-treatment');
    expect(contentKeyOf({ type: 'reference_item', table: 'nectar_flows', code: 'kekik' })).toBe(
      'nectar_flows:kekik',
    );
  });
});

describe('toFeedbackPayload', () => {
  const feedback = contentFeedbackInputSchema.parse({
    content: { type: 'rule', ruleId: 'spring-check' },
    reason: 'too_early',
    suggestedOn: '2027-03-01',
  });

  it('sunucu kaydını kurar', () => {
    expect(toFeedbackPayload(feedback, ID, T0)).toEqual({
      id: ID,
      contentType: 'rule',
      contentKey: 'spring-check',
      reason: 'too_early',
      comment: null,
      climateProfileCode: null,
      suggestedOn: '2027-03-01',
      createdAt: T0,
    });
  });

  it('geçersiz kimlik ya da zaman damgası hata verir', () => {
    expect(() => toFeedbackPayload(feedback, 'abc', T0)).toThrow();
    expect(() => toFeedbackPayload(feedback, ID, '2026-12-25 09:00')).toThrow();
  });
});
