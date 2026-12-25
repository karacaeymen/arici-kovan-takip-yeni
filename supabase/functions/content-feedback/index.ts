import { createRouter } from '../_shared/http/router.ts';
import { registerFeedbackRoute } from './routes/feedback.route.ts';

const app = createRouter('content-feedback');
registerFeedbackRoute(app);

Deno.serve(app.fetch);
