# F10 · 독립 판정과 보호 계획

D004가 저장하고 D007이 판정한다. [verification.cjs](verification.cjs)의 verdict는 계획, 독립 수집 결과 배열, 신뢰된 현재 계획 digest 세 인수를 받는다. 신뢰된 digest를 작업자 제출물에서 읽지 않는다.

| VerificationPlan 필드 | 독립 평가자가 고정할 내용 |
|---|---|
| plan_id, plan_revision, plan_digest | 식별자, 불변 revision, 현재 봉인값 |
| requirement_ids, required_check_ids | 비어 있지 않은 고유 ID 목록. AT와 check의 대응은 보호 계획 작성자가 검토한다 |
| protected_oracle_digest, input_snapshot_digest | 판정기와 입력의 내용 식별값 |
| tool_identity, environment_digest, policy_revision | 실행 도구·환경·권한 정책의 고정 버전 |
| expected_result_contract | check ID별 config_digest, 정확한 case_ids와 양의 정수 minimum. 이 예제에서 skip 허용은 없다 |

D007의 범위·격리·검토·실행 명령·기한도 원계획에 보존한다. 참조 digest는 plan_digest를 제외한 계획의 키를 정렬한 JSON의 SHA-256이다. 배열 순서는 그대로 유지한다. 참조 입력은 정수와 문자열 등 JSON 값으로 한정한다. 보호 설정·신뢰·scopeAllowed도 이 예제의 봉인 대상이다. 해시는 신원 인증이 아니다.

## 판정 절차

1. 독립 보관자가 제공한 현재 pin, 계획의 digest와 재계산한 값을 대조한다. 계획·권한·보호가 불명확하면 BLOCKED다.
2. 등록되지 않은 check, 중복 check 또는 재사용한 evidence_id를 거절한다. 실제 실행, 독립성, 신뢰, 완전성, artifact 가용성과 digest를 요구한다.
3. 결과마다 계획 ID·revision·digest, oracle, 입력, 도구, 환경, 정책 및 해당 설정을 대조한다. 불일치·과거 증거는 STALE이다. 계획 변경 후 기존 PASS를 새 계획에 복사하지 않는다.
4. 현재 FAIL은 필수 성공 수로 상쇄하지 않는다. 필수 집합과 실제 성공 집합의 교집합만 센다. 개별 case도 정확히 대조한다. 수집 수·보호 하한·실패 수·skip·exit를 함께 검사한다. 결과의 minimum은 없어도 된다. 있으면 보호값과 같아야 한다.
5. 유효한 필수 성공이 일부뿐이면 PARTIAL, 결과가 전혀 없으면 NOT_RUN이다. 제출된 미실행 주장이나 모순은 BLOCKED다. 모든 필수 성공과 유효한 범위에서만 PASS다. 미제출 선택 검사는 필수가 아니다. 제출된 결함·미확인 결과에는 보수적으로 PASS를 주지 않는다.

[상태 SQL](../../../architecture/design-004-reference/state.sql)에서 verification_plan은 계획별 필드를 보존한다. 목록과 규칙은 JSON 텍스트다. verification_binding은 같은 workspace 안에서 verdict와 계획을 연결한다. verdict_evidence로 원본을 찾는다. FK는 내용, 진위, 현재성을 검증하지 않는다. 연결 없는 과거 PASS는 재평가 전 수용하지 않는다.

PASS의 소비자는 계획·snapshot·정책 변경이나 artifact 소실 시 재검증한다. F01에는 최종 시도와 연결된 독립 판정만 전달한다. 여기서 trusted·current와 digest 문자열은 시험 입력이다. 실제 보호 CI·원본 재해시·계정 분리는 미검증이다.
