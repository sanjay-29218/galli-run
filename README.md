# Galli Run

An open-world browser game set in the real Kathmandu Valley and Pokhara. Streets and building footprints come from OpenStreetMap, with detailed models of famous places such as Swayambhunath, Boudhanath, Pashupatinath and the Durbar Squares.

Walk, ride, drive or fly, take jobs, and explore the city by day or at night, alone or with up to seven friends through a private link. Each city builds into an offline HTML file. Keep both files together to travel between them.

**Content note:** the game has fighting, blood and Nepali swearing. Blood and voices can be turned off in Settings.

## Play

**[Play at gallirun.com](https://gallirun.com/)** (about 25 MB to load, best on a computer). The [Cloudflare Pages address](https://gallirun.pages.dev/) also works.

To build it yourself, you need [Node.js](https://nodejs.org).

```sh
npm ci
npm run build
```

Then open `dist/Galli-Run.html` or `dist/Galli-Run-pokhara.html` in a browser. Choose a city and use Change to pick a starting place, hour and weather. The pause menu offers a bus to the other city. The online version lives in `dist/site/`. `npm test` runs the quick checks.

## Controls

| Key | Action |
| --- | --- |
| W A S D or arrows | Move and steer |
| Mouse | Look around (V gives the cursor back) |
| Shift / Space | Sprint / jump or hand brake |
| E | Get on, in or off |
| F | Start the job here |
| J / K / L / Q | Punch / kick / block / dodge |
| H / G | Horn / radio |
| M / T / O | Map / auto-run / photo mode |
| X | Test flight (local copy only) |

## Credits

In the game, open **Settings → Credits** from the title or pause menu for “Where the city comes from”.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. People, props, textures, sounds, terrain and voices are listed with their licences in [assets/CREDITS.md](assets/CREDITS.md).

[HANDOFF.md](HANDOFF.md) and [ENGINE.md](ENGINE.md) explain how the code works.

## Licence

The code is under the [MIT License](LICENSE). Map data, terrain, building heights, models, sounds, fonts and voices from other sources keep their own licences, listed in [assets/CREDITS.md](assets/CREDITS.md).
