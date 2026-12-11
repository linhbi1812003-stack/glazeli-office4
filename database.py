import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone

from .config import settings


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def connect():
    """Open a connection, commit on success, roll back on error, and ALWAYS close it.

    (sqlite3's own `with conn:` never closes the file, which leaks handles and
    locks the .db on Windows.)
    """
    path = settings.db_file
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with connect() as conn:
        try:
            conn.execute("PRAGMA journal_mode=WAL")  # parallel agents write at the same time
        except sqlite3.DatabaseError:
            pass
        conn.execute("""
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            request TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'queued',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            final_output TEXT,
            error TEXT,
            started_at TEXT,
            completed_at TEXT,
            duration_seconds REAL,
            agent_hint TEXT
        )
        """)
        conn.execute("""
        CREATE TABLE IF NOT EXISTS subtasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER NOT NULL,
            agent_id TEXT NOT NULL,
            title TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'queued',
            output TEXT,
            error TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            started_at TEXT,
            completed_at TEXT,
            duration_seconds REAL,
            FOREIGN KEY(task_id) REFERENCES tasks(id)
        )
        """)
        conn.execute("""
        CREATE TABLE IF NOT EXISTS approvals (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER NOT NULL,
            author_agent TEXT NOT NULL,
            content TEXT NOT NULL,
            vera_verdict TEXT NOT NULL DEFAULT 'PENDING',
            vera_notes TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            note TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            decided_at TEXT,
            FOREIGN KEY(task_id) REFERENCES tasks(id)
        )
        """)
        conn.execute("""
        CREATE TABLE IF NOT EXISTS usage_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day TEXT NOT NULL,
            agent_id TEXT NOT NULL,
            model TEXT,
            input_tokens INTEGER DEFAULT 0,
            output_tokens INTEGER DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
        """)
        conn.execute("CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_subtasks_agent ON subtasks(agent_id)")
        # Safe additive migrations for databases created by earlier phases.
        for table, column, definition in [
            ("tasks", "started_at", "TEXT"),
            ("tasks", "completed_at", "TEXT"),
            ("tasks", "duration_seconds", "REAL"),
            ("tasks", "agent_hint", "TEXT"),
            ("tasks", "workflow", "TEXT"),
            ("subtasks", "started_at", "TEXT"),
            ("subtasks", "completed_at", "TEXT"),
            ("subtasks", "duration_seconds", "REAL"),
        ]:
            existing = {row[1] for row in conn.execute(f"PRAGMA table_info({table})")}
            if column not in existing:
                conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
        # A server restart kills background work: do not leave tasks "working" forever.
        conn.execute(
            """UPDATE tasks SET status='failed', error='Bị gián đoạn vì server khởi động lại.',
               updated_at=CURRENT_TIMESTAMP WHERE status IN ('queued','planning','working')"""
        )
        conn.execute(
            """UPDATE subtasks SET status='failed', error='Bị gián đoạn vì server khởi động lại.'
               WHERE status IN ('queued','working')"""
        )
        # Repair placeholder titles left behind by the Phase 2.1.x live-mode bug.
        conn.execute(
            """UPDATE tasks SET title=substr(replace(request, char(10), ' '), 1, 90)
               WHERE title='Đang phân tích yêu cầu...'"""
        )


def create_task(title: str, request: str, agent_hint: str | None = None, workflow: str | None = None) -> int:
    with connect() as conn:
        cur = conn.execute(
            "INSERT INTO tasks(title, request, agent_hint, workflow) VALUES (?, ?, ?, ?)",
            (title, request, agent_hint, workflow),
        )
        return cur.lastrowid


_TASK_FIELDS = {"workflow", "title", "status", "final_output", "error", "started_at", "completed_at", "duration_seconds"}


def update_task(task_id: int, **fields):
    fields = {k: v for k, v in fields.items() if k in _TASK_FIELDS}
    if not fields:
        return
    assignments = [f"{k}=?" for k in fields] + ["updated_at=CURRENT_TIMESTAMP"]
    with connect() as conn:
        conn.execute(
            f"UPDATE tasks SET {', '.join(assignments)} WHERE id=?",
            [*fields.values(), task_id],
        )


def create_subtask(task_id: int, agent_id: str, title: str) -> int:
    with connect() as conn:
        cur = conn.execute(
            "INSERT INTO subtasks(task_id, agent_id, title) VALUES (?, ?, ?)",
            (task_id, agent_id, title),
        )
        return cur.lastrowid


def update_subtask(subtask_id: int, status: str, output=None, error=None,
                   started_at=None, completed_at=None, duration_seconds=None):
    # COALESCE everywhere: a status-only update must not wipe output/error/timestamps.
    with connect() as conn:
        conn.execute(
            """UPDATE subtasks SET status=?, output=COALESCE(?, output), error=COALESCE(?, error),
               started_at=COALESCE(?, started_at), completed_at=COALESCE(?, completed_at),
               duration_seconds=COALESCE(?, duration_seconds) WHERE id=?""",
            (status, output, error, started_at, completed_at, duration_seconds, subtask_id),
        )


def get_task(task_id: int):
    with connect() as conn:
        task = conn.execute("SELECT * FROM tasks WHERE id=?", (task_id,)).fetchone()
        if not task:
            return None
        subtasks = conn.execute(
            "SELECT * FROM subtasks WHERE task_id=? ORDER BY id", (task_id,)
        ).fetchall()
        result = dict(task)
        result["subtasks"] = [dict(x) for x in subtasks]
        return result


def list_tasks(limit: int = 30, include_subtasks: bool = False):
    """One query for tasks (+ one for all their subtasks) — no N+1 requests from the UI."""
    with connect() as conn:
        rows = [dict(x) for x in conn.execute(
            "SELECT * FROM tasks ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()]
        if include_subtasks and rows:
            ids = [r["id"] for r in rows]
            marks = ",".join("?" * len(ids))
            by_task: dict[int, list] = {i: [] for i in ids}
            for s in conn.execute(
                f"SELECT * FROM subtasks WHERE task_id IN ({marks}) ORDER BY id", ids
            ):
                by_task[s["task_id"]].append(dict(s))
            for r in rows:
                r["subtasks"] = by_task[r["id"]]
        return rows


def agent_activity(agent_id: str, limit: int = 10):
    """Recent subtasks of one agent joined with their parent task title."""
    with connect() as conn:
        rows = conn.execute(
            """SELECT s.id AS subtask_id, s.task_id, s.status, s.duration_seconds, s.started_at,
                      s.completed_at, s.output, s.error, t.title AS task_title, t.created_at
               FROM subtasks s JOIN tasks t ON t.id = s.task_id
               WHERE s.agent_id=? ORDER BY s.id DESC LIMIT ?""",
            (agent_id, limit),
        ).fetchall()
        total = conn.execute("SELECT COUNT(*) FROM subtasks WHERE agent_id=?", (agent_id,)).fetchone()[0]
        return {"agent_id": agent_id, "total": total, "items": [dict(r) for r in rows]}


# ---------------------------------------------------------------- approvals (the Founder is the only way out)

def create_approval(task_id: int, author_agent: str, content: str, verdict: str, notes: str) -> int:
    with connect() as conn:
        return conn.execute(
            "INSERT INTO approvals(task_id, author_agent, content, vera_verdict, vera_notes, status) VALUES (?,?,?,?,?,?)",
            (task_id, author_agent, content, verdict, notes, "pending" if verdict == "PASS" else "blocked"),
        ).lastrowid


def list_approvals(status: str | None = None, limit: int = 50):
    with connect() as conn:
        q, args = "SELECT * FROM approvals", []
        if status:
            q += " WHERE status=?"; args.append(status)
        return [dict(r) for r in conn.execute(q + " ORDER BY id DESC LIMIT ?", [*args, limit])]


def get_approval(approval_id: int):
    with connect() as conn:
        r = conn.execute("SELECT * FROM approvals WHERE id=?", (approval_id,)).fetchone()
        return dict(r) if r else None


def decide_approval(approval_id: int, status: str, note: str | None = None):
    with connect() as conn:
        conn.execute("UPDATE approvals SET status=?, note=?, decided_at=CURRENT_TIMESTAMP WHERE id=?",
                     (status, note, approval_id))


# ---------------------------------------------------------------- API cost tracker

def log_usage(agent_id: str, model: str, tokens_in: int, tokens_out: int):
    with connect() as conn:
        conn.execute("INSERT INTO usage_log(day, agent_id, model, input_tokens, output_tokens) VALUES (?,?,?,?,?)",
                     (datetime.now(timezone.utc).strftime("%Y-%m-%d"), agent_id, model, tokens_in, tokens_out))


def usage_today():
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with connect() as conn:
        r = conn.execute("SELECT COUNT(*), COALESCE(SUM(input_tokens+output_tokens),0) FROM usage_log WHERE day=?", (day,)).fetchone()
        return r[0], r[1]


def usage_by_agent_today():
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    with connect() as conn:
        return [dict(r) for r in conn.execute(
            "SELECT agent_id, COUNT(*) AS calls, SUM(input_tokens) AS tokens_in, SUM(output_tokens) AS tokens_out FROM usage_log WHERE day=? GROUP BY agent_id", (day,))]
