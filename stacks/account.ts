import { ENV } from 'varlock/env';

// Never touch the work account. Credentials come from the alchemy profile and
// the state store is created before a Stack body runs, so every stack calls
// this at import time.
//
// GitHub Actions in this repository is the one exception: with CI set,
// alchemy reads no profile, only CLOUDFLARE_API_TOKEN and
// CLOUDFLARE_ACCOUNT_ID, which stacks/github.ts mints from the personal
// account.
const PERSONAL_PROFILE = 'personal';
const REPOSITORY = 'EthanShoeDev/worldmap-paintball';

/** Throws unless alchemy will deploy with the personal Cloudflare account. */
export const refuseOtherAccounts = () => {
  // oxlint-disable-next-line env-access/no-raw-env-access -- set by the Actions runner, so not in .env.schema
  const { CI, GITHUB_ACTIONS, GITHUB_REPOSITORY } = process.env;
  if (
    CI === 'true' &&
    GITHUB_ACTIONS === 'true' &&
    GITHUB_REPOSITORY === REPOSITORY
  ) {
    return;
  }
  if (ENV.ALCHEMY_PROFILE !== PERSONAL_PROFILE) {
    throw new Error(
      `Refusing to run: ALCHEMY_PROFILE is '${ENV.ALCHEMY_PROFILE ?? ''}', expected '${PERSONAL_PROFILE}' (your personal Cloudflare account). Set it in .env.local.`,
    );
  }
};
