"""Run from the repository root; only execute reviewed sources."""
from pathlib import Path
import io
import os
import re
import subprocess as sp
import sys
import tempfile
import zipfile

BASE = "99646c17cc33106f8cacd98f51e1f1d576401d15"
AUDIT = "docs/development/final-design-audit/r01/"
if sys.flags.optimize or os.environ.get("PYTHONOPTIMIZE"):
    raise SystemExit("Disable Python optimization")
if sys.argv[1:] not in (["baseline"], ["candidate"]):
    raise SystemExit("regress.py baseline|candidate")
env = dict(os.environ, PYTHONUTF8="1")
root = Path.cwd()


def run(cwd, *args):
    print("$", *args, flush=True)
    r = sp.run(args, cwd=cwd, env=env, capture_output=True, timeout=120,
               encoding="utf8")
    print(r.stdout, end="")
    print("stderr:", r.stderr.strip() or "(empty)", "exit:", r.returncode)
    r.check_returncode()
    return r.stdout


if sys.argv[1] == "baseline":
    with tempfile.TemporaryDirectory() as d:
        archive = sp.check_output(["git", "archive", "--format=zip", BASE, "docs"])
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            z.extractall(d)
        env["GIT_DIR"] = sp.check_output(["git", "rev-parse", "--absolute-git-dir"],
                                         text=True).strip()
        env["GIT_WORK_TREE"] = d
        log = run(d, "python", "-X", "utf8", AUDIT + "replay.py")
        if "TOTAL_PASS_LINES 643 UNCONFIRMED_SUITES []" not in log:
            raise ValueError("Incomplete baseline")
        obs = run(d, "node", AUDIT + "crosscheck.cjs")
        if obs.splitlines() != Path(AUDIT + "crosscheck.log").read_text(encoding="utf-8-sig").splitlines():
            raise ValueError("Baseline observations changed")
else:
    before = Path(AUDIT + "reference.log").read_text(encoding="utf-8-sig")
    blocks = re.split(r"(?m)^\$ ", before)[1:]
    if len(blocks) != 13:
        raise ValueError("Missing suite")
    for n, block in enumerate(blocks, 4):
        cmd = block.splitlines()[0].split()
        script = f"docs/architecture/design-{n:03}-reference/verify."
        if cmd != (["python", script+"py"] if n == 4 else ["node", script+"js"]):
            raise ValueError(cmd)
        out = run(root, *cmd)
        expected = re.findall(r"^PASS .*", block, re.M)
        if re.findall(r"^PASS .*", out, re.M) != expected:
            raise ValueError("Changed check list")
        if n == 15 and out.strip() != block.split("\n", 1)[1].split("stderr:")[0].strip():
            raise ValueError("WBS changed")
        print("MATCH", n, len(expected))
