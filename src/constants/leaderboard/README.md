# Leaderboard

`leaderboard-<YYYY-MM-DD>.json` is the leaderboard, named with the date it was
generated. `index.ts` imports it as the `LEADERBOARD` constant, so it is part of
the app and shows with no loading. The leaderboard page reads it directly
(through `src/lib/leaderboard.ts`), `GET /api/leaderboard` serves it to others,
and the ratings shown after a vote come from it. `schema.json` describes it.

## Shape

```
status    "illustrative" (simulated votes) or "measured" (real votes)
note      one sentence the leaderboard page shows when status is illustrative
generated when it was generated, UTC (YYYY-MM-DDTHH:MM:SSZ); shown on the page
method    { rating: "elo", initial: 1000, k: 16, minVotes: 5 }
services
  mt | asr | tts                       service id, src/constants/services.ts
    domains
      all | <domain id>                src/constants/domains.ts
        <scope>                        which languages the board covers
          votes                        votes counted
          rows: [{ model, rating, votes, wins, comparisons, firstPlace, avgScore }]
```

Scopes are the leaderboard's language filters:

| Service     | Scope          | Leaderboard filter         |
| ----------- | -------------- | -------------------------- |
| Translation | `*:*`          | any language → any         |
|             | `en:*`, `*:sw` | from English, into Swahili |
|             | `en:sw`        | English → Swahili          |
| ASR, TTS    | `*`            | overall                    |
|             | `sw`           | Swahili                    |

`rows` holds only models with at least one vote in that board, best first,
and `model` is an id from `src/constants/models.ts`. The API adds the model's name,
organisation and license from there, marks models with fewer than `minVotes`
votes as provisional, and lists the service's other models last with no votes.
A view with no board (no votes yet) shows every model unranked.

## Building it

Don't edit the numbers by hand. Each build writes a new
`leaderboard-<today>.json`, removes the previous one and points the import in
`index.ts` at the new file; redeploy the app to publish it. Build it with the app's own Elo code
(`computeLeaderboard` in `src/lib/ratings.ts`):

```
npm run build:leaderboard                               illustrative, from simulated votes
npm run build:leaderboard -- --votes data/votes.jsonl   measured, from the real vote ledger
npm run check:leaderboard                               check it against the app
```

The illustrative build simulates 12,000 seeded votes (the same numbers every
run) over the sample dataset's 15 languages: translation from English, and ASR
and TTS where those languages are offered. They do not measure any model.

The check confirms that services, domains, languages and model ids exist,
that language pairs are offered, and that the numbers add up and are sorted.
