# DESIGN-010 합성 연동 판단 시험

이번 작성 단계의 격리 JavaScript 실행 환경에서 referenceSuite 함수를 직접 실행했다. 재현 명령: `node verify.js`. 별도 Node.js 실행은 하지 않았다.

결과: 58/58 PASS.

```text
PASS CAP tested current feature
PASS CAP missing official
PASS CAP missing versionKnown
PASS CAP missing evidenceCurrent
PASS CAP missing tested
PASS CAP official unsupported
PASS CAP policy restricted
PASS CAP missing prerequisite
PASS WIRE preferred common version
PASS WIRE older supported version
PASS WIRE no common version
PASS ACD permitted tool
PASS ACD denied tool hidden
PASS ACD unknown feature hidden
PASS ACD future phase hidden
PASS ACD write tool hidden
PASS ACD experimental disabled
PASS ACD stale binding hidden
PASS MCP authorized query candidate
PASS MCP missing bound
PASS MCP missing allowed
PASS MCP missing disclosure
PASS MCP missing current
PASS MCP missing readOnly
PASS MCP missing registered
PASS MCP cross workspace denied
PASS MCP invalid arguments
PASS MCP version mismatch
PASS RIM approved install stage only
PASS RIM missing approved
PASS RIM missing scopeAllowed
PASS RIM missing official
PASS RIM missing backupReady
PASS RIM missing safeWrite
PASS RIM missing auditReady
PASS RIM concurrent edit stale
PASS RIM changed plan stale
PASS RIM existing user entry conflict
PASS RIM idempotent own entry
PASS REMOVE owned unchanged only
PASS REMOVE unrelated edit not overwritten
PASS REMOVE user edited own entry conflict
PASS REMOVE no ownership conflict
PASS REMOVE different key conflict
PASS REMOVE already absent no change
PASS REMOVE previous entry restoration candidate
PASS REMOVE approval absent blocked
PASS RECOVER expected applied state
PASS RECOVER not applied
PASS RECOVER intervening edit preserved
PASS RECOVER invalid backup conflict
PASS RECOVER verified no rollback
PASS RECOVER untrusted journal blocked
PASS CLI failed child exit retained
PASS CLI failed view never reexecutes
PASS CLI failed view separate
PASS CLI timeout no fabricated exit
PASS CLI not started distinct
```

fixture는 공식 지원, 권한, 실제 설정 identity, 안전한 쓰기, 백업 및 journal 검증 결과를 합성 값으로 제공한다. 실제 인증, 호스트, CLI 실행, MCP transport, 파일 변경, 동시 쓰기, config parser, JSON Schema validation 또는 복구를 수행하지 않는다. REMOVE는 항목 단위 변경 후보를 반환하며 실제 설정 변경 및 다른 항목 보존을 시험하지 않는다. CLI는 합성 child 결과의 분기만 시험한다. CANDIDATE는 권한이나 실행 승인이 아니다. 참조 schema는 NEXUS의 최소 응답 envelope 후보이며 MCP 자체 규격이 아니다. 제품 기능 및 SRS AT 시험을 검증하지 않았다.
