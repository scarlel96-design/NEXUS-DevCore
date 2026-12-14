# DESIGN-009 합성 최적화 판단 시험

이번 작성 단계에서 격리 JavaScript 실행 환경의 referenceSuite를 직접 호출했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 하지 않았다.

결과: 61/61 PASS.

```text
PASS LEDGER subset metrics not double counted
PASS LEDGER unknown contract
PASS LEDGER missing input unknown
PASS LEDGER valid zero
PASS LEDGER impossible cached subset
PASS LEDGER impossible reasoning subset
PASS LEDGER invalid numeric
PASS LEDGER failed attempt included
PASS LEDGER zero accepted undefined
PASS LEDGER unknown cost not zero
PASS LEDGER mixed units rejected
PASS LEDGER duplicate task rejected
PASS LEDGER estimates not billed
PASS AOP benefit candidate
PASS AOP hard veto securityViolation
PASS AOP hard veto mandatoryFailure
PASS AOP hard veto qualityRegression
PASS AOP missing comparable
PASS AOP missing current
PASS AOP missing qualityEstablished
PASS AOP missing metricsComplete
PASS AOP missing approved
PASS AOP insufficient net benefit
PASS AOP negative benefit
PASS AOP invalid estimate
PASS AMRE eligible candidate
PASS AMRE deterministic first
PASS AMRE missing hostSupportsSwitch
PASS AMRE missing officialInterface
PASS AMRE missing usageObservable
PASS AMRE missing budgetKnown
PASS AMRE missing profileCurrent
PASS AMRE missing approved
PASS AMRE paid API not approved
PASS AMRE paid API separately approved
PASS AMRE disclosure denied
PASS AMRE high risk insufficient model
PASS VGMC bounded escalation candidate
PASS VGMC verified success stops
PASS VGMC stale pass revalidate
PASS VGMC self report revalidate
PASS VGMC environment failure not model failure
PASS VGMC permission failure blocked
PASS VGMC limit budget
PASS VGMC limit retryRemaining
PASS VGMC limit authorized
PASS VGMC limit strongerAllowed
PASS ARG/APC tightest bound
PASS ARG/APC no memory
PASS ARG/APC unknown cap
PASS ARG/APC enforcement absent
PASS ARG/APC no isolation
PASS ARG/APC no parallel approval
PASS ARG/APC benefit unknown single
PASS ARG/APC semantic conflict unknown single
PASS ARG/APC no ready work
PASS LOOP repeat without progress review
PASS LOOP changed input continue
PASS LOOP new evidence continue
PASS LOOP unknown signature
PASS LOOP budget stop
```

합성 provider contract는 실제 공급자의 토큰 응답 형식이 아니다. 비용 fixture는 작업별 총비용을 이미 합산한 정수 단위를 사용한다. 실제 attempt reconciliation 및 청구 검증은 수행하지 않았다. 비교 가능성, 독립 품질, 통계 효용 하한, 권한, budget 및 격리 상태는 합성 입력으로 제공한다. 실제 통계 시험, 모델 전환, provider API, 자원 강제, 동시 scheduler, OS, DB, 성능 및 제품 보안은 시험하지 않았다. CANDIDATE는 실제 실행 또는 채택 승인이 아니다. SRS 수용 시험은 미수행이다.
