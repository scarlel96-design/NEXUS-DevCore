# DESIGN-010 — Integration Protocol

- 버전: 0.1.0
- 상태: DRAFT / 승인 대기
- 기준일: 2026-12-14
- 기준 commit: cc02c832a6b2fc12e96fe2160140512f4cd5e863
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data](DESIGN-004-DATA-ARCHITECTURE.md), [Context](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Memory](DESIGN-006-MEMORY-HANDOFF.md), [Workflow](DESIGN-007-QUALITY-WORKFLOW.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md), [Optimization](DESIGN-009-OPTIMIZATION-ARCHITECTURE.md).
- 범위: API-001~009, SYS-001~006, UX, SEC-011/012, MEM-007/008, OPT-001~003, NFR-001/003/007. IF-01/13 및 공통 wire 계약 상세화.
- [참조 규격 및 합성 시험](design-010-reference/README.md). 제품 구현 또는 호스트 지원 승인 아님.

## 1. 목적과 구조

기존 AI 모델과 IDE를 교체하지 않는다. 공식 공개 인터페이스를 통해 NEXUS의 로컬 기능을 제공한다. 호스트 고유 설정과 모델 동작을 기본적으로 유지한다. 핵심 검색·명령 결과·저장 기능은 AI 계정, 유료 API, GPU 및 네트워크 없이 동작해야 한다.

UAE(Universal Adapter Engine)는 Universal Integration 내부의 어댑터 조율 책임이다. ACD(Adaptive Capability Disclosure)는 허용 기능의 점진적 공개다. RIM(Reversible Integration Manager)은 안전한 설정 변경과 복구 책임이다. 이름은 기존 연구의 논리 구성 요소를 나타낸다. 추가 데몬이나 독립 엔진을 필수화하지 않는다.

```mermaid
flowchart TD
 H[Human or existing AI host] --> A[CLI / MCP / official adapter]
 A --> U[UAE and capability registry]
 U --> P[ApplicationPort]
 P --> C[Core domain services]
 P --> S[Guarded runtime and security ports]
 U --> R[RIM reversible configuration]
 R --> S
```

어댑터는 transport, capability 탐지, 입력 변환, 결과 인코딩 및 호스트 오류 매핑을 담당한다. APP가 엔진을 호출한다. SEC와 RUN이 실제 권한 및 실행을 집행한다. 어댑터가 DB를 직접 수정하거나 VER 판정을 발급하지 않는다. 외부 호스트가 독립적으로 수행하는 실행과 전송은 NEXUS의 통제 범위 밖일 수 있다.

## 2. 연동 수준 및 지원 상태

| 수준 | 방식 | 범위 |
|---|---|---|
| L1 | 독립 CLI 및 명시적 파일 export | 인간 및 일반 도구 |
| L2 | 호스트의 명시적 CLI 호출 | 승인된 명령과 구조화 결과 |
| L3 | 로컬 read-only MCP | 제한된 검색 및 조회 |
| L4 | 공식 SDK/Hooks/IDE | 검증된 기능별 고급 통합 |

L4가 모든 L3 기능을 포함한다고 가정하지 않는다. 각 host/version/OS/feature 조합을 개별 평가한다. 언어 분석 수준 CI-0~4와도 별도다.

CapabilityRecord 후보: host_id, host_version, adapter_version, platform, feature_id, interface_kind, support_state, evidence_ref, checked_at, applicable_scope, policy_revision, constraints, verification_status. 지원 상태는 SUPPORTED, UNSUPPORTED, RESTRICTED, UNKNOWN이다. 실제 검증 상태를 별도 기록한다. 공식 문서에 기능이 있어도 해당 버전에서 시험하지 않았다면 제품 지원을 확정하지 않는다. 문서만 확인한 상태와 실행 증거를 구분한다. 호스트 업데이트 이후 관련 기능을 다시 검증한다. 발견되지 않은 호스트 또는 기능은 UNKNOWN이다.

탐지는 기본적으로 읽기 전용이다. 등록 경로, 실제 실행 파일 identity, 호스트의 공식 version/capability 조회 방식 및 사용자 선택을 사용한다. PATH 후보만으로 신뢰된 실행 파일을 판단하지 않는다. version 명령도 실행 정책에 따라 확인한다. 설정 파일에 저장된 credential을 읽거나 외부로 보내지 않는다. 탐지 과정에서 설치·로그인·설정 변경을 실행하지 않는다.

## 3. CLI 계약

다음 명령 이름은 설계 후보이며 실제 사용 가능한 제품 명령이 아니다.

| 명령 후보 | Phase | 의미 |
|---|---:|---|
| nexus --version / --help | 1 | 실행 버전 및 도움말 |
| nexus doctor | 1 | 읽기 전용 환경·지원 상태 |
| nexus init --plan | 1 | 프로젝트 등록 및 변경 계획; 쓰기 없음 |
| nexus search QUERY | 1 | 승인 범위 내 텍스트 검색 |
| nexus source read REF | 1 | 원문 조회 |
| nexus run -- PROGRAM ARG... | 1 | 명시적 승인 실행 및 출력 뷰 |
| nexus usage report | 1 | 계측 범위와 비용 보고 |
| nexus integrate detect / plan | 1 | 호스트 탐지 및 설치 계획 |
| nexus integrate apply PLAN_ID | 1 | 별도 승인된 계획만 적용 |
| nexus integrate remove / recover | 1 | 승인된 제거 및 복구 |
| nexus mcp serve --stdio | 1 | 등록 workspace의 읽기 전용 서버 |
| nexus context query | 2 | 구조화 컨텍스트 |
| nexus memory query / handoff export | 3 | 검증된 기억 및 인계 조회 |
| nexus verify / task status | 4 | 검증 및 작업 상태 |

기본 명령은 인간용 표시와 기계용 JSON을 분리한다. --format json 후보는 stdout에 하나의 결과 envelope를 출력한다. 진단은 stderr로 분리한다. stdout에 banner나 진행 표시를 섞지 않는다. 스트리밍은 별도 명시적 모드 및 framing을 정의한 이후 제공한다. 파일 경로는 OS 무손실 표현을 유지하고 표시 문자열과 구분한다. 파싱되지 않는 경로를 임의 변환하지 않는다.

일반 질의 CLI 종료 코드 후보: 0=요청 처리 성공, 2=INVALID_REQUEST, 3=UNSUPPORTED, 4=DENIED, 5=STALE/CONFLICT, 6=INCOMPLETE/RESOURCE_LIMIT/BLOCKED, 7=도구 실패, 8=저장소 또는 내부 오류. 취소 및 신호의 OS별 매핑은 별도 검증한다. 0은 개발 작업 PASS를 뜻하지 않는다.

nexus run은 별도 계약을 사용한다. 명령 실행 전 실패는 NOT_STARTED로 표시한다. 실제 child 종료 코드, 신호, timeout, cancel을 별도 필드로 보존한다. 정상적인 child 종료 코드는 가능한 OS 계약에서 전달한다. 신호와 NEXUS 자체 오류는 별도 envelope로 구분한다. 결과 뷰 생성이 실패해도 이미 실행한 명령을 자동 재실행하지 않는다. 구조화 출력 계약은 child stdout passthrough와 별도다. 대화형 TTY, 셸 문법, 파이프, 바이너리 출력 및 platform exit semantics는 검증 전 지원하지 않는 범위를 표시한다.

## 4. 공통 요청과 결과 규격

IF-01 ApplicationPort 및 IF-13 IntegrationPort를 유지한다. 호스트는 versioned request를 전달한다. APP가 신뢰된 RequestContext를 구성한다. 외부 요청의 subject, allow flag, workspace, policy 및 approval은 주장으로 취급한다. 등록된 연결과 권한 원장에서 재확인한다.

Request 후보: schema_version, request_id, operation, workspace_ref, arguments, requested_limits. Response 후보: schema_version, request_id, status, data, limitations, evidence_refs, freshness, completeness, measurement_kind. 참조 JSON Schema는 최소 공통 response envelope만 정의한다. data의 구체 schema, operation별 error 및 evidence refs는 상세 wire 계약에서 추가한다. 제한 상태를 성공 결과로 변환하지 않는다.

NEXUS 응답 schema 버전과 MCP protocol version, host 버전, 저장소 schema, PAHP 버전을 구분한다. 버전 협상은 양측이 실제 지원한 공통 버전만 선택한다. 호환되지 않는 버전은 UNSUPPORTED로 반환한다. 권한 관련 필드를 손실하는 자동 downgrade를 금지한다. 알려지지 않은 필드는 보안 관련 입력에서 기본 거부한다. 호환성 변환은 입력 검증 전후에 수행한다. 크기, 깊이, duplicate key, invalid UTF-8, framing, request ID, 취소 및 timeout을 제한한다. 구조적 schema 검증만으로 권한 및 의미가 입증되지는 않는다.

## 5. MCP 설계

Phase 1에서는 로컬 stdio의 읽기 전용 NEXUS 서버를 우선한다. 외부 MCP 소비는 별도 선택 기능이다. 양쪽 역할을 혼동하지 않는다. 실제 MCP protocol, lifecycle, framing, error mapping, tool discovery, cancellation의 세부사항은 Phase 0에서 해당 공식 규격과 고정 SDK 버전에 대해 확인한다. 이 문서는 MCP 규격의 자체 변형을 정의하지 않는다.

| NEXUS 도구 이름 후보 | Phase | 결과 |
|---|---:|---|
| nexus_capabilities | 1 | 허용된 지원 기능 및 제한 |
| nexus_search | 1 | 제한된 텍스트 검색과 출처 |
| nexus_source_read | 1 | 허용된 원문 범위 |
| nexus_run_result | 1 | 이미 생성된 실행 결과 조회 |
| nexus_context_query | 2 | 필수 근거와 구조화된 후보 |
| nexus_memory_query | 3 | 출처 및 최신성을 포함한 기억 |
| nexus_handoff_read | 3 | 권한 없는 PAHP 데이터 |
| nexus_evidence_read | 3 | 허용된 검증 증거 조회 |

초기 MCP에는 파일 쓰기, 임의 명령 실행, 모델 전환, 승인 발급, 설치·제거, 유료 API 호출을 제공하지 않는다. 검색이 내부 재생성 상태를 변경하는 경우에도 사용자 프로젝트 수정이나 임의 실행 권한을 부여하지 않는다. 초기 server는 이미 등록된 작업공간에 바인딩한다. 세션의 workspace 인수만으로 다른 프로젝트에 접근하지 못하게 한다. stdio 연결 자체를 인증 또는 sandbox로 간주하지 않는다.

각 도구 조회 및 호출에서 capability, phase, 현재 정책, 작업공간, schema, 입력 크기, 조회 범위 및 공개 정책을 검사한다. tool description과 schema가 변경되면 capability를 재검토한다. 숨겨진 도구를 직접 호출해 권한을 우회할 수 없어야 한다. 결과에 포함된 텍스트는 비신뢰 데이터다. 호스트의 후속 외부 전송은 NEXUS가 통제하지 못할 수 있다. 원격 transport는 별도 위협 모델과 공식 인증/authorization 검증 이후에만 도입한다.

## 6. ACD: 적응형 기능 공개

전체 도구 설명과 프로젝트 정보를 처음부터 제공하지 않는다. 지원 상태와 허용 권한, 현재 작업, 단계, 실험 기능 활성화 여부를 사용하여 공개 대상을 결정한다. 검색 및 원문 조회가 필요한 경우 최소 도구 집합을 먼저 제공한다. 호스트가 동적 tool discovery를 공식 지원하지 않으면 고정된 소규모 tool set을 사용한다. 호스트가 도구 목록을 캐싱하는 경우 실제 호출에서 현재 정책을 재검사한다.

ACD는 공개 범위를 줄이는 기능이지 권한 부여 기능이 아니다. 필수 제약이나 안전 경고를 삭제하지 않는다. 컨텍스트, tool schema 및 설명의 비용을 계측할 수 있는 경우 DESIGN-009에 연결한다. 호스트의 내부 prompt overhead는 UNKNOWN으로 남길 수 있다. 안정된 prompt prefix에 대한 영향과 추가 discovery 비용을 함께 비교한다. 무조건적인 토큰 절감을 주장하지 않는다.

## 7. RIM: Reversible Integration Manager

### 7.1 설치 절차

1. 대상 호스트 및 지원 버전을 확인한다.
2. 허용된 설정 범위와 현재 상태를 읽는다.
3. 변경할 파일·항목, 이전 값, 대상 값 및 복구 방법을 계획한다.
4. 변경 없는 dry run 결과를 표시한다.
5. 사용자의 명시적 승인을 확인한다.
6. 보호된 백업 및 변경 journal을 준비한다.
7. 적용 직전에 대상 identity, 현재 digest 및 승인된 계획을 재검사한다.
8. 호스트가 지원하는 공식 설정 변경 방법을 사용한다.
9. 변경을 적용하고 실제 기능 및 기존 설정 보존을 확인한다.
10. 결과와 소유권 기록을 저장한다.

IntegrationPlan 후보: plan_id, host_id/version, target_scope, expected_revision, change_set, before_digest, proposed_digest, approval_ref, recovery_strategy, policy_revision. OwnershipRecord 후보: owner_id, target_identity, config format, managed key, before presence/value ref, installed value digest, installation ID, applied revision, journal ref. 민감한 이전 값은 일반 로그에 포함하지 않는다. 백업에도 저장 보호 정책을 적용한다.

설치 기본값은 프로젝트 범위 후보를 우선한다. 호스트가 전역 설정만 지원하면 별도 표시와 승인 및 충돌 검사를 요구한다. 시스템 보안 설정 변경, 관리자 권한, 기존 설정 전체 덮어쓰기를 기본 요구하지 않는다. JSON/TOML/YAML 등 실제 format parser와 공식 설정 도구를 검증한다. 주석, 순서, 미지원 key 또는 사용자 설정 보존이 불가능하면 자동 수정하지 않는다. 예약 key가 사용자 항목과 충돌하면 이름 변경 제안 또는 수동 설정을 제공한다. 기존 항목의 관리 소유권을 임의 인수하지 않는다.

### 7.2 일관성 및 복구

Journal 상태 후보: PLANNED, APPROVED, PREPARED, APPLYING, APPLIED, VERIFIED, ROLLBACK_REQUIRED, ROLLED_BACK, CONFLICT, ABORTED. 파일별 변경과 전체 계획을 구분한다. 여러 파일의 변경은 단일 원자 트랜잭션이 아니다. 실행 중단 시 실제 적용된 상태를 확인한다. 보호된 임시 파일과 동일 파일 시스템 전환을 후보로 사용한다. 파일 잠금 및 실제 경쟁 방어, fsync, rename, ACL, Windows 공유 모드 등을 운영체제별 검증한다. 단순 digest 사전 검사만으로 외부 동시 쓰기를 완전히 차단할 수 없다. 안전한 변경 방법을 확보하지 못하면 자동 적용을 제한한다.

| 상황 | 대응 |
|---|---|
| 승인 전 취소 | 변경 없음 |
| 승인된 계획 또는 대상 상태 변경 | STALE; 새 계획 |
| 사용자 항목 충돌 | CONFLICT; 덮어쓰기 금지 |
| 동일 관리 항목의 반복 설치 | NO_CHANGE |
| 중단 후 이전 상태와 일치 | 미적용 확인 후 중단 기록 |
| 중단 후 적용 상태와 정확히 일치 | 승인된 복구 후보 |
| 중단 후 예상 외 수정 | CONFLICT; 사용자 변경 보존 |
| 기능 확인 실패 | 보호된 복구 경로 제시 |

백업 복원은 전체 설정을 무조건 덮어쓰는 방식이 아니다. 항목별 소유권과 현재 값을 비교한다. 설치 이후 사용자의 독립 변경을 보존한다. NEXUS가 설치한 항목의 현재 값이 수정되면 자동 제거하지 않는다. 제거 또는 복구는 명시적 권한과 안전한 쓰기 조건을 요구한다. 복구 완료 여부를 실제 읽기 및 host 기능 확인으로 검증한다.

## 8. 호스트 및 환경별 연동 계획

아래 표는 연구 및 시험 우선순위다. 현재 제품 지원, 실제 최신 버전 또는 공식 API 보유 여부를 확인한 결과가 아니다. 각 호스트별 문서, 고정 버전, 설치·검색·제거 및 보안 시험은 P0-07과 이후 AT에서 수행한다.

| 대상 | 연동 후보 | 우선순위 |
|---|---|---|
| Codex | CLI, 로컬 MCP, 공식 설정/지침 | P1 대표 후보 |
| Claude Code | CLI, 로컬 MCP, 공식 설정/지침, 선택 Hooks | P1 대표 후보 |
| Gemini CLI / Antigravity | 공식 CLI/MCP/IDE 기능의 지원 범위 확인 | 후속 |
| Grok 개발 도구 | 제공되는 공식 CLI/SDK/MCP 검증 | 후속 |
| Cursor / Windsurf / Copilot | 공식 MCP/IDE 기능 및 규칙 파일 | 후속 |
| Aider / Cline / Roo / Continue / OpenCode / OpenHands | 문서화된 CLI·확장·MCP 후보 | 후속 |
| Ollama / llama.cpp 및 기타 로컬 모델 | 사용자가 구성한 공식 인터페이스 | 선택 Model Pack |
| VS Code / JetBrains / Visual Studio / Android Studio / Xcode | 공식 확장 API 또는 CLI | Phase 6 후보 |
| CI / GitHub Actions | 구조화 CLI 및 보호된 검증 결과 | Phase 6 후보 |

AGENTS.md, CLAUDE.md, Skills, 공식 Hooks의 의미와 적용 범위는 host/version마다 확인한다. 지침 파일은 보안 경계가 아니다. 전체 파일을 자동 생성하거나 기존 내용을 덮어쓰지 않는다. 최소한의 NEXUS 사용 지침을 제안하고 승인된 구간만 변경한다. 자동 shell rewriting, 인증 공유, 구독 quota 우회, 비공개 내부 API, host model 강제 변경을 금지한다.

CI에서 secret을 untrusted PR에 노출하지 않는다. 평가용 checkout과 보호된 검증 환경을 구분한다. GitHub Actions 등 외부 CI 연결은 공식 방식으로 제한한다. 초기 제품에서 특정 CI 서비스나 IDE를 필수화하지 않는다. 원격 작업공간은 실제 실행 호스트에서 독립 상태 및 identity를 관리한다.

## 9. SDK 및 공개 계약

Phase 6의 SDK는 versioned CLI/IPC 또는 공식 프로그래밍 인터페이스를 후보로 한다. Rust 내부 trait를 그대로 안정된 공개 ABI라고 주장하지 않는다. 언어별 wrapper는 같은 권한 및 결과 계약을 유지한다. TypeScript/Python SDK는 선택 후보이며 Core 실행의 필수 런타임이 아니다. LSP/SCIP는 코드 분석 연동, ACP/A2A는 후속 에이전트 연동 후보로 구분한다. 실제 표준 지원 및 버전은 채택 전 확인한다. Plugin ABI 및 확장 권한은 DESIGN-011에서 상세화한다.

공개 API는 버전, 변경 이력, 폐기 안내 및 호환성 시험을 제공한다. 비밀 및 보호 상태에 직접 접근하는 API를 만들지 않는다. client가 응답 status를 독립 검증 상태 또는 승인으로 오인하지 않도록 문서화한다. PAHP는 DESIGN-006의 버전 및 authorization NONE 규칙을 유지한다. Usage Ledger는 공식 관측 가능한 provider metric만 수집하며 미확인 값은 UNKNOWN으로 기록한다.

## 10. 요구사항 추적

| 설계 항목 | SRS |
|---|---|
| 독립 CLI 및 공통 계약 | API-001, SYS-001/002/006, UX-001/002 |
| 공식 연동·capability | API-002/004, SYS-003/005, NFR-001 |
| 로컬 read-only MCP 및 ACD | API-003, SEC-011/012, CTX-009 |
| RIM 설치·제거·복구 | API-005/006, SYS-004, UX-003 |
| 데이터 버전 | API-007, NFR-003/007 |
| 기억·인계·증거 | API-008, MEM-007/008 |
| 선택적 SDK/IDE/CI | API-009, UX-006 |
| 계측 및 실험 제한 | OPT-001~003, UX-004/005 |

SRS의 최초 Phase와 필수/권장 등급을 변경하지 않는다. 모든 AT 시험은 미수행이다.

## 11. 시험과 미결 사항

이번 합성 참조 시험은 58개 판단 규칙을 실행했다. capability 상태, 공통 버전 선택, ACD 공개, MCP 접근 후보, 설치 계획 검증, 소유권 보존, 중단 복구 및 child 실행 결과 분리를 검사했다.

실제 host 실행, 설정 parser, MCP transport 및 공식 protocol compliance, OS 파일 경쟁, 권한 인증, 데이터 전송, JSON Schema validator, 실제 설치 및 제거, CLI subprocess와 종료 코드 전달은 시험하지 않았다. 참조 함수는 실제 파일을 수정하지 않는다. CANDIDATE는 실행 권한 또는 실제 통합 성공이 아니다. 별도 Node.js 실행도 수행하지 않았다.

후속 시험은 고정 버전의 Codex 및 Claude Code 후보에서 설치·읽기·원본 조회·제한·제거를 수행한다. 네트워크 차단 상태의 독립 CLI, 비 ASCII 경로, 설정 주석 및 unknown key 보존, 승인 취소, 중간 실패, 동시 변경, 중복 설치, 사용자 후속 변경, MCP direct invocation, protocol/version mismatch, output framing, host 업데이트 및 stale capability를 포함한다. 실제 host 설치·사용량·지원 기능 증거를 호환성 표에 기록한다.

미결: 공식 호스트별 설정 위치 및 버전, 실제 MCP SDK 및 규격, JSON schema 전체, CLI exit mapping, OS 안전한 파일 변경, capability identity, SDK 및 IDE/CI 지원. 최신 외부 제품 문서와 라이선스는 이번 작업에서 재검증하지 않았다.

다음: DESIGN-011 Plugin Architecture. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
