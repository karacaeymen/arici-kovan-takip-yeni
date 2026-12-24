import { z } from 'zod';

import { requireUser } from '../../_shared/auth/require-user.ts';
import { AppError, notFound } from '../../_shared/http/errors.ts';
import { ok } from '../../_shared/http/response.ts';
import type { Router } from '../../_shared/http/router.ts';
import { parseParams } from '../../_shared/validation/parse.ts';
import {
  createDefaultForecastService,
  type ForecastService,
} from '../services/forecast.service.ts';

const paramsSchema = z.object({ apiaryId: z.uuid() });

/**
 * GET /weather-forecast/:apiaryId — arılığın konumu için hava tahmini (önbellekli).
 * Arılık kullanıcının kendi oturumuyla okunur: görünmüyorsa 404, konumu yoksa 422; sağlayıcıya
 * ulaşılamaz ve önbellekte kayıt da yoksa 503.
 */
export function registerForecastRoute(
  app: Router,
  makeService: (authorization: string) => ForecastService = createDefaultForecastService,
): void {
  app.get('/:apiaryId', async (c) => {
    const user = requireUser(c);
    const { apiaryId } = parseParams(c, paramsSchema);
    const outcome = await makeService(user.authorization).getForecast(apiaryId);
    switch (outcome.kind) {
      case 'ok':
        return ok(c, outcome.result);
      case 'apiary_not_found':
        throw notFound('Arılık bulunamadı.');
      case 'location_missing':
        throw new AppError('apiary_location_missing', 422, 'Arılığın konumu kayıtlı değil.');
      case 'unavailable':
        throw new AppError('weather_unavailable', 503, 'Hava durumu şu anda alınamıyor.');
    }
  });
}
