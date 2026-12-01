import * as Cloudflare from '@alchemy.run/cloudflare';
import * as Alchemy from 'alchemy';
import { Effect } from 'effect';

import { UploadFootprints } from './apps/api/src/footprints-upload.ts';
import Web from './apps/web/src/worker.server.ts';
import { refuseOtherAccounts } from './stacks/account.ts';

refuseOtherAccounts();

// The repo's app Stack. `infra:dev` runs it locally as stage dev,
// `infra:deploy` deploys stage prod, and so does the Deploy workflow once CI
// passes on main. The site's Worker also serves the API and hosts its Durable
// Objects (apps/web/src/worker.server.ts). Footprints upload only from a
// workstation that has built them: CI has none, so its deploys upload nothing.
export default Alchemy.Stack(
  'worldmap-paintball',
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const web = yield* Web;
    yield* UploadFootprints;
    return { web: web.url };
  }),
);
