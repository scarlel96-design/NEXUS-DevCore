# DESIGN-016 합성 출시 판단 시험

격리 JavaScript 실행 환경에서 suite를 직접 실행했다. Node.js 재현: `node verify.js`. 별도 Node.js 실행은 하지 않았다.

55/55 PASS.

```text
PASS GATE complete candidate
PASS GATE veto
PASS GATE failedMandatory
PASS GATE missing current
PASS GATE missing independent
PASS GATE missing scopeMatches
PASS GATE missing prerequisitesPassed
PASS GATE missing mandatoryComplete
PASS GATE missing evidenceAvailable
PASS GATE missing optionalDispositionRecorded
PASS AUTH matching scoped approval
PASS AUTH binding kind
PASS AUTH binding subject
PASS AUTH binding scope
PASS AUTH binding target
PASS AUTH binding policy
PASS AUTH binding epoch
PASS AUTH no approval
PASS AUTH expired
PASS AUTH future
PASS AUTH revoked
PASS AUTH consumed
PASS AUTH untrusted
PASS MERGE current integrated candidate
PASS MERGE failed mandatory
PASS MERGE missing approved
PASS MERGE missing baseCurrent
PASS MERGE missing diffCurrent
PASS MERGE missing scopeAllowed
PASS MERGE missing combinedVerified
PASS MERGE missing protectedOracle
PASS MERGE missing evidenceCurrent
PASS RELEASE publication candidate only
PASS RELEASE veto veto
PASS RELEASE veto mandatoryFailed
PASS RELEASE missing allGatesVerified
PASS RELEASE missing releaseApproval
PASS RELEASE missing artifactBound
PASS RELEASE missing sourceBound
PASS RELEASE missing sbom
PASS RELEASE missing license
PASS RELEASE missing signature
PASS RELEASE missing installRecovery
PASS RELEASE missing claimsVerified
PASS RELEASE missing independent
PASS RELEASE missing current
PASS CLAIM measured scoped
PASS CLAIM reported labeled
PASS CLAIM hypothesis not measurement
PASS CLAIM estimated not verified performance
PASS CLAIM missing evidence
PASS CLAIM missing current
PASS CLAIM missing scopeMatches
PASS CLAIM missing unitKnown
PASS CLAIM missing limitationsShown
```

GATE, AUTH, MERGE, RELEASE, CLAIM은 합성 입력에 대한 정책 분기다. 실제 인증, 권한 원장 transaction, Git 병합, CI, 서명, SBOM, 설치, 배포, 출시 및 독립 benchmark는 미수행이다. CANDIDATE는 실행 또는 승인 상태가 아니다. 구조 대조 결과는 [design-audit.md](design-audit.md)를 참조한다. SRS AT 미수행.
