# CodeFlow

A programming contest site with its own judge. Solve problems in the browser in C++, Python, Java or JavaScript, get a verdict in seconds, and race others in timed rounds with live standings.

## What it does

- **Practise:** past problems with filters by level, topic and progress. Run the examples before you submit. Drafts are saved on your device.
- **Compete:** timed contests with ICPC scoring, live standings, ratings, a leaderboard and public profiles.
- **Host:** anyone with a rating of 100, or let in by an admin, can send in a round. An admin picks its date.
- **Playground:** run any program with your own input and share it by link.

## Run it on your computer

You need Node 20.19 or newer and MongoDB. To judge every language you also need `g++`, `python3` and a JDK.

```bash
# API and judge
cd backend
cp .env.example .env      # fill in MONGODB_URI and JWT_SECRET
npm install
npm run seed              # optional: sample people, contests and problems in an empty database
npm run dev

# Website, in a second terminal
cd frontend
cp .env.example .env
npm install
npm run dev
```

`docker compose up` starts the API with every compiler, plus MongoDB. Set `JWT_SECRET` first.

Make the first admin with `npm run make-admin -- <username>` in `backend`.

## How submitted code is kept apart

`backend/judge/sandbox.js` picks the strongest wall the machine offers when the server starts, and prints which one it is.

| Mode | What a program can reach |
| --- | --- |
| `bwrap` | Its own folder. No network, no other processes. Needs bubblewrap. |
| `unshare` | Its own folder, as a separate user. No network, no other processes, no app folder. Needs root and namespaces. |
| `user` | Runs as a separate user, so the server's memory and private files are closed. The network is open. Needs root. |
| `limits` | Only time, memory and file size limits. Not safe for strangers. |

With `NODE_ENV=production`, the judge stays **off** in `limits` mode. Deploy with `backend/Dockerfile`, which gives at least `user` mode. `JUDGE_ALLOW_UNSAFE=true` overrides this for a private server.

## Put it online

- **API:** any host that runs a Dockerfile. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` and `FRONTEND_URL`. Keep one instance, because the judge's queue lives in memory.
- **Website:** any static host, built with `npm run build` into `frontend/dist`. Set `VITE_BACKEND_URL` and `VITE_SITE_URL`. The rules for Vercel and Netlify are included.
- **Search engines:** the API serves `/sitemap.xml`. Forward that path from the website to the API.

## Tests

```bash
cd backend
npm test                                                             # judging the sample problems, and scoring
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/codeflow_test npm test    # also the whole API; empties that database
cd ../frontend && npm test && npm run lint && npm run build
```
