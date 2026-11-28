# Quiz Game

> A timed quiz in the browser: answer every question before the clock runs out, and the fastest
> runs make the high score list.

Single-page application written in vanilla JavaScript (ES modules, no framework). The client knows
only the URL of the first question. Every server response links to the next step, so the quiz can
change length, order and question types without touching the client. A small zero-dependency quiz
server is included, so the project runs out of the box.

![A multiple-choice question with the countdown above it](docs/screenshot.png)

## Features

- Free-text and multiple-choice questions, rendered from whatever the server sends
- Per-question countdown with a time limit set by the server
- Game over on a wrong answer or timeout, with the reason shown
- Top-5 high score list persisted in `localStorage`
- Keyboard friendly: fields are focused automatically and Enter submits
- Stale responses are ignored, so a slow reply arriving after a timeout cannot corrupt the game

## Tech stack

| Area | Tools |
| --- | --- |
| Client | Vanilla JavaScript (ES2022 modules), HTML, CSS |
| Server | Node.js `http` module, no dependencies |
| Tooling | Vite, ESLint (neostandard), Stylelint, Node test runner |

## Getting started

Requires Node.js 22.22 or newer.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually <http://localhost:5173>). The quiz API is mounted into the dev
server, so there is nothing else to start.

To run the production build instead:

```bash
npm run build
npm start        # serves dist/ and the API on http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload and the quiz API under `/api` |
| `npm run build` | Production bundle in `dist/` |
| `npm start` | Node server for the built client and the API (`PORT` to change the port) |
| `npm test` | API tests with the Node test runner |
| `npm run lint` | ESLint and Stylelint |

## How it works

```text
client                                   server
  │  GET /api/question/1                   │
  │ ─────────────────────────────────────► │
  │  { question, alternatives?, limit,     │
  │    nextURL: "/api/answer/1" }          │
  │ ◄───────────────────────────────────── │
  │  POST nextURL  { "answer": "alt2" }    │
  │ ─────────────────────────────────────► │
  │  200 { nextURL: "/api/question/2" }    │  correct, more questions
  │  200 { }                               │  correct, quiz finished
  │  400 { message: "Wrong answer" }       │  game over
  │ ◄───────────────────────────────────── │
```

The client follows `nextURL` until a response comes back without one. Questions live in
[`server/questions.js`](server/questions.js); add an object to the array to extend the quiz.

To use a different server that speaks the same protocol, copy `.env.example` to `.env` and set
`VITE_QUIZ_START_URL` to the URL of its first question.

## Project structure

```text
src/
├── index.html
├── style.css
└── js/
    ├── main.js         # entry point
    ├── game.js         # game flow: question loop, win/lose conditions
    ├── api.js          # fetch wrappers for questions and answers
    ├── timer.js        # deadline-based countdown
    ├── highscores.js   # localStorage persistence
    └── views.js        # DOM rendering, no game logic
server/
├── quiz-api.js         # the API as a Connect-style middleware
├── questions.js        # question data
└── index.js            # production server: API + static files
test/
└── quiz-api.test.js
```

## Design notes

- **Rendering and rules are separated.** `views.js` builds DOM nodes and reports user actions
  through callbacks; `game.js` owns the state. Views use `textContent` throughout, so nicknames
  and server-provided text can never inject markup.
- **One middleware, three hosts.** `quiz-api.js` is mounted in the Vite dev server, the Vite
  preview server and the production server, which keeps development and production on one origin
  and avoids CORS configuration.
- **The countdown works from a deadline** instead of counting ticks, so it stays accurate when the
  browser throttles timers in a background tab.
