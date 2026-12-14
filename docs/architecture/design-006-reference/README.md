# DESIGN-006 reference checks

설계 검토 전용 합성 자료다. 제품 코드 또는 보안 판정기가 아니다.

실행: 이번 작업에서 격리 JavaScript 실행 환경에서 referenceSuite 함수를 직접 실행했다. Node.js에서 `node verify.js`로 재현할 수 있다. 이번에는 Node.js 별도 실행 및 JSON Schema validator 실행은 수행하지 않았다.

결과: 41/41 PASS.

```text
PASS EBPM verified view
PASS EBPM assertion advisory
PASS EBPM hypothesis advisory
PASS EBPM missing evidence
PASS EBPM evidence not validated
PASS EBPM cross-project denied
PASS EBPM disclosure denied
PASS EBPM quarantined excluded
PASS EBPM superseded excluded
PASS EBPM deleted tombstone excluded
PASS EBPM expired excluded
PASS GAMV different workspace stale
PASS GAMV code change stale
PASS GAMV environment change stale
PASS GAMV policy change stale
PASS GAMV missing input unknown
PASS GAMV incomplete manifest unknown
PASS GAMV unrelated input may change
PASS FAER exact experience remains advisory
PASS FAER environment mismatch advisory
PASS FAER different error unrelated
PASS FAER other project excluded
PASS PAHP valid import never grants authority
PASS PAHP completed claim never PASS
PASS PAHP explicit authorization rejected
PASS PAHP unknown grant field rejected
PASS PAHP incompatible version rejected
PASS PAHP cross project denied
PASS PAHP cross workspace denied
PASS PAHP stale snapshot
PASS PAHP replay duplicate
PASS PAHP missing mandatory constraint
PASS PAHP unresolved constraint
PASS PAHP unknown evidence
PASS PAHP duplicate references rejected
PASS PAHP nested instruction object rejected
PASS PAHP denied disclosure
PASS Recovery uncommitted changes ignored
PASS Recovery started run interrupted
PASS Recovery never auto replays
PASS Recovery empty log unknown
```

테스트는 제공된 synthetic scope, allowed, evidence, inputs, tombstones가 신뢰된 검증 계층의 결과라고 가정한다. 실제 접근 권한, 증거 검증, Git, 파일, 원자적 저장, 복구, 삭제, 암호화, 토큰 사용량은 시험하지 않는다. PAHP는 최소 envelope만 표현한다. 입력 JSON의 중복 키, byte/depth limits, Unicode code-point 길이와 JavaScript UTF-16 길이 차이, version negotiation, signature, actual schema validation, packet ID 충돌 및 실제 호스트 연동은 별도 시험이 필요하다. 복구 테스트는 이미 검증된 커밋 표시를 가진 합성 이벤트를 사용한다. 프로세스 강제 종료 시험이 아니다.

참조 schema의 예시 ID/digest는 실제 증거가 아니다. 모든 import 결과의 grants는 비어 있다. 실제 권한은 Security & Policy가 집행해야 한다.
