import { createRouter } from '../_shared/http/router.ts';
import { registerWebhookRoute } from './routes/webhook.route.ts';

const app = createRouter('revenuecat-webhook');
registerWebhookRoute(app);

Deno.serve(app.fetch);
