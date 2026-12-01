import * as Cloudflare from '@alchemy.run/cloudflare';
import * as GitHub from '@alchemy.run/github';
import * as Alchemy from 'alchemy';
import { Effect, Layer, Redacted } from 'effect';

import { refuseOtherAccounts } from './account.ts';
import { SITE_ZONE } from './constants.ts';

refuseOtherAccounts();

// The credentials the Deploy workflow (.github/workflows/deploy.yml) deploys
// alchemy.run.ts with, as this repository's Actions secrets. It is its own
// Stack because CI must not deploy it: minting a token takes more than the
// token may do. `bun run infra:github` deploys it from a workstation, once and
// again to change the token's permissions. Its GitHub access is the alchemy
// profile's (`alchemy profile edit --add GitHub`, then `gh auth login` with
// the `repo` scope), and its Cloudflare login must be an API token with API
// Tokens Write (or the Global API Key): Cloudflare's OAuth scopes can't mint
// tokens.
const owner = 'EthanShoeDev';
const repository = 'worldmap-paintball';

export default Alchemy.Stack(
  'worldmap-paintball-github',
  {
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { accountId } = yield* yield* Cloudflare.CloudflareEnvironment;
    // Read only: its id scopes the token's zone policy.
    const zone = yield* Cloudflare.Zone.findZoneByName({
      accountId,
      name: SITE_ZONE,
    }).pipe(
      Effect.orDie,
      Effect.filterOrElse(
        (found) => found !== undefined,
        () => Effect.die(`No zone ${SITE_ZONE} in account ${accountId}`),
      ),
    );
    // A missing permission fails a CI deploy with a permission error.
    const token = yield* Cloudflare.ApiToken.AccountApiToken('DeployToken', {
      name: 'worldmap-paintball deploy (GitHub Actions)',
      accountId,
      policies: [
        {
          effect: 'allow',
          permissionGroups: [
            // The Web Worker, its Durable Objects and rate limit binding.
            'Workers Scripts Write',
            // The footprints bucket.
            'Workers R2 Storage Write',
            // Cloudflare.state() binds its bearer token from the account's
            // Secrets Store on each run: Read is not enough.
            'Secrets Store Write',
          ],
          resources: { [`com.cloudflare.api.account.${accountId}`]: '*' },
        },
        {
          effect: 'allow',
          permissionGroups: [
            // To attach the site's custom domain to the Worker.
            'Workers Routes Write',
            // alchemy finds the zone by name (`GET /zones?name=`).
            'Zone Read',
          ],
          resources: { [`com.cloudflare.api.account.zone.${zone.id}`]: '*' },
        },
      ],
    });
    yield* GitHub.Secret('CloudflareApiToken', {
      owner,
      repository,
      name: 'CLOUDFLARE_API_TOKEN',
      value: token.value,
    });
    yield* GitHub.Secret('CloudflareAccountId', {
      owner,
      repository,
      name: 'CLOUDFLARE_ACCOUNT_ID',
      value: Redacted.make(accountId),
    });
    return { tokenId: token.tokenId };
  }),
);
