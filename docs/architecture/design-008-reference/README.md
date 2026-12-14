# DESIGN-008 합성 보안 판단 시험

이번 작성 단계에서 격리 JavaScript 실행 환경의 referenceSuite 함수를 직접 실행했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 수행하지 않았다.

결과: 62/62 PASS.

```text
PASS CAP valid candidate
PASS CAP missing authenticated
PASS CAP missing policyKnown
PASS CAP missing auditReady
PASS CAP missing hostAllows
PASS CAP missing osAllows
PASS CAP missing policyAllows
PASS CAP missing scopeAllows
PASS CAP explicit deny
PASS CAP other workspace
PASS CAP missing enforcement dimension
PASS CAP missing approval
PASS CAP approval mismatch subject
PASS CAP approval mismatch project
PASS CAP approval mismatch workspace
PASS CAP approval mismatch operation
PASS CAP approval mismatch targetDigest
PASS CAP approval mismatch policyDigest
PASS CAP expired
PASS CAP not yet valid
PASS CAP revoked
PASS CAP consumed
PASS CAP restored generation rejected
PASS CAP untrusted approval
PASS CAP preapproved read
PASS DATA approved project disclosure
PASS DATA secret denied
PASS DATA unknown denied
PASS DATA confidential explicit approval required
PASS DATA confidential protected channel required
PASS DATA external approval required
PASS DATA unknown recipient
PASS DATA detected secret
PASS DATA redaction failure
PASS DATA read-only host still disclosure
PASS DATA classification incomplete
PASS DATA stale policy
PASS MCP registered read candidate
PASS MCP schema drift denied
PASS MCP description drift denied
PASS MCP write denied
PASS MCP unbound connection denied
PASS MCP other workspace denied
PASS MCP invalid arguments denied
PASS EVIDENCE candidate
PASS EVIDENCE missing protectedOracle
PASS EVIDENCE missing independentExecution
PASS EVIDENCE missing authorizedWriter
PASS EVIDENCE missing artifactAvailable
PASS EVIDENCE missing currentInputs
PASS EVIDENCE missing currentPolicy
PASS UPDATE stage only
PASS UPDATE missing trustedSource
PASS UPDATE missing signatureValid
PASS UPDATE missing digestMatches
PASS UPDATE missing compatible
PASS UPDATE missing backupReady
PASS UPDATE missing authorized
PASS UPDATE missing freshMetadata
PASS UPDATE missing dependenciesApproved
PASS UPDATE unauthorized downgrade
PASS UPDATE approved recovery stage
```

모든 신뢰, 권한, 실제 OS 강제, 분류, 비밀 탐지, 서명, 증거 및 감사 가능 여부는 합성 fixture에서 제공한다. 함수는 그 결과에 대한 정책 분기만 확인한다. 실제 인증, path race, sandbox, 파일/네트워크 접근, secret scanner, 암호화, SQLite 승인 소비 경쟁, MCP transport, 서명 검증, 업데이트 설치는 수행하지 않았다. CANDIDATE와 STAGE_ONLY는 실제 권한, 설치 승인 또는 제품 PASS가 아니다. 실제 제품의 보안 기능 또는 SRS AT 시험을 검증하지 않았다. 이 코드를 생산 권한 판정기로 사용하지 않는다.
