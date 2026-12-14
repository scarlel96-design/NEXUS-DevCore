-- DESIGN-004 reference schema; one disposable database per workspace.
PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE identity (singleton INTEGER PRIMARY KEY CHECK(singleton=1), workspace_id TEXT NOT NULL, store_epoch TEXT NOT NULL);
CREATE TABLE generation (id INTEGER PRIMARY KEY, snapshot_digest TEXT NOT NULL, analyzer_digest TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('BUILDING','READY','RETIRED','FAILED')));
CREATE TABLE active_generation (singleton INTEGER PRIMARY KEY CHECK(singleton=1), generation_id INTEGER NOT NULL REFERENCES generation(id));
CREATE TABLE file_entry (generation_id INTEGER NOT NULL REFERENCES generation(id) ON DELETE CASCADE, id INTEGER NOT NULL, relative_path BLOB NOT NULL, content_digest TEXT NOT NULL, PRIMARY KEY(generation_id,id), UNIQUE(generation_id,relative_path));
CREATE TABLE symbol (generation_id INTEGER NOT NULL, id INTEGER NOT NULL, file_id INTEGER NOT NULL, name TEXT NOT NULL, start_byte INTEGER NOT NULL CHECK(start_byte>=0), end_byte INTEGER NOT NULL CHECK(end_byte>=start_byte), PRIMARY KEY(generation_id,id), FOREIGN KEY(generation_id,file_id) REFERENCES file_entry(generation_id,id) ON DELETE CASCADE);
CREATE TABLE relation (generation_id INTEGER NOT NULL, src_id INTEGER NOT NULL, dst_id INTEGER NOT NULL, kind TEXT NOT NULL, confidence TEXT NOT NULL CHECK(confidence IN ('VERIFIED','INFERRED','HEURISTIC','UNRESOLVED')), PRIMARY KEY(generation_id,src_id,dst_id,kind), FOREIGN KEY(generation_id,src_id) REFERENCES symbol(generation_id,id) ON DELETE CASCADE, FOREIGN KEY(generation_id,dst_id) REFERENCES symbol(generation_id,id) ON DELETE CASCADE);
CREATE TABLE cache_entry (key TEXT PRIMARY KEY NOT NULL, snapshot_digest TEXT NOT NULL, policy_digest TEXT NOT NULL, payload_digest TEXT NOT NULL, dependency_complete INTEGER NOT NULL CHECK(dependency_complete IN (0,1)), expires_at INTEGER);
CREATE TABLE cache_dependency (cache_key TEXT NOT NULL REFERENCES cache_entry(key) ON DELETE CASCADE, kind TEXT NOT NULL, identity TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY(cache_key,kind,identity));
CREATE VIRTUAL TABLE search_fts USING fts5(generation_id UNINDEXED, file_id UNINDEXED, text);
CREATE INDEX relation_reverse ON relation(generation_id,dst_id);
CREATE INDEX cache_dependency_identity ON cache_dependency(kind,identity);
CREATE TRIGGER active_insert_ready BEFORE INSERT ON active_generation WHEN (SELECT state FROM generation WHERE id=NEW.generation_id) IS NOT 'READY' BEGIN SELECT RAISE(ABORT,'generation not ready'); END;
CREATE TRIGGER active_update_ready BEFORE UPDATE ON active_generation WHEN (SELECT state FROM generation WHERE id=NEW.generation_id) IS NOT 'READY' BEGIN SELECT RAISE(ABORT,'generation not ready'); END;
CREATE TRIGGER active_stays_ready BEFORE UPDATE OF state ON generation WHEN NEW.state<>'READY' AND EXISTS(SELECT 1 FROM active_generation WHERE generation_id=OLD.id) BEGIN SELECT RAISE(ABORT,'active generation must remain ready'); END;
PRAGMA user_version = 1;
COMMIT;
