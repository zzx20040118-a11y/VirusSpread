# STRAIN

**Every Spread Meets Resistance.**

A browser-based playtest simulator for an asymmetric tabletop strategy game for four players: one Spread and three Resistance players.

Open `index.html` in a browser to play on one device. Resistance only sees the active player's map; Spread sees the stitched map. At setup, click two port cells on different maps to make a link; repeat with two unused ports to connect all three maps.

## Voice and tutorial

Open 语音房间 and create a Jitsi room. Copy its invite link for other players. The first participant signs in as moderator. The room starts audio-only and muted. Use the standalone window if the browser blocks embedded microphone access. Voice works across devices. Board actions take place on the device running the game. Open 玩法教程 for a five-step walkthrough.

## AI players

Use the player selectors at the top of the screen to set any of the four seats to human or AI. The selectors stay visible with a saved game and can be changed at any time. AI seats act automatically after a short pause. The Spread bot chooses the stitched exits and seed routes; Resistance bots search locally using visible infection clues, remember clear searches, and clear public infections. Resistance bots do not inspect hidden seeds to choose a search. This is a local heuristic bot, so no API key or network connection is needed. You can also set every seat to AI to watch a full game.

## Tabletop setup and turns

Pass the device to reveal four shuffled role screens privately. Each Resistance player then draws a different island, reports its name, and selects a face-down calendar slot. All nine cards are dealt once before any reveal. Resistance 1 chooses day 2–4 (green), Resistance 2 day 5–7 (yellow), and Resistance 3 day 8–10 (blue). Only the three selected cards trigger. Bots choose uniformly within their own window. After seeds mature, evaluate each matching tile using its public infection status at the start of weather. Green lasts until yellow begins. Yellow stays active through day 10 alongside blue. The search bans on Rainstorm and Quicksand apply only on their reveal day. Each qualifying yellow tile lets each Resistance player take one optional local weather action that round. See [the weather reference and AI results](weather-card-validation.md). Spread privately links exactly two pairs of ports to connect all three islands and plants two hidden seeds on distinct cells.

On days 2–10, surviving seeds become public before weather resolves. The log records the island and Zone. Spread can sow from up to two different public sources, then chain manual seeds from adjacent infections or seeds. Manual limits are 2 on day 2, 3 on days 3–6, 4 on days 7–8 and 5 on days 9–10.

Resistance may communicate freely. Each round gives each player 1 personal AP and the team 3 shared AP. Search costs 1 and clear costs 2 before weather effects. Each successful clear grants its player +1 personal AP next round. Spread wins immediately at 24 occupied cells, counting seeds and infections. Resistance wins immediately on complete cleanup or by holding at least one unoccupied cell through day 10.

Run `node tests/smoke.mjs` for rule checks and `node tests/pace.mjs 1000 96` for reproducible full games using the in-game bots and random three-card calendars. First-round eliminations are reported separately.
