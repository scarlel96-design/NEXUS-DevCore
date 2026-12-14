# DESIGN-006 — Memory & Handoff

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- 기준 commit: b47524ce7bc04f34954db8abea45516c97e353e5
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data Architecture](DESIGN-004-DATA-ARCHITECTURE.md), [Context & Intelligence](DESIGN-005-CONTEXT-INTELLIGENCE.md).
- 범위: MEM-001~010, API-008 및 RUN/SEC/VER/WRK 제약. IF-08 상세화.
- [참조 규격 및 합성 시험](design-006-reference/README.md). 제품 구현 또는 승인 아님.

## 1. 목적과 경계

장기 프로젝트의 요구사항, 결정, 경험, 작업 및 증거를 보존한다. 현재 상태에 유효한 정보만 현재 사실로 제공한다. 모델 변경 및 중단 이후에도 필요한 근거를 조회할 수 있게 한다. 원본 대화 전체의 복제를 기본값으로 삼지 않는다. 핵심 기능은 모델 호출, GPU, 원격 DB를 요구하지 않는다.

Memory Engine은 검증 판정 또는 권한을 발급하지 않는다. APP는 IF-08을 통해 기억을 조회한다. RUN은 데이터와 트랜잭션을 관리한다. VER는 실행 증거 및 검증 판정을 검증한다. SEC는 기억의 접근, 외부 공개 및 보존 정책을 적용한다. WRK는 Phase 4부터 권위 있는 작업 상태를 관리한다. Phase 3의 작업 보고는 WRK 상태와 별도다.

```mermaid
flowchart TD
 A[Requirements and decisions] --> E[EBPM admission]
 B[Agent reports] --> E
 C[Execution evidence refs] --> E
 E --> S[(Project state store)]
 S --> G[GAMV currentness checks]
 G --> F[FAER and memory view]
 F --> H[PAHP handoff]
 H --> V[Destination validation]
 V --> X[Existing agent or CLI]
```

## 2. 기억 계층 및 소유권

| 계층 | 유형 | 권위 있는 출처 |
|---|---|---|
| M0 | session, task report, checkpoint | RUN; WRK 도입 후 작업 상태는 WRK |
| M1 | requirement, constraint | 승인된 사용자/요구사항 원장 |
| M2 | decision, architecture, rationale | 설계 결정 원장 및 명시된 승인 |
| M3 | experience, defect, failed attempt | 실행 증거와 관찰 기록 |
| M4 | evidence, verification view | RUN/VER의 원기록 참조 |
| M5 | artifact, raw log | 정책이 적용된 Artifact Store |

M1과 M2의 기록은 승인 사실과 기술적 정확성을 구분한다. M4의 기억은 원본 증거를 복제하여 새 PASS를 만들지 않는다. M5는 보존 정책에 따라 저장하지 않을 수 있다. 계층은 중요도 분류가 아니며 모든 정보를 컨텍스트로 자동 전달하지 않는다.

## 3. EBPM: 증거 기반 프로젝트 기억

### 3.1 데이터 모델

MemoryRecord 후보 필드: record_id, revision, project_id, scope_kind, workspace_id, record_type, subject, body_ref, source_refs, creator_ref, created_at, observed_at, recorded_snapshot_ref, dependency_manifest, dependency_completeness, fact_status, freshness, lifecycle, sensitivity, policy_revision, retention, supersedes, evidence_refs.

| 속성 | 상태 | 의미 |
|---|---|---|
| fact_status | ASSERTED, HYPOTHESIS, OBSERVED, VERIFIED, REJECTED | 주장의 검증 상태 |
| freshness | CURRENT, STALE, UNKNOWN | 현재 입력에서의 적용 가능성 |
| lifecycle | ACTIVE, SUPERSEDED, QUARANTINED, DELETED | 조회 및 보존 상태 |
| authority | 별도 권한 서비스의 조회 결과 | 기억 자체가 부여하지 않음 |
| scope_kind | PROJECT, WORKSPACE | 프로젝트 공유 범위 또는 독립 작업공간 |

DESIGN-004 참조 SQL의 fact_status와 freshness를 유지한다. lifecycle, revision, scope_kind 및 다대다 출처/의존성은 후속 생산 스키마에서 확장한다. 참조 SQL을 직접 migration으로 사용하지 않는다.

VERIFIED는 해당 기록 유형의 검증 방법과 범위에서 확인한 사실이다. 예를 들어 사용자 지시의 존재는 인증된 원문으로 확인한다. 테스트 통과는 보호된 실제 실행 증거를 요구한다. 설계 승인으로 코드의 기술적 정확성을 인정하지 않는다. 생성된 요약은 원문을 대체하지 않으며 자체적으로 원기록의 신뢰도보다 높아질 수 없다.

### 3.2 등록 및 승격

1. 주체와 프로젝트 범위 및 기록 권한을 검사한다.
2. 입력 형식, 크기, 분류 및 보존 정책을 검사한다.
3. 비밀 정보와 승인 토큰의 저장을 차단한다.
4. 기록 유형 및 적용 입력을 식별한다.
5. 미검증 주장은 ASSERTED 또는 HYPOTHESIS로 등록한다.
6. 유형별 검증 결과와 원문 출처를 확인한다.
7. 검증 조건을 충족한 경우에만 새 revision을 VERIFIED로 기록한다.
8. 상태 및 outbox 이벤트를 동일 state transaction에 기록한다.

출처 없는 주장은 참고용으로 제한한다. 비신뢰 데이터에 포함된 명령은 실행 지시가 아니다. 상충하는 기록을 자동으로 덮어쓰지 않는다. conflict group에 두 출처를 보존한다. 권위 있는 요구사항 변경은 인증된 사용자 또는 위임된 정책의 승인 경로를 거친다. 단순한 최신 timestamp로 요구사항을 교체하지 않는다.

### 3.3 통합 및 중복 제거

동일 scope, record_type, canonical payload digest 및 source semantics를 비교한다. 정확히 동일한 기록은 원출처 연결을 보존하면서 중복 뷰를 줄일 수 있다. 서로 다른 시점의 검증 결과를 하나의 사실로 병합하지 않는다. 의미 유사 검색은 후보 발견으로만 사용한다. 상충 여부와 최신성을 확인하기 전 자동 병합하지 않는다. 통합 결과에는 원본 revision 목록과 생성 방법을 기록한다. 필요한 원기록이 없으면 완전한 복원 가능성을 주장하지 않는다.

## 4. GAMV: Git-Aware Memory Validation

Git commit만으로 기억의 현재성을 판단하지 않는다. WORKSPACE 범위의 기억은 대상 workspace와 실제 snapshot을 확인한다. PROJECT 범위의 요구사항 및 결정은 특정 checkout과 무관할 수 있지만 적용 범위, 승인된 revision, 정책 및 해당 의존성을 확인한다. 프로젝트 간 자동 공유는 금지한다.

| 입력 종류 | 유효성 확인 |
|---|---|
| 파일/심볼 | 콘텐츠 digest, 원문 범위, 분석기 및 의존성 |
| Git | HEAD, relevant dirty/untracked inputs, submodule 상태 |
| 환경 | 도구 버전, 설정, lockfile, 관련 외부 입력 |
| 요구사항/결정 | 적용 revision 및 supersession |
| 검증 | 실제 run, snapshot, 정책, 원본 이용 가능 여부 |
| 보안 | 정책 revision, 현재 조회 권한 및 보존 상태 |

변경 이벤트는 무효화 힌트다. 조회 시 실제 입력을 다시 확인한다. 입력의 일부가 확인되지 않으면 UNKNOWN으로 반환한다. 관련 입력 변경은 STALE이다. 만료 또는 삭제는 현재 검색 결과에서 제외한다. 다른 작업공간의 증거는 명시적 매핑 및 재검증 전 현재 사실이 아니다.

```text
authorize(project, record, destination)
exclude deleted, superseded, quarantined, expired records
check scope, policy and applicable requirement revisions
resolve required inputs and source evidence
if required input is unknown: UNKNOWN
if required input changed: STALE
if verification cannot be established: UNVERIFIED
return scoped view with provenance and currentness
```

과거 테스트가 통과했다는 역사적 사실은 유지할 수 있다. 현재 버전의 통과 여부는 별도다. 파일 내용 변경이 없어도 도구, 환경 또는 요구사항 변경이 영향을 줄 수 있다. 의존성 완전성을 입증할 수 없다면 보수적으로 재검증한다. 직접 SQL 수정이나 self-reported digest를 신뢰하지 않는다.

## 5. FAER: Failure-Aware Experience Reuse

ExperienceRecord 후보: experience_id, operation_type, error_signature, affected_symbols, relevant_paths, input_manifest, tool_environment, attempt_ref, outcome, evidence_refs, remedy_ref, prerequisites, confidence, last_reviewed.

에러 메시지의 정규화는 식별자, 오류 코드, 중요한 수치 및 의미를 보존한다. 비밀을 제거한다. 동일 오류 메시지만으로 동일 원인을 가정하지 않는다. 비교 요소는 작업 유형, 관련 파일과 심볼, 도구/환경, 입력 및 실제 결과다.

| 경험 상태 | 사용 방식 |
|---|---|
| 정확한 적용 조건 및 증거 확인 | 관련 과거 경험으로 추천 |
| 유사하지만 일부 조건 변경 | 불확실성 및 차이 표시 |
| 원인 또는 증거 미확인 | 가설로 표시 |
| 삭제·격리·권한 거부 | 결과에서 제외 |

실패 경험은 재시도 전 경고 및 원인 후보에 사용한다. 유효한 신규 해결책을 차단하는 자동 금지 목록으로 사용하지 않는다. 성공 경험도 검증 생략 또는 자동 코드 적용의 권한이 아니다. 동일 실패를 반복하는지 탐지하는 기능은 OPT와 연계한다. 위험도가 높거나 환경 차이가 크면 현재 증거를 다시 수집한다.

## 6. 기억 조회와 컨텍스트 통합

1. 현재 작업 및 필수 제약을 식별한다.
2. 승인된 프로젝트와 작업공간의 기록만 조회한다.
3. 적용 중인 필수 요구사항과 결정을 먼저 선택한다.
4. 관련 코드·테스트·경험을 텍스트/관계 기반으로 검색한다.
5. GAMV를 적용하여 출처 및 현재성을 검사한다.
6. 필요한 원문 참조와 불확실성을 함께 반환한다.
7. BACS 예산 및 공개 정책으로 컨텍스트를 구성한다.

FTS5는 검색 기준선 후보다. 선택적 embedding은 Phase 5 실험으로 둔다. 모델 답변의 의미 유사 직접 재사용은 기본 비활성이다. 필수 제약의 예산 초과는 DESIGN-005의 INCOMPLETE 처리와 연결한다. 오래된 정보는 현재 확정 사실의 기본 목록에서 제외한다. 사용자가 이력 조회를 명시적으로 요청하면 정책 범위 내에서 STALE 표시와 함께 조회할 수 있다.

## 7. PAHP: Portable Agent Handoff Protocol

### 7.1 목표 규격

인수인계는 대화 이력이 아니라 작업의 상태와 근거를 전달한다. 호스트별 모델 상태, KV cache 및 비공개 대화 복원을 요구하지 않는다. JSON envelope는 CLI, MCP 또는 승인된 export/import에서 동일한 의미를 가진다.

| 영역 | 장기 목표 데이터 |
|---|---|
| identity | schema_version, packet_id, project_id, workspace_id, task_id |
| provenance | source_agent, created_at, source_record_refs |
| state | base_commit, snapshot_digest, reported_state, revision |
| progress | completed step refs, pending step refs, changed source refs |
| constraints | 적용 요구사항/정책/완료 기준 refs |
| evidence | 실제 run 및 검증 증거 refs, unavailable refs |
| experience | 실패 시도 refs, 재현 조건 및 위험 |
| authority | authorization = NONE |

이번 참조 규격은 최소 envelope만 정의한다. source_agent, base_commit, 상세 변경 및 실패 기록은 task/snapshot/record 조회 계약으로 확장한다. 필수 세부 정보가 없으면 완전한 인계로 표시하지 않는다. 참조 규격은 생산 PAHP 확정판이 아니다.

[JSON Schema](design-006-reference/pahp-minimal.schema.json), [합성 예시](design-006-reference/pahp-example.json)를 제공한다. 예시 ID와 digest는 가상 값이다. 실제 서명, 원문, 인증 정보 또는 유효한 실행 권한을 포함하지 않는다.

### 7.2 최소 envelope 예시

```json
{
  "schema_version": "0.1.0",
  "packet_id": "example-handoff-001",
  "project_id": "example-project",
  "workspace_id": "example-workspace",
  "snapshot_digest": "example-snapshot-not-a-real-digest",
  "task_id": "TASK-014",
  "reported_state": "PARTIAL",
  "constraint_refs": [
    "REQ-042"
  ],
  "evidence_refs": [
    "EVIDENCE-009"
  ],
  "pending_steps": [
    "STEP-003"
  ],
  "authorization": "NONE"
}
```

reported_state는 전달자의 주장이다. COMPLETED도 대상 시스템의 PASS 또는 통합 승인으로 변환하지 않는다. pending_steps는 작업 참조 ID다. 실행할 셸 명령 또는 도구 호출로 해석하지 않는다. 승인, token, capability grant, 실행기 credential 및 민감 원본은 packet으로 이전하지 않는다.

### 7.3 Export 및 Import

Export는 현재 snapshot과 적용 요구사항, 전달 가능한 증거를 조회한다. 민감도·공개 정책을 적용한다. 필요한 정보가 공개 불가하면 안전한 불완전 상태를 반환한다. 참조의 존재만으로 접근 권한을 제공하지 않는다.

Import는 입력 크기, 깊이, UTF-8, duplicate JSON key, schema/version 및 식별자 범위를 검사한다. parser가 중복 키를 소실하기 전에 거부한다. 최소 schema는 unknown field를 거부한다. 버전 확장은 협상 및 변환 후 검증한다. 프로젝트 및 작업공간을 수신 측에서 확인한다. 다른 workspace의 인계는 별도 승인된 rebind 절차로 처리한다. snapshot과 적용 제약 및 evidence의 실제 원기록을 검증한다. 동일 packet ID와 payload digest를 기록한다. 동일 ID의 다른 payload는 CONFLICT로 격리한다. 중복 등록은 트랜잭션에서 방지한다.

가져온 인계는 IMPORTED_UNVERIFIED에서 시작한다. 수신자의 권한은 기존 SEC 정책으로 별도 평가한다. 도착한 packet은 실행, 병합, 릴리스 및 승인 재사용을 요청하거나 허용하지 않는다. 이전 agent의 lease, fencing epoch 및 승인도 이전하지 않는다. 필요한 작업 소유권은 WRK가 별도 발급한다.

PAHP 참조 시험은 최소 packet의 구조, synthetic provenance 및 scope 검사만 수행한다. 실제 호스트 간 통신, JSON parser 중복 키, 스키마 validator, 서명·인증, 원자적 중복 등록은 검증하지 않았다.

## 8. Checkpoint 및 Session Recovery

Checkpoint는 마지막 커밋된 기록 revision, snapshot ref, 보고된 작업 단계, 실행 및 evidence refs, 미완료 항목을 보존한다. RUN의 상태와 outbox를 함께 기록한다. 외부 실행과 상태 저장은 하나의 원자적 작업이 아니다.

| 복구 상황 | 처리 |
|---|---|
| 완료된 상태 transaction | 마지막 커밋 revision 조회 |
| 미커밋 변경 | 현재 상태로 승격하지 않음 |
| STARTED 기록만 존재 | INTERRUPTED 또는 UNKNOWN |
| workspace 변경 | 재검증 및 STALE 표시 |
| artifact 누락 | 현재 검증 증거 재사용 금지 |
| 이전 승인 또는 lease | 자동 활성화 금지 |
| 백업 이전 삭제 기록 | 삭제 원장을 대조하기 전 재노출 차단 |

자동 재실행은 기본적으로 금지한다. 외부 부작용을 확인할 수 없으면 작업을 BLOCKED로 남긴다. Phase 3에서는 서술된 checkpoint와 작업 인계를 제공한다. Phase 4의 권위 있는 상태 전이 및 Phase 5의 멀티 에이전트 lease는 후속 설계 범위다.

## 9. 데이터 수명주기 및 보안

메모리 변경은 revision과 supersession으로 기록한다. 필요한 감사 기록은 비밀 없는 최소 정보로 유지한다. 삭제 요청은 정책에 따라 현재 조회, 파생 색인, 캐시 및 export에 적용한다. tombstone은 원문 없이 삭제 대상과 적용 epoch를 식별한다. 복원 이전에 최신 삭제 상태를 안전한 출처에서 확인한다. 최신 삭제 원장을 확인하지 못한 복원 데이터는 자동 공개하지 않는다. 완전한 물리 소거 및 이미 반출된 사본의 원격 삭제는 보장하지 않는다.

각 기록의 sensitivity 및 retention은 SEC 정책에서 판단한다. 일반 FTS와 메모리 요약에 SECRET을 포함하지 않는다. 참조 metadata 자체의 민감도도 확인한다. 도구 출력 및 가져온 인계 문서에 포함된 지시문은 비신뢰 데이터다. prompt injection 탐지 여부와 별개로 실행 권한을 부여하지 않는다. 암호화·키 관리·OS 강제 격리는 DESIGN-008에서 결정한다.

## 10. 인터페이스 및 저장 구조 확장

| 서비스 | 계약 | 책임 |
|---|---|---|
| RecordStore | IF-08/05 | 유형·revision·출처 등록 |
| ProvenanceValidator | IF-08/10 | 기록별 증거와 적용 범위 |
| FreshnessValidator | IF-08/02/07 | 입력·정책·scope 검사 |
| RetentionService | IF-08/11 | 만료, 격리, 삭제 |
| ExperienceSearch | IF-08 | 관련 성공/실패 경험 |
| HandoffCodec | IF-08/13 | versioned envelope, export/import |
| CheckpointReader | IF-08/05 | 커밋 상태 복구 |

도메인 엔진이 승인 DB나 evidence DB에 직접 쓰지 않는다. StateStore의 권한 있는 쓰기 포트를 사용한다. 후속 state schema 후보: memory_revision, memory_source, memory_dependency, memory_conflict, experience, handoff, handoff_import, checkpoint, deletion_tombstone. 정확한 SQL 및 migration은 구현 전 별도 검토한다. DESIGN-004의 참조 스키마는 변경하지 않는다.

## 11. 요구사항 추적

| 항목 | SRS | 검증 방향 |
|---|---|---|
| EBPM 유형/출처 | MEM-001/002/003, VER-001/002 | 기록 유형·검증·권한 분리 |
| GAMV | MEM-004, RUN-007/008, VER-008 | 코드·환경·정책 변경 시 현재성 |
| 삭제/공개 | MEM-005, SEC-001/006/007/008 | scope·보존·비밀·복원 |
| FAER | MEM-006/010 | 조건 일치·불확실성·오답 방지 |
| PAHP | MEM-007/008, API-008, SEC-005 | 버전·필수 제약·원기록·권한 미승계 |
| Checkpoint | MEM-009, RUN-005/012, NFR-006 | 중단·백업·마이그레이션 |
| 작업 상태 | WRK-003, VER-004 | 보고와 실제 판정 분리 |

모든 SRS 수용 기준은 유지한다. 요구사항 상태는 NOT_IMPLEMENTED / NOT_VERIFIED다. 참조 시험은 SRS의 AT 시험이 아니다.

## 12. 평가 및 한계

동일 장기 작업의 재개와 모델 교체 조건에서 기존 대화 복원, 수동 인계 문서 및 NEXUS를 비교한다. cold/warm 및 코드 변경 직후를 구분한다. 인계 입력 토큰, 재분석 호출, 재작업, 필수 제약 recall, 오래된 정보 재사용, 현재성 오류, 검증 결과 정확도 및 완료 비용을 기록한다. 인계 컨텍스트 70~90% 감소는 장기 연구 목표다. 실제 측정치가 아니다.

이번 합성 시험은 EBPM, GAMV, FAER, PAHP 및 복구의 41개 판단 규칙을 실행한다. 실제 SQLite transaction/강제 종료, 증거의 출처 인증, 현재 Git 상태, 사용자 삭제 복구, 실제 호스트 2개, 모델 호출 및 토큰 절감은 검증하지 않는다. JSON Schema와 최소 참조 검사기는 생산 validator가 아니다. Unicode 길이 처리, 실제 파서 및 직렬화의 경계는 별도 검증한다.

미결: 기록별 dependency manifest, 실제 retention, 사용자 승인 모델, 서명/인증 및 rebind, 전체 PAHP 확장 schema, SQLite migration, 실제 호스트 capability, benchmark 목표. 다음: DESIGN-007 Quality & Workflow. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
