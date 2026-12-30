# Listening notes

Each 20-second pair uses the same seeded mix with the radio off. Idle lasts two seconds, acceleration six, then cruise to 13 seconds, lift, brake and stop. The full test also repeats in first person with a held throttle. The MP3s contain the first pass. The fight clip repeats a combination, miss, block and fall with different takes.

The table compares the original build at `74b3102` with the revised mix after merging the radio and town sounds. Each pair reads **old → new**. Levels are mono fold-down RMS in dBFS. Pull covers seconds 3–8, cruise 10–13, held 30–33. Bright is 2–5 kHz during cruise. Modulation is the 20–150 Hz component of the 2 ms RMS envelope relative to its mean, a roughness proxy. Tone is the longest run in seconds with more than 35% of the power in one 4 Hz bin within 8 Hz of the previous peak.

| Vehicle | Pull | Cruise | Held | Bright | Modulation at cruise | Tone (s) |
|---|---:|---:|---:|---:|---:|---:|
| bus | -25.6 → -25.7 | -28.3 → -32.4 | -24.6 → -36.1 | -52.4 → -54.4 | 0.29 → 0.26 | 0.250 → 0.375 |
| cycle | -35.5 → -33.1 | -32.9 → -37.8 | -33.1 → -37.9 | -40.8 → -48.1 | 0.22 → 0.23 | 0.000 → 0.000 |
| electric | -27.3 → -29.9 | -27.4 → -33.4 | -25.8 → -34.7 | -41.3 → -53.9 | 0.19 → 0.22 | 0.250 → 0.000 |
| gorkha | -23.5 → -24.0 | -23.1 → -28.6 | -21.8 → -30.7 | -40.8 → -45.9 | 0.22 → 0.22 | 0.875 → 0.000 |
| jeep | -25.4 → -25.8 | -27.0 → -30.7 | -24.0 → -34.8 | -45.8 → -47.9 | 0.24 → 0.24 | 0.250 → 0.000 |
| micro | -25.4 → -25.8 | -27.6 → -31.2 | -24.5 → -35.7 | -49.0 → -50.8 | 0.26 → 0.26 | 0.250 → 0.000 |
| moto | -23.0 → -23.4 | -22.5 → -28.1 | -21.3 → -30.0 | -39.0 → -44.3 | 0.22 → 0.22 | 0.000 → 0.000 |
| scooter | -26.9 → -24.0 | -26.3 → -30.4 | -25.7 → -32.1 | -42.9 → -52.5 | 0.23 → 0.27 | 0.000 → 0.375 |
| sedan | -29.3 → -26.8 | -28.5 → -31.1 | -27.5 → -35.0 | -40.6 → -47.2 | 0.18 → 0.22 | 0.250 → 0.250 |
| taxi | -29.6 → -26.8 | -29.1 → -31.4 | -28.0 → -35.7 | -41.0 → -48.1 | 0.19 → 0.22 | 0.250 → 0.250 |
| tempo | -27.9 → -29.2 | -30.2 → -35.9 | -27.5 → -38.3 | -39.9 → -59.5 | 0.16 → 0.27 | 1.250 → 0.000 |
| tipper | -25.6 → -25.7 | -28.3 → -32.4 | -24.6 → -36.1 | -52.4 → -54.4 | 0.29 → 0.26 | 0.250 → 0.375 |

## Comparison with the field takes

Band power as a percentage of total power in the accelerating mix and the nearest available recording. Bands are 25–150, 150–500, 500–2000 and 2000–5000 Hz. The real recordings are the project's own licensed excerpts and also contribute to the mix. This makes them useful timbre guides. Independent reference drives would be a stronger test. The diesel van stands in for the jeep and microbus. The electric take concentrates its power near 7.8 kHz, which the mix deliberately attenuates.

| Vehicle | Field take | Recording (%) | Mix (%) | Shift dips (dB) |
|---|---|---|---|---|
| bus | busRev | 5.3 / 88.5 / 6.2 / 0.0 | 39.9 / 49.0 / 10.4 / 0.2 | 7.0, 6.7, 3.4, 5.0 |
| cycle | chain | 0.3 / 1.9 / 31.7 / 47.9 | 4.0 / 8.0 / 54.1 / 33.7 | — |
| electric | tempo | 0.1 / 0.4 / 0.6 / 0.6 | 4.9 / 57.9 / 36.8 / 0.2 | — |
| gorkha | classicRev | 71.1 / 21.4 / 7.1 / 0.3 | 73.8 / 18.1 / 7.7 / 0.2 | 6.6, 6.7, 6.1, 4.7 |
| jeep | diesel | 21.3 / 41.1 / 31.3 / 4.8 | 18.7 / 64.9 / 15.7 / 0.3 | 6.2, 7.2, 3.8, 2.7 |
| micro | diesel | 21.3 / 41.1 / 31.3 / 4.8 | 13.4 / 73.8 / 12.1 / 0.2 | 8.7, 7.1, 6.4, 3.8 |
| moto | bikeRev | 16.1 / 75.6 / 5.3 / 2.4 | 13.5 / 76.2 / 9.5 / 0.4 | 5.7, 5.9, 6.2, 3.9 |
| scooter | vespaRev | 52.5 / 32.0 / 11.2 / 3.0 | 71.6 / 20.7 / 7.0 / 0.4 | — |
| sedan | petrolRev | 6.5 / 43.1 / 27.5 / 14.1 | 33.1 / 47.8 / 16.0 / 2.6 | 7.7, 7.2, 5.0, 4.1 |
| taxi | petrolRev | 6.5 / 43.1 / 27.5 / 14.1 | 13.4 / 68.3 / 15.0 / 2.5 | 7.2, 9.6, 4.8, 4.9 |
| tempo | tempo | 0.1 / 0.4 / 0.6 / 0.6 | 4.2 / 64.4 / 31.1 / 0.2 | — |
| tipper | busRev | 5.3 / 88.5 / 6.2 / 0.0 | 39.9 / 49.0 / 10.4 / 0.2 | 7.0, 6.7, 3.4, 5.0 |

## Why combine the two layers?

In the merged build, I silenced either the engine recordings (`LAYER=model`) or the firing pulses (`LAYER=recording`), keeping the same drive, road, wind and town with the radio off. These are differences in RMS from pull to cruise, in dB. Higher values mean a larger drop in level at cruise.

| Vehicle | Pulses only | Recordings only |
|---|---:|---:|
| Taxi | 3.9 | 0.7 |
| Sport bike | 3.9 | 0.6 |
| Scooter | 6.3 | 1.1 |
| Bus | 5.9 | 4.1 |

The taxi's pulses gave the revs more range but had only 10% of pull power at 500–2000 Hz. The recording layer had 33% in that band. The pulse model also put 54% of bus power below 150 Hz, compared with 11% using recordings. The blend keeps the shift response and some of the recorded mechanical detail. The bus remains bassier than the field take. The scooter still needs a listening check for a short steady note. Modulation rose on some vehicles, particularly the tempo, even as the persistent high note went away.

With `PHONE=1 NOPACK=1`, the taxi and bus peaked at 11 simultaneous buffer sources each, the sport bike and scooter at eight. Field packs were missing in this test. The base foley and voices were available.

The merged 40-second Node drives peaked at 7–15 simultaneous buffer sources and took 2.19–4.09 seconds of process CPU each on the shared server. This includes the JS mixer and the offline renderer. It does not isolate the browser audio thread. No drive clipped or exceeded the click thresholds. The largest sample step was 0.096, and the longest dominant tone lasted 0.375 seconds.

## Performance

On a second pass with Node 24, subtracting main thread CPU from process CPU over each 40-second drive left 3.13 seconds for the taxi, 3.79 for the bus, 2.86 for the sport bike and 2.33 for the scooter. That bounds the offline render thread at 5.8–9.5% of one core, including overhead from other threads.

In Chromium, preparing the two worker batches took 2.10 seconds. The check measured 23.06 MB of decoded audio in phone mode and 56.82 MB on desktop. The 308-second drive with radio and nearby traffic peaked at 126 tracked nodes and ended with 21. Its main-thread update time **failed** the 0.1 ms limit on the shared server, averaging 0.432 ms initially and 0.401 ms after trimming redundant automation. This is elapsed time and includes scheduling delays. The limit is unchanged.

## Reproduce

Run `node scripts/drive-sound-check.mjs checks/drives`, then `python3 scripts/drive-spectrum.py checks/drives --check`. This needs Node 22+, FFmpeg and NumPy. Set `AUDIO_ROOT` to the root of a baseline source tree for the old mix and omit `--check` when measuring that baseline. The JSON written next to the WAVs includes per-second modulation and RMS. See `assets/CREDITS.md` for the original recordings and licences.

The new mix measures −47.8 dBFS for a stone footstep and −21.6 dBFS for a speaking voice. In 90 ms contact windows the swings average −38.0, blocks −26.2, fists −23.5, finishing kicks −19.2 and falls −21.9 dBFS. Measurements can catch discontinuities, clipping and narrow tones. Only listening can establish whether the timbres are convincing and stay comfortable over a long drive.
