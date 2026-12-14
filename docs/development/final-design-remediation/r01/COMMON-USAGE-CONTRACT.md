# F01 · 할당과 비용 집계

D009 §2~3과 D014 §6~7의 공통 정정 후보다. [usage.cjs](usage.cjs)의 aggregate만 집계한다. 입력은 한 실험 revision·arm·측정 범위로 한정한다. 공급자 어댑터는 합계와 부분합이 겹치지 않는 과금 항목을 만들어야 한다.

| 논리 레코드 | 최소 참조 필드 | 책임 |
|---|---|---|
| AssignmentRecord | id, status, final, plan_digest, zero_cost_evidence | 등록된 할당 하나. final은 평가자가 선택한 최종 시도 ID다. NOT_RUN은 시도가 없다 |
| AttemptRecord | id, assignment, status, expected_charges | 실패, 취소, 시간 초과와 재작업도 개별 시도다. 예상 항목 수는 독립 수집 목록에서 받는다 |
| UsageEvent | id, attempt, charge, route, unit, kind, value, supersedes | id는 공급자·계정 범위·요청·지표·수정 버전으로 구분한다. charge는 같은 과금 항목의 안정 ID다 |
| VerdictRecord | attempt, status, independent, current, mandatory, complete, plan_digest, evidence | 독립 평가자가 발급한 [현재 판정](VERIFICATION-PLAN-CONTRACT.md)의 투영이다. 작업자 입력을 그대로 사용하지 않는다 |
| AggregationResult | assigned, started, attempts, accepted, success, buckets, unknown, total, perAccepted, scope | 전체 할당 수, 시작한 할당 수, 실제 시도 수를 분리한다. scope는 채택 권한이 아니다 |

위 필드는 합성 계산의 최소 투영이다. D009의 request·모델·시점·출처·측정 범위와 D014의 과제·block·반복·제외 사유는 원장에 보존한다. D004의 기존 usage_event 테이블만으로 이 계약 전체를 복원할 수 없다.

## 정규화 순서

1. 할당·시도 ID의 유일성과 연결을 확인한다. 최종 시도의 소유자 또는 결과가 할당과 다르면 입력을 거절한다. 동일 판정의 재전송은 한 번만 읽는다. 모순 판정은 거절한다.
2. 공급자 사건을 원장 순서로 읽는다. 동일 ID와 동일 내용은 무시한다. 같은 ID의 다른 값은 거절한다. 정정은 새 ID와 supersedes를 사용한다. 이전 활성 행과 시도·charge·경로·단위·종류가 같아야 한다. 원행은 남긴다. 최신 행 전액만 반영한다. 분기·미래 참조·순환·중복 활성 charge는 거절한다.
3. 모든 시도에서 누락을 검사한다. 0원도 명시적인 관측이 필요하다. 미시작은 미발송 기록 등 독립 근거가 있을 때만 무료다. 미시작과 양수 비용이 함께 있으면 할당은 유지하되 합계를 보류한다. 실제 준비 비용은 별도 원시 시도에 귀속해 다시 평가한다.
4. 최종 상태와 최종 시도 판정이 모두 PASS여야 한다. 독립성·현재성·필수 충족·완전성·근거 참조와 동일 계획을 요구한다. 각 할당을 최대 한 번 센다. 이전 성공이 마지막 실패를 대체하지 않는다.
5. success = accepted / assigned. total은 모든 시도의 비용 합이다. perAccepted = total / accepted. 수용 0건 또는 비용 미확정이면 perAccepted는 null이다. 빈 모집단 또는 구조 오류는 결과 전체가 null이다.

API와 SUBSCRIPTION을 구분한다. 청구 BILLED, 직접 관측 MEASURED, 공급자 REPORTED, 추정 ESTIMATED, 미관측 UNKNOWN을 분리한다. 정수 최소 단위만 사용한다. 통화는 USD-micro 같은 표기다. 혼합 종류·경로·통화는 bucket별 관측값만 제공한다. 추정·구독·미관측은 확정 API 합계가 아니다. 알려진 무비용 미시작만 있으면 총액 0, 수용당 값 null이다. unknown은 미확정 시도와 미확정 미시작 할당 수의 합이다.

D009 cost와 D014 summarize는 한 행 한 할당인 과거 입력을 normalize에 전달한다. measurement와 kind가 충돌하면 거절한다. D014 attempted는 과거 호환용 assigned 별칭이다. 새 호출자는 started와 attempts를 사용한다. 다중 시도·정정에는 aggregate를 직접 사용한다.

승인·사전 등록·현재성·계획 digest가 하나라도 없으면 EXPLORATORY다. D014의 비용 gate에는 metric=cost와 집계 결과를 함께 전달한다. 등록·완전성·비용이 부족하면 HOLD다. 다른 veto와 통계 기준도 유지한다. 등록 사실과 사건의 진위는 합성 함수 밖에서 검증한다.
