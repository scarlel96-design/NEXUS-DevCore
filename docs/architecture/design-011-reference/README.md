# DESIGN-011 합성 확장 판단 시험

격리 JavaScript 실행 환경에서 referenceSuite 함수를 직접 실행했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 하지 않았다.

결과: 74/74 PASS.

```text
PASS MANIFEST valid shape
PASS MANIFEST invalid schema_version
PASS MANIFEST invalid plugin_id
PASS MANIFEST invalid version
PASS MANIFEST invalid runtime
PASS MANIFEST invalid api_versions
PASS MANIFEST invalid requested_capabilities
PASS MANIFEST invalid package_digest
PASS MANIFEST duplicate capability
PASS MANIFEST unknown field
PASS MANIFEST invalid limit
PASS MANIFEST unknown limit field
PASS ADMIT eligible staging only
PASS ADMIT missing sourceTrusted
PASS ADMIT missing digestVerified
PASS ADMIT missing licenseReviewed
PASS ADMIT missing dependenciesPinned
PASS ADMIT missing dependencyGraphValid
PASS ADMIT missing packageSafe
PASS ADMIT missing approved
PASS ADMIT missing platformSupported
PASS ADMIT missing apiTested
PASS ADMIT missing policyCurrent
PASS ADMIT missing runtimeAllowed
PASS ADMIT missing isolationVerified
PASS ADMIT missing limitsEnforced
PASS ADMIT incompatible API
PASS CALL approved capability candidate
PASS CALL missing bound
PASS CALL missing active
PASS CALL missing current
PASS CALL missing scopeAllowed
PASS CALL missing targetAllowed
PASS CALL missing disclosureAllowed
PASS CALL missing isolationCurrent
PASS CALL missing budgetRemaining
PASS CALL manifest request not grant
PASS CALL unrequested grant denied
PASS CALL policy deny
PASS CALL binding mismatch plugin
PASS CALL binding mismatch workspace
PASS CALL binding mismatch digest
PASS CALL binding mismatch epoch
PASS CALL invalid argument
PASS DEPS acyclic pinned graph
PASS DEPS missing node
PASS DEPS cycle
PASS DEPS self cycle
PASS FAULT normal result candidate
PASS FAULT permission violation quarantine
PASS FAULT invalid output quarantine
PASS FAULT stop timeout
PASS FAULT stop crash
PASS FAULT stop resourceExceeded
PASS UPDATE stage disabled
PASS UPDATE missing approved
PASS UPDATE missing identityValid
PASS UPDATE missing packageVerified
PASS UPDATE missing backupReady
PASS UPDATE missing compatible
PASS UPDATE missing policyCurrent
PASS UPDATE missing revisionCurrent
PASS UPDATE downgrade blocked
PASS UPDATE recovery stage only
PASS UPDATE expanded permission review
PASS UPDATE approved expansion still disabled
PASS ACTIVATE candidate only
PASS ACTIVATE missing staged
PASS ACTIVATE missing packageCurrent
PASS ACTIVATE missing testsPassed
PASS ACTIVATE missing grantsRebound
PASS ACTIVATE missing approved
PASS ACTIVATE missing policyCurrent
PASS ACTIVATE missing dependenciesCurrent
```

최소 manifest 검사기는 제한된 fixture 규격만 검사한다. JSON Schema validator, 중복 JSON key/Unicode/입력 byte 제한, 실제 SemVer, package digest 및 서명은 검증하지 않았다. source trust, dependency pinning, package safety, OS enforcement, 권한, 현재성 및 승인 값은 합성 fixture에서 제공한다. DEPS는 ID 간 그래프만 검사한다. 실제 버전 해결 또는 공급망 감사가 아니다. FAULT 및 UPDATE는 분기만 검증하며 실제 실행 종료, 파일 변경, rollback 및 권한 철회를 수행하지 않는다. 예제의 0 digest는 가상 값이다. 참조 규격을 제품 설치나 보안 집행에 사용하지 않는다. 실제 SRS AT 시험 및 제품 성능·보안 검증은 미수행이다.
