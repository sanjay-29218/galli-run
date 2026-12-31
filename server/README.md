# Galli Run rooms

The game runs offline with an empty server address. The Worker routes each private link to one SQLite Durable Object. It keeps up to eight hibernatable sockets. Each socket carries its own identity, movement, rate history and a copy of the room sky. Only the next silence deadline uses durable storage. The last departure clears the alarm and room state.

## Local check

With Node 22.19 or newer, run `npm ci --prefix server` from the repository root, then `~/.local/bin/heavy node scripts/net-check.mjs`. The check starts local Wrangler with an isolated temporary home. It needs no Cloudflare account. Allow about 42 seconds for the silence check.

For manual QA, the game accepts `?net=ws://127.0.0.1:PORT#qa` with a local server running. Ordinary room links cannot select a server.

## Pokhara boats

Release the room Worker before the Pokhara page. New Pokhara clients request `boats=1` alongside `fleet=1` and `swim=1`. They only send a boat after the server echoes `boats: 1` in the welcome message. An older server still works, with a seated or idle player in place of the boat.

The v1 movement payload remains 22 bytes. Boat rides append to the ride table beginning at 38. Pitch carries signed effort, roll carries heel and speed retains its sign. Older clients receive a converted copy on both live delivery and late join. The room keeps the original for other boat clients. Kathmandu does not negotiate this extension.

## Deploy

Online since 28 December 2026 at `galli-run-rooms.kurakani.workers.dev`, with the owner's approval, on the free plan. The free daily limits are shared with the owner's other Worker on that account. Right after the very first deployment, rooms answered 500 for about a minute. To update it, run these from this directory.

```sh
npm ci
npx wrangler login
npx wrangler deploy
```

Check the deployed HTTPS `/health` endpoint. Set `deployed` in [config.js](../src/net/config.js) to the corresponding `wss://` origin and rebuild the game. Do not include a path.

## Free-plan budget

At the [WebSocket billing ratio](https://developers.cloudflare.com/durable-objects/platform/pricing/) of 20 incoming messages per request, continuous movement costs at most 30 requests per player per minute. Standing still costs about 0.3. Allow extra requests for connections, greetings, quick chat, sky changes and [room alarms](https://developers.cloudflare.com/durable-objects/api/alarms/). Duration depends on how long each room is active and ineligible for hibernation. The local check reports estimates, not account usage.
