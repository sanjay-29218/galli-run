# Galli Run feedback

Players can include a screenshot with a message. The game can capture a still frame or resize a picture they choose, paste or drop. One SQLite Durable Object keeps them, and `/inbox` shows them to the owner. The Worker is apart from the rooms in `../src`: its code cannot stop them. The account's daily allowance is still shared, see below.

## What is stored

The message, its kind, the name or contact if one was given, the place in the city, the picture level, the browser's name, the time, and the optional picture. Never the internet address: a hash of it with a random salt counts messages, is deleted after 24 hours, and the salt goes when the last one goes.

| Limit | Value |
|---|---|
| Text | 1,000 characters |
| Picture | 2 MB, WebP, JPEG or PNG by its first bytes |
| One address (IPv6: one /64 network) | 5 in an hour, 20 in 24 hours |
| Everyone together | `DAILY`, 200 in 24 hours |
| Total attachment storage | `MEDIA_MB`, 500 MB. The oldest go first, their words stay |
| Wrong passwords | 5 in an hour from one address, 100 in 24 hours from all |

The Worker rejects new video uploads, including from older clients. Existing clips remain available on demand until normal storage eviction or deletion. Refused messages that reach the store count too.

## Local check

`npm ci --prefix server` once, then `~/.local/bin/heavy node scripts/feedback-check.mjs` from the repository root (about 10 seconds, no account needed). The real page: build with `GALLI_OUT=checks/feedback/game.html`, then run `scripts/feedback-page.mjs` with the same variable. By hand, the game accepts `?feedback=http://127.0.0.1:PORT#qa`.

## Put it online

From this directory, with the owner's approval:

```sh
npm ci --prefix ..
../node_modules/.bin/wrangler login
../node_modules/.bin/wrangler deploy
../node_modules/.bin/wrangler secret put INBOX_PASSWORD
```

The last command asks for the password. Take a long random one: under 12 characters the inbox stays closed. A new password signs everyone out. Then check `/health` and `/inbox`, set `inbox` in [config.js](../../src/net/config.js) to the `https://` origin without a path, and rebuild the game. Players see "Send feedback" only from then on.

## Free plan, read on 29 December 2026

No payment card is needed for Durable Objects with SQLite. R2 has a larger free part, but asks for a subscription first.

| Allowance | Free plan | Source |
|---|---|---|
| Worker requests | 100,000 a day, whole account | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Processor time of a Worker | 10 ms a request (the object has 30 s) | the same, and [object limits](https://developers.cloudflare.com/durable-objects/platform/limits/) |
| Durable Object requests | 100,000 a day | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) |
| Rows read, rows written | 5 million, 100,000 a day | the same |
| Storage | 1 GB in one object, 5 GB in the account | the same, and object limits |
| One row or blob | 8 MB | object limits |

Past a daily limit Cloudflare answers with an error until 00:00 UTC and charges nothing. That would stop the rooms as well, because they use the same account. So the counters are held in memory, refused messages neither read nor write rows, and 200 full messages a day write about 3,000 rows. What code cannot prevent is someone calling either address 100,000 times in a day.

To move the pictures to R2, replace `put`, `get` and `drop` in [media.js](src/media.js).
