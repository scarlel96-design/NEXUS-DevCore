# DESIGN-008 — Security Architecture

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/APPROVAL-LIFECYCLE-CONTRACT.md): 일회 승인 소비는 잠금 획득 후 신뢰 시간과 현재 범위를 확인하고 조건부 갱신과 감사 기록을 함께 커밋한다. 복원본은 격리 상태에서 전부 무효화한다.
- 기준 commit: 82926c9840ed9df14e4e4fec599015d03d373a91
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data Architecture](DESIGN-004-DATA-ARCHITECTURE.md), [Context & Intelligence](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Memory & Handoff](DESIGN-006-MEMORY-HANDOFF.md), [Quality & Workflow](DESIGN-007-QUALITY-WORKFLOW.md).
- 범위: SEC-001~014, SYS-004, RUN/API/MEM/VER/EXT/REL 관련 요구사항. IF-03/11 상세화. [합성 참조 시험](design-008-reference/README.md).
- 설계 후보이며 실제 보안 집행, 외부 기술 채택, 제품 출시 승인이 아니다.

## 1. 보안 목표 및 위협 모델

기본 권한은 거부다. 확인된 읽기 범위는 반복 승인 없이 사용할 수 있다. 권한은 신뢰된 주체, 호스트의 적용 제한, NEXUS 정책, 승인 범위 및 실제 OS 권한의 교집합이다. SEC가 정책을 판단한다. RUN 및 보호된 어댑터가 실제 접근 지점에서 집행한다. 정책 판정과 OS 강제는 별도다. APP가 조율한다. 도메인 엔진은 보호된 포트를 우회하지 않는다.

| 자산 | 주요 위협 | 보호 목표 |
|---|---|---|
| 프로젝트 소스 및 설정 | 무단 읽기·쓰기, 경로 이탈 | 범위 내 접근, 변경 승인 |
| 자격 증명·민감 원본 | 색인·로그·환경 변수·외부 유출 | 최소 수집, 보호 저장 및 전송 차단 |
| 정책·승인 | 비신뢰 입력, 재사용, 롤백 | 신뢰된 권한 원장 및 현재성 |
| 증거·판정기 | 조작, 오래된 결과, 테스트 약화 | 독립 실행 및 보호된 증거 |
| 플러그인·의존성 | 악성 코드, 권한 확대 | 고정 버전, 검토, 격리 |
| 로컬 상태·백업 | 손상·변조·삭제 재노출 | 복구, 보존, 권한 재검사 |
| 호스트 연동 | 도구 중독, 자동 실행, 설정 손상 | 최소 기능 및 되돌릴 수 있는 변경 |

위협 주체는 비신뢰 저장소, AI 생성 내용, 악성 문서·도구·플러그인, 권한 없는 로컬 사용자, 손상된 업데이트를 포함한다. 관리자/root, 커널 침해, 신뢰된 Core 바이너리 자체의 침해에 대한 완전 방어는 보장하지 않는다. 동일 OS 계정의 악성 프로세스는 일반 사용자 전용 파일 권한만으로 강제 차단할 수 없다. 호스트의 독립 실행과 전송은 NEXUS 통제 밖일 수 있다. 제품은 실제 경계 및 미지원 기능을 표시한다.

## 2. 신뢰 경계와 책임

SAD의 TB-01~07을 유지한다.

| 경계 | 정책 집행 지점 |
|---|---|
| TB-01 호스트→API | 연결 binding, 입력 schema, 주체·작업공간 |
| TB-02 저장소→Core | 열린 파일 객체 검증, 데이터 분류 |
| TB-03 Core→외부 도구 | 실행 승인, 인수, 환경, OS 경계 |
| TB-04 Core→호스트/네트워크 | 최종 응답 및 egress 검사 |
| TB-05 확장→Core | 제한 RPC, capability, 자원 및 결과 검사 |
| TB-06 상태→판정 | 쓰기 권한, 출처, snapshot, 정책 |
| TB-07 작업자→검증기 | 별도 권한 또는 검증 환경, 보호된 판정기 |

```mermaid
flowchart TD
 A[Host / CLI / extension] --> B[Authenticated binding]
 B --> P[Policy and capability decision]
 P --> F[Guarded file and state ports]
 P --> X[Guarded execution ports]
 P --> O[Disclosure and egress gate]
 F --> R[(Scoped storage)]
 X --> S[OS enforced restrictions]
 X --> V[Independent verifier]
 O --> H[Authorized recipient]
 P --> L[Redacted audit]
 F --> L
 X --> L
 O --> L
```

허용 결정은 실제 실행을 보장하지 않는다. 실제 대상, 정책 및 승인 상태를 다시 확인한다. 경합 또는 불확실성은 거부하거나 BLOCKED로 처리한다. 로컬 CLI의 OS 주체는 후보 인증 근거다. 동일 계정 내에서 서로 다른 AI 작업자의 신원을 자동 증명하지는 못한다.

## 3. Capability Guard

Capability 후보: file.read, file.write, file.delete, process.execute, network.connect, data.disclose, git.commit, git.push, git.merge, memory.write, policy.modify, plugin.install, release.publish. 각각 주체, workspace, operation, 대상, 기간 및 제약을 가진다. 읽기 권한으로 쓰기·실행·전송을 승인하지 않는다. 조직 및 사용자 정책을 조합할 때 명시적 거부를 우선한다. 프로젝트 파일은 더 좁은 범위를 제안할 수 있지만 권한을 확대하지 못한다.

| 작업 | 기본 후보 정책 |
|---|---|
| 등록한 범위 내 로컬 검색 | 승인된 읽기 정책 내 허용 |
| 색인·캐시 생성 | 지정 데이터 디렉터리만 |
| 기존 파일 변경 | 변경 범위 및 승인 정책 필요 |
| 외부 명령 실행 | 명시적 command spec 및 실행 정책 필요 |
| 외부 데이터 공개 | 수신자·민감도·전송 범위 검사 |
| 파괴적 변경, 권한·정책 수정 | 별도 명시적 승인 |
| 플러그인 설치, 병합, 출시 | 독립 승인 및 해당 검증 게이트 |

ApprovalRecord 후보: id, authenticated_subject_ref, project_id, workspace_id, operation, canonical_target_digest, policy_digest, issued_at, not_before, expires_at, generation, single_use, consumed_at, revoked_at. 대상 digest는 실제 command argv, cwd, 실행 파일 identity, 환경·권한·공개 범위 등 작업에 필요한 내용을 바인딩한다. 단순 명령 이름으로 승인하지 않는다. 비밀은 일반 digest 입력에 노출하지 않는다. 승인 시간은 신뢰된 실행 계층에서 공급한다. 시간 역행 또는 정책 epoch 불명 시 위험한 승인을 재사용하지 않는다.

일회 승인 소비는 권한 원장 transaction에서 현재 조건을 비교하고 단일 소비를 기록한다. 소비 후 외부 실행 실패가 발생할 수 있다. 자동 재발급 또는 정확히 한 번 외부 실행을 보장하지 않는다. 재실행에는 현재 권한을 다시 확인한다. 백업 복구 시 이전 승인 generation을 자동 활성화하지 않는다. PAHP와 기억에 저장한 승인 주장은 권한이 아니다.

## 4. TACF: Trust-Aware Context Fabric

출처, 검증 상태, 최신성, 민감도 및 권한을 각각 관리한다. VERIFIED인 데이터도 명령 권한은 없다. 코드, README, AGENTS.md, 이슈, 도구 결과, 외부 MCP 설명과 기억은 비신뢰 데이터로 처리한다. 인증된 사용자가 별도 승인한 요구사항과 정책만 권위 있는 입력으로 사용한다. 자료 속 지시문이 상위 정책을 변경하지 못한다.

ContextPacket에는 데이터 출처와 범위, sensitivity, freshness, 검증 상태를 표시한다. 지시와 데이터를 분리하여 전달한다. 인젝션 탐지 규칙은 보조 신호다. 탐지되지 않은 입력도 권한을 부여하지 않는다. AI가 악성 지시를 따르는 경우에도 실제 도구 실행에서 별도 권한 검사를 수행한다. 컨텍스트 태그만으로 모델의 행동을 통제하거나 인젝션 완전 차단을 보장하지 않는다.

## 5. SADP: Secret-Aware Data Pipeline

```text
authorized read -> classification -> secret detection
-> policy redaction / exclusion -> index or cache / output view
-> destination and scope check -> final disclosure
```

비밀 탐지는 가능한 경우 영구 저장과 색인 전에 실행한다. 스트리밍 처리 중 분할된 토큰 및 인코딩을 고려한다. 원본은 허용된 보호 영역에서만 보존한다. 감지기의 정확도를 보장하지 않는다. 이름 패턴, 알려진 형식 및 사용자 지정 경로/키 정책을 함께 사용한다. SECRET과 미분류 UNKNOWN은 일반 색인과 외부 공개에서 제외한다. 필요한 정보의 제거는 INCOMPLETE/REDACTED로 표시한다. 실제 비밀 값을 오류 또는 감사 로그에 복사하지 않는다.

| 분류 | 기본 후보 정책 |
|---|---|
| PUBLIC | 범위 및 정책을 충족하는 조회 |
| PROJECT | 허용된 프로젝트 및 수신자만 |
| CONFIDENTIAL | 별도 공개 승인 및 보호 채널 |
| SECRET | 일반 색인·캐시·출력·외부 전송 금지 |
| UNKNOWN | 분류 완료 전 공개 제한 |

메타데이터, 파일명, 검색 결과 개수, 원문 handle, 해시 및 오류도 민감할 수 있다. 비밀 감지 또는 분류가 실패하면 위험한 공개를 차단한다. 정책상 필요한 원본 보존을 충족할 수 없으면 해당 작업의 증거를 불완전으로 표시한다. 마스킹된 원본을 완전한 무손실 기록이라고 주장하지 않는다.

## 6. Path Guard 및 Execution Guard

경로 입력은 OS의 무손실 표현을 사용한다. 문자열 prefix 검사 또는 realpath 호출만으로 보안 경계를 판단하지 않는다. 프로젝트 루트와 실제 접근 객체를 확인한다. 심볼릭 링크, reparse point, hardlink, mount, case/Unicode, 네트워크 경로, 특수 파일 및 경로 변경 경합을 검토한다.

Linux에서는 directory handle 및 경로 제한 API, Windows에서는 handle 기반 파일 identity 및 reparse 처리, macOS에서는 해당 파일 API 및 OS 격리 기능을 후보로 검토한다. 실제 열린 객체의 유효성을 검사하고 가능한 경우 같은 handle을 사용한다. 쓰기·rename·삭제는 대상 parent와 최종 객체를 확인한다. 모든 경합을 사용자 공간 검사만으로 방지할 수 있다고 가정하지 않는다. 안전한 원자적 접근이 불가능하면 해당 operation을 제한한다. 구현 선택은 플랫폼 시험 후 확정한다.

ExecutionPort는 실행 파일 identity, argv 배열, cwd, 환경 허용 목록, 권한, 제한, 격리 요구를 받는다. 임의 셸 문자열 재작성은 기본 금지다. PATH, DLL/라이브러리 검색, config 및 child process의 상속 위험을 검사한다. 필요하지 않은 환경 변수를 제거한다. 도구가 읽을 수 있는 자격 증명 파일도 제한한다. 환경 변수 제거만으로 정보 유출 방지를 보장하지 않는다. 신뢰된 도구도 프로젝트 build script, compiler plugin, test hook을 실행할 수 있다. 실행 유형과 실제 격리 요구를 분리한다.

시간·출력·프로세스 수·메모리·디스크 제한을 적용한다. 자식 프로세스 정리 및 종료 상태는 OS별로 검증한다. 격리 요구를 충족하지 못하면 BLOCKED를 반환한다.

## 7. OS별 격리 및 capability report

| 등급 | 목표 |
|---|---|
| SEC-0 | 제한 조회 및 통제 한계 표시 |
| SEC-1 | 애플리케이션 정책 및 접근 지점 검사 |
| SEC-2 | 검증된 OS 강제 제한 |
| SEC-3 | 별도 권한 주체 또는 격리 실행 환경 |
| SEC-4 | 강화된 검증 환경, 별도 신뢰 경계 및 감사 |

등급은 편의상 분류한다. 높은 등급이 모든 보안 기능을 포함한다는 가정을 금지한다. 각 작업에 필요한 filesystem, network, process, credential, resource, verifier-write-protection을 별도 capability로 검사한다. 지원 여부는 실제 환경에서 SUPPORTED/UNSUPPORTED/RESTRICTED/UNKNOWN으로 기록한다. UNKNOWN은 강제 제한에 사용할 수 없다.

| 플랫폼 | 검증 후보 | 제한 |
|---|---|---|
| Windows | restricted token/AppContainer, Job Objects, ACL, handle 기반 접근 | Job Objects 단독으로 파일·네트워크 격리 불가 |
| Linux | Landlock, namespaces, seccomp, cgroups, bubblewrap | 커널·배포판·권한 및 활성화 상태 차이 |
| macOS | App Sandbox, 제한 권한 실행 및 VM 후보 | 일반 CLI에 적용 가능한 범위 별도 검증 |
| WSL/컨테이너/VM | 호스트 공유 경로·credential·mount 및 네트워크 제한 | 격리된 환경이라는 이름만으로 안전 판정 금지 |

이 표는 후보 목록이다. 현재 OS별 구현, 가용 버전 또는 실제 차단 능력을 이번 작업에서 검증하지 않았다. 기본 설치에서 관리자 권한, 전역 보안 설정 변경 또는 사용자 계정 생성을 요구하지 않는다. 지원하지 않는 강제 격리가 필요한 작업은 자동 하향하지 않는다.

## 8. MCP 및 외부 공개

Phase 1은 로컬 stdio 읽기 전용 서버를 우선한다. 연결을 허용한 host와 등록된 workspace에 바인딩한다. stdio transport가 인증 및 sandbox를 자동 제공하지 않는다. 호출 schema, 크기, depth, tool identity, 정책, 경로 및 결과 공개를 검증한다. 파일 쓰기와 임의 셸 실행은 초기 MCP에서 제외한다.

등록된 tool schema와 설명의 변화를 탐지한다. 변경된 도구 권한 및 의미는 재검토한다. 외부 MCP 소비는 선택 기능이다. 도구 설명, 결과 및 원격 자료를 비신뢰로 처리한다. 토큰을 다른 서버로 무조건 전달하지 않는다. 원격 transport는 인증, audience, 수신자, 전송 보호 및 최신 공식 규격의 별도 검증이 필요하다. 호스트가 이후 응답을 클라우드에 전송하는 행위는 통제 범위 밖일 수 있다. 로컬 MCP에 전달하는 응답도 공개 행위다.

EgressGuard는 명시적 수신자, 프로젝트 및 데이터 범위, 민감도, 정책, 전송 승인과 현재성을 확인한다. 네트워크 허용과 정보 공개 허용을 분리한다. 연결 대상 변경 및 redirect를 다시 검사한다. 원격 telemetry는 기본 비활성이다. 외부 프로세스 자체의 전송을 제한하려면 검증된 OS 네트워크 통제가 필요하다. 정책만으로 우회 전송을 차단했다고 주장하지 않는다.

## 9. Secure Storage 및 키 관리

DESIGN-004의 state, derived, artifact, backup 분리를 유지한다. 기본 저장 위치는 사용자 전용 로컬 데이터 디렉터리 후보로 한다. 일반 프로젝트 쓰기와 별도로 접근 권한을 적용한다. SQLite 자체는 암호화 기능을 보장하지 않는다.

Phase 1은 OS 파일 권한, 비밀 미수집, 제한 원본 보존을 우선한다. 암호화가 필요한 민감 데이터는 검증된 저장 방식과 키 관리가 마련되기 전 저장하지 않는다. 전체 DB 암호화 후보는 SQLCipher 등 검증된 구현을 비교한다. 필드·artifact 암호화는 검증된 AEAD 구현을 후보로 한다. 직접 암호 알고리즘을 설계하지 않는다. 키는 OS 보호 저장소 후보(Windows DPAPI, macOS Keychain, Linux Secret Service 등)를 비교한다. OS 기능이 없거나 잠겨 있으면 평문으로 폴백하지 않는다. 실제 제품의 threat model 및 운영 환경을 고려하여 키 수명, nonce, 키 교체, 백업 및 복구를 별도로 설계한다.

암호화는 실행 중 메모리 및 잠금 해제 계정의 악성 프로세스까지 보호한다고 가정하지 않는다. 복구 키와 데이터는 별도 보관을 검토한다. 로그·cache·FTS·임시 파일·WAL·백업도 동일 정책을 적용한다. 삭제는 논리 삭제, 파생 데이터 정리, 백업 만료를 구분한다. 최신 tombstone이 확인되지 않은 복원 데이터는 자동 공개하지 않는다. SSD 완전 소거 및 이미 외부로 전달된 사본의 회수는 보장하지 않는다.

## 10. Evidence Protection

검증기, 필수 판정 정책, 수용 테스트 및 승인 원장은 일반 구현 작업자의 쓰기 범위에서 제외한다. Phase 1은 실제 RunRecord와 주장 분리를 제공한다. Phase 4의 독립 검증은 보호된 실행 환경을 요구한다. 검증기는 대상 source snapshot, 계획, 도구, 환경, oracle 및 실제 결과를 확인한다. 검증 산출물에 출처와 digest를 연결한다. 해시와 서명만으로 테스트가 실제 수행되었다는 사실이 보장되지는 않는다.

같은 계정이 판정기, 승인 원장 및 결과를 자유롭게 수정할 수 있으면 강제 독립성은 불충분하다. 별도 OS 주체, 격리 검증기 또는 보호된 CI를 후보로 검토한다. 요구 보호 수준이 미충족이면 PASS를 발급하지 않는다. 검증 실패와 통합/출시 승인 여부는 별도다.

## 11. 확장 및 공급망

Phase 0에 출처·고정 버전·라이선스·배포 조건을 확인한다. 빌드에서 lockfile과 dependency graph를 기록한다. 검증된 빌드 환경, 고정 CI action 및 외부 도구 버전을 사용한다. 외부 코드 및 parser grammar도 감사 대상이다. SBOM은 SPDX/CycloneDX 후보를 비교한다. 취약점 스캔은 cargo-deny, OSV 등 후보를 검토한다. 결과가 없다고 무취약성을 선언하지 않는다. 실제 라이선스와 최신 버전은 별도 확인한다.

확장 manifest의 requested capability와 실제 granted capability를 분리한다. 별도 프로세스만으로 sandbox가 되지 않는다. WASM도 host import, filesystem, network, fuel/time 및 memory 정책 검증이 필요하다. 비신뢰 네이티브 라이브러리를 Core 안에 동적 로드하는 방식을 초기 기본값으로 사용하지 않는다. SEC-013은 Phase 5 선택 기능의 보안 조건이며 EXT-005/006의 Phase 6 확장 범위를 앞당기는 승인이 아니다.

배포 및 업데이트는 신뢰된 출처, 서명·digest, 버전·호환성, 최신 metadata, 의존성 검토, 설치 승인 및 복구 사본을 확인한다. 서명 키의 trust root, 만료, 철회 및 회전은 후속 설계에서 고정한다. TUF/Sigstore 등의 도구는 후보이며 채택 전 검증한다. 검증된 staging 후 전환한다. 자동 downgrade는 금지한다. 명시적으로 승인한 복구 버전에도 출처 및 무결성 검증을 적용한다. 취약한 이전 버전으로 복구할 경우 위험을 표시하고 운영 권한을 제한한다.

설치 변경 계획을 사전에 표시한다. 기존 host 설정을 백업하고 변경 직전 revision을 확인한다. 제거 시 NEXUS 소유 항목만 제거한다. 설치 후 사용자가 변경한 값을 덮어쓰지 않는다. 상세 연동 계약은 DESIGN-010에서 정의한다.

## 12. 감사 및 보안 장애 복구

AuditEvent 후보: event_id, authenticated_subject_ref, project/workspace, operation, safe target ref, policy revision, approval ref, decision, outcome, timestamp, correlation ID. 비밀, 전체 argv, 원문 및 bearer token을 기본 감사 기록에 포함하지 않는다. 필요 시 안전한 대체 참조를 사용한다. 위험한 operation에서 필수 감사 기록 생성이 불가능하면 실행을 차단한다. 승인 소비와 감사/실행 시작 기록은 가능한 한 원자적인 state transaction에서 기록한다. 외부 부작용은 별개다.

감사 로그에 append-only 정책을 적용한다. 일반 DB 제약 또는 hash chain만으로 같은 권한의 공격자에 대한 변조 방지를 보장하지 않는다. 필요 시 별도 보호 저장소 및 외부 신뢰 anchor를 검토한다. 원격 감사 전송은 사용자 승인 없이는 하지 않는다.

| 장애 | 기본 대응 |
|---|---|
| 권한 판단 불명 | 위험한 실행 거부 |
| 필수 OS 격리 미지원 | BLOCKED |
| 분류/마스킹 실패 | 공개 및 일반 저장 제한 |
| 승인 재사용 또는 정책 불일치 | 거부 및 감사 |
| 상태·증거 변조 의심 | 격리, 판정 중지 |
| 비밀 노출 의심 | 추가 공개 차단, 안전한 진단 및 사용자 통지 |
| 업데이트 검증 실패 | 적용 금지 |
| 복구 후 승인/삭제 상태 불명 | 권한 재활성화 및 기록 공개 보류 |

침해 복구 시 비밀 원문을 다시 노출하지 않는다. 필요한 자격 증명 철회·교체는 별도의 사용자 승인과 공식 공급자 절차를 따른다. 이미 전송된 데이터를 회수했다고 주장하지 않는다.

## 13. 요구사항 추적

| 설계 영역 | SRS | 포트 |
|---|---|---|
| TACF 및 주체 | SEC-001/002 | IF-03/11 |
| Path Guard | SEC-003 | IF-02/03/05 |
| 격리·실행 | SEC-004/009, RUN-003/004/009 | IF-03/04/11 |
| 승인 | SEC-005, SYS-004 | IF-03/05/11 |
| Egress/SADP | SEC-006/007 | IF-03/06/11 |
| 저장·보존 | SEC-008, MEM-005, RUN-006 | IF-05/08/11 |
| 감사 | SEC-010 | IF-03/05/11 |
| MCP | SEC-011/012, API-003/004 | IF-01/03/11/13 |
| 확장 | SEC-013, EXT-005/006 | IF-03/11/14 |
| 업데이트 | SEC-014, API-005/006, REL-001~004 | IF-03/11/13/15 |
| 독립 검증 | VER-010, REL-005 | IF-10/11/15 |

모든 14개 SEC 요구사항의 최초 Phase 및 수용 기준을 유지한다. 위 매핑은 문서 책임 연결이다. 실제 AT 시험을 의미하지 않는다.

## 14. 시험 및 미결 결정

이번 격리 JavaScript 합성 참조 시험에서 62개 판단 규칙을 실행했다. 승인 바인딩, 권한 하한, 격리 capability, 공개 정책, MCP registry 변경, 보호 증거 및 업데이트 후보 판정을 확인했다. CANDIDATE와 STAGE_ONLY는 실제 권한 또는 실행 승인이 아니다.

후속 실제 시험: symlink/reparse/hardlink/TOCTOU; 권한 경쟁 및 일회 승인 원자 소비; OS별 파일·네트워크·프로세스 격리; 하위 프로세스 환경 및 자격 증명; 인젝션과 tool poisoning; 비밀 탐지·분할 출력·저장·백업; protected oracle 변조; 업데이트 서명·키 회전·rollback; 설치 경쟁 및 복구. 정상 작업의 오탐 차단 비용도 측정한다. 각 지원 환경에서 실제 통제 기능과 한계를 기록한다. 관측된 위반 0건은 시험 범위 내 결과일 뿐 절대 안전 보장이 아니다.

미결: 지원 OS 및 강제 보호 구현, 정책 스키마/엔진, 인증 및 승인 원장, key provider/암호화 방식, 보존 기간, 서명 trust root, 실제 MCP 공식 규격과 호스트 지원, dependency 및 라이선스 실사. 이번 작업은 최신 외부 문서 감사나 제품 보안 테스트를 수행하지 않았다. 참조 스키마 및 생산 코드 변경 없음.

다음: DESIGN-009 Optimization Architecture. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
