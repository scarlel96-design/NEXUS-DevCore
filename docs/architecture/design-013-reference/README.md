# DESIGN-013 합성 성능 판단 시험

격리 JavaScript 실행 환경에서 referenceSuite를 직접 호출했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 수행하지 않았다.

결과: 62/62 PASS.

```text
PASS ADMIT available budget
PASS ADMIT exact remaining budget
PASS ADMIT unauthorized denied
PASS ADMIT cancelled
PASS ADMIT mandatory enforcement absent
PASS ADMIT expired deadline
PASS ADMIT oversized request
PASS ADMIT temporarily reserved memory wait
PASS ADMIT worker full wait
PASS ADMIT queue full no unbounded wait
PASS ADMIT invalid negative
PASS ADMIT invalid existing reservations
PASS ADMIT unsafe integer
PASS EVICT oldest eligible first
PASS EVICT deterministic tie
PASS EVICT no need no deletion
PASS EVICT protects STATE
PASS EVICT protects EVIDENCE
PASS EVICT protects APPROVAL
PASS EVICT protects MEMORY
PASS EVICT protects BACKUP
PASS EVICT protects AUDIT
PASS EVICT protects pinned
PASS EVICT protects active
PASS EVICT protects leased
PASS EVICT rejects missing rebuildable
PASS EVICT rejects missing owned
PASS EVICT rejects missing eligible
PASS EVICT insufficient explicit
PASS EVICT duplicate IDs invalid
PASS EVICT invalid size
PASS PUBLISH complete generation candidate
PASS PUBLISH cancelled
PASS PUBLISH stale source
PASS PUBLISH stale analyzer
PASS PUBLISH missing complete
PASS PUBLISH missing integrity
PASS PUBLISH missing dependenciesKnown
PASS PUBLISH protected disk reserve
PASS PUBLISH invalid disk observation
PASS PUBLISH stale policy denied
PASS STREAM exact output boundary
PASS STREAM limited output explicit
PASS STREAM retained byte cap
PASS STREAM omitted byte count
PASS STREAM zero cap explicit
PASS STREAM invalid size
PASS METRIC p95 nearest rank
PASS METRIC p99 nearest rank
PASS METRIC empty unknown
PASS METRIC missing value not zero
PASS METRIC invalid quantile
PASS GATE measured candidate only
PASS GATE hard veto securityViolation
PASS GATE hard veto mandatoryOmission
PASS GATE hard veto evidenceLost
PASS GATE missing comparable
PASS GATE missing complete
PASS GATE missing qualityEstablished
PASS GATE missing resourceMeasured
PASS GATE slow candidate review
PASS GATE missing metric hold
```

ADMIT은 합성 예약량 및 정책으로 실행 후보만 판단한다. 실제 원자적 자원 예약이나 OS 제한을 집행하지 않는다. EVICT는 후보 ID와 논리 byte 합계를 계산하며 파일을 삭제하지 않는다. PUBLISH는 제공된 상태로 세대 게시 후보를 판단하며 DB transaction을 실행하지 않는다. STREAM은 숫자 chunk의 retained/omitted byte 수만 계산한다. 실제 I/O, 백프레셔, 인코딩, 진단 보존, 자식 프로세스는 검증하지 않는다. METRIC은 합성 표본의 nearest-rank quantile 계산이다. 실제 시간 계측이 아니다. GATE는 합성 비교 상태와 품질/보안 veto를 사용한다. 실제 제품 성능 또는 보안 검증, SRS AT 시험은 미수행이다.
