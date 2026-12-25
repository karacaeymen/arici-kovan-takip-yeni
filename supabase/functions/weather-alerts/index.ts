import { createRouter } from '../_shared/http/router.ts';
import { registerRunRoute } from './routes/run.route.ts';

const app = createRouter('weather-alerts');
registerRunRoute(app);

Deno.serve(app.fetch);
