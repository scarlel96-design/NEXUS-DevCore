# DESIGN-004 — 데이터 아키텍처 (Data Architecture)

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/VERIFICATION-PLAN-CONTRACT.md): 검증 계획은 verification_plan에 저장한다. verification_binding이 없는 판정은 과거 주장으로만 읽는다. 외부 고정값과 실제 증거를 재검사한 결과만 수용한다. 일회 승인에는 [승인 상태 계약](../development/final-design-remediation/r01/APPROVAL-LIFECYCLE-CONTRACT.md)을 적용한다. state.sql은 새 임시 DB용이다.
- 기준 커밋: 87b75adbd1c1e1125fe17aa765642f7f354f9aad
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [요구사항 추적표](DESIGN-003-TRACEABILITY.md), [Phase 0](../development/PHASE-0-VALIDATION.md).
- 범위: IF-02/05/07/08/09/10/11/12의 데이터 계약, 상태·색인·캐시 분리, 무효화·복구 설계.
- [설계용 SQL 및 재현 시험](design-004-reference/README.md). 제품 migration 또는 출시 승인 아님.

## 1. 저장 구조 및 소유권

SQLite는 우선 후보다. 프로젝트마다 state.sqlite를 둔다. 작업공간마다 derived.sqlite를 둔다. 운영체제의 사용자 전용 데이터 경로를 기본 후보로 한다. 저장소 내부에는 명시적으로 승인한 공유 설정만 둔다. 실제 경로와 권한은 DESIGN-008/010에서 확정한다. 임시 worktree 및 Git clone의 identity를 동일 원격 URL만으로 합치지 않는다.

| 영역 | 소유자 | 수명 |
|---|---|---|
| registry/config | RUN | 사용자·프로젝트 상태; 승인된 변경만 |
| state.sqlite | RUN, 도메인별 쓰기 포트 | 영구 상태; 캐시 정리 제외 |
| derived.sqlite | INT/RUN | 재생성 가능한 색인 및 캐시 |
| artifact store | RUN/VER; SEC 정책 | 원본·검증 결과; 보존 정책 적용 |
| backup store | RUN; SEC 정책 | 보호된 복구 사본 |

프로젝트당 state DB 하나를 원칙으로 한다. 프로젝트 간 쿼리는 승인된 별도 조회로 수행한다. 작업공간 ID와 DB identity를 대조한다. SQLite 파일을 여러 PC나 네트워크 파일 시스템에서 직접 공유하지 않는다. 원격 작업공간은 해당 호스트에서 별도 저장소를 사용한다. 동기화는 초기 범위 밖이다.

```mermaid
flowchart TD
  A[Application Services] --> G[Guarded data ports]
  G --> S[(Project state.sqlite)]
  G --> D[(Workspace derived.sqlite)]
  G --> F[Protected artifact store]
  S --> B[Backup manifest and protected copies]
  F --> B
  D -. rebuild .-> W[Current workspace inputs]
```

## 2. 식별자 및 스냅샷

ProjectId는 사용자 승인 시 등록하는 불투명한 고유 ID다. WorkspaceId는 독립 checkout/worktree를 식별한다. 경로와 저장소 URL은 속성으로만 관리한다. 경로 이동 또는 복제 시 재연결 절차를 거친다. Git이 없는 프로젝트도 파일 manifest 기반으로 동작한다.

WorkspaceSnapshot은 선택된 입력 범위와 completeness를 포함한다. Git HEAD, staged/unstaged/untracked 관련 파일, 삭제·이동, submodule 상태, 생성 파일과 외부 입력을 해당 작업의 의존성으로 기록한다. 파일 감시 이벤트와 mtime은 탐색 힌트다. 실제 콘텐츠와 열린 파일의 경계를 확인한다. 모르는 입력을 비어 있는 집합으로 취급하지 않는다.

경로는 OS에 맞는 무손실 representation으로 유지한다. 표시용 문자열과 내부 경로 ID를 구분한다. POSIX 비 UTF-8 이름 및 Windows case/Unicode/reparse 차이를 검증한다. relative_path BLOB의 canonical encoding은 플랫폼 시험 후 고정한다. 원문 범위는 반개구간 byte offset을 후보로 한다. 화면 표시 및 LSP position encoding 변환은 어댑터에서 처리한다.

Digest는 algorithm ID 및 canonicalization version과 함께 저장한다. 해시 입력은 명시적인 타입·길이·정렬 규칙이 있는 canonical encoding으로 직렬화한다. 구분자만 있는 문자열 연결을 금지한다. BLAKE3 및 SHA-256의 선택은 P0-05에서 확인한다. 비밀 입력의 실제 값이나 낮은 엔트로피 비밀의 공개 해시를 기록하지 않는다. 필요 시 보호된 keyed digest를 검토한다. 안전한 식별이 불가능하면 캐시를 비활성화한다.

## 3. 논리 데이터 모델

| 영역 | 레코드 | 책임 |
|---|---|---|
| project/workspace | project, workspace, config_revision, snapshot, snapshot_input | RUN |
| requirements | requirement, requirement_revision, constraint | WRK |
| decisions/memory | decision, memory, memory_source, experience, supersession | MEM |
| workflow | task, task_requirement, task_dependency, claim/lease, transition, handoff | WRK; handoff codec MEM |
| execution | run, run_input, tool_identity, artifact | RUN |
| verification | verification_plan, required_check, evidence, verdict, verdict_evidence | VER |
| approvals | approval, policy_revision, audit_event | SEC |
| usage | usage_event, provider_metric_definition, policy_evaluation | OPT |
| events | outbox, consumer_checkpoint, processed_event | RUN |
| intelligence | identity, generation, active_generation, file_entry, symbol, relation, search_fts | INT |
| caching | cache_entry, cache_dependency, payload manifest | RUN |

이 표는 전체 제품 목표 모델이다. SQL 참조안은 16개 state 일반 테이블, 8개 derived 일반 테이블 및 FTS5 가상 테이블만 포함한다. 나머지 상세 레코드는 해당 설계 단계에서 확정한다. FTS5 shadow tables는 논리 테이블 수에 포함하지 않는다. SQL 이름은 실제 API 계약이나 생산 DB 확정이 아니다.

### 3.1 관계 및 검증

```mermaid
erDiagram
 PROJECT ||--o{ WORKSPACE : contains
 WORKSPACE ||--o{ SNAPSHOT : captures
 WORKSPACE ||--o{ TASK : scopes
 REQUIREMENT o|--o{ TASK : motivates
 TASK ||--o{ TASK_DEPENDENCY : depends
 SNAPSHOT ||--o{ RUN : input
 RUN ||--o{ EVIDENCE : records
 ARTIFACT o|--o{ EVIDENCE : supports
 SNAPSHOT ||--o{ VERDICT : evaluates
 VERDICT ||--o{ VERDICT_EVIDENCE : links
 EVIDENCE ||--o{ VERDICT_EVIDENCE : supports
 WORKSPACE ||--o{ MEMORY : scopes
 WORKSPACE ||--o{ APPROVAL : scopes
 GENERATION ||--o{ FILE_ENTRY : indexes
 FILE_ENTRY ||--o{ SYMBOL : defines
 SYMBOL ||--o{ RELATION : links
 CACHE_ENTRY ||--o{ CACHE_DEPENDENCY : depends
```

외래 키는 데이터의 구조적 일관성만 보장한다. 동일 작업공간에 있는 verdict와 evidence의 snapshot 및 policy가 일치한다는 사실까지 보장하지 않는다. VER가 필수 검사 집합, 실행 provenance, 현재 입력, 정책 및 아티팩트 접근성을 검증한다. 이 참조 SQL은 직접 INSERT로 생성한 허위 PASS를 막는 보안 경계가 아니다. 메모리 VERIFIED 상태도 증거의 실제 유효성을 검증해야 한다.

요구사항 및 작업은 최종적으로 다대다 관계를 지원한다. 참조안의 task.requirement_id는 제한된 시험용 관계다. task_dependency의 self-cycle 방지와 별도로 WRK가 DAG 검사 및 프로젝트/작업공간 간 관계 정책을 적용한다. 증거와 승인 ID는 비신뢰 입력에서 받은 값만으로 신뢰하지 않는다.

## 4. 인덱스 세대

derived DB는 하나의 작업공간에 귀속한다. store_epoch를 변경하면 이전 derived 참조를 무효화한다. 스냅샷 및 분석기 digest별로 generation을 생성한다.

1. BUILDING 세대를 생성한다.
2. 해당 세대에 파일·심볼·관계·검색 문서를 기록한다.
3. 새 세대의 완전성 및 원문 해시를 검사한다.
4. READY 상태와 active pointer를 동일 트랜잭션에서 게시한다.
5. 이전 세대의 활성 참조가 종료된 후 정리한다.

읽기 요청은 단일 read transaction에서 generation을 고정한다. READY는 색인 게시 가능 상태일 뿐 전체 프로그램의 정확성을 보장하지 않는다. 변경 시 소비자가 현재 입력을 재검사한다. BUILDING/FAILED/RETIRED 세대는 현재 검색 결과로 제공하지 않는다. FTS 검색은 활성 세대를 조건으로 제한한다. 참조안 FTS 행에는 FK가 없으므로 작성 서비스에서 동기화 및 정리를 구현한다. FTS 불일치 시 재구축 또는 텍스트 검색으로 폴백한다. 파일 원문에는 민감도 정책을 적용한다.

세대별 복사는 초기 정확성 기준선이다. 대규모 저장소에는 증분 segment 또는 structural sharing을 검토한다. 전체 색인 복사 비용을 측정하지 않은 상태에서 효율을 주장하지 않는다. 언어별 누락 관계와 동적 분석 불확실성은 별도 메타데이터로 표현한다. 참조안 relation은 양쪽 심볼을 찾은 관계만 저장한다. 미해결 endpoint 표현은 DESIGN-005에서 추가한다.

## 5. 캐시 계약

CacheKey = digest(canonical(domain, schema_version, project_id, workspace_id, operation_version, input_digest, config_digest, dependency_manifest_digest, tool_digest, policy_digest, applicable_environment_digest)).

domain은 구문, 관계, 검색, 컨텍스트, 실행 증거 등 캐시 종류를 분리한다. 작업별 필요 입력을 식별한다. 파일 구문 캐시는 파서 버전·문법·입력 바이트를 요구한다. 의미 분석은 의존 파일·컴파일 옵션·언어 서버 상태도 요구한다. 컨텍스트는 작업 제약·선택 정책·모델 tokenizer 조건을 요구한다. 검증 결과는 영구 evidence와 구분한다. 검증 증거 재사용은 VER의 승인된 판정 경로에서만 허용한다.

### 5.1 조회 판정

```text
if scope_or_policy_denied: DENIED
if missing_entry_or_payload: MISS
if incomplete_dependency_manifest: MISS_UNKNOWN
if schema_tool_policy_or_scope_changed: MISS_STALE
if any_required_input_missing_or_changed: MISS_STALE
if retention_expired_or_payload_digest_mismatch: MISS
if evidence_reuse and not independent_evidence_validation: MISS
return HIT
```

TTL은 보존 및 갱신 힌트다. TTL이 남아 있어도 입력이 바뀌면 MISS다. 함수 시그니처 일치만으로 동작 결과를 재사용하지 않는다. 의미 유사 캐시는 초기 경험 검색으로 제한한다. 과거 응답 직접 반환은 기본 비활성이다. 역방향 cache_dependency 인덱스로 관련 항목을 빠르게 찾는다. 이벤트 누락을 대비하여 조회 시 입력을 다시 검사한다. 외부 입력의 완전성을 입증할 수 없으면 재실행한다.

## 6. 쓰기·동시성·이벤트

모든 SQLite connection에서 foreign_keys를 활성화하고 상태를 확인한다. 지원 SQLite 버전과 compile options를 검증한다. WAL은 후보이며 P0-05에서 안전한 버전, 로컬 파일 시스템, 동시 writer, busy 처리 및 checkpoint를 시험한 뒤 채택한다. 이번 참조 시험은 WAL 성능이나 crash durability 시험이 아니다.

짧은 트랜잭션만 사용한다. 외부 도구나 AI 응답을 기다리는 동안 write transaction을 열어 두지 않는다. 상태 갱신은 expected revision을 WHERE 조건에 포함한다. 변경 행 수가 정확히 하나가 아니면 CONFLICT로 처리한다. lease 갱신과 제출에는 fencing epoch를 비교한다. 승인 소비는 승인 범위, 정책, 주체, 만료, 철회, 미소비 조건을 같은 트랜잭션에서 확인한다. SQL 참조안은 이 경쟁 방어 구현을 포함하지 않는다.

영구 상태와 outbox 이벤트를 동일 state transaction에 기록한다. 소비자는 event ID를 중복 제거하고 현재 revision을 확인한다. derived 적용은 별도 트랜잭션으로 처리한다. 전송 완료 기록이 누락될 경우 동일 이벤트를 재처리할 수 있다. 적용 결과와 ID를 소비자 transaction에서 함께 기록하는 방식을 설계한다. outbox는 at-least-once 전달을 목표로 한다. 외부 명령의 exactly-once 실행을 보장하지 않는다.

state와 derived 사이의 FK 또는 다중 DB 원자성을 가정하지 않는다. state의 현재 snapshot, derived identity, generation digest를 조회 시 대조한다. 불일치 시 새 색인 또는 원문 기반 조회를 사용한다.

## 7. 아티팩트·복구

실행 전 STARTED 기록을 영구 저장한다. 출력은 보안 정책을 적용한 staging 영역에 저장한다. 허용된 원본은 크기·digest를 검사한 후 동일 파일 시스템의 최종 경로에 게시한다. 필요한 파일/디렉터리 flush는 OS별로 검증한다. DB에는 최종 참조와 availability를 기록한다. 서로 다른 저장 장치의 rename이나 파일 게시와 DB commit을 단일 원자 작업으로 취급하지 않는다.

| 장애 | 복구 규칙 |
|---|---|
| STARTED 이후 중단 | INTERRUPTED/UNKNOWN; 자동 재실행 금지 |
| 파일 게시 후 DB 실패 | orphan 검사; 보존·격리·정리 |
| DB 참조 후 파일 누락 | MISSING; 필요한 검증 증거 재사용 금지 |
| derived 손상 | 닫고 격리; epoch 변경 및 재구축 |
| state 손상 | 쓰기 차단; 보호 백업 복원 및 검증 |
| 백업 복원 후 승인 | 이전 승인 자동 재활성화 금지 |

백업은 SQLite의 일관된 backup API 또는 검증된 동등 방식과 artifact manifest를 사용한다. 쓰기 중 DB 본체만 복사하지 않는다. WAL이 존재할 수 있다. 백업 정책은 snapshot ID, schema version, store epoch, 파일 digest 및 누락 여부를 기록한다. 복구는 새 경로에서 integrity_check, foreign_key_check, 지원 버전 및 필수 artifact를 확인한 후 전환한다. 검증된 증거도 현재 입력과 정책을 재검사한다. 재해 복구 후 승인·lease를 재발급하지 않는다.

## 8. 개인정보·보존·삭제

상태 및 원본 저장은 프로젝트별 최소 권한을 요구한다. SQLite 자체가 암호화를 보장하지 않는다. OS 파일 권한·키 저장소·필요 시 암호화 저장소를 DESIGN-008에서 선정한다. 원본 로그 저장은 정책에 따라 금지하거나 제한할 수 있다. 비밀은 일반 검색 인덱스, 이벤트, 감사 로그, 진단 및 usage ledger에서 제외한다. 민감한 digest와 경로 또한 공개 정책을 적용한다.

| 등급 | 기본 방침 |
|---|---|
| PUBLIC | 정책 내 조회 가능 |
| PROJECT | 허용된 프로젝트 범위 |
| CONFIDENTIAL | 명시적 공개 정책 및 접근 제한 |
| SECRET | 일반 색인 및 외부 전송 금지 |
| UNKNOWN | 분류 전 보수적 제한 |

논리 삭제와 물리 삭제를 구분한다. 메모리 삭제 시 FTS, derived cache, artifact 참조, export 및 백업 보존 정책을 함께 검토한다. 삭제된 기억을 복원 과정에서 자동 재노출하지 않는다. SQLite free pages, WAL, 백업, SSD에 남은 바이트의 완전 소거를 보장하지 않는다. 보존 기간, 감사와 삭제의 충돌, 법적 보존 의무는 DESIGN-008에서 명시한다.

## 9. 스키마 버전·마이그레이션

DB schema version, 데이터 wire schema, parser/analyzer version, cache key version을 독립적으로 관리한다. PRAGMA user_version과 migration ledger를 대조한다. schema version보다 오래된 클라이언트는 지원하지 않는 쓰기를 거부한다.

1. 현재 DB 및 지원 버전을 확인한다.
2. 보호된 백업과 복구 경로를 준비한다.
3. 새 사본에 migration을 적용한다.
4. 무결성과 데이터 보존 및 호환성을 검사한다.
5. 동시 writer를 차단하고 검증된 DB를 전환한다.
6. 실패 시 이전 정상 사본을 복원한다.

위 절차는 생산 migration 구현 전 요구 설계다. 파괴적 down migration을 기본 제공하지 않는다. derived schema는 재구축 가능한 경우 버전 변경 시 폐기한다. 실제 migration ledger 및 테스트는 RUN-012/NFR-006과 연결한다.

## 10. 요구사항 추적 및 시험 계획

| 설계 ID | SRS 연결 | 검증 대상 |
|---|---|---|
| DA-01 | RUN-001/002, INT-002 | ID 및 snapshot 범위 |
| DA-02 | RUN-005/006, VER-002 | 영구/재생성 분리 및 트랜잭션 |
| DA-03 | RUN-007/008, CTX-007, VER-008 | 입력 기반 캐시 무효화 |
| DA-04 | RUN-011, INT-004/006/007 | 증분 세대 및 원문 참조 |
| DA-05 | MEM-001~005, MEM-007~009 | 출처·최신성·삭제·인수인계 |
| DA-06 | WRK-002/003/007, SEC-005 | DAG, revision, epoch, 승인 |
| DA-07 | VER-001/004/005/010 | 독립 판정 및 증거 보호 |
| DA-08 | SEC-003/007/008/010/011 | 경계·비밀·감사·보존 |
| DA-09 | OPT-001~004 | 계측 출처 및 단위 |
| DA-10 | RUN-012, NFR-006, REL-004 | 백업·마이그레이션·복구 |
| DA-11 | RUN-009, NFR-004/005 | 리소스·색인·검색 성능 |

설계용 SQL에서 23개 합성 검사를 수행했다. SQLite 3.46.1에서 DDL, 선택된 FK/CHECK, rollback, 세대 게시 제한, FTS 범위, 캐시 의존성 삭제, 무결성 및 derived 삭제 후 evidence 보존을 확인했다. [재현 시험](design-004-reference/verify.py)을 제공한다. 이는 SRS의 AT 시험을 통과했다는 뜻이 아니다.

다음 시험은 미수행이다: OS별 파일 경계, 실제 동시 writer/lease/승인 경쟁, 강제 종료·전원 장애, backup/restore·migration, SQLite WAL 지원 버전, adversarial memory/evidence, FTS 동기화 및 삭제 잔류, full cache invalidation, 대규모 증분 성능. 직접 SQL 쓰기로 허위 판정 생성 방지와 인증·권한 구현도 미수행이다.

## 11. 결정 보류

구체 SQLite 라이브러리 및 지원 버전은 P0-05에서 결정한다. cache key canonical encoding, 비밀 식별, 정확한 storage path, FTS tokenizer, 관계 미해결 표현, 전체 검증 스키마 및 encryption 방식은 후속 설계와 시험에서 결정한다. SQL 참조안은 설계 가설 검증용이다. 제품 migration으로 사용하지 않는다.

다음: DESIGN-005 Context & Intelligence. Phase 0 검증 HOLD, Phase 1 구현 HOLD, 출시 NO-GO.
