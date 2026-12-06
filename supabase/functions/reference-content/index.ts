import { createRouter } from '../_shared/http/router.ts';
import { registerContentRoute } from './routes/content.route.ts';
import { registerManifestRoute } from './routes/manifest.route.ts';

// Sıra önemli: `/manifest`, `/:table`'dan önce kaydedilir.
const app = createRouter('reference-content');
registerManifestRoute(app);
registerContentRoute(app);

Deno.serve(app.fetch);
