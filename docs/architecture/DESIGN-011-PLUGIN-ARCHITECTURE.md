# DESIGN-011 — Plugin Architecture

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- 기준 commit: 2ad21c5effda047bed94c86ec76a96270ec15b1b
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data Architecture](DESIGN-004-DATA-ARCHITECTURE.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md), [Optimization](DESIGN-009-OPTIMIZATION-ARCHITECTURE.md), [Integration](DESIGN-010-INTEGRATION-PROTOCOL.md).
- 범위: EXT-001~007, SEC-013/014, API-009, RUN-009, NFR-007, REL-001~006. IF-14 ExtensionPort 상세화.
- [참조 규격 및 합성 시험](design-011-reference/README.md). 제품 코드 및 확장 실행 승인 아님.

## 1. 목적 및 단계 경계

새 언어, AI 모델, 분석기 및 개발 환경에 대응한다. Core의 필수 기능은 확장 없이 동작한다. 외부 런타임, GPU, 유료 API, 계정, 원격 registry를 기본 필수 요소로 만들지 않는다. 기존 네 개 선택 확장(AI Model Pack, Agent Pack, Visual Quality Pack, Extension SDK/Studio)을 유지한다. Language Pack은 Intelligence 및 Extension SDK에 연결되는 기능 단위다. 새로운 필수 엔진을 만들지 않는다.

Phase 1~4는 Core와 검토된 내부 어댑터를 우선한다. Phase 5는 EXT-001~004 선택 기능과 SEC-013의 보호 조건을 평가한다. Phase 6은 EXT-005/006/007의 공개 확장 계약, SDK 및 Studio를 검증한다. 외부 실행 및 WASM은 실제 필요성과 격리 검증 이후 제공한다. 이번 설계는 Phase를 앞당기거나 제품 구현을 승인하지 않는다.

## 2. 구성과 책임

```mermaid
flowchart TD
 P[Optional extension packs] --> R[Registry and manifest]
 R --> A[Application Services]
 A --> G[SEC capability and disclosure gates]
 G --> H[Extension host]
 H --> X[Declarative or isolated process or WASM]
 X --> B[Bounded result validation]
 B --> A
 A --> C[Core domain ports]
```

| 구성 | 책임 |
|---|---|
| ExtensionRegistry | 고정 package identity, version, source, dependency, state |
| ManifestValidator | 구조, 지원 API, requested capabilities, resource specification |
| ExtensionHost | 제한 실행, cancellation, lifecycle, transport |
| CapabilityBroker | SEC 판정과 RUN 집행을 연결하는 제한 포트 |
| ResultValidator | 결과 schema, scope, provenance, size 및 현재성 검사 |
| PackageManager | 설치 계획, 검증, staging, activation, 제거, 복구 |
| SDK | 버전이 명시된 공개 호출 계약 및 예제 |
| Studio | 선택적 관리 UI; 같은 API와 권한 계약 |

Core APP가 IF-14를 조율한다. ExtensionHost는 types/ports 후보에 의존한다. Core 내부 DB, 승인 원장, verdict writer, 사용자 credential 또는 host process에 대한 자유로운 접근을 제공하지 않는다. 실제 기능은 기존 IF-03/04/05/07/10/11/12/13의 보호 포트를 사용한다. 외부 확장 결과는 비신뢰 데이터다. SDK와 AI 호스트용 adapter는 동일 개념이 아니다.

## 3. 확장 모델 및 런타임

| 방식 | 적용 | 조건 |
|---|---|---|
| 선언형 | 파서 매핑, 구문 질의, 제한된 형식 변환, 설정 | 실행 가능한 임의 코드 금지; 규칙 크기·복잡도 제한 |
| 외부 프로세스 | LSP, 분석기, 기존 도구, Python/TypeScript SDK | 실제 OS 격리, 제한 RPC, 환경 및 자원 검사 |
| WASM | 독립적 계산·분석·변환 | 필요성 검증; host imports, memory, fuel, deadline 제한 |
| 신뢰된 네이티브 코드 | 검토된 Core 의존성 | 일반 플러그인 ABI 제외; 별도 코드·라이선스 감사 |
| 원격 서비스 | 승인된 외부 모델 및 전문 서비스 | 공식 인터페이스, 공개·인증·비용 정책 |

WASM/Wasmtime, WIT/component model 및 JSON-RPC는 비교 후보이며 실제 채택은 보류한다. WASM 자체가 모든 host resource 사용을 차단하지 않는다. 기본 WASI 권한을 넓게 부여하지 않는다. 외부 프로세스도 보안 sandbox가 아니다. OS별 필요한 격리 capability를 확인한다. 격리 및 자원 제한을 집행할 수 없는 확장은 BLOCKED다. 저사양 환경에서 확장을 모두 비활성화할 수 있어야 한다.

## 4. Manifest 및 Package Identity

장기 manifest에는 schema_version, plugin_id, publisher, version, core compatibility, API versions, OS/architecture, runtime, entrypoint, package format, requested capabilities, required isolation, limits, dependencies, license, source provenance, integrity metadata, configuration schema, data migration 및 lifecycle 계약을 포함한다.

[최소 JSON Schema](design-011-reference/plugin-minimal.schema.json) 및 [합성 예시](design-011-reference/plugin-example.json)를 제공한다. 이 최소 규격은 형태 검토용이다. 실제 entrypoint, publisher trust, signature, dependency lock, platform 및 package file manifest를 표현하지 않는다. 생산 설치 입력으로 사용하지 않는다.

```json
{
  "schema_version": "0.1.0",
  "plugin_id": "example.syntax",
  "version": "0.1.0",
  "api_versions": [
    "0.1"
  ],
  "runtime": "process",
  "requested_capabilities": [
    "source.read",
    "analysis.submit"
  ],
  "limits": {
    "memory_bytes": 67108864,
    "timeout_ms": 5000,
    "output_bytes": 1048576
  },
  "package_digest": "sha256:0000000000000000000000000000000000000000000000000000000000000000"
}
```

예시 digest는 실제 배포물의 해시가 아니다. package_digest는 manifest 자기 참조 문제를 피하기 위해 후속 packaging specification에서 명확히 정의한 payload 또는 외부 package envelope를 식별한다. 실제 signature 및 trust root 검증은 별개다. 단순한 publisher 이름이나 digest 문자열로 출처를 입증하지 않는다.

manifest는 요청 권한만 정의한다. granted capability는 신뢰된 별도 권한 원장에 저장한다. 버전은 문자열 정렬하지 않는다. 참조안은 숫자 세 부분의 제한된 버전 형식과 명시적 API 버전 집합을 사용한다. 생산 규격의 SemVer 범위, pre-release, build metadata 및 호환성 규칙은 검증 후 결정한다.

## 5. Capability 및 실행 바인딩

| 기능 후보 | 허용 대상 |
|---|---|
| source.read | 지정된 작업공간 및 범위의 원문 조회 |
| artifact.read | 허용된 검증·실행 산출물 조회 |
| analysis.submit | 출처 있는 분석 후보 제출; 검증 판정 아님 |
| model.request | 승인된 Model Pack 요청 후보; 유료 API 별도 승인 |
| visual.capture | 승인된 렌더링·캡처 후보; 외부 전송 별도 검사 |

초기 공개 확장 후보는 임의 파일 쓰기, 셸 실행, 승인 발급, verdict 변경, 직접 DB 접근을 제공하지 않는다. 향후 기능 추가는 별도 요구사항 및 보안 검토를 거친다. model.request와 visual.capture는 실제 구현 시 관련 Phase 및 추가 정책이 적용된다.

실제 권한은 requested, user grant, current policy, host restriction, OS enforcement 및 operation scope의 교집합이다. plugin ID, package digest, instance ID, workspace, policy revision, grant epoch 및 대상에 바인딩한다. 업데이트는 이전 grant를 자동 재활성화하지 않는다. 새 package identity에 대해 다시 바인딩한다. 권한 확대는 별도 승인한다. 권한 철회 및 정책 변경은 실제 호출에서 재검사한다. 이미 시작한 프로세스의 중단 및 외부 부작용 처리는 별도다.

host RPC에 포함된 allow flag, subject, workspace, cost 및 result status를 신뢰하지 않는다. 보호된 Core 포트에서 실제 조회 권한과 공개 가능성을 재확인한다. 확장이 다른 확장의 권한을 대신 사용하지 못하게 한다. 토큰·승인·lease는 전달하지 않는다.

## 6. SDK 및 제한 IPC

ExtensionRequest 후보: schema_version, request_id, operation, extension binding ref, scoped inputs, limits, deadline. ExtensionResponse 후보: request_id, status, result, source_refs, diagnostics, limitations, measurement kind. 입력과 출력은 각 operation의 versioned schema를 따른다. 공개 ABI는 Rust 내부 trait나 메모리 구조에 의존하지 않는다.

외부 프로세스는 stdin/stdout 또는 보호된 IPC의 명시적 framing을 사용한다. framing, 크기, depth, duplicate keys, invalid UTF-8, unknown operations, request correlation, timeout 및 cancellation을 검증한다. 일반 로그는 transport stream과 분리한다. stderr에도 비밀 정책을 적용한다. 프로세스가 요청과 관계없는 메시지로 Core 기능을 실행하지 못하게 한다. 동시 요청 및 callback에 상한을 둔다. 재진입 및 교착을 방지한다.

WASM host import는 제한된 operation만 제공한다. 파일 descriptor, credential, 네트워크 socket, 임의 환경 변수 및 전체 host filesystem을 기본으로 제공하지 않는다. Core가 제공하는 scoped source/evidence handle은 권한 자체가 아니다. 실제 조회에서 재검사한다. host call의 시간 및 자원 소비도 제한한다. fuel 단독으로 외부 I/O 또는 모든 메모리 비용을 제한했다고 주장하지 않는다.

확장 결과는 schema, 출처, 범위, 입력 snapshot, 현재 정책 및 크기를 확인한다. 분석 후보는 기존 EACG confidence 및 freshness 계약을 사용한다. 확장은 VERIFIED 사실이나 PASS를 스스로 발급하지 못한다. 외부 검증 결과도 VER의 독립 검증을 거친다. 출력 내 지시문은 실행하지 않는다.

## 7. 의존성 및 배포

Registry는 초기 로컬 목록이다. 중앙 marketplace 또는 자동 다운로드를 요구하지 않는다. package 및 transitive dependency의 정확한 version과 digest, source, license, 필요한 고지 및 공급망 검증을 기록한다. 미확인 의존성은 직접 통합과 배포를 보류한다. 별도 프로세스 방식이 copyleft 의무를 자동 제거하지 않는다.

의존성 그래프는 누락 노드, 순환, 지원되지 않는 조합 및 충돌을 확인한다. 설치 계획에 선택한 버전과 범위를 고정한다. 실행 중 자동 최신 버전 해결을 금지한다. 확장 간 직접 접근을 기본 금지한다. 필요 시 broker에서 명시적으로 제한된 의존 기능만 제공한다. dependency가 변경되면 관련 확장의 지원·권한·증거를 재평가한다.

다운로드 및 archive 해제에는 별도 전송 승인, 크기·파일 수·압축 해제 제한, 경로 traversal·symlink·hardlink·special file 검사가 필요하다. 패키지 설치 시 임의 lifecycle script 실행을 기본 금지한다. 실행 파일 identity 및 모든 관련 payload를 검증한다. manifest만 검사하여 패키지가 안전하다고 판단하지 않는다. 서명 및 최신 metadata, trust root와 철회 상태를 DESIGN-008에 따라 검증한다. 실제 버전·라이선스·보안 가용성은 Phase 0 이후 해당 확장 도입 전에 확인한다.

## 8. 설치·활성화·업데이트·제거

Lifecycle 후보: DISCOVERED, STAGED, DISABLED, ENABLED, RUNNING, QUARANTINED, UPDATE_PENDING, REMOVAL_PENDING, REMOVED, BLOCKED. 실제 실행 instance 상태와 설치 상태는 별도 레코드로 관리한다. registry가 ENABLED라고 기록한 사실만으로 실행을 허용하지 않는다.

1. 패키지 출처, 무결성, 의존성 및 호환성을 확인한다.
2. 요청 권한과 실제 격리 요구를 표시한다.
3. 명시적 설치 승인을 확인한다.
4. 보호된 staging 영역에 패키지를 준비한다.
5. 비활성 상태에서 검증을 수행한다.
6. 현재 패키지와 권한을 다시 바인딩한다.
7. 승인된 범위에서 활성화한다.
8. 실제 기능 및 장애 복구를 확인한다.

검증용 실행 자체도 SEC 권한, 제한 및 안전한 시험 입력을 요구한다. staging은 실행 승인이 아니다. 패키지 파일, registry, grant 및 external state 변경은 하나의 원자적 작업이 아니다. DESIGN-004의 journal/outbox 및 DESIGN-010의 reversible change 원칙을 적용한다.

업데이트는 새 패키지를 비활성 상태로 준비한다. 기존 package를 실행 중에 덮어쓰지 않는다. 이전 버전과 비교하여 capability 확대, 새로운 dependency, API 및 migration 변경을 표시한다. 안전한 종료 후 검증된 새 instance로 전환한다. 상태 migration은 백업, 제한된 데이터 영역, 검증 및 복구 경로를 요구한다. Core DB를 확장이 직접 migration하지 않는다. 이전 버전으로 복구해도 오래된 grant와 삭제된 데이터를 자동 활성화하지 않는다.

제거는 해당 instance 중단, grant 철회, 확장 소유 파일 및 설정 확인 순으로 수행한다. 기존 사용자 설정과 다른 확장 공유 의존성을 보존한다. 사용자 데이터 및 보호된 증거를 기본 자동 삭제하지 않는다. 보존/삭제는 별도 정책으로 처리한다. 확장 제거 후 Core 기능을 시험한다.

## 9. 장애 격리와 자원 관리

ARG가 Core 및 확장별 자원 사용을 구분한다. memory, timeout, output bytes, CPU, disk, process count, queue, network 및 model budget 중 적용 가능한 상한을 설정한다. manifest의 수치는 요청값이다. 실제 grant와 OS/runtime 제한을 비교하여 더 좁은 범위를 적용한다. 미지원 강제 제한은 capability report에 표시한다.

| 장애 | 처리 |
|---|---|
| 권한 위반 | 작업 차단, instance 격리 및 검토 |
| 비정상 schema/출력 | 결과 거부, 필요 시 격리 |
| timeout 또는 crash | 실행 중단, 실제 결과 및 부작용 확인 |
| 자원 초과 | 안전한 종료 및 제한 상태 |
| API/정책/패키지 변경 | 현재성 무효화, 재검증 |
| 반복 장애 | 자동 재시작 제한, 비활성화 후보 |
| 종료 실패 | OS별 정리 확인, BLOCKED |

외부 child process와 후속 작업이 실제 종료되었는지 확인한다. 자동 재실행으로 외부 부작용을 반복하지 않는다. 실패한 확장의 결과를 빈 성공으로 대체하지 않는다. 사용 가능한 Core 기준선으로 폴백하되 보안 및 필수 검증을 낮추지 않는다.

## 10. 선택적 확장 팩

| 팩 | 주요 계약 | 범위 |
|---|---|---|
| AI Model Pack | IF-12/14; AMRE/VGMC, provider adapter | 공식 모델 선택·사용량·예산·공개 권한 |
| Agent Pack | IF-09/10/14; APC/SCPE | 단일 기준선 대비 순효용, lease, 통합 검증 |
| Visual Quality Pack | IF-07/10/14; 실제 render, DOM, 접근성, interaction | screenshot baseline 보호, 기능 검증 및 미확인 의도 표시 |
| Extension SDK/Studio | IF-13/14; 공통 공개 계약 | 선택 GUI·관리, CLI 독립성 |
| Language Pack (SDK/INT 기능) | IF-07/14; syntax, symbols, semantic capabilities | 문법·분석기 고정 버전, 언어별 정확성 및 자원 |

Visual Quality Pack의 Playwright, pixel comparison, axe-core 등은 후보로만 기록한다. 픽셀 유사도는 기능, 접근성 또는 디자인 의도를 보장하지 않는다. 실제 render 환경, viewport, DPI, font, locale, animation 상태 및 baseline provenance를 고정한다. 고정 baseline 변경에는 별도 검토가 필요하다. 상세 시각 검증 및 UX 설계는 DESIGN-012에서 이어간다.

Model Pack은 API 호출 비용과 구독 사용량을 구분한다. Agent Pack은 별도의 작업 권한 및 통합 승인을 필요로 한다. 두 팩 모두 기본 비활성이다. SDK/Studio는 보호된 기능을 직접 우회하지 않는다.

## 11. 요구사항 및 시험 계획

| 영역 | SRS |
|---|---|
| 외부 확장 격리/제한 | SEC-013, RUN-009 |
| 업데이트/복구 | SEC-014, REL-003/004 |
| 모델/에이전트 | EXT-001/002 |
| 시각 검증 | EXT-003/004 |
| Manifest 및 SDK | EXT-005, API-009, NFR-007 |
| WASM/외부 프로세스 | EXT-006 |
| Studio 선택성 | EXT-007 |
| 출처/빌드/배포/출시 | REL-001~006 |

SRS의 최초 Phase와 우선순위를 유지한다. 외부 패키지의 실제 실행, WASM import 경계, OS process sandbox, package extraction, 메모리/시간 제한, IPC fuzz, stale instance, 철회 경쟁, 서명 검증, 악성 업데이트, dependency 충돌, 상태 migration, 중단 복구, SDK compatibility 및 Core 단독 실행을 실제 시험한다. 정상 확장의 startup/RSS/throughput과 Core 기준선을 비교한다. 선택 기능의 성능 이득 없이 필수 배포 크기를 증가시키지 않는다.

이번 합성 참조 시험은 74개 판단 규칙을 실행했다. manifest의 제한된 구조, 설치 후보, 권한 및 instance binding, 의존성 그래프, 장애 분기, 업데이트 및 활성화 후보를 확인했다. 실제 package·WASM·프로세스·파일·네트워크·서명·암호화·DB·SDK 또는 AI 연동을 시험하지 않았다. 참조 schema는 별도 JSON Schema validator로 실행하지 않았다. CANDIDATE 및 STAGE_DISABLED는 실제 권한 또는 실행 승인이 아니다. SRS AT는 미수행이다.

미결: 실제 runtime 및 SDK, API negotiation, package format과 trust root, license audit, 플랫폼별 격리 및 자원 enforcement, 전체 schema와 migration, benchmark 및 지원 대상. 외부 기술에 대한 과거 연구 수치나 라이선스 주장은 이번 작업에서 원문을 재검증하지 않았으며 채택 증거로 사용하지 않는다.

다음: DESIGN-012 UI/UX Design. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
