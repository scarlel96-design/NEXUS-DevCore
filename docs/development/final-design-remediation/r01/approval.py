"""Isolated SQLite reference. No external execution or real credentials."""
from pathlib import Path
import sqlite3

SQL = Path(__file__).with_name("consume.sql").read_text(encoding="utf8")
FIELDS = ("approval_id", "authenticated_subject", "operation", "project_id",
          "workspace_id", "target_digest", "policy_revision")


def consume(db, request, authority, clock, event):
    """Read the trusted context after acquiring the writer lock."""
    db.execute("BEGIN IMMEDIATE")
    try:
        live = authority()
        now = clock()
        if type(now) is not int or now < 0 or not isinstance(live, dict):
            raise ValueError("No trusted time or context")
        args = {k: request.get(k) for k in FIELDS}
        valid = all(type(v) is str and v.strip() for v in args.values())
        generation = live.get("generation")
        valid = valid and type(generation) is str and bool(generation.strip())
        valid = valid and live.get("current") is True and live.get("allowed") is True
        valid = valid and all(live.get(k) == args[k] for k in FIELDS[1:])
        args.update(now=now, trusted=int(valid), live_generation=generation)
        changed = db.execute(SQL, args).rowcount
        if changed not in (0, 1):
            raise ValueError("Ambiguous consumption")
        outcome = "CONSUMED_INTENT" if changed else "DENIED"
        db.execute("INSERT INTO audit_event VALUES(?,?,?,?,?)",
                   (event, live["workspace_id"], "consume", outcome, now))
        db.execute("COMMIT")
        return changed
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise


def invalidate_restored(db, now):
    """Only call during quarantined restore, before enabling any readers."""
    db.execute("BEGIN IMMEDIATE")
    try:
        db.execute("UPDATE approval SET revoked_at=? WHERE revoked_at IS NULL", (now,))
        db.execute("COMMIT")
    except BaseException:
        if db.in_transaction:
            db.execute("ROLLBACK")
        raise


def connect(path):
    db = sqlite3.connect(path, timeout=5, isolation_level=None)
    db.execute("PRAGMA foreign_keys=ON")
    return db
