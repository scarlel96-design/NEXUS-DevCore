# DESIGN-015 WBS 구조 검증

기준 SRS commit: e3d86daac4746b66e1e72d49e7d25a36ee17872c. 실제 원격 SRS의 요구사항 행을 읽고 ID/Phase/M-S-E를 파싱했다. 작성한 WBS와 대조했다.

- 요구사항: 131/131 primary mapping, 각 ID 1회, 최초 Phase 유지.
- 작업 패키지: 42.
- 직접 의존성: 59개, 위상 정렬 42/42.
- 단계 gate: 8개, 모든 M 요구사항은 필수 package에 배정.
- 구조 및 부정 반례: 18/18 PASS.

```text
PASS 131 SRS requirements parsed
PASS unique requirement IDs
PASS all requirements assigned once at original phase
PASS all work packages topologically ordered
PASS eight gates partition all tasks
PASS mandatory requirements all gate required
PASS all tasks planned, no authorization
PASS all gates hold
PASS negative missing requirement
PASS negative duplicate requirement
PASS negative wrong phase
PASS negative missing dependency
PASS negative cycle
PASS negative future phase dependency
PASS negative mandatory gate omission
PASS negative unauthorized task
PASS negative unauthorized gate
PASS negative duplicated gate membership
```

재현: `node verify.js`는 저장소 내 SRS 및 WBS JSON의 기본 구조를 재검사한다. 이번 작업에서는 격리 JavaScript 환경에서 validate 및 위의 18개 검사를 직접 실행했다. 별도 Node.js 실행은 하지 않았다. verify.js는 기본 구조 검사만 재현하며 전체 부정 반례 fixture는 이 보고서의 검사항목으로 기록했다.

의미적 매핑, 실제 개발 기간, 인력, 비용, 실제 gate 승인 및 SRS AT는 검증하지 않았다. 모든 작업은 PLANNED / NONE, gate는 HOLD / NONE이다. 이 구조 검사는 실행 승인이 아니다.
