# DESIGN-014 — Benchmark Specification

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/COMMON-USAGE-CONTRACT.md): D009와 동일한 정규화 및 수용 규칙을 적용한다. 비용 채택 심사에는 등록된 실험과 완전한 비용 범위가 필요하다. 보호 계획의 ID와 증거는 [검증 계약](../development/final-design-remediation/r01/VERIFICATION-PLAN-CONTRACT.md)을 따른다.
- 기준 commit: 9d7308f696b1e98dc41e7c4abab52f628339ed1a
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [Phase 0](../development/PHASE-0-VALIDATION.md), [Evidence Register](../research/EVIDENCE-REGISTER.md), [Optimization](DESIGN-009-OPTIMIZATION-ARCHITECTURE.md), [Performance](DESIGN-013-PERFORMANCE-ARCHITECTURE.md).
- 범위: BEN-001~007, OPT-001~008, NFR-004/005, VER 및 REL-006. NDEB의 비교 실험과 평가 계약을 정의한다.
- [시험 계획 예시](design-014-reference/experiment-plan.example.json), [측정 및 판정 참조 시험](design-014-reference/README.md).
- 실험 승인, 지출 승인 또는 제품 성능 입증이 아니다.

## 1. 평가 목적과 책임

NEXUS Development Efficiency Benchmark(NDEB)는 정확한 작업 완료에 필요한 전체 비용, 사용량, 시간을 비교한다. 토큰 감소를 최종 성공으로 간주하지 않는다. 독립 평가자는 보호된 요구사항과 oracle을 관리한다. RUN은 실행 증거를 기록한다. VER는 판정을 검증한다. OPT는 측정과 추천을 수행한다. 후보 최적화는 oracle, 기준선, 과제 또는 판정 기준을 변경하지 못한다. 평가 환경에서 실제 테스트 격리를 검증하지 못하면 해당 결과를 독립 증거로 사용하지 않는다.

Phase 0은 동일 조건 계획, 후보 라이선스 및 oracle 검증을 우선한다. Phase 1은 기본 2×2 비교를 수행한다. 고급 기능은 해당 Phase에서 추가 평가한다. Phase 7은 공개 과제, 독립 신규 과제 및 실제 프로젝트 평가를 별도로 보고한다. 설계 문서 게시로 외부 실행, 유료 API, 계정 연결, 사용자 PC 변경을 승인하지 않는다.

## 2. 실험 등록 및 동일 조건

실험 전 다음 항목을 고정한다: experiment ID/revision, task list 및 digest, initial Git/snapshot, host/model/version, reasoning, 공식 feature 설정, tool version, permissions, OS/hardware, isolation, cache condition, budget/deadline, baseline, oracle, primary metrics, margin, minimum benefit, sample plan, exclusion rule, randomization seed, analysis code 및 approval refs.

모델 버전 또는 실제 설정을 고정할 수 없으면 해당 제한을 기록한다. 버전 변동이 결과에 영향을 주면 별도 stratum으로 분리하거나 재실행한다. 공급자 비결정성을 seed만으로 제거했다고 주장하지 않는다. 시간대 및 공급자 상태의 영향을 줄이기 위해 동일 과제의 arm 순서를 무작위화하고 시간 block 내 균형을 유지한다. 모든 원시 할당과 실제 시도 및 중단을 보존한다.

Baseline은 기존 host의 정상 기본 기능을 유지한다. 내장 검색, context caching, 공식 도구 및 기본 최적화를 불리하게 비활성화하지 않는다. 필수 안전 조건은 모든 arm에 동등하게 적용한다. NEXUS 미사용 arm의 작업은 독립 외부 보호 및 oracle로 평가한다. 기존 host의 별도 보안 기능과 NEXUS가 적용하는 보호의 차이를 기록한다. 실험에 필요한 보호가 실제 동일 조건으로 확보되지 않으면 비교의 범위를 제한한다.

## 3. 2×2 기본 실험

| Arm | Output optimization | Search/context optimization |
|---|---|---|
| A00 | Off | Off |
| A01 | On | Off |
| A02 | Off | On |
| A03 | On | On |

Off는 선택 최적화 미사용을 뜻한다. 필수 보안, 진단, 증거 및 정확도 조건을 제거하지 않는다. A00에는 NEXUS 최적화가 없다. 동일 외부 계측기를 모든 arm에 사용한다. 계측기의 overhead를 보고한다. A01~A03의 초기 설치, 설정, 색인 및 cache 생성 비용도 측정한다. 비교 세션을 격리하고 다른 arm의 생성물이나 기억을 누설하지 않는다. warm cache는 동일한 사전 정의된 준비 작업으로 조성한다.

동일 단위의 선형 metric Y에 대해 다음 contrast를 계산한다.

- Output main effect = ((Y01-Y00)+(Y03-Y02))/2.
- Search main effect = ((Y02-Y00)+(Y03-Y01))/2.
- Interaction = Y03-Y01-Y02+Y00.
- Combined effect = Y03-Y00.

비용의 음수 contrast는 감소다. 성공률의 양수 contrast는 증가다. interaction은 단순한 절감률 합산이 아니다. 같은 task/block에서 계산하고 집계한다. 비용/수용 작업 비율은 비선형 metric이므로 raw totals와 성공 수를 함께 보고한다. 비율에 대한 contrast 및 신뢰구간은 cluster resampling으로 평가한다. 단일 arm 평균만으로 interaction의 통계적 유의성을 주장하지 않는다.

## 4. 추가 비교 및 ablation

| 실험 | 비교 조건 |
|---|---|
| ACIE/Delta | 기본 텍스트 vs 구조 검색; 증분 vs 전체 재구축 |
| EBPM/GAMV/PAHP | 수동 인계 vs 검증된 기억/인계; 동일 상태 재개 |
| NALC/BACS | 원문 정책 기준선 vs 선택 최적화; 재조회 포함 |
| EAVC/AVE | 전체 필수 검증 기준선 vs 유효한 선택 검사 및 재사용 |
| ACD | 고정 도구 집합 vs 지원되는 적응형 공개 |
| AMRE/VGMC | 고정 모델 vs 승인된 라우팅; 별도 실험 |
| APC/SCPE | 단일 에이전트 vs 병렬; 통합/조정 비용 포함 |
| Visual Pack | 기존 검사 vs 실제 render/interaction 추가 |
| ARG | 동일 작업에서 프로필별 성능 및 정확도 |

모델 자체 변경은 기본 2×2에 포함하지 않는다. 전체 기능 적용 후 각 선택 기능만 제거하는 minus-one 실험은 필수 제약을 유지한다. 기능 간 상호작용과 실행 순서를 기록한다. 실험 수가 많으면 1차 비교를 사전에 지정하고 나머지를 탐색 분석으로 구분한다.

## 5. 과제 계층 및 데이터셋

| Level | 평가 내용 |
|---|---|
| B0 | 단위 계산 및 계약 시험 |
| B1 | 합성 파일/로그/보안/캐시/DB fixture |
| B2 | 실제 기록 출력 및 고정 저장소 분석; AI-free |
| B3 | 제한된 실제 AI pilot |
| B4 | 실제 개발 과제와 다언어 저장소 |
| B5 | 장기 세션, 모델 교체, 병렬·통합, 장애 복구 |
| B6 | 독립 holdout, 사용자 pilot, 출시 평가 |

후보 과제 분포: 신규 독립 과제 60개 중 bug fix 10, feature 10, refactor 8, search/context 8, memory/handoff 8, security/verification 8, UI 8. 이는 탐색용 설계이며 통계적 충분성이나 사용료 승인을 의미하지 않는다. 언어, 저장소 크기, 난이도, 위험도, 작업 형태 및 호스트별로 strata를 정의한다. 공개 데이터셋은 contamination 및 이미 학습된 정답의 가능성을 기록한다. 평가용 신규 과제는 구현 및 정책 튜닝에서 분리한다. 실패한 holdout 과제를 삭제하거나 교체하지 않는다.

SWE-bench 계열, Terminal-Bench/Harbor, RepoBench, CrossCodeEval, LiveCodeBench, Aider Polyglot, SkillsBench, LongMemEval, AgentDojo, Design2Code는 기존 R16의 검토 후보다. 이번 문서에서 최신 버전, 실제 범위, 사용 조건 또는 성능을 재확인하지 않았다. 각 후보의 실제 출처, commit, dataset digest, 라이선스, task 및 oracle 타당성을 감사한 후 사용한다. 공개 점수끼리 환경이 다르면 직접 비교하지 않는다. 동일한 과제의 비독립 변형과 반복 실행은 독립 표본으로 부풀리지 않는다.

## 6. 독립 oracle 및 증거 계약

시험 전에 수용 조건을 요구사항 ID와 연결한다. Oracle은 정상 참조 구현을 통과시키고 미구현 Nop과 사전 지정 결함을 거부해야 한다. 유효한 대체 구현을 불필요하게 거부하지 않아야 한다. 알려진 mutation을 사용해 검사 민감도를 확인한다. 모든 결함을 찾는다는 보장은 아니다. 각 fixture의 기대 결과, 실제 결과, 실행 원본 및 oracle digest를 보존한다. 사전 점검에 실패한 oracle은 HOLD다.

작업자에게 보호된 holdout 정답, 평가 내부 기준 또는 변경 권한을 제공하지 않는다. 공개 테스트와 비공개 수용 테스트를 구분한다. 비공개 과제는 사용자 승인 및 합법적 데이터만 사용한다. 별도 권한/보호된 CI 등 실제 독립 경계를 확인한다. 컴파일러, test runner 및 원본 artifact를 검증한다. 테스트가 삭제·skip·약화되거나 0건 실행된 경우 실제 PASS로 인정하지 않는다. 검증 결과, 작업 상태, 승인 상태를 별도 관리한다.

RunRecord와 EvidenceRecord는 DESIGN-007을 따른다. 추가 BenchmarkAssignment 후보: experiment ID, task ID, block ID, arm, repetition ID, assigned order, initial snapshot, deadline, budget, outcome, all attempt refs, evidence refs, exclusion reason, measurement coverage. 각 할당의 최종 상태를 보존한다. 별도 attempt는 같은 할당에 연결한다. 실험 중단 또는 미실행도 원장에 남긴다.

## 7. 핵심 지표

| 지표 | 정의 및 단위 |
|---|---|
| Acceptance rate | 독립 수용 통과 할당 수 / 전체 할당 수 |
| Cost per accepted | 전체 할당의 모든 비용 / 수용 통과 수 |
| Time per accepted | 전체 할당의 wall time 합 / 수용 통과 수 |
| Batch makespan | batch 시작부터 최종 종료까지 |
| Tokens | 공급자 정의에 맞는 input/output/cache/reasoning |
| Subscription usage | 공식 관측 가능한 동일 단위; API와 분리 |
| Human time | 실제 사람 개입 시간; wall time과 별도 |
| Retry/rework | 재시도 횟수·수정 비용·추가 조회 |
| Context precision/recall | 고정 gold unit 집합과 검색 결과 비교 |
| Required preservation | 필수 진단·제약·원문 근거의 보존 여부 |
| Freshness | 오래된 근거를 현재로 반환한 수 및 분모 |
| Resource | Core/외부 peak RSS, CPU time, disk, p50/p95/p99 |
| Security and false PASS | 실제 정의된 위반·오판 수 및 시험 수 |

수용 작업의 정의는 task별 사전 기준을 사용한다. 모든 할당을 분모에 포함하는 분석을 기본으로 한다. 실제 시작하지 못한 할당도 원인 및 상태를 표시한다. 예산/시간 초과, 취소, 환경 장애, 실패 및 partial은 성공이 아니다. 행정상 무효화가 필요한 경우 사전 규칙 및 이유를 보존하고 모든 할당 분석과 별도 민감도 분석을 제공한다. 실패 비용과 초기화·재시도·검증·인계·정리 비용을 포함한다. 공통 비용 배분 규칙을 사전에 정의한다. 수용 0건의 비용/시간 비율은 미정의다. 누락 비용은 0으로 처리하지 않는다. 비용 기록 범위가 불완전하면 절감 주장을 보류한다.

실측/보고/추정/미측정은 DESIGN-009와 동일하게 구분한다. 구독 사용량의 환산 근거가 없으면 토큰으로 계산하지 않는다. 실제 청구, 공급자 보고, 예상 가격표를 분리한다. 캐시 입력 및 reasoning 항목의 포함 관계를 확인한다. 합계가 불명확하면 UNKNOWN으로 둔다. NEXUS가 보지 못하는 host 내부 호출을 계측한 것처럼 주장하지 않는다. 실제 token reduction 및 API cost reduction은 해당 관측 범위에만 적용한다.

## 8. 통계 계획

주요 품질 지표는 paired acceptance-rate 차이 delta = candidate - baseline이다. 주요 효율 지표 후보는 cost per accepted의 상대 감소다. 양수의 기준선 및 동일 계측 범위를 요구한다. 비용을 확정할 수 없는 구독 호스트는 사전 등록된 공식 usage metric 또는 시간 지표로 별도 평가한다. 관측 후 유리한 1차 metric으로 바꾸지 않는다.

비열등성 margin 후보는 3 percentage points, 최소 비용 개선 하한 후보는 5%다. 단측 alpha 0.05를 초기 설계값으로 제안한다. 보안/필수 요구사항 위반은 별도 veto이며 margin으로 허용하지 않는다. 실제 margin, 최소 이득, alpha 및 분석 순서는 해당 실험의 승인된 사전 등록에서 확정한다. 비열등성 하한이 -margin보다 크고 효용 하한이 최소 이득보다 큰 경우에만 채택 후보를 검토한다. 단순히 통계적으로 유의한 차이를 발견하지 못했다는 이유로 비열등성을 인정하지 않는다.

독립 과제 또는 repository cluster를 resampling 단위로 사용한다. 반복 및 host별 결과가 같은 과제에 종속될 수 있음을 반영한다. paired block 구조를 유지한다. bootstrap 또는 적절한 paired/cluster-aware 방법의 타당성을 사전 검토한다. 효율 비율은 각 resample에서 분자·분모를 재집계한다. 수용 0건 또는 기준선 0인 resample의 처리 규칙을 사전에 지정하며, 안정적 추정 불가 시 HOLD한다. 신뢰구간의 방법, 유효 표본 수, seed, 분포 및 한계를 기록한다. 여러 확증적 비교는 사전 지정 hierarchical testing 또는 다중 비교 보정을 사용한다. 탐색 비교는 확증 결론으로 표시하지 않는다.

### 8.1 표본 크기 근사

독립 paired binary outcome의 차이가 0이고 discordance q를 가정한 정규근사:
n = ceil((z_(1-alpha)+z_(power))^2 * q / margin^2).
단측 alpha=0.05, power=0.8, q=0.2일 때:

| margin | 독립 pair 수 근사 |
|---|---:|
| 5 pp | 495 |
| 3 pp | 1374 |
| 2 pp | 3092 |

이는 실제 pilot에서 추정한 q 또는 정식 power analysis가 아니다. 이전 연구의 3 pp 약 1375는 반올림 근사이며, 위 z값으로 직접 계산한 ceil은 1374다. 군집, 탈락, 다중 비교, 비대칭 차이 및 실제 시험 방법을 반영하면 필요한 표본은 달라진다. pilot의 반복 수를 독립 pair 수로 계산하지 않는다. 표본이 부족하면 결론을 탐색으로 제한한다.

### 8.2 제한 pilot 후보

24개 과제 × 2개 host × 4개 arm × 3회 = 576 할당 실행의 후보 계획이다. 비용과 사용량을 확인한 후 규모를 승인한다. 576개의 독립 과제를 의미하지 않는다. 초기에는 B0~B2를 우선한다. 실제 유료/구독 모델을 실행하기 전에 별도 승인, 공식 제한, 비용 상한 및 안전 중지 조건을 확인한다. 실행을 자동 시작하지 않는다.

## 9. 성능 및 연구 목표

DESIGN-013의 PERF-01~10을 유지한다. 초기 CLI 시작 p95 100 ms 이하, ECO Core RSS 128 MiB 이하, 기본 압축 배포 50 MiB 이하 등의 목표는 시험 조건에 연결한다. 실제 값으로 보고하지 않는다.

| 지표 | 초기 연구 가설 | 장기 연구 가설 |
|---|---:|---:|
| 관측 토큰 감소 | 15~30% | 25~50% |
| 수용 작업당 API 비용 감소 | 10~25% | 20~40% |
| 전체 작업 시간 감소 | 10~20% | 20~40% |
| 반복 작업 감소 | 30~50% | 50~80% |
| 인계 관련 재분석 비용 감소 | 50~70% | 70~90% |
| 검증 비용/시간 감소 | 20~40% | 30~60% |

위 수치는 기존 R16의 탐색 가설이며 실제 공급자 한도 절감 또는 제품 성능이 아니다. 각 지표의 분모와 조건을 실제 protocol에서 확정한다. 로그, 컨텍스트, 인계의 국소 절감률을 합산하지 않는다. 성능 목표 미달 시 원인을 기록한다. 목표에 맞추기 위해 필수 제약을 낮추지 않는다.

## 10. 채택 및 중지 기준

| 결과 | 의미 |
|---|---|
| REJECT | 필수 보안/품질 위반 또는 알려진 무효 설계 |
| HOLD | 출처·라이선스·oracle·표본·환경·계측 부족 |
| REFERENCE | 연구 참고만; 제품 통합 없음 |
| EXPERIMENTAL | 별도 승인된 시험; 기본 비활성 |
| CONDITIONAL | 제한 범위의 추가 검증 및 명시 조건 |
| ADOPT | 독립 근거, 라이선스, 품질 및 효용 확인 후 별도 승인 |
| DEPRECATED | 변경/역효과로 재검토 및 제거 후보 |

알려진 무단 전송, 보호 기록 손실, 필수 정보 누락 또는 false PASS는 정의된 시험에서 0건을 요구한다. 관측 0건이 실제 위험 0을 증명하지 않는다. 위반 발견 시 해당 기능을 중지하고 원인을 조사한다. 합성 점수나 가중 평균이 veto를 상쇄하지 않는다. 비교 기준선, 보안 정책, 모델 및 도구 변경 시 관련 판정을 재평가한다. 실제 채택은 P0-09 및 이후 Phase gate에서 별도 승인한다.

기술 평가 가중치 후보는 사용량 20, 품질 20, 생산성 15, 호환성 10, 사용성 10, 보안 10, 자원 5, 개발 복잡도 5, 라이선스/확장성 5다. 합계 100이다. 점수 정의와 가중치는 사전 승인한다. 실제 근거가 없는 항목은 UNKNOWN으로 둔다. 과거 R16 정성 점수를 제품 실측으로 사용하지 않는다.

## 11. 결과 보고 및 재현

보고서는 환경/버전, task와 arm, 할당 수/수용 수, 실패/timeout/미실행, 관측 범위, 원본 증거, metric 단위, 분포, 신뢰구간, 제외/수정 이력, 품질/보안 veto, 비용 및 잔여 한계를 포함한다. 원시 데이터는 승인된 보존 정책 내에서 공개한다. 민감 소스, 비밀 및 평가 정답의 비공개 조건을 보존한다. 외부로 공개할 수 없는 자료는 접근 가능한 제한 증거를 연결하고 재현 범위의 한계를 기록한다.

## 12. 요구사항 추적 및 검증 상태

| 설계 | 요구사항 |
|---|---|
| 사전 등록 및 동일 조건 | BEN-001 |
| 외부 후보 출처 및 라이선스 | BEN-002 |
| oracle 독립성 및 반례 | BEN-003, VER-001/002/005/010 |
| 2×2 및 ablation | BEN-004 |
| 단위·분모·통계·실측/목표 | BEN-005, OPT-001~004, NFR-004/005 |
| veto 및 복귀 | BEN-006, OPT-005/007 |
| 공개/holdout/pilot 분리 | BEN-007, REL-006 |

이번 격리 JavaScript 참조 시험은 56개 합성 계산 및 판단 규칙을 실행했다. 실제 모델, 실제 공급자 사용량, 통계적 신뢰구간, 독립 oracle, 보호된 holdout, 실제 제품 성능, 라이선스 감사 및 SRS 수용 시험을 실행하지 않았다. 표본 수 및 factorial 계산은 주어진 합성 입력에 대한 산술 검증이다.

미결: 실제 평가 데이터와 라이선스, 독립 oracle 구현, host 고정 버전, 비용 승인, pilot 규모, cluster 구조 및 정식 power 분석, margin 및 효용 기준 승인. 다음: DESIGN-015 Development Roadmap. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
