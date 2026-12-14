# NEXUS Studio — 정적 화면 구조 초안

상태: DRAFT. Phase 6 선택적 GUI. 실제 렌더링 또는 구현 아님. 아래 수치 및 프로젝트는 모두 가상 예시다.

```text
NEXUS Studio      [Example project / workspace] [Local]
────────────────────────────────────────────────────────
Overview          Project overview
Search & Context  Current snapshot: example-snapshot
Memory & Handoff  Capability: search (candidate)
Tasks             Verification: NOT_RUN
Verification      Authorization: NONE
Usage             Usage: UNKNOWN
Visual Quality    Limitations: no actual host validation
Integrations
Extensions        [Inspect scope] [View setup plan]
Settings          Recent activity
                  No recorded execution
────────────────────────────────────────────────────────
Read-only view | Illustrative data | No actions executed
```

탐색은 실제 capability에 따라 제한한다. 현재 Phase에서 구현되지 않은 화면은 표시하지 않거나 미지원 이유를 표시한다. 화면의 버튼 표기는 기능 설계이며 실제 실행할 수 없다.

## 화면 공통 규칙

| 요소 | 설계 |
|---|---|
| 상단 | 현재 프로젝트·workspace 및 snapshot 식별 |
| 탐색 | 기능별 메뉴; 작은 창에서는 접을 수 있는 메뉴 |
| 본문 | 요청 상태, 데이터 범위, 출처, 주요 작업 |
| 상세 | 증거 참조, 누락 정보, 정책 및 다음 조치 |
| 변경 확인 | 변경 대상 및 scope, 검증된 계획, 승인 경로 |
| 오류 | 상태 코드, 원인 및 안전한 복구 방법 |

사용량 화면은 측정값과 추정값을 표시한다. 증거 화면은 검증 상태와 승인 상태를 분리한다. 원본 조회는 보호된 API에서 권한을 다시 확인한다. 색상 팔레트, 실제 컴포넌트, 단축키, 폰트, native/webview 선택 및 접근성 시험은 후속 개발에서 검토한다.
