# 변경 목록

기준 99646c17cc33106f8cacd98f51e1f1d576401d15. 기존 파일 10개 수정, 이 폴더에 21개 추가. 삭제 없음. 감사 산출물, SRS, SAD, 추적표, WBS와 보호 수용 조건을 보존한다.

| 기존 파일 | 변경 사유 |
|---|---|
| [DESIGN-004-DATA-ARCHITECTURE.md](../../../architecture/DESIGN-004-DATA-ARCHITECTURE.md) | 계획·판정 저장 및 승인 상태 연결 |
| [DESIGN-007-QUALITY-WORKFLOW.md](../../../architecture/DESIGN-007-QUALITY-WORKFLOW.md) | 보호 계획과 독립 pin 적용 |
| [DESIGN-008-SECURITY-ARCHITECTURE.md](../../../architecture/DESIGN-008-SECURITY-ARCHITECTURE.md) | 일회 소비와 격리 복원 경계 |
| [DESIGN-009-OPTIMIZATION-ARCHITECTURE.md](../../../architecture/DESIGN-009-OPTIMIZATION-ARCHITECTURE.md) | 전체 할당 기준 분모와 비용식 정정 |
| [DESIGN-014-BENCHMARK-SPECIFICATION.md](../../../architecture/DESIGN-014-BENCHMARK-SPECIFICATION.md) | 공통 집계와 검증 계약 참조 |
| [DESIGN-016-RELEASE-GOVERNANCE.md](../../../architecture/DESIGN-016-RELEASE-GOVERNANCE.md) | 승인 종류·배포물 결속과 실제 소비 구분 |
| [design-004-reference/state.sql](../../../architecture/design-004-reference/state.sql) | 기존 승인 표 정정, verification_plan과 verification_binding 추가 |
| [design-007-reference/verify.js](../../../architecture/design-007-reference/verify.js) | 하한과 case 집합을 보호 계획에서 읽음 |
| [design-009-reference/verify.js](../../../architecture/design-009-reference/verify.js) | cost를 공통 어댑터로 교체 |
| [design-014-reference/verify.js](../../../architecture/design-014-reference/verify.js) | summarize 공통화, 비용 gate와 직접 시험 진입점 |

| 신규 파일 | 목적 |
|---|---|
| README.md, REMEDIATION-REPORT.md, FINDINGS-STATUS.md | 판정과 범위, 전후 비교 및 승인 상태 |
| COMMON-USAGE-CONTRACT.md, VERIFICATION-PLAN-CONTRACT.md, APPROVAL-LIFECYCLE-CONTRACT.md | 각 계약의 단일 정의 |
| TRACEABILITY-UPDATE.md, TEST-RESULTS.md, CHANGE-MANIFEST.md, NEXT-WORK-PLAN.md | 영향·증거·변경 및 다음 단계 |
| [usage.cjs](usage.cjs), [verification.cjs](verification.cjs) | 공통 원장 및 독립 판정 |
| [approval.py](approval.py), [consume.sql](consume.sql) | 실제 SQLite 소비와 복원 시 무효화 |
| [regress.py](regress.py), [test_contracts.cjs](test_contracts.cjs), [test_approval.py](test_approval.py) | 전후 회귀·교차·부정 반례·SQLite 시험 |
| [baseline.log](baseline.log), [candidate.log](candidate.log), [contracts.log](contracts.log), [sqlite.log](sqlite.log) | 재실행 원로그 |

저장소 루트에서 아래 명령으로 원본 대비 patch를 읽는다. 정정 커밋을 checkout한 상태에서 실행한다.

```text
git diff 99646c17cc33106f8cacd98f51e1f1d576401d15 HEAD -- docs/architecture docs/development/final-design-remediation/r01
```

감사 PR에 의존하는 별도 변경이다. 기준 커밋을 바꾸면 원로그와 diff를 다시 확인한다. 운영 스키마 이전 또는 제품 배포 파일은 없다.
