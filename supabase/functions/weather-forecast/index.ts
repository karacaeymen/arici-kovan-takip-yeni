import { createRouter } from '../_shared/http/router.ts';
import { registerForecastRoute } from './routes/forecast.route.ts';

const app = createRouter('weather-forecast');
registerForecastRoute(app);

Deno.serve(app.fetch);
