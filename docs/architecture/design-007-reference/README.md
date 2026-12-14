# DESIGN-007 합성 판단 규칙 시험

격리 JavaScript 실행 환경에서 referenceSuite를 직접 호출했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 하지 않았다.

결과: 61/61 PASS.

```text
PASS DTOE deterministic order
PASS DTOE cycle rejected
PASS DTOE self-cycle rejected
PASS DTOE missing dependency
PASS DTOE duplicate task
PASS AVE quick permitted
PASS AVE policy floor
PASS AVE critical escalation
PASS AVE uncertainty escalation
PASS AVE release floor
PASS AVE invalid policy blocked
PASS VER all mandatory passed
PASS VER no results not run
PASS VER missing mandatory partial
PASS VER current failure
PASS VER timeout blocked
PASS VER stale input
PASS VER stale policy
PASS VER wrong plan
PASS VER self report blocked
PASS VER missing artifact blocked
PASS VER incomplete evidence blocked
PASS VER zero tests blocked
PASS VER required skipped blocked
PASS VER contradictory failures blocked
PASS VER nonzero exit cannot pass
PASS VER modified verifier blocked
PASS VER empty plan blocked
PASS VER duplicate evidence blocked
PASS VER unauthorized scope blocked
PASS VER stale failure not current failure
PASS EAVC match candidate only
PASS EAVC changed scope
PASS EAVC changed inputs
PASS EAVC changed tool
PASS EAVC changed env
PASS EAVC changed policy
PASS EAVC changed plan
PASS EAVC changed oracle
PASS EAVC unknown dependency
PASS EAVC artifact unavailable
PASS EAVC untrusted evidence
PASS WRK simple task completion
PASS WRK partial not completed
PASS WRK stale verdict blocked
PASS WRK review gate
PASS WRK merge not confirmed
PASS WRK stale revision denied
PASS WRK scope violation blocked
PASS WRK unmet dependency blocked
PASS WRK direct running to completed blocked
PASS Lease matching submission candidate
PASS Lease stale epoch denied
PASS Lease expiry denied
PASS Lease other worker denied
PASS Lease other workspace denied
PASS SCPE combined verified candidate
PASS SCPE clean text merge semantic failure
PASS SCPE target changed stale
PASS SCPE tested tree mismatch stale
PASS SCPE no approval denied
```

신뢰·권한·증거·완전성 입력은 합성 fixture에서 제공한다. 실제 검증기, 테스트 실행, 보안 검사, SQL 원자성, 동시 claim 경쟁, Git 병합, 파일 변경 및 AI 모델 호출은 수행하지 않았다. DAG 검사와 상태 전이 참조 함수는 일부 판단만 검증한다. 전체 상태 머신 또는 생산 정책이 아니다. SCPE 시험은 결합 판정의 합성 결과를 사용하며 실제 의미 분석을 수행하지 않는다. EAVC의 CANDIDATE는 재사용 권한이나 PASS가 아니다. 모든 SRS AT 시험은 별도 수행이 필요하다.
