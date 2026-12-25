import { createRouter } from '../_shared/http/router.ts';
import { registerDeleteAccountRoute } from './routes/delete-account.route.ts';

const app = createRouter('delete-account');
registerDeleteAccountRoute(app);

Deno.serve(app.fetch);
