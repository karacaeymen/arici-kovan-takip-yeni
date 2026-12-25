import { z } from 'zod';

/**
 * Ortam değişkenleri tek yerden, zod ile doğrulanarak okunur.
 * SUPABASE_* değerlerini Supabase Edge Runtime otomatik verir; yerelde `supabase start` sağlar.
 */
const configSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  APP_ENV: z.enum(['local', 'dev', 'prod']).default('local'),
  APP_VERSION: z.string().default('0.0.0'),
  // Hava tahmini (T5.1): sağlayıcı adı (`weather-forecast/providers/weather-provider.ts` kaydındaki
  // adlardan biri) ve önbellek süresi (dakika).
  WEATHER_PROVIDER: z.string().min(1).default('open-meteo'),
  WEATHER_CACHE_TTL_MINUTES: z.coerce.number().int().min(1).max(1440).default(60),
  // Zamanlanmış işlerin (pg_cron, T5.6) gizli anahtarı. Yoksa cron uçları her isteği reddeder;
  // uzunluk kontrolü `auth/require-cron-secret.ts`'tedir (kısa değer bütün fonksiyonları düşürmesin).
  CRON_SECRET: z.string().optional(),
  // RevenueCat webhook'unun `Authorization` başlığı (T6.2). Değer yalnızca Supabase gizli
  // değerlerindedir; tanımlı değilse webhook 503 döner.
  REVENUECAT_WEBHOOK_AUTH: z.string().min(16).optional(),
});

export type Config = z.infer<typeof configSchema>;

let cached: Config | undefined;

export function getConfig(env: Record<string, string | undefined> = Deno.env.toObject()): Config {
  if (cached) return cached;
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Eksik veya geçersiz ortam değişkenleri: ${missing}`);
  }
  cached = result.data;
  return cached;
}
