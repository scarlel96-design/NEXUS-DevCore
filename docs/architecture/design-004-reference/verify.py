# Synthetic reference-schema checks. No product implementation is tested.
import sqlite3, pathlib, tempfile, hashlib
root=pathlib.Path(__file__).parent
checks=[]
def check(name, result):
    assert result, name
    checks.append(name)
def reject(name, conn, sql, args=()):
    try: conn.execute(sql,args)
    except sqlite3.IntegrityError: checks.append(name)
    else: raise AssertionError(name)
with tempfile.TemporaryDirectory() as d:
    p=pathlib.Path(d)
    s=sqlite3.connect(p/'state.sqlite',isolation_level=None)
    i=sqlite3.connect(p/'derived.sqlite',isolation_level=None)
    for conn,name in [(s,'state.sql'),(i,'derived.sql')]:
        conn.executescript((root/name).read_text())
        check(name+' foreign keys enabled',conn.execute('PRAGMA foreign_keys').fetchone()==(1,))
        check(name+' version',conn.execute('PRAGMA user_version').fetchone()==(1,))
    s.executescript("INSERT INTO project VALUES('p',1); INSERT INTO workspace VALUES('a','p','root-a',0),('b','p','root-b',0); INSERT INTO snapshot VALUES('sa','a','da','COMPLETE'),('sb','b','db','COMPLETE'); INSERT INTO artifact VALUES('aa','a','x',5,'PROJECT','AVAILABLE'); INSERT INTO run VALUES('ra','a','sa','EXITED',0); INSERT INTO evidence VALUES('ea','a','ra','aa','policy'); INSERT INTO verdict VALUES('va','a','sa','policy','PASS'); INSERT INTO verdict_evidence VALUES('a','va','ea');")
    reject('cross-workspace snapshot',s,"INSERT INTO run VALUES('r2','b','sa','EXITED',0)")
    reject('cross-workspace artifact',s,"INSERT INTO evidence VALUES('e2','b','ra','aa','policy')")
    reject('cross-workspace verdict link',s,"INSERT INTO verdict_evidence VALUES('b','va','ea')")
    reject('exit status required',s,"INSERT INTO run VALUES('r3','a','sa','EXITED',NULL)")
    reject('nonexit code forbidden',s,"INSERT INTO run VALUES('r4','a','sa','TIMEOUT',0)")
    reject('verified memory requires evidence reference',s,"INSERT INTO memory VALUES('m','a','fact','text','source',NULL,'VERIFIED','CURRENT')")
    reject('unknown usage cannot be zero',s,"INSERT INTO usage_event VALUES('u','a','tokens','token',0,'UNKNOWN')")
    s.execute('BEGIN'); s.execute("INSERT INTO audit_event VALUES('rolled','a','test','ok',1)"); s.execute('ROLLBACK')
    check('transaction rollback',s.execute("SELECT count(*) FROM audit_event").fetchone()==(0,))
    i.executescript("INSERT INTO identity VALUES(1,'a','epoch'); INSERT INTO generation VALUES(1,'da','analyzer','READY'),(2,'db','analyzer','BUILDING'); INSERT INTO active_generation VALUES(1,1); INSERT INTO file_entry VALUES(1,1,X'61','f1'),(2,1,X'61','f2'); INSERT INTO symbol VALUES(1,1,1,'old',0,3),(2,1,1,'new',0,3);")
    reject('cannot publish building generation',i,'UPDATE active_generation SET generation_id=2')
    reject('cannot retire active generation',i,"UPDATE generation SET state='RETIRED' WHERE id=1")
    reject('missing same-generation symbol file',i,"INSERT INTO symbol VALUES(1,2,2,'bad',0,3)")
    reject('missing same-generation relation endpoint',i,"INSERT INTO relation VALUES(1,1,2,'calls','INFERRED')")
    i.executescript("INSERT INTO search_fts VALUES(1,1,'old symbol'),(2,1,'new symbol'); UPDATE generation SET state='READY' WHERE id=2; UPDATE active_generation SET generation_id=2; UPDATE generation SET state='RETIRED' WHERE id=1;")
    check('active generation scoped FTS',i.execute("SELECT text FROM search_fts WHERE search_fts MATCH 'symbol' AND generation_id=(SELECT generation_id FROM active_generation)").fetchall()==[('new symbol',)])
    i.executescript("INSERT INTO cache_entry VALUES('k','da','policy','payload',1,NULL); INSERT INTO cache_dependency VALUES('k','file','a','f1'); DELETE FROM cache_entry WHERE key='k';")
    check('cache dependency cascade',i.execute('SELECT count(*) FROM cache_dependency').fetchone()==(0,))
    for conn in (s,i):
        check('integrity_check',conn.execute('PRAGMA integrity_check').fetchone()==('ok',))
        check('foreign_key_check',not conn.execute('PRAGMA foreign_key_check').fetchall())
    i.close(); (p/'derived.sqlite').unlink()
    check('derived deletion preserves evidence',s.execute('SELECT count(*) FROM verdict_evidence').fetchone()==(1,))
    s.close()
print('SQLite',sqlite3.sqlite_version,'checks',len(checks),'PASS')
for name in checks: print('PASS',name)
for name in ('state.sql','derived.sql','verify.py'):
    b=(root/name).read_bytes(); print(name,len(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(),hashlib.sha256(b).hexdigest())
