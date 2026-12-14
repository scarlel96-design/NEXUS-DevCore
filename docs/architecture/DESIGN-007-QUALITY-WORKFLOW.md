# DESIGN-007 — Quality & Workflow

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/VERIFICATION-PLAN-CONTRACT.md): 필수 검사와 내부 case의 ID, 하한, 설정은 현재 보호 계획에서 읽는다. 계획 자체의 digest도 독립 기준과 대조한다. 제출 행의 minimum은 하한을 바꾸지 못한다.
- 기준 commit: 09a44faa6a27229248cd940e9a2f2061ffd602c3
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data Architecture](DESIGN-004-DATA-ARCHITECTURE.md), [Context & Intelligence](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Memory & Handoff](DESIGN-006-MEMORY-HANDOFF.md).
- 범위: WRK-001~008, VER-001~010 및 INT/RUN/SEC/OPT/REL 제약. IF-09/10 상세화.
- [합성 참조 시험](design-007-reference/README.md). 제품 구현 및 출시 승인 아님.

## 1. 설계 원칙

AI의 자체 평가를 독립 검증으로 인정하지 않는다. 작업 상태, 검증 판정, 증거 최신성 및 사용자 승인을 분리한다. 품질·보안 필수 조건은 비용 절감보다 우선한다. 단순 작업은 최소 절차를 사용한다. 중요 작업은 위험도와 영향 범위에 따라 검증한다. 외부 AI 호출은 필수가 아니다.

WRK는 작업 상태를 소유한다. VER는 검증 계획, 증거의 검증 및 범위별 판정을 소유한다. RUN은 실제 실행과 저장을 담당한다. SEC는 권한 및 보호 경계를 집행한다. INT는 영향 분석 결과를 제공한다. OPT는 비용과 정책 후보를 추천한다. MEM은 이력을 조회한다. APP가 IF-09/10 및 공통 포트를 조율한다. 도메인 간 직접 DB 쓰기를 금지한다.

Phase 1은 실제 실행 증거의 최소 기록만 요구한다. Phase 3은 보고된 상태의 인계가 가능하다. Phase 4부터 권위 있는 작업 상태와 독립 판정을 제공한다. Phase 5 다중 에이전트 기능은 선택 사항이다.

## 2. DTOE: 작업 분해와 의존성

TaskSpec 후보: task_id, project_id, workspace_id, revision, requirement_refs, goal, allowed_scope, protected_scope, dependency_refs, acceptance_refs, base_snapshot, risk, verification_plan_ref, review_policy, integration_policy, budget, state, owner_ref, claim_epoch. 식별자와 범위는 신뢰된 레지스트리에서 해결한다. AI가 제안한 계획은 승인된 요구사항을 변경하지 못한다.

작업 그래프는 DAG를 사용한다. 누락된 선행 작업, 자기 참조, 중복 ID 및 순환을 거부한다. 위상 정렬은 안정적인 순서를 사용한다. 우선순위와 critical path는 실제 이득이 있을 때 적용한다. 선행 작업의 과거 완료 상태만으로 실행을 허용하지 않는다. 필요한 증거의 현재성과 승인 조건을 재검사한다. 외부 의존성이 미확인인 작업은 BLOCKED로 둔다.

변경 허용 범위는 경로, 심볼, 계약 및 작업공간으로 정의한다. 보호 범위가 허용 범위와 충돌하면 보호 정책을 적용한다. 실제 diff에서 추가·삭제·이름 변경·생성 파일·submodule 변경을 확인한다. 작업 범위 확대는 명시적인 변경 요청으로 처리한다. 검증기 또는 필수 테스트의 수정은 일반 구현 작업에서 분리한다.

## 3. 상태 전이

| 현재 상태 | 허용 후보 | 필수 조건 |
|---|---|---|
| PENDING | READY, BLOCKED, CANCELLED | 유효한 계획과 선행 조건 |
| READY | RUNNING, CLAIMED, BLOCKED, SUSPENDED, CANCELLED | 권한 및 현재 선행 조건 |
| CLAIMED | RUNNING, READY, BLOCKED, SUSPENDED, CANCELLED | 담당권 및 epoch; 해제 시 이전 권한 무효화 |
| RUNNING | VERIFYING, FAILED, BLOCKED, SUSPENDED, CANCELLED | 실제 실행 및 변경 범위 |
| VERIFYING | REVIEW_REQUIRED, MERGE_READY, COMPLETED, FAILED, BLOCKED, SUSPENDED, CANCELLED | 독립 판정 및 적용되는 승인 |
| REVIEW_REQUIRED | MERGE_READY, COMPLETED, RUNNING, BLOCKED, CANCELLED | 검토 결과, 현재 증거 및 필요한 수정 |
| MERGE_READY | COMPLETED, VERIFYING, BLOCKED, CANCELLED | 대상 버전과 검증된 통합 후보 일치 및 실제 통합 확인 |
| FAILED | READY, CANCELLED | 승인된 재시도 계획과 원인 기록 |
| BLOCKED | READY, CANCELLED | 차단 원인 해결 및 선행 조건 재확인 |
| SUSPENDED | READY, CANCELLED | checkpoint, 부작용 확인 및 권한 재검사 |
| COMPLETED / CANCELLED | 새 revision 또는 새 작업 | 역사적 완료를 덮어쓰지 않음 |

위 표는 모든 전이를 자동 허용하는 목록이 아니다. SEC 권한, expected revision, 현재 상태, 의존성, 범위 및 정책을 트랜잭션에서 확인한다. 상태 변경 사유와 증거 참조를 outbox와 함께 기록한다. CANCELLED는 외부 부작용의 취소를 보장하지 않는다. COMPLETED의 역사적 기록은 유지하되 현재 증거가 STALE이면 후속 작업에서 완료 조건을 충족한 것으로 사용하지 않는다. 재개는 새 revision 또는 후속 작업으로 기록한다.

단순 단일 작업은 CLAIMED, REVIEW_REQUIRED, MERGE_READY를 생략할 수 있다. 필수 검증 및 명시된 승인 조건은 생략하지 않는다. 작업의 완료가 코드 통합 또는 정식 출시 승인을 의미하지 않는다.

## 4. AVE: Adaptive Verification Engine

위험 수준은 검사 비용을 조절하는 입력이다. 보안 및 검증 정책의 하한을 낮출 수 없다.

| 수준 | 후보 검증 |
|---|---|
| QUICK | 변경 범위, 문법, 필요한 최소 검사 |
| STANDARD | QUICK + 타입, 관련 단위 테스트, 계약 검사 |
| STRICT | STANDARD + 확대된 회귀/통합 및 정적 분석 |
| CRITICAL | STRICT + 보안·데이터 보존·실패 복구·독립 검토 |
| RELEASE | 정책에서 지정한 전체 출시 검증, 배포물 및 별도 승인 |

검사 종류는 프로젝트에 따라 다르다. 존재하지 않는 도구를 필수화하지 않는다. 요구사항별 필수 검사를 고정한다. 선택적 검사는 실제 이득과 위험을 비교한다. 적용 하한은 사용자/기업 정책, 변경 위험도, 미확인 영향, 출시 목적 중 가장 엄격한 조건으로 결정한다. 인증, 암호화, 결제, 데이터 마이그레이션 및 권한 변경은 강화된 검증 후보로 분류한다. 미확인 영향은 검증 범위를 확대한다. 예산 부족은 필수 검사 생략 사유가 아니다. 필수 도구 또는 격리가 없으면 BLOCKED다.

연구용 위험 점수 후보는 보안 25, 영향 범위 20, 데이터 손실 20, 불확실성 15, 과거 실패 10, 검증 공백 10의 가중치다. 실제 입력 척도와 경계값은 벤치마크 후 결정한다. 이 점수는 공격 가능성이나 결함 발생 확률이 아니다. 명시된 필수 위험 조건을 가중합으로 상쇄하지 않는다.

VerificationPlan 후보: plan_id/revision, task_ref, required_requirement_refs, checks, expected oracle/tool/config digests, input_scope, snapshot_ref, mandatory coverage, policy_digest, isolation level, required reviews. 개별 check는 id, purpose, required, accepted result contract, command reference, expected test identities, skip policy, evidence obligations, deadline, dependencies를 포함한다. 명령은 비신뢰 문서의 임의 셸 문자열에서 생성하지 않는다.

## 5. Evidence Engine

RunRecord는 실제 명령, 인수 배열, 실행 디렉터리, 시작/종료 상태, 도구/환경, 입력 식별자, artifact refs 및 제한을 기록한다. EvidenceRecord는 run_ref, plan_ref, check_id, requirement_refs, oracle_digest, policy_digest, tested_snapshot, result, collected/passed/failed/skipped tests, diagnostics, provenance 및 availability를 연결한다.

실행 종료 코드 0은 모든 검사 통과를 의미하지 않는다. 검사별 결과 계약이 필요하다. 테스트 러너는 필수 테스트 ID, 실행 수, 실패 및 skip을 확인한다. 문법 검사처럼 테스트 수가 적용되지 않는 도구는 별도 result contract를 사용한다. 필수 테스트의 삭제, 필터 변경, skip, xfail 및 mocking 변화가 판정에 미치는 영향을 확인한다. 정상적인 테스트 변경도 있을 수 있으므로 승인된 baseline 및 독립 검토로 구분한다.

JUnit XML, SARIF, LCOV/Cobertura 및 도구별 JSON은 adapter 후보다. 형식 자체는 증거의 출처를 증명하지 않는다. 실제 신뢰된 실행 경로에서 생성된 결과인지 확인한다. 외부 보고서는 imported/unverified로 시작한다. 해시만으로 실행 주체 및 진위를 입증하지 않는다. raw artifact가 누락되거나 접근 불가능하면 필요한 증거의 유효성을 제거한다.

## 6. Verdict Engine

판정 범위는 task, requirement, plan revision, snapshot, policy 및 oracle을 포함한다. 사용자 승인과 별개다.

| 판정 | 조건 |
|---|---|
| PASS | 유효한 필수 검사 전체가 통과하고 보호·범위·입력 조건 충족 |
| PARTIAL | 일부 필수 검사만 통과; 나머지는 미실행 |
| FAIL | 현재 입력의 유효한 증거에서 필수 조건 위반 확인 |
| BLOCKED | 권한, 도구, 격리, 증거 무결성 또는 환경 등으로 판정 제한 |
| NOT_RUN | 유효하게 실행된 필수 검사 없음; 차단 원인 없음 |
| STALE | 관련 입력, 계획, 판정기 또는 정책 변경으로 이전 증거 재사용 불가 |

검증 계획 자체의 신뢰 또는 보호가 실패하면 BLOCKED로 판정한다. 단일 판정이 필요한 경우 신뢰된 계획에서 확인한 현재 실패를 우선한다. 이후 BLOCKED, STALE, PASS, PARTIAL, NOT_RUN 순으로 집계한다. 개별 상태와 누락 검사 목록을 항상 보존한다. 오래된 실패는 현재 실패로 표시하지 않는다. 동일 check의 다중 실행은 승인된 attempt-selection 규칙으로 해결한다. 가장 유리한 결과만 선택하지 않는다. 참조 시험은 check ID당 하나의 결과만 입력받고 중복을 차단한다.

PASS의 조건은 명확한 필수 검사 집합과 독립적인 판정이다. 빈 계획에 vacuous PASS를 부여하지 않는다. 현재 snapshot 또는 보호된 판정기 변경 시 재평가한다. 필수 증거가 없는데 PASS를 발급하지 않는다. 작업자의 기록이나 PAHP reported_state로 PASS를 생성하지 않는다.

## 7. EAVC: Evidence-Aware Verification Cache

검증 캐시는 검증 결과를 대신 생성하지 않는다. 이전 증거의 재사용 후보를 조회한다. 키는 project/workspace, 관련 입력 manifest, 테스트/판정기, build/dependency/tool version, 환경/외부 입력, 검증 계획과 정책 및 실행 조건을 포함한다. 입력 완전성이 확인되지 않으면 MISS다. 함수 시그니처가 같아도 코드 본문이 변경되면 영향을 검사한다. 네트워크·시간·난수·외부 상태에 의존하는 비결정적 검사는 안전한 재사용 조건이 확인되기 전 재실행한다.

캐시 HIT 후보도 VER의 독립 검증을 거친다. 증거가 현재 접근 가능하고 provenance 및 정책이 일치해야 한다. 검증 결과 재사용 기록은 실제 새 실행과 구분한다. 과거 실패 증거는 FAER에 제공할 수 있으나 현재 성공으로 전환하지 않는다. 필수 전체 재실행 정책이 있으면 캐시가 이를 무시하지 못한다.

## 8. API Reality Guard 및 Regression Intelligence

API Reality Guard는 설치된 의존성, lockfile, 타입/컴파일러, 생성된 schema 및 공식 문서의 해당 버전을 비교한다. 실제 정의 및 계약이 확인된 참조와 동적 해석 불가 상태를 구분한다. 네트워크 레지스트리 조회는 SEC 정책 및 승인 범위 안에서만 수행한다. 이름이 유사하다는 이유로 새 패키지를 자동 설치하지 않는다.

Test Impact Analysis는 Delta의 변경 집합 및 EACG 관계를 사용한다. 정적 분석, 테스트 coverage, build graph 및 과거 실행 관계를 검토한다. 선택 후보에 항상 정책상 필수 테스트를 포함한다. 관계 불완전, 변경된 테스트 설정, 신규 동적 의존성 또는 미확인 전역 입력이면 안전한 상위 범위 또는 전체 검증으로 확대한다. 전체 회귀 기준선에서 실제 누락 실패를 측정한다.

Regression Intelligence는 기존 통과·실패 기록과 현재 증거의 차이를 조사한다. 기존 실패는 신규 결함과 구분하되 현재 요구사항이 실패하면 PASS로 처리하지 않는다. 테스트 약화, 새로운 예외 억제, 정적 분석 제외, dependency 변경 및 성능 저하를 별도로 보고한다. 변이 테스트, property-based testing, fuzzing, 계약 테스트는 위험도 및 실효성에 따라 선택한다. 테스트가 모두 통과해도 모든 결함이 제거되었다고 주장하지 않는다.

## 9. Phase 5 담당권 및 SCPE

다중 에이전트는 단일 에이전트 기준선보다 유리한 경우에만 사용한다. 작업 claim은 SQLite transaction에서 expected revision 및 unclaimed/expired 조건을 비교한다. 새로운 claim마다 단조 증가 fencing epoch를 발급한다. 담당자, workspace, 작업, epoch 및 유효 기간을 검사한다. 만료된 담당자의 상태 갱신 및 제출은 거부한다. 외부 파일 쓰기가 자동 정지된다고 가정하지 않는다. worktree 및 통합 후보 격리를 사용한다. 이는 OS 보안 샌드박스를 대체하지 않는다.

SCPE는 파일 충돌뿐 아니라 API rename, schema, lockfile, configuration, migration, 공용 타입 및 테스트 계약의 의미 충돌을 검사한다. 각 작업이 개별적으로 PASS여도 합친 후보는 별도로 검증한다. Git의 clean merge는 성공 증거가 아니다. 정확한 통합 후보 tree 및 target HEAD를 기록한다. 결합 테스트 및 현재 증거를 확인한다. 승인과 target 변경 검사를 실제 통합 직전에 수행한다. 경합으로 target이 바뀌면 이전 판정을 STALE로 처리한다. 원격 ref의 원자적 비교 갱신을 지원하지 않으면 자동 통합을 제한한다.

## 10. 오류 복구 및 보호

검증기, 판정 정책, 기준 테스트와 승인 원장은 작업 에이전트의 일반 쓰기 권한에서 분리한다. 같은 OS 계정과 같은 권한으로 실행하는 경우 강제 분리를 보장하지 않는다. 요구 격리 수준을 충족하지 못하면 BLOCKED다. 상세 OS 경계는 DESIGN-008에서 정한다.

중단 시 RUN의 실제 실행 상태와 WRK의 마지막 commit revision을 확인한다. 외부 부작용이 불확실하면 자동 재실행하지 않는다. 재시도는 원인, 변경된 입력, 예산, 권한 및 최대 횟수를 기록한다. 반복 실패를 감지하면 원인 확인 또는 사람 검토를 요청한다. 비용을 줄이기 위해 필수 검증을 제거하지 않는다.

## 11. 요구사항 추적 및 데이터 계약

| 설계 | SRS | 인터페이스 |
|---|---|---|
| 작업 및 범위 | WRK-001~006 | IF-09/03/05 |
| 담당권 및 통합 | WRK-007/008 | IF-09/03/10 |
| 증거 기록 | VER-001/002 | IF-04/05/10 |
| 계획 및 판정 | VER-003~006/010 | IF-10/11 |
| API 계약 | VER-007 | IF-07/10 |
| 캐시/영향 분석 | VER-008/009, INT-010/011, RUN-007/008 | IF-07/05/10 |
| 최적화 경계 | OPT-004/007/008, BEN-003/006 | IF-12/15 |
| 출시 분리 | REL-005 | IF-03/10/15 |

저장 후보: task_revision, task_requirement, task_dependency, task_transition, claim_lease, verification_plan, required_check, run, evidence, verdict, verdict_evidence, review_ref, integration_candidate. Phase 1 최소 증거와 Phase 4 전체 판정의 스키마 확장을 구분한다. DESIGN-004 참조 SQL은 변경하지 않는다. 생산 schema 및 migration은 별도 검토한다.

## 12. 시험 및 채택 기준

DTOE 순환·동시 변경·중단, AVE 위험 하한, VER 누락·위조·zero-test·skip·stale·변경된 판정기, EAVC 입력 및 환경 변경, lease 동시 경쟁, SCPE 결합 검증을 시험한다. 실제 판정기는 정상 구현, 미구현, 의도된 결함 및 동등한 대체 구현으로 검증한다. 실패·재시도·검증 자원·사람 개입·전체 성공 비용을 모두 집계한다. 선택적 테스트의 누락 실패율과 전체 회귀 결과를 비교한다.

이번 참조 시험은 61개 합성 판단 규칙을 실행했다. 테스트 러너 계약, 실제 컴파일·보안 검사, DB 경쟁, 운영체제 격리, 원격 Git 통합, 보호 판정기 및 실제 AI 성능은 시험하지 않았다. 실제 SRS AT 시험은 미수행이다. 참조 판정기는 합성 테스트 러너의 결과 형식만 사용한다. 문법 검사 등 다른 계약에 그대로 적용하지 않는다.

미결: 위험 점수 기준, 언어별 verifier adapter, 보호된 실행 환경, 검증 계획 schema, 전체 테스트 기준선, 비용/품질 비열등성, claim 원자성 및 target 갱신 구현. 다음: DESIGN-008 Security Architecture. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
