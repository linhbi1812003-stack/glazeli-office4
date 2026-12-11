# Glazeli Virtual Company

Local-first multi-agent workspace and interactive 3D office for Glazeli Ceramics.

## What is included

- **GLIA** — receives Founder requests, coordinates specialists and summarizes outcomes.
- **MIRA** — market, audience, trend and competitor research.
- **KAI** — product catalogue, pricing, inventory and quality context.
- **LUMI** — marketing strategy, campaigns and content planning.
- **PIP** — captions, creative concepts and visual direction.
- **NOVA** — performance analysis and reporting.
- Interactive Three.js office with clickable team profiles and visible name/status labels.
- Local SQLite task history, per-agent task states, start/end timestamps and elapsed durations.
- Glazeli Brand Memory, Content Library, product data and Founder-confirmed stock overrides.
- New product-batch intake remains pending Founder review; it does not update official stock.

## Important: Demo Mode and Live AI Mode

The project starts in **Demo Mode** (`DEMO_MODE=true`). Demo Mode:
- does not call OpenAI and does not use API credit;
- simulates GLIA planning and specialist work;
- updates task and agent statuses in the office;
- stores task history and elapsed time in the local database;
- returns clearly labelled sample output, not real AI analysis.

When the demo is complete and you are ready to test real AI, set `DEMO_MODE=false` in `.env`, add a valid OpenAI API key, and ensure the API account has credit. OpenAI API billing is separate from a ChatGPT subscription. Do not share `.env` or your API key.

## Requirements

- Windows 10/11, macOS or Linux
- Python 3.10+
- Internet connection for installing packages and loading Three.js from jsDelivr
- OpenAI API key only for Live AI Mode

## Install on Windows

1. Extract this ZIP to a normal folder, for example `Desktop\\glazeli_virtual_company`.
2. Open Command Prompt in that folder.
3. Create a virtual environment:

   ```bat
   py -m venv .venv
   .venv\\Scripts\\activate.bat
   ```

4. Install dependencies:

   ```bat
   pip install -r requirements.txt
   ```

5. Copy `.env.example` to `.env`. Keep `DEMO_MODE=true` for now. No API key is needed for Demo Mode.
6. Start the app:

   ```bat
   uvicorn app.main:app --reload
   ```

7. Open http://127.0.0.1:8000.

## Switch to Live AI Mode later

Only after the full demo has been reviewed:
1. Open `.env`.
2. Set `DEMO_MODE=false`.
3. Add your new OpenAI key as `OPENAI_API_KEY=...`.
4. Set `OPENAI_MODEL` to a model available to your API account.
5. Restart the server.

The API key previously shared in chat should be revoked and replaced. Never put a real key in a ZIP or send it in chat.

## Existing Glazeli data

The `data/` folder contains the project's current Brand Memory, Content Library, product database, batch-intake template, pending product batches and stock overrides. Keep a backup before manually editing these JSON files. New batches are drafts until Founder review.

## API endpoints

- `GET /api/health` — backend and current mode
- `GET /api/agents` — specialist list
- `GET /api/products` — product database
- `GET /api/brand-memory` — Brand Memory
- `GET /api/content-library` — Content Library
- `GET /api/stock-overrides` — Founder-confirmed stock corrections
- `GET /api/product-batches` / `POST /api/product-batches` — batch intake
- `GET /api/tasks` — task history
- `GET /api/tasks/{id}` — task and subtask states
- `POST /api/tasks` — create task (background simulation in Demo Mode; real AI execution in Live AI Mode)

Interactive API docs: http://127.0.0.1:8000/docs

## Current limitations

- Demo outputs are illustrative placeholders; they must not be treated as real research, recommendations or analysis.
- Live AI Mode uses synchronous specialist calls and requires working OpenAI API credentials and credit.
- MIRA does not have live web browsing enabled by default.
- No social publishing, payment processing, official inventory mutation or autonomous external actions are enabled.
- This prototype has no authentication. Keep it on localhost; do not expose it publicly.


## Phase 2.1 — Task Board & Agent Profiles

The local dashboard now includes:
- Task Board with recent tasks, assigned agents, individual subtask statuses, and completion progress.
- Agent profiles that show role, current assignment, recent task count, and recent work history.
- Live agent status labels in the team list and above 3D characters.
- Demo Mode remains enabled by default and does not call the OpenAI API.

### Update / run on Windows
1. Stop the old server with `Ctrl+C`.
2. Extract this ZIP into a new folder.
3. Open CMD in the `glazeli_virtual_company` folder (the folder containing `requirements.txt`).
4. Run:
   ```
   py -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```
5. Open `http://127.0.0.1:8000` and press `Ctrl+F5`.

The included SQLite database retains the project's existing local task/product records. Keep your `.env` file private and do not share it.


## Phase 2.1.1 — Task Board visibility fix

- Task Board is placed directly below Founder Desk and above Recent Activity.
- Each task card can be expanded to show assigned agents, their individual statuses, and recorded durations.
- The Task Board remains local and uses the existing task API/database; Demo Mode does not call OpenAI.


## Phase 2.1.2 — Independent tasks in Demo Mode

- To create separate Task IDs from one submission, put each request on its own line and prefix it with the responsible agent (for example `MIRA:` and `LUMI:`), or use a numbered list (`1.`, `2.`).
- Each line becomes its own task record and is processed separately; the Task Board and Recent Activity retain each ID, agent, status and duration.
- A single unnumbered request can still involve multiple agents when the work is one coordinated assignment.


## Phase 2.2 — Audit, task đề xuất, nhân vật mới

- Xem `docs/AUDIT_VI.md` để biết các lỗi đã sửa và việc nên làm tiếp.
- **Task đề xuất**: Founder Desk có mục "💡 Task gợi ý" (24 mẫu, `data/task_templates.json`). Bấm để điền sẵn, sửa phần `[...]` rồi giao. Dòng `GLIA:` = task phối hợp nhiều agent.
- Tiền tố `MIRA:`/`KAI:`... nay giao thẳng cho đúng agent (API field `agent`).
- Nhân vật 3D chibi mới, xem tại `/static/characters.html`. Three.js đã nằm trong `app/static/vendor` (chạy offline).
- Chạy nhanh: `python run.py` hoặc `run.bat` (Windows).
- Endpoint mới: `GET /api/task-templates`, `GET /api/agents/{id}/activity`, `GET /api/tasks?include_subtasks=true`.


## Phase 2.3 — 9 nhân viên (ZEN, VERA, KINO)
Xem `docs/TEAM_9_VI.md`. Endpoint mới: `/api/workflows`, `/api/approvals`, `/api/approvals/{id}/decision`, `/api/catalog`, `/api/catalog/proposals`, `/api/usage`.

## v2.24 — 3D office upgrades
- Role-specific "working" props above each character (GLIA clipboard, MIRA magnifier, KAI vase, LUMI calendar, PIP palette, ZEN chat bubbles, VERA stamp, KINO clapperboard, NOVA bar chart), plus ✔ / ! badges and a floor status ring (`static/js/fx.js`).
- Approval inbox tray on GLIA's desk: paper stack = items waiting for Founder; click opens the approvals panel.
- Ceramic shelf = Catalog: verified pieces glow with ✔, unverified are greyed; click opens the Catalog panel.
- v2.25: the Founder ("Lỉnh Bao", not an AI agent — see `SPECS.founder` in `characters.js`) sits at the grand desk in the centre of the back wall (twin monitors, nameplate, trophy, vase, approval inbox). GLIA sits at a smaller desk beside it as the assistant. Click the Founder or the inbox to open approvals.
