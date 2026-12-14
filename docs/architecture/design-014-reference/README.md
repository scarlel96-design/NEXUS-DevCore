# DESIGN-014 합성 측정 및 판정 시험

격리 JavaScript 실행 환경에서 referenceSuite를 직접 호출했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 수행하지 않았다.

결과: 56/56 PASS.

```text
PASS AGG includes failed task cost
PASS AGG all assigned denominator
PASS AGG zero accepted undefined
PASS AGG unknown cost not zero
PASS AGG estimated cost separated
PASS AGG mixed units rejected
PASS AGG duplicate IDs invalid
PASS AGG self report not accepted
PASS AGG stale pass not accepted
PASS AGG mandatory missing not accepted
PASS AGG BLOCKED retained
PASS AGG TIMEOUT retained
PASS AGG CANCELLED retained
PASS AGG PARTIAL retained
PASS AGG NOT_RUN retained
PASS METRIC positive saving
PASS METRIC negative saving
PASS METRIC zero denominator
PASS METRIC unknown numerator
PASS FACTOR output main effect
PASS FACTOR search main effect
PASS FACTOR interaction
PASS FACTOR combined effect
PASS FACTOR missing cell rejected
PASS FACTOR antagonism
PASS PAIR difference
PASS PAIR discordance
PASS PAIR both directions
PASS PAIR missing pair rejected
PASS PAIR duplicate independent unit rejected
PASS POWER 5 pp approximate
PASS POWER 3 pp approximate
PASS POWER 2 pp approximate
PASS POWER invalid margin
PASS ORACLE discrimination candidate
PASS ORACLE wrong correct
PASS ORACLE wrong nop
PASS ORACLE wrong alternate
PASS ORACLE wrong mutant
PASS ORACLE unprotected hold
PASS ORACLE stale hold
PASS GATE evidence candidate not approval
PASS GATE veto securityViolation
PASS GATE veto falsePass
PASS GATE veto mandatoryOmission
PASS GATE veto evidenceLoss
PASS GATE missing licenseVerified
PASS GATE missing oracleValid
PASS GATE missing comparable
PASS GATE missing complete
PASS GATE missing preregistered
PASS GATE missing current
PASS GATE missing independent
PASS GATE noninferiority boundary
PASS GATE benefit boundary
PASS GATE unknown estimate
```

AGG는 할당당 총비용과 독립 판정 상태를 합성 fixture에서 공급받는다. 실제 billing reconciliation 및 누락 비용 탐지 구현이 아니다. FACTOR는 네 셀의 선형 contrast를 계산한다. PAIR는 독립 ID를 가진 합성 이진 결과를 집계한다. POWER는 명시된 z값과 discordance의 정규근사 산술 검산이다. 실제 표본 크기 산정이나 통계 검정은 아니다. ORACLE과 GATE는 주어진 상태를 판단할 뿐 실제 보호 테스트, 신뢰구간, 공급망 또는 제품 품질을 검증하지 않는다. ADOPTION_CANDIDATE는 실제 채택 승인이 아니다. 실험 계획 예시는 DRAFT_NOT_AUTHORIZED이며 실제 할당 0건, 유료 API 승인 NONE이다. SRS AT 및 제품 벤치마크는 미수행이다.
