"""Run from the repository root. Redirect stdout to a new log."""
from pathlib import Path
import collections, hashlib, json, os, platform, re, sqlite3, subprocess, sys

root = Path("docs/architecture")
base = "8a95f6e2d78fb1ff7d77e865f168fdbc018265e7"
def read(*args):
    return subprocess.check_output(args).decode("utf8").strip()
print("base", base, "checkout", read("git","rev-parse","HEAD"))
print(platform.platform(), platform.machine(), sys.version.split()[0],
      "SQLite",sqlite3.sqlite_version, "node",read("node","--version"))
if sys.flags.optimize or os.getenv("PYTHONOPTIMIZE"):
    raise SystemExit("Disable Python optimization")
inputs = read("git","ls-tree","-r","--name-only",base,"docs").splitlines()
for path in inputs:
    data = Path(path).read_bytes().replace(b"\r\n",b"\n")
    original = subprocess.check_output(["git","show",base+":"+path]).replace(b"\r\n",b"\n")
    if original != data:
        raise SystemExit("Input drift: "+path)
    data.decode("utf8")
print("verified UTF-8 inputs (LF)",len(inputs))
total = 0
bad = []
for i in range(4,17):
    script = root / f"design-{i:03}-reference" / ("verify.py" if i==4 else "verify.js")
    cmd = ["python" if i==4 else "node", script.as_posix()]
    print("$",*cmd,flush=True)
    try:
        p = subprocess.run(cmd, capture_output=True,timeout=45)
    except (OSError,subprocess.TimeoutExpired) as ex:
        print("INCOMPLETE",ex)
        bad.append(i)
        continue
    out=p.stdout.decode("utf8").replace("\r\n","\n")
    print(out,end="")
    print("stderr:",p.stderr.decode("utf8",errors="replace").strip() or "(empty)")
    n = len(re.findall(r"^PASS ",out,re.M))
    if i==15:
        ok=False
        if p.returncode==0:
            obj=json.loads(out)
            ok=(obj["requirements"],obj["packages"],obj["gates"])==(131,42,8) and len(set(obj["order"]))==42
        print("structure",ok)
    else:
        ok=n>0 and (f"checks {n} PASS" if i==4 else f"{n}/{n} PASS") in out
    print("EXIT",p.returncode,"PASS_LINES",n,"CONSISTENT",ok)
    if p.returncode or not ok:
        bad.append(i)
    else:
        total+=n
print("TOTAL_PASS_LINES",total,"UNCONFIRMED_SUITES",bad)
sys.exit(int(bool(bad)))
