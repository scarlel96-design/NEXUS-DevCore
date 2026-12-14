# DESIGN-009 — Optimization Architecture

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/COMMON-USAGE-CONTRACT.md): D014와 같은 할당·시도·사용량·독립 판정 원장을 사용한다. 분모는 전체 할당이다. 시작 수와 실제 시도 수는 별도다. 비용은 실패·취소와 재시도까지 포함한다.
- 기준 commit: 2f7aa3b006ddec96395355f478f887ce84c0e970
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data](DESIGN-004-DATA-ARCHITECTURE.md), [Context & Intelligence](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Memory & Handoff](DESIGN-006-MEMORY-HANDOFF.md), [Quality & Workflow](DESIGN-007-QUALITY-WORKFLOW.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md).
- 범위: OPT-001~008 및 RUN/NFR/CTX/BEN/SEC/WRK 제약. IF-12 상세화.
- [합성 참조 시험](design-009-reference/README.md). 제품 구현 및 출시 승인 아님.

## 1. 목표와 책임

완료 조건을 충족하는 작업당 전체 비용 및 시간을 줄인다. 토큰 절감률은 중간 지표다. 필수 품질·보안·사용자 제약을 유지한다. OPT는 계측, 정책 추천 및 효용 평가를 담당한다. APP가 정책을 조율한다. RUN은 자원 제한과 실행을 집행한다. SEC는 승인 및 공개를 결정한다. VER는 독립 판정을 발급한다. WRK는 작업 담당권과 상태를 관리한다. OPT가 다른 도메인의 권한 또는 판정을 변경하지 않는다.

Phase 1은 Usage Ledger, 기본 계측, 보수적 설정 및 기준선 복귀를 제공한다. Phase 2~4의 최적화는 해당 엔진의 검증 범위 안에서 적용한다. Phase 5는 실측 기반 AOP, 모델 라우팅 및 병렬 작업을 선택적으로 제공한다. 핵심 기능에 AI 공급자 계정, GPU, 외부 API 또는 원격 telemetry를 요구하지 않는다.

```mermaid
flowchart TD
 A[Task features and constraints] --> P[AOP]
 B[Usage ledger and local profiling] --> P
 P --> R[Bounded policy recommendation]
 R --> G[SEC / RUN / VER / WRK gates]
 G --> E[Enabled optimization or baseline]
 E --> O[Independent outcomes]
 O --> B
 O --> F[RBG benefit guard]
 F --> P
```

## 2. Usage Ledger

UsageEvent 후보: event_id, project_id, workspace_id, task_id, attempt_id, request_id, provider, model/version, host/version, reasoning configuration, billing route, metric definition ID, metric, unit, value, measurement kind, coverage, timestamp, provenance, policy_revision. 요청 및 작업 식별자는 비밀을 포함하지 않는다. 동일 공급자 응답의 재수집은 idempotent event ID로 처리한다. 수정 보고값은 원기록을 보존하고 supersession을 기록한다.

| 측정 유형 | 의미 |
|---|---|
| MEASURED | 직접 계측한 값 |
| REPORTED | 공식 공급자/도구에서 보고한 값 |
| ESTIMATED | 문서화된 모형·가격표·토크나이저의 추정값 |
| UNKNOWN | 계측 불가 또는 누락; 값은 null |

토큰 단위와 billing unit을 혼동하지 않는다. 공급자별 metric definition registry에 total/subset/disjoint/unknown 관계를 명시한다. 예를 들어 어떤 공급자의 cached input이 input total의 부분집합이면 다시 더하지 않는다. reasoning tokens가 output total에 이미 포함되면 다시 더하지 않는다. 모든 공급자의 형식이 동일하다고 가정하지 않는다. 관계가 미확인인 토큰 항목은 별도 보존하고 합계 UNKNOWN으로 표시한다. 실제 공식 정의는 어댑터 버전별 검증을 요구한다.

가격표 기반 예상 비용은 ESTIMATED다. 공식 사용량 보고, 실제 청구 및 구독 사용량 관측을 별도 기록한다. 가격표와 환율의 적용 시점 및 단위를 보존한다. 서로 다른 통화 또는 credit을 근거 없이 합산하지 않는다. 구독 한도와 API 토큰 또는 API 비용의 환산을 금지한다. 호스트가 숨은 요청 또는 실제 소비량을 제공하지 않으면 계측 범위를 표시한다. 프롬프트 크기 감소를 구독 사용량 감소로 보고하지 않는다.

재시도, 실패, timeout, 취소, 도구 실행, 검증, 모델 전환, 추가 원문 조회 및 사람 개입 시간을 작업과 연결한다. 한 작업의 여러 attempt를 별도 기록한다. 작업 비용 집계는 모든 attempt 및 관련 비용을 포함한다. 중복 provider report 및 provider subtotal을 제거한다. 작업과 요청을 매핑할 수 없는 비용은 별도 미귀속 항목으로 표시한다. 누락값을 0으로 치환하지 않는다. 실제 청구액과 estimated cost를 혼합한 단일 확정 금액을 만들지 않는다.

## 3. 품질 보정 효율과 AOP

Accepted task는 사전에 정의한 독립 수용 기준을 통과한 작업이다. 동일 평가 단위와 동일 비용 단위에서 다음 지표를 사용한다.

```text
cost_per_accepted = total_cost_of_all_assignments / accepted_assignments
time_per_accepted = total_assignment_wall_time / accepted_assignments
success_rate = accepted_assignments / assigned_tasks
```

accepted_assignments가 0이면 비용/시간 비율은 정의하지 않는다. 비용 누락 또는 집계 범위 불일치가 있으면 전체 비용을 확정하지 않는다. 병렬 실행에서는 작업별 시간 합계와 batch makespan, 인간 개입시간을 분리한다. 절감률은 baseline이 양수이고 분모와 계측 범위가 동일한 경우만 계산한다.

AOP는 출력 뷰, 검색 수준, context budget, 캐시, 검증 재사용, 자원 및 라우팅의 정책 후보를 관리한다. 각 기술을 독립적으로 최대화하지 않는다. 출력 축약이 재조회 또는 provider prefix cache 무효화를 증가시키는 경우 전체 비용을 평가한다. 각 최적화의 단독 효과와 조합 효과를 구분한다. 절감률을 단순 합산하지 않는다.

| 정책 상태 | 의미 |
|---|---|
| BASELINE | 승인된 기존 동작; 필수 보안 유지 |
| SHADOW | 추천 및 계측만; 실제 동작 변경 없음 |
| TRIAL | 승인된 제한된 비교 시험 |
| ENABLED | 해당 적용 범위에 한해 승인된 정책 |
| DISABLED | 역효과 또는 위험으로 중지 |

초기 기준은 BASELINE 또는 명시적 보수적 기능이다. 고급 자동 최적화는 SHADOW부터 시작한다. shadow만으로 인과 효과를 확인했다고 주장하지 않는다. trial은 사전 정의된 과제, 비교 기준, 예산, 정책 및 독립 판정기를 요구한다. 실제 효과가 확인되면 승인된 범위에 한하여 ENABLED로 전환한다. 정책 변경은 revision으로 기록한다. 프로젝트 간 결과는 자동 승계하지 않는다.

정책 프로필 후보: MANUAL, ECONOMY, BALANCED, QUALITY. 프로필은 선택 최적화의 비용·시간·품질 우선순위다. 필수 품질과 보안 수준을 변경하지 않는다. 기본 프로필 및 임계값은 사용자 검토와 시험 후 확정한다.

## 4. RBG: Optimization Benefit Guard

RBG는 이전 연구의 Routing Benefit Guard를 모든 최적화 정책에 확장한 공통 판단 규칙이다. 별도 중복 엔진을 만들지 않는다.

필수 보안 위반, 필수 검증 누락 또는 확인된 품질 저하는 즉시 중지 후보로 분류한다. 승인된 보호 기준선으로 복귀한다. 실행 중 외부 작업은 안전한 중단 지점을 확인한다. 이미 발생한 외부 부작용을 자동 역전하거나 명령을 재실행하지 않는다.

정상 후보는 동일 조건의 보호된 비교 결과, 현재 model/host/tool/policy revision, 충분한 관측 범위, 품질 비열등성 및 사전 지정 최소 효용을 요구한다. 신뢰구간 또는 적절한 표본 한계를 보고한다. 후보의 효용 하한이 최소 기준을 충족하지 못하면 기준선을 유지한다. 단일 성공으로 자동 채택하지 않는다. 실제 수치와 임계값은 DESIGN-014에서 고정한다. 모델, 하네스, 비용 정의, 언어, 저장소 또는 검증 기준 변경은 영향 범위 내 기존 정책을 재평가한다.

복귀는 최적화 설정만 변경한다. 프로젝트 데이터, 검증 증거, 사용자 설정, 보안 정책 및 승인 원장을 삭제하거나 낮추지 않는다. baseline에서도 필수 보안과 품질 제약을 적용한다.

## 5. AMRE: Adaptive Model Routing Engine

| 처리 수준 | 후보 |
|---|---|
| AI-0 | 결정적 소프트웨어 처리 |
| AI-1 | 경량 모델 |
| AI-2 | 일반 모델 |
| AI-3 | 고성능 모델 |
| AI-4 | 고성능 모델과 강화 검증 |
| AI-5 | 선택적 다중 모델 또는 검토자 |

수준은 고정된 제품 순위가 아니다. 모델 능력, task 특성, 위험, 실제 도구 권한, 검증 가능성 및 측정 비용에 따라 결정한다. AI-0으로 충분한 작업은 모델을 호출하지 않는다. 파일 해시, 구조 검색, 결과 집계, 정적 조건 검사에는 결정적 알고리즘을 우선한다.

ProjectModelProfile 후보: provider/model/version, host/version, task family, language, reasoning setting, allowed disclosure, observed sample count, acceptance, cost, time, retries, uncertainty, evidence refs, last validation. 모델 갱신 및 환경 변화는 profile의 현재성을 재검사한다. 특정 모델의 영구적 우위를 가정하지 않는다. 실측 부족 시 사용자 선택 또는 기존 호스트 모델을 유지한다.

공식 인터페이스가 모델 전환을 제공하지 않으면 추천만 제공한다. MCP 서버가 host 모델이나 구독 세션을 제어한다고 가정하지 않는다. 별도 유료 API 사용은 명시적 별도 승인, 비용 상한, 수신자 및 데이터 공개 권한을 요구한다. 구독 인증이나 사용량 제한을 우회하지 않는다. 공식적으로 예산을 관측하거나 제한할 수 없는 환경에서 자동 지출 제어를 보장하지 않는다. 자동 전환은 기본 비활성이다.

## 6. VGMC: Verification-Guided Model Cascade

1. 작업의 권한, 예산 및 필수 검증 수준을 확인한다.
2. 충분한 결정적 도구 또는 승인된 모델을 선택한다.
3. 독립 검증 결과를 조회한다.
4. 실패 원인을 분류한다.
5. 모델 한계가 확인된 경우 제한된 전환 후보를 평가한다.
6. 현재 승인, 예산, 공개 정책 및 남은 재시도 횟수를 확인한다.
7. 승인된 후보로 새 attempt를 시작한다.
8. 모든 비용 및 최종 판정을 기록한다.

환경 장애, 권한 거부, 누락 도구, 네트워크 장애는 모델의 추론 실패와 분리한다. 원인이 불명확하면 추가 진단 또는 사람 검토로 전환한다. 오래된 PASS 또는 self-reported PASS에서 작업을 종료하지 않는다. 필수 검증 실패 후 모델 전환으로 이를 숨기지 않는다. 전환은 이전 실행 권한을 승계하지 않는다. 이전 부작용과 현재 snapshot을 확인한다. PAHP를 사용해 유효한 근거만 전달한다.

단순 2단계 연구 모형: E=C_L+C_V+(1-p_L)(C_H+C_R). C_L은 경량 처리, C_V는 첫 검증, p_L은 첫 단계에서 실제 수용 기준을 충족할 확률, C_H는 상위 처리 및 그 검증, C_R은 인계·복구 비용이다. 이 식은 모든 실패를 상위 처리로 보내며 추가 반복이 없다는 가정이다. 최종 성공률과 false PASS 위험은 별도 평가한다. 동일 품질을 전제할 수 없다면 기대 비용만으로 채택하지 않는다.

## 7. Loop Detection 및 경험 재사용

반복 실패 signature는 현재 작업 ID, operation, 관련 입력 digest, 환경, 오류 코드, 중요한 진단 및 검증 계획에 연결한다. 동일 문자열만으로 동일 원인을 확정하지 않는다. FAER의 과거 실패 경험을 참고한다. 동일 입력과 같은 실패가 반복되고 새 근거가 없는 경우 검토를 요청한다. 임계값은 실험 후 고정한다. 초기 참조는 임의의 3회 fixture를 사용한다.

추가 조회가 증가하면 누락 필수 근거, 지나친 NALC 또는 BACS 제한, 원본 접근 실패 및 부정확한 관계를 확인한다. 선택적 최적화를 축소하거나 기준선으로 복귀한다. 예산 초과가 예상되거나 반복 횟수 한도에 도달하면 안전하게 중단한다. 새 입력과 새 증거를 가진 유효한 재시도를 자동 차단하지 않는다. 실제 결과가 불명확한 실행을 자동 재실행하지 않는다.

## 8. ARG: Adaptive Resource Governor

Core의 자원과 외부 프로세스의 자원을 구분한다. 시작시간, CPU time, wall time, RSS, disk IO, cache 크기, index 크기, 외부 프로세스 수, 대기열 및 조회 지연을 기록한다. GPU 사용은 선택 기능에서 별도 계측한다. 지원하지 않는 OS 계측값은 UNKNOWN이다.

| 프로필 후보 | Core 작업자 | Core 메모리 목표 | 캐시 목표 |
|---|---:|---:|---:|
| ECO | 2 | 128 MiB | 256 MiB |
| BALANCED | 4 | 256 MiB | 1 GiB |
| PERFORMANCE | 8 | 512 MiB | 4 GiB |

위 수치는 초기 실험용 가설이다. 지원 장비의 요구 사양이나 측정된 사용량 또는 OS 강제 상한이 아니다. 실제 기본값은 DESIGN-013과 Phase 0 시험 후 결정한다. 외부 LSP, 컴파일러, 모델 및 플러그인에 별도 제한을 설정한다. 설정값과 실제 강제된 제한을 구분한다.

지연 초기화, 온디맨드 분석, bounded queue, streaming, 취소 및 backpressure를 적용한다. 메모리/디스크 압박 시 재생성 가능한 cache를 우선 정리한다. 필수 증거·요구사항·승인·기억을 자원 확보를 위해 자동 삭제하지 않는다. 필요한 자원 제한을 적용할 수 없는 위험 작업은 BLOCKED다. 저사양에서 고급 기능을 비활성화하더라도 필수 보안/검증은 유지한다. 디스크 공간 부족은 state transaction의 오류 처리와 연결한다.

## 9. APC: Adaptive Parallelism Controller

단일 에이전트를 기준선으로 유지한다. DAG에서 현재 실행 가능한 독립 작업만 후보로 선택한다. 동시성 상한은 CPU, RAM, 정책, 실제 계측 가능한 예산, 격리, 작업 독립성 및 외부 도구 제한 중 최소값이다. 할당 가능한 slot은 실제 측정 및 예약 원장에서 계산한다. 프로필의 작업자 숫자만으로 안전한 병렬도를 보장하지 않는다.

병렬 실행의 경제성은 단일 기준선 대비 batch makespan, 작업별 성공률, 합산 비용, 재작업, 통신·통합·검증 비용으로 평가한다. 기대 이득이 불명확하거나 의미 충돌 위험이 해결되지 않으면 단일 작업으로 제한한다. 자원 또는 권한이 부족하면 새 작업을 시작하지 않는다. WRK의 claim 및 fencing epoch와 SEC 권한을 사용한다. OPT는 직접 작업을 할당하거나 담당권을 발급하지 않는다. SCPE의 결합 검증을 유지한다.

## 10. Self-Profiling 및 피드백

기본 계측은 로컬 metadata 중심으로 제한한다. 코드 본문, 프롬프트, 비밀 및 자격 증명은 telemetry 기본값에서 제외한다. 샘플링 정책으로 자체 계측 비용을 제한한다. 계측 비활성 상태에서 필수 감사 이벤트를 제거하지 않는다. 원격 export는 별도 공개 승인과 비밀 검사 이후에만 제공한다.

| 측정 | 활용 |
|---|---|
| 인덱스 cold/warm/변경 후 | 분석기 선택 및 cache 정책 |
| context 후보 회수율과 재조회 | BACS/NALC 정책 |
| 실제 캐시 적중 및 불일치 | Delta/EAVC 유효성 및 비용 |
| 작업별 검증 비용과 성공률 | AVE 선택 검사 및 AOP |
| 모델별 retry/완료 비용 | AMRE/VGMC 추천 |
| Core 및 외부 자원 | ARG/APC |

데이터에 프로젝트별 계측 범위, 도구 버전, policy revision 및 평가 provenance를 연결한다. 연구용 프로필 학습은 보호된 평가 과제와 분리한다. 최적화 대상과 독립 판정기의 변경 권한을 분리한다. 사용량, 비용 및 효용이 검증되지 않은 데이터는 추천 참고값으로 제한한다.

## 11. 내부 계약 및 요구사항 추적

| 기능 | 관련 SRS | 최초 Phase |
|---|---|---|
| 계측 출처와 토큰 정의 | OPT-001/002 | 1 |
| API/구독 분리 | OPT-003 | 1 |
| 전체 비용 및 실패 | OPT-004 | 1 |
| 비활성화/기준선 | OPT-005 | 1 |
| 자원 측정과 제한 | RUN-009, NFR-004/005 | 1~2 |
| 컨텍스트 및 prefix 정책 | CTX-005/008/009 | 2 |
| AOP/RBG/AMRE/VGMC | OPT-006/007 | 5 |
| Loop Detection | OPT-008 | 5 |
| APC | WRK-007, OPT-006/007 | 5 |
| 비교 및 품질 게이트 | BEN-001/003~007 | 해당 Phase |

IF-12는 measurement refs, baseline, policy, task feature 및 uncertainty를 입력받고 recommendation/ bounded policy와 근거를 반환한다. 실제 실행 권한은 IF-03/11, 명령 실행은 IF-04, 검증은 IF-10, 작업은 IF-09가 담당한다. 저장 후보: usage_event, metric_definition, cost_reconciliation, task_cost_summary, policy_revision, policy_trial, model_profile, resource_sample, optimization_evaluation, retry_signature. DESIGN-004 참조 SQL은 변경하지 않는다. 실제 schema 및 migration은 별도 검증한다.

## 12. 시험 및 미결

이번 합성 참조 시험은 61개 판단 규칙을 실행했다. 토큰 부분집합 합산, 실패 비용 포함, 미측정 처리, 품질·보안 veto, routing capability, 유료 API 승인, 검증 기반 전환, 자원 상한 및 반복 실패 판단을 확인했다.

실제 공급자 usage schema 및 구독 계산, 청구 대조, 모델 호출, 컨텍스트 절감률, 통계적 비열등성, CPU/RAM 제한, 병렬 성능, SQLite 원자성 및 실제 호스트 자동 전환은 시험하지 않았다. 합성 CANDIDATE는 권한 또는 실행 승인이 아니다. 실제 프로필, 통계 기준, resource governor 구현, 지원 모델/호스트, 가격표와 budget contract 및 telemetry retention은 미결이다. SRS AT 시험은 별도 수행한다.

다음: DESIGN-010 Integration Protocol. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
