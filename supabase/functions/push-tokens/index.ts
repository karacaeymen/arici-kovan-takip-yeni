import { createRouter } from '../_shared/http/router.ts';
import { registerRegisterRoute } from './routes/register.route.ts';
import { registerUnregisterRoute } from './routes/unregister.route.ts';

const app = createRouter('push-tokens');
registerRegisterRoute(app);
registerUnregisterRoute(app);

Deno.serve(app.fetch);
