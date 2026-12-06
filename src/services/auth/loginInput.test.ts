import { normalizeEmail, normalizeOtpCode } from './loginInput';

describe('normalizeEmail', () => {
  it.each([
    ['ali@ornek.com', 'ali@ornek.com'],
    ['  Ali@Ornek.COM ', 'ali@ornek.com'],
    ['ali.veli+ari@posta.ornek.com.tr', 'ali.veli+ari@posta.ornek.com.tr'],
  ])('%j → %s', (input, expected) => {
    expect(normalizeEmail(input)).toBe(expected);
  });

  it.each([
    '',
    'ali',
    'ali@',
    '@ornek.com',
    'ali@ornek',
    'ali@ornek.c',
    'ali veli@ornek.com',
    'a@b@c.com',
  ])('%j geçersizdir', (input) => {
    expect(normalizeEmail(input)).toBeNull();
  });
});

describe('normalizeOtpCode', () => {
  it('6 rakamı kabul eder, boşlukları atar', () => {
    expect(normalizeOtpCode('123456')).toBe('123456');
    expect(normalizeOtpCode(' 123 456 ')).toBe('123456');
  });

  it.each(['12345', '1234567', '12a456', ''])('%j geçersizdir', (input) => {
    expect(normalizeOtpCode(input)).toBeNull();
  });
});
