# DESIGN-005 합성 판단 규칙 시험

상태: 설계 참조. JavaScript 표준 기능만 사용한다. 실제 프로젝트 또는 AI 호출은 사용하지 않았다.

실행: 이번 작성 단계에서 동일한 referenceSuite 함수를 격리 JavaScript 실행 환경에서 호출했다. 재현하려면 Node.js 환경에서 `node verify.js`를 실행한다. Node.js 환경에서의 별도 실행은 이번에 수행하지 않았다.

결과: 29/29 PASS.

```text
PASS BACS required first
PASS BACS exact budget
PASS BACS mandatory overflow
PASS BACS mandatory stale
PASS BACS mandatory denied
PASS BACS mandatory unknown cost
PASS BACS optional denied excluded
PASS BACS optional stale excluded
PASS BACS optional unknown excluded
PASS BACS deterministic tie
PASS BACS duplicate IDs rejected
PASS BACS negative budget rejected
PASS BACS framing overflow
PASS NALC redundant routine only
PASS NALC repeated errors kept
PASS NALC exit failure preserved
PASS NALC unsupported format fallback
PASS NALC no raw reference fallback
PASS NALC unknown classification fallback
PASS NALC stream boundary retained
PASS NALC unapproved repeat retained
PASS NALC no noncontiguous dedup
PASS NALC empty failure remains failure
PASS Delta transitive closure cycle
PASS Delta add and delete
PASS Delta unchanged
PASS Delta unknown dependencies
PASS Delta environment change
PASS Delta old dependency invalidation on delete
```

BACS는 입력 비용과 순위가 이미 제공된 합성 후보만 검사한다. 실제 tokenizer, 직렬화, 필수 의존성 closure 및 공개 정책 엔진을 구현하지 않는다. NALC는 신뢰된 adapter에서 분류 및 공개 정책 적용을 끝낸 합성 레코드를 가정한다. 실제 파싱, 비밀 탐지 및 원본 파일 조회를 검증하지 않는다. Delta는 완전하다고 가정한 역방향 관계를 사용한다. 새 관계 발견, 실제 파일 감시, DB 세대 게시 및 전체 인덱스 동등성은 검사하지 않는다.

이 시험은 SRS 수용 시험 또는 제품 보안·성능 증거가 아니다. `verify.js`는 생산 코드로 사용하지 않는다.
