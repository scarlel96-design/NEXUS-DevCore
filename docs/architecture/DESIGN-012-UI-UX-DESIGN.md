# DESIGN-012 — UI/UX Design

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- 기준 commit: 8361ba0635af6ad63906b02de307b906cab745ff
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Context](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Workflow](DESIGN-007-QUALITY-WORKFLOW.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md), [Optimization](DESIGN-009-OPTIMIZATION-ARCHITECTURE.md), [Integration](DESIGN-010-INTEGRATION-PROTOCOL.md), [Plugin](DESIGN-011-PLUGIN-ARCHITECTURE.md).
- 범위: UX-001~006, EXT-003/004/007, SYS-004/006, API-001/005/006, NFR-007, OPT/SEC/VER 제약. [합성 참조 시험](design-012-reference/README.md).
- 설계 후보이며 제품 구현 또는 UI 품질 인증이 아니다.

## 1. 목표와 단계

인간 개발자와 AI가 동일한 기능 계약을 사용한다. CLI는 Phase 1의 필수 인터페이스다. Visual Quality Pack은 Phase 5의 선택적 검증 확장이다. Studio는 Phase 6의 선택적 GUI다. Studio 설치와 Visual Quality Pack 설치를 서로의 필수 조건으로 만들지 않는다.

Studio와 CLI는 IF-01 ApplicationPort 및 IF-13 IntegrationPort를 사용한다. Visual Quality Pack은 IF-07/10/14와 제한된 실행 포트를 사용한다. 보안 판단, 증거 판정, 작업 상태 및 사용량은 각 소유 엔진이 제공한다. 화면이 이를 자체 생성하거나 권한을 확대하지 않는다.

## 2. CLI UX

DESIGN-010의 명령 및 구조화 결과 계약을 유지한다. 명령 예시는 설계용이며 실제 실행 가능한 제품 명령이 아니다. 초기 빠른 시작은 버전 확인, 읽기 전용 doctor, 등록 계획, 승인된 프로젝트 등록 및 첫 검색 순으로 구성한다. 실제 변경 명령의 형태는 Phase 1에서 확정한다. 승인 없는 탐지나 plan은 기존 프로젝트 및 호스트 파일을 변경하지 않는다.

| 명령 후보 | 기본 출력 |
|---|---|
| nexus doctor | 지원 상태, 제한 및 해결 방법 |
| nexus init --plan | 등록 범위와 변경 계획 |
| nexus search QUERY | 검색 결과, 경로, 원문 참조, 누락 범위 |
| nexus source read REF | 승인된 원문 및 현재성 |
| nexus run -- PROGRAM ARG... | 실제 종료 상태, 진단 및 원본 참조 |
| nexus usage report | 측정 유형별 사용량과 계측 범위 |
| nexus integrate detect / plan | 지원 후보와 변경 계획 |
| nexus integrate apply / remove / recover | 별도 승인된 변경과 복구 결과 |

정상 stdout과 진단 stderr를 분리한다. JSON 모드에는 사람이 읽는 banner를 출력하지 않는다. 터미널이 아닌 출력 및 자동화에서는 진행 애니메이션과 ANSI 색상을 기본적으로 제한한다. 색상을 제거해도 상태를 식별할 수 있어야 한다. 긴 결과는 제한 및 추가 조회 방법을 표시한다. 필수 정보가 누락되면 INCOMPLETE를 표시한다. child 종료 상태와 CLI 처리 상태 및 작업 판정을 구분한다.

오류 출력의 구성은 상태 코드, 간단한 원인, 영향 범위, 다음 조치 및 요청 ID다. 비밀이나 내부 raw argv를 기본 오류에 포함하지 않는다. 재실행이 안전하다고 확인되지 않으면 자동 실행하지 않는다. 사람이 복사한 명령 예시는 현재 사용 가능한 범위만 보여준다. 문서화되지 않은 명령을 제공하지 않는다.

## 3. Studio 정보 구조

Studio의 기본 화면 후보는 프로젝트 단위 대시보드다. 운영체제별 네이티브/웹뷰 기술은 검증 후 선택한다. Tauri 및 TypeScript는 후보이며 필수 Core 의존성이 아니다. GUI 제거 후 CLI가 정상 작동해야 한다.

| 화면 | 주요 정보와 작업 |
|---|---|
| Overview | 프로젝트, 작업공간, 지원 기능, 현재 제한, 최근 실행 |
| Search & Context | 검색, 원문, 관계 및 컨텍스트 후보 |
| Memory & Handoff | 출처, 상태, 최신성, 기억 관리, 인계 |
| Tasks | 요구사항, 의존성, 담당권, 작업 상태 |
| Verification | 검사 계획, 개별 결과, 누락 항목, 증거 |
| Usage | 실제/보고/추정/미측정 사용량, 비용, 계측 범위 |
| Visual Quality | 캡처, 비교, UI 검사 및 검증 범위 |
| Integrations | 탐지, 지원 상태, 변경 계획, 제거 및 복구 |
| Extensions | 설치 상태, 요청/부여 권한, 호환성, 자원 |
| Settings & Security | 프로필, 정책 상태, 권한, 감사 및 보존 |

각 화면은 실제 구현된 capability와 Phase에 따라 제공한다. 미지원 기능은 이유와 대체 경로를 표시한다. 개발되지 않은 기능을 동작하는 것처럼 표시하지 않는다. 전체 데이터를 최초 화면에 로드하지 않는다. 페이지 조회, 검색, 요청 취소 및 bounded cache를 사용한다. GUI 종료 또는 오류가 Core 상태를 손상하지 않아야 한다.

[Studio 화면 구조 초안](design-012-reference/studio-wireframe.md)은 정적 텍스트 설계다. 실제 GUI 렌더링 또는 접근성 검증 결과가 아니다.

## 4. Setup Wizard 및 안전한 설정

1. 실행 환경과 공식 지원 기능을 읽기 전용으로 확인한다.
2. 프로젝트 및 작업공간을 선택한다.
3. 로컬 저장 범위와 민감도 정책을 표시한다.
4. 저자원 또는 기본 실행 프로필을 선택한다.
5. 선택적 AI 연동과 변경 계획을 표시한다.
6. 변경 항목과 기존 값의 보호 여부를 표시한다.
7. 명시적 승인을 확인한다.
8. RIM의 백업, 적용 및 검증을 수행한다.
9. 첫 검색과 복구 방법을 안내한다.

탐지 단계에서 계정 로그인, 외부 설치, 유료 호출 또는 전역 설정 변경을 자동 실행하지 않는다. 변경 계획의 대상, 실제 diff, scope 및 복구 범위를 표시한다. 민감한 값은 마스킹한다. 계획의 revision이 바뀌면 이전 승인으로 적용하지 않는다. 취소는 적용 전 상태에서 변경 없음으로 처리한다. 이미 적용된 작업의 취소는 실제 상태 확인 및 승인된 복구로 분리한다. GUI 확인 대화상자는 실제 SEC 승인을 대신하지 않는다.

초기 실험 기능은 비활성화한다. 사용자가 선택한 프로필이 보안·검증 정책을 약화하지 않는다. 환경이 미지원이면 독립 CLI 또는 수동 공식 설정을 안내한다.

## 5. 사용자 상태 및 정보 디자인

| 상태 영역 | 표시 기준 |
|---|---|
| 검증 | PASS/PARTIAL/FAIL/BLOCKED/NOT_RUN/STALE |
| 실행 | 실제 실행 상태와 종료 코드/신호 |
| 지원 | SUPPORTED/UNSUPPORTED/RESTRICTED/UNKNOWN |
| 최신성 | CURRENT/STALE/UNKNOWN |
| 사용량 | MEASURED/REPORTED/ESTIMATED/UNKNOWN |
| 승인 | 승인 상태, 범위 및 유효 기간; 검증과 별도 |

검증 PASS는 작업 전체 또는 출시 PASS와 동일하지 않다. 화면에 검증 범위, snapshot 및 증거 참조를 표시한다. 유효하지 않은 이전 증거의 PASS는 현재 PASS로 표시하지 않는다. 권한 거부된 결과의 이름이나 존재도 공개 정책을 따른다. 사용량 누락을 0으로 표시하지 않는다. 추정 수치와 실측 수치를 혼합한 단일 성과 수치를 만들지 않는다. API 비용과 구독 사용량은 별도 표와 단위를 사용한다.

기본 디자인은 단순한 계층, 읽을 수 있는 텍스트, 일관된 상태 명칭 및 제한된 강조 색상을 사용한다. 빨강/초록만으로 의미를 전달하지 않는다. 위험한 작업은 명시적인 확인과 실제 권한 검사로 처리한다. 접근 가능한 이름과 오류 설명을 제공한다. 자동 저장은 사용자 편집 상태에 한정한다. 승인된 정책 변경과 실행은 자동 저장으로 실행하지 않는다.

## 6. 접근성 및 국제화

GUI의 웹 기반 구현에는 WCAG 2.2 AA를 검토 목표로 둔다. 적용 범위 및 실제 표준 준수는 별도 감사 후 확정한다. 네이티브 GUI 및 CLI도 해당 플랫폼의 접근성 기능을 시험한다. 이번 문서는 접근성 준수 인증이 아니다.

- 모든 기본 동작을 키보드로 수행할 수 있게 설계한다.
- 포커스 순서, 표시 및 대화상자 종료 후 복귀를 확인한다.
- 스크린 리더에 의미 있는 이름과 상태를 제공한다.
- 색상과 아이콘에만 정보를 의존하지 않는다.
- 텍스트 확대, 고대비, reduced motion 및 좁은 창을 고려한다.
- 오류 상태에서 원인과 복구 방법을 읽을 수 있게 한다.
- 언어 리소스를 코드와 분리하고 번역 누락을 표시한다.

영어 및 한국어를 초기 문서/문자열 후보로 둔다. UI 언어와 파일명·명령·코드·식별자는 분리한다. 경로의 손실 없는 표현을 유지한다. 숫자·통화·시간대·날짜 표시를 locale에 맞게 처리하되 저장 값과 단위를 바꾸지 않는다. 터미널 문자 폭, Unicode 결합 문자, 좁은 화면, 긴 경로 및 비 UTF-8 파일명을 시험한다. 실제 지원 언어 목록은 검증 후 결정한다.

## 7. Visual Quality Pack

시각적 품질 검증은 NEXUS Studio 자체와 외부 프로젝트 모두에 적용할 수 있는 선택 기능이다. 화면 비교만으로 UI의 완성도나 기능 정확성을 판단하지 않는다.

| 구성 | 책임 |
|---|---|
| VIE (Visual Intelligence Engine) | 실제 렌더링 수집, 화면 상태 및 출처 |
| DLV (Design/Layout Validation) | 레이아웃, 잘림, overflow, 가시성 및 지정 계약 |
| UICI (UI/Interaction/Component Intelligence) | UI 구조, 접근성 트리, 상태 및 실제 상호작용 |
| SVCE (Screenshot/Visual Comparison Engine) | 보호된 기준 화면과 비교 및 회귀 후보 |
| Evidence Adapter | 캡처·검사 결과를 IF-10에 전달 |

위 명칭은 연구의 논리 구성 요소다. 모든 기능을 별도 프로세스 또는 AI 모델로 구현하지 않는다. Playwright, pixelmatch, axe-core, Lighthouse 및 Storybook은 기술 비교 후보다. 외부 기술의 최신 버전, 라이선스와 실제 지원 범위는 이번 작업에서 확인하지 않았다. 실제 브라우저와 네이티브 플랫폼의 기능을 구분한다.

### 7.1 시각 검증 단계

| 수준 | 검증 범위 |
|---|---|
| UI-0 | 승인된 화면 캡처 및 출처 |
| UI-1 | 고정 기준 이미지의 차이 측정 |
| UI-2 | DOM/접근성 트리 및 레이아웃 분석 |
| UI-3 | 실제 상호작용, 접근성, 반응형 검증 |
| UI-4 | 승인된 디자인 계약, 사용성 및 성능 평가 |

높은 수준이 모든 낮은 수준의 검사를 자동 포함한다고 가정하지 않는다. 기능별 지원 범위를 기록한다. 네이티브 앱, 게임 및 모바일에는 해당 플랫폼의 실제 캡처와 UI 자동화 어댑터가 필요하다. 웹 기반 검사 결과를 다른 플랫폼에 일반화하지 않는다. UI-4의 시각적 의도 및 사용성은 사용자 요구사항이나 독립 검토가 없으면 UNKNOWN으로 남긴다.

### 7.2 CaptureProfile

CaptureProfile 후보: target identity, source snapshot, build/runtime version, browser/OS, viewport, device scale, font set, locale, time zone, theme, application state, test data digest, animation policy, asset readiness, network mode, capture region, sensitivity policy, profile revision.

기준과 후보의 관련 환경이 일치하는지 확인한다. 화면 크기, 글꼴, DPI, 색상 모드, 시간, 애니메이션, 비결정적 데이터 및 외부 리소스의 차이를 기록한다. 환경이 일치하지 않으면 비교를 STALE 또는 INCOMPLETE로 제한한다. 실제 capture artifact 및 원본 digest를 저장한다. 캡처 실패를 빈 이미지 또는 정상 결과로 바꾸지 않는다. 사용자 데이터 대신 허용된 합성 fixture를 우선한다.

### 7.3 이미지 차이

기본 비교는 동일 크기 및 같은 픽셀 표현의 비교다. 변경 픽셀 수, 전체 픽셀 수, 위치 및 관련 요구사항을 기록한다. 허용 오차, anti-aliasing 처리, mask 및 동적 영역은 테스트 전에 고정한다. 중요한 영역을 전체 화면의 작은 비율이라는 이유로 무시하지 않는다. threshold 및 mask 변경은 보호된 테스트 정책 변경으로 관리한다.

SSIM 및 perceptual metric은 보조 비교 후보다. 픽셀 유사도가 기능, 보안, 접근성 또는 사용자 의도를 증명하지 않는다. 실제 버튼 실행, 저장, 탐색, 오류·취소 처리, 레이아웃 및 입력 계약을 별도로 시험한다. 화면이 같아도 버튼 동작이 실패할 수 있다.

### 7.4 레이아웃과 상호작용

뷰포트별 bounding rect, scroll extent, 가시성, clipping 및 예상 구조를 비교한다. 모든 스크롤이나 겹침을 결함으로 판단하지 않는다. 요구사항에서 허용된 스크롤, 오버레이 및 모달을 구분한다. 실제 사용자 동작의 전후 상태를 확인한다. disabled 상태와 숨겨진 요소를 단순 DOM 존재 검사로 통과시키지 않는다.

접근성 자동 검사 및 수동 키보드/스크린 리더 평가를 구분한다. 자동 검사에서 오류가 없다고 접근성 전체 PASS를 부여하지 않는다. 필요한 사용자 검토가 없으면 디자인 의도를 미확인으로 표시한다.

### 7.5 판정 및 기준 화면 보호

VisualCheckPlan은 필수 검사 ID, 조건, target snapshot, CaptureProfile, baseline, 보호된 oracle, 허용 오차 및 증거 요구를 포함한다. VIE/DLV/UICI/SVCE는 검사 결과를 제출한다. 독립적인 최종 판정은 VER만 발급한다. 기준 이미지와 테스트 정책의 수정은 일반 구현 작업의 쓰기 범위에서 제외한다. 변화된 화면을 자동으로 새 기준으로 채택하지 않는다. 기준 변경에는 출처, 승인, 독립 검토, 현재 revision, 백업 및 복구가 필요하다.

픽셀 검사가 통과해도 필수 interaction, layout, accessibility 또는 intent 검사가 실패/누락되면 전체 범위 PASS를 발급하지 않는다. 필수 검사가 아닌 항목의 미확인 범위를 명시한다. 스크린샷의 근거 범위를 넘어 디자인 품질을 보장하지 않는다.

## 8. 시각 데이터 보안 및 비용

실제 화면에는 비밀번호, API 키, 개인 정보, 경로 및 사용자 데이터가 포함될 수 있다. 승인된 범위의 앱과 화면만 캡처한다. 캡처 권한과 공개 권한을 구분한다. 일반 색인과 로그에 민감 이미지를 포함하지 않는다. 전송 전 분류·마스킹·수신자 확인을 수행한다. 자동 마스킹의 완전성을 보장하지 않는다. 분류 불명 또는 보호 실패 시 외부 전송을 차단한다.

이미지 자르기 또는 해상도 조절은 선택 최적화다. 필수 화면 범위와 검증 근거를 훼손하지 않는다. 전송용 축소 이미지와 원본 검증 아티팩트를 구분한다. 이미지 byte 감소를 AI 토큰 절감으로 직접 변환하지 않는다. 실제 이미지 비용은 공식 계측이 가능한 범위에서 Usage Ledger에 기록한다. 기본은 로컬 결정적 검사다. 외부 시각 모델은 승인된 선택 기능이며 기본 비활성이다.

## 9. 구현 및 시험

| 설계 대상 | 요구사항 | 단계 |
|---|---|---|
| 독립 CLI 및 빠른 시작 | UX-001/002, SYS-006, API-001 | 1 |
| 설정 계획 및 복구 | UX-003, SYS-004, API-005/006 | 1 |
| 실험 기능 비활성 | UX-004, OPT-005 | 1 |
| 저자원 프로필 | UX-005, RUN-009 | 1 |
| 사용량의 출처와 범위 | OPT-001/003 | 1 |
| 시각 검증 | EXT-003/004, VER-004/005/008 | 5 |
| Studio 및 공개 인터페이스 | EXT-007, UX-006, NFR-007 | 6 |
| 데이터 및 권한 보호 | SEC-005/006/007 | 각 기능 도입 시 |

CLI의 실제 설치·첫 검색·오류·TTY/비TTY·JSON framing·Unicode·종료 상태를 검증한다. Setup Wizard에서 취소, 승인 만료, 사용자 설정 충돌 및 복구를 검증한다. Studio는 키보드, 스크린 리더, 창 크기, 테마, locale 및 저사양 환경의 성능을 확인한다. GUI 제거 후 핵심 CLI가 동작하는지 검사한다. 독립 사용자가 빠른 시작과 제거를 수행할 수 있는지 평가한다.

Visual fixture 후보: 동일 화면의 비활성 버튼, 작은 핵심 상태 표시의 변경, overflow, 모달 포커스, 접근성 이름 누락, 텍스트 확대, 비결정적 이미지, 잘못된 baseline 및 보호된 테스트 변경. 실제 브라우저/OS에서 render, interaction, accessibility 및 artifact provenance를 시험한다. 성능과 오류율을 baseline 대비 측정한다. 전체 SRS 수용 시험은 별도 수행한다.

이번 작성 단계의 합성 참조 시험은 61개 판단 규칙을 실행했다. 합성 RGBA 배열로 변경 픽셀 수와 비율도 계산했다. 실제 브라우저 또는 Studio 렌더링, 접근성 엔진, 키보드/스크린 리더, 실제 파일 변경, 권한 집행, GUI 제거 및 실사용 평가는 수행하지 않았다. 모든 실제 보호·승인·검증 여부는 fixture로 제공했다. CANDIDATE는 실제 실행 또는 PASS가 아니다.

미결: GUI 기술 선택, 세부 디자인 시스템, 실제 UI 지원 환경, 접근성 기준 적용 범위, capture adapter, pixel threshold 및 mask 정책, 실사용 검증과 외부 의존성 감사. 다음: DESIGN-013 Performance Architecture. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
