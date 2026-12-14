from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
import sqlite3
import sys
import tempfile
import threading

from approval import connect, consume, invalidate_restored

schema = Path("docs/architecture/design-004-reference/state.sql").read_text(encoding="utf8")
req = dict(approval_id="one", authenticated_subject="owner", operation="RELEASE",
           project_id="p", workspace_id="w", target_digest="bound-scope", policy_revision="p1")
auth = dict(req, generation="live", current=True, allowed=True)
count = 0


def check(name, got, want):
    global count
    print(name, "actual", got, "expected", want, flush=True)
    if got != want:
        raise AssertionError(name)
    count += 1


def attempt(db, event, *, request=req, live=auth, now=10):
    return consume(db, request, lambda: live.copy(), lambda: now, event)


def fresh(db):
    db.executescript(schema)
    db.executescript("""
        INSERT INTO project VALUES('p',1);
        INSERT INTO workspace VALUES('w','p','local',0),('other','p','local2',0);
        INSERT INTO approval VALUES('one','owner','RELEASE','p','w','bound-scope','p1',
                                    'live',5,10,20,NULL,NULL);
    """)


print("Python", sys.version.split()[0], "SQLite", sqlite3.sqlite_version)
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    with closing(connect(root/"state.sqlite")) as db:
        fresh(db)
        print("source", db.execute("SELECT sqlite_source_id()").fetchone()[0],
              "journal", db.execute("PRAGMA journal_mode").fetchone()[0])
        check("before", attempt(db, "early", now=9), 0)
        check("expiration", attempt(db, "late", now=20), 0)
        for field in req:
            other = dict(req, **{field:"other"})
            check(field, attempt(db, field, request=other, live={**auth, field:"other"}), 0)
        check("subject impersonation", attempt(db, "subject", live={**auth,"authenticated_subject":"x"}), 0)
        check("old generation", attempt(db, "old", live={**auth,"generation":"new"}), 0)
        check("unknown authority", attempt(db, "unknown", live={**auth,"current":False}), 0)
        check("missing generation", attempt(db, "no generation", live={**auth,"generation":None}), 0)
        check("policy refusal", attempt(db, "deny", live={**auth,"allowed":False}), 0)
        # Collide with the earlier audit ID after UPDATE, before COMMIT.
        try:
            attempt(db, "early")
        except sqlite3.IntegrityError:
            check("rollback after audit failure",
                  db.execute("SELECT approval_state,consumed_at FROM approval").fetchone(),
                  ("UNUSED", None))
        else:
            raise AssertionError("Expected duplicate audit ID")
        check("inclusive start", attempt(db, "ok"), 1)
        check("reuse", attempt(db, "again", now=11), 0)
        check("one committed intent", db.execute(
            "SELECT count(*) FROM audit_event WHERE outcome='CONSUMED_INTENT'").fetchone()[0], 1)
        check("fk", db.execute("PRAGMA foreign_key_check").fetchall(), [])

    path = root/"race.sqlite"
    with closing(connect(path)) as db:
        fresh(db)
        barrier = threading.Barrier(2, timeout=10)

        def worker(i):
            with closing(connect(path)) as conn:
                barrier.wait()
                return attempt(conn, "race"+str(i))

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(worker, range(2)))
        check("two independent connections", sorted(results), [0, 1])
        check("race intents", db.execute(
            "SELECT count(*) FROM audit_event WHERE outcome='CONSUMED_INTENT'").fetchone()[0], 1)

    for action in ("consume", "revoke"):
        with closing(connect(root/action)) as src, closing(connect(root/(action+".bak"))) as backup:
            fresh(src)
            src.backup(backup)
            if action == "consume":
                check("source consume", attempt(src, "used"), 1)
            else:
                src.execute("UPDATE approval SET revoked_at=11")
                check("revoked", attempt(src, "revoked", now=12), 0)
            with closing(connect(root/(action+".restored"))) as restored:
                backup.backup(restored)
                check(action+" stale backup", restored.execute(
                    "SELECT approval_state FROM approval").fetchone()[0], "UNUSED")
                for tag, live in [("untrusted", {**auth,"current":False}),
                                  ("rotated", {**auth,"generation":"next"})]:
                    check(action+" "+tag, attempt(restored, tag, live=live, now=12), 0)
                invalidate_restored(restored, 12)
                check(action+" revoked restore", attempt(restored, "post", now=13), 0)
                check(action+" restored intents", restored.execute(
                    "SELECT count(*) FROM audit_event WHERE outcome='CONSUMED_INTENT'").fetchone()[0], 0)
print("SQLite PASS", count)
