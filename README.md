# Highline

Run `npm ci` and `npm run dev`, then open the URL Vite prints (normally http://localhost:5194/). Use `npm run build` for static deployment at a domain root.

Select the course name or pause to choose East (5 checkpoints), West (9) or Circuit (14). Circuit runs East backwards before crossing to West. Follow the amber diamonds in order. Use the second jump to climb onto the west scaffolding, then ease off the controls to land on the narrow platforms.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Run / back up | W / S or ↑ / ↓ | ↑ / ↓ |
| Turn | ← / → or Q / E | ← / → |
| Strafe | A / D | — |
| Look | Drag | Swipe the scene |
| Jump / airborne spin | Space, then Space again | Tap Jump twice |
| Dash | Shift | Dash |
| Return to checkpoint | R | Retry |
| Pause | Esc | Pause |

For phones and tablets, open the deployed site in a WebGL 2 browser. For local testing on a trusted private network, run `npm run dev -- --host <your-computer-LAN-IP>` and open the printed network address on the same Wi-Fi. Stop the server with Ctrl+C when done.

The game stores personal bests per course in browser local storage. There is no account, analytics service or leaderboard.

## Assets

- [Man in Hoodie](https://vinish.dev/free-3d-models/casual-people) by vinish.dev, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Hoodie recolored and airborne poses applied at runtime.
- Poly Haven, CC0 — [Red Brick 03](https://polyhaven.com/a/red_brick_03), [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02), [Asphalt 02](https://polyhaven.com/a/asphalt_02).

## Arcade releases

Push to main to publish [Highline on Poepsik Arcade](https://poepsik.fly.dev/games/hard-parkour/).
The workflow builds under a relative base, tests the bundled game in Chromium,
publishes game.zip to this repository's GitHub Releases, then signs a refresh
request using this game's ARCADE_HOOK_KEY. No Fly or site write access is needed.

For a local release check run `npm run build -- --base=./`, then
`npx playwright install chromium` and `npm test`. Use `CHROME_CHANNEL=chrome npm test`
to run with installed Google Chrome instead.
