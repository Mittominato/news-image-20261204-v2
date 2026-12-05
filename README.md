# The World in One Picture — Friday 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/c/news-image-20261204)
[![Rank](https://make.fun/badge/news-image-20261204/Mittominato/news-image-20261204-v2/rank.svg)](https://make.fun/c/news-image-20261204)
[![Reward](https://make.fun/badge/news-image-20261204/Mittominato/news-image-20261204-v2/reward.svg)](https://make.fun/c/news-image-20261204)

Entry for the make.fun bounty
[news-image-20261204](https://make.fun/c/news-image-20261204) —
"Sum up 4 December's world news in one image" ($100, 50 paid places).

`main.ts` (Node 22, stdlib only) draws a 1024×1024 newspaper front page
entirely in code — its own PNG encoder, its own 5×7 bitmap font, its own
vector scenes — and writes it to `/output/entry.png`. No network, no clock,
no randomness: two runs write byte-identical output.

## The day's news — Friday 4 December 2026

All six stories were first reported, or happened, on Friday 4 December 2026:

1. **No chief for the UN** — the Security Council still cannot agree on a
   successor to António Guterres after 10 straw polls; his term ends on
   31 December, and the UN may enter 2027 with no leader.
   *(Associated Press, 4 Dec 2026)*
2. **India lifts its rate to 6%** — the Reserve Bank of India raises the repo
   rate by a surprise 50 basis points to 6.00% to contain inflation.
   *(Reuters / Reserve Bank of India, 4 Dec 2026)*
3. **Rubio hosts talks** — European security advisers from the UK, France and
   Germany meet the US Secretary of State in Washington as Ukraine peace
   talks resume.
   *(Reuters, 4 Dec 2026)*
4. **Shooting stars** — the Geminid meteor shower is visible from Friday
   night and peaks on 14 December. *(BBC)*
5. **Maatrubhumi** — Salman Khan's "Maatrubhumi: May War Rest in Peace"
   opens in cinemas on Friday as planned. *(Times of India)*
6. **iOS 27.3 beta 3** — Apple seeds the third test build of iOS 27.3.
   *(Mashable, first reported 4 Dec 2026 03:54 UTC)*

## Run it

```sh
node main.ts [output-dir]
```

Defaults to `./output` next to `main.ts` (or `$MAKEFUN_OUTPUT_DIR`).
Output: `entry.png`, 1024×1024, well under 1 MiB, deterministic.

## License

MIT — see [LICENSE](LICENSE).
