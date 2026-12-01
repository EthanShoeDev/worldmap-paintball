// The site's public hostname and the personal account's Cloudflare zone it
// lives in, shared by the Web Worker, which attaches the hostname as a custom
// domain, and stacks/github.ts, whose deploy token may change that zone's
// Worker routes.
export const SITE_ZONE = 'ethanshoe.dev';
export const SITE_HOST = `worldmap-paintball.${SITE_ZONE}`;
