# DESIGN-016 — Release & Governance

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- [정정 후보 R01](../development/final-design-remediation/r01/APPROVAL-LIFECYCLE-CONTRACT.md): 승인 종류는 operation에, 범위와 배포물은 target_digest에 결속한다. 합성 approval은 사전 검사다. 실제 작업에는 현재 권한 재확인과 일회 소비가 필요하다.
- 기준 commit: 47e78af8bf6db97dfa265d3558e96bcb1ac696ae
- 선행: [Master Design](DESIGN-001-MASTER-DESIGN.md), [SRS](../requirements/DESIGN-002-SRS.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md), [Integration](DESIGN-010-INTEGRATION-PROTOCOL.md), [Benchmark](DESIGN-014-BENCHMARK-SPECIFICATION.md), [Roadmap](DESIGN-015-DEVELOPMENT-ROADMAP.md).
- 범위: REL-001~006, SEC-010/013/014, BEN-001~007, NFR-007, API-005/006/009. 기존 최초 Phase와 M/S/E 등급을 유지한다.
- [통합 설계 점검](design-016-reference/design-audit.md), [합성 참조 시험](design-016-reference/README.md).
- 실제 개발, 외부 실행, 비용, 통합, 배포 또는 출시 승인이 아니다.

## 1. 제품 및 승인 경계

NEXUS DevCore는 기존 개발 환경에 설치하는 CLI 중심의 개발 도구다. 인간 및 기존 AI가 명령어를 사용한다. 새 AI 모델, 독립 AI 에이전트 및 IDE가 아니다. MCP/Skills/SDK/Studio는 검증된 선택적 연동이다. 초기에는 공식 인터페이스와 독립 CLI를 제공한다.

Owner는 제품 범위, 위험 및 비용을 승인한다. Coordinator는 계획과 변경 요청을 관리한다. Implementer는 허용 경로를 수정한다. Verifier는 보호된 시험 및 증거를 확인한다. Integrator는 승인된 통합 후보를 확인한다. Release Manager는 배포 후보와 공개 주장을 검토한다. 역할 지정은 별도다. 동일 AI의 여러 세션은 독립적인 OS 보안 경계를 보장하지 않는다.

## 2. 변경 및 승인 원장

| 승인 종류 | 적용 범위 |
|---|---|
| DESIGN | 특정 설계 revision 및 결정 |
| RESEARCH_EXECUTION | 지정된 PoC/시험·환경·예산 |
| IMPLEMENTATION | 작업 ID, 기준 SHA, 허용/보호 경로 |
| PAID_API | 공급자·공개 범위·기간·비용 상한 |
| HOST_CHANGE | 설치·설정·제거 계획 |
| INTEGRATION | 특정 base 및 통합 후보 |
| DISTRIBUTION | 지정된 배포물 및 대상 채널 |
| RELEASE | 정확한 출시 후보와 지원 범위 |

각 승인에는 주체, 종류, 대상 digest, 작업공간, 정책 revision, 유효 기간, generation 및 필요한 일회성 소비를 연결한다. DESIGN-008의 승인 계약을 적용한다. 승인 종류를 자동 변환하지 않는다. GitHub 댓글, 문서의 PASS, AI 자체 보고 또는 이전 작업 승인은 권한 원장의 검증된 현재 승인과 동일하지 않다. 승인 없는 계획은 NONE이다. 현재성 변경, 만료 및 철회 시 새 승인을 요구한다.

변경 요청은 배경, 영향받는 SRS/AT/설계/WBS, 기존 계약, 위험, 대안, 실제 diff, 마이그레이션 및 복구를 포함한다. 승인된 기준선을 명시적으로 갱신한다. 필수 검증 축소나 보호 파일 수정은 별도 검토한다. 실제 SRS 변경을 문서 간 표현 차이로 은폐하지 않는다.

## 3. 개발 작업과 코드 통합

1. 기준 commit과 작업 범위를 고정한다.
2. 현재 작업 승인 및 선행 조건을 확인한다.
3. 허용된 브랜치와 작업공간에서 구현한다.
4. 실제 실행 시험 및 증거를 제출한다.
5. 보호된 판정기로 독립 검증한다.
6. 최신 대상과 결합한 후보를 검증한다.
7. 해당 후보의 통합 승인을 확인한다.
8. 예상 대상 SHA를 확인하고 승인된 변경을 통합한다.
9. 실제 통합 결과와 증거를 대조한다.

기존 main의 예상 SHA가 변경되면 결합 검증과 승인을 재평가한다. 강제 push를 기본 금지한다. 보호 테스트, 승인 원장, release key와 정책의 변경은 일반 작업자에게 허용하지 않는다. PR 및 보호된 CI를 후보로 한다. 실제 브랜치 보호 또는 ruleset은 별도 승인 후 설정하고 검증한다. 이번 문서 작성은 저장소 설정을 변경하지 않는다.

작업의 완료 상태, 검증 판정, 통합 승인 및 출시 승인 상태를 독립 관리한다. 합성 시험 PASS는 실제 제품 AT의 PASS가 아니다. 제품 코드가 없는 설계 단계에서 실행 가능한 배포물을 제공한다고 주장하지 않는다.

## 4. 단계 gate

DESIGN-015의 G0~G7을 유지한다. 각 gate는 required package, 관련 M 요구사항, 실제 AT, 현재 증거, 미결 사항, 독립 검토, optional disposition, 검토자 및 별도 승인을 요구한다. 필수 조건 실패는 NO_GO다. 근거 부족은 HOLD다. 승인 없는 증거 충족은 PASS_CANDIDATE로 제한한다. 실제 gate 통과는 승인 원장에서 확인한다.

선택 기능을 제외할 경우 지원 범위와 미구현 상태를 기록한다. 필수 패키지의 선행 조건이 선택 패키지에 연결되면 해당 선행 조건을 충족하거나 검토된 계획 변경을 요구한다. 현재 WBS에서 P6-04는 G6에서 선택이지만 P7-01의 선행 작업이다. 따라서 출시 평가에서 자동 생략할 수 없다. SEC-013은 Phase 5 M이다. 선택 확장을 출시하지 않는 경우에도 실제 보호 조건 검증 및 범위를 G5에서 확인한다. 기존 WBS 수정은 별도 검토 대상이다.

모든 gate는 현재 HOLD/NONE이다. Phase 0 실행 및 Phase 1 제품 구현은 이번 설계 완료만으로 승인하지 않는다.

## 5. 버전 정책

제품 버전은 SemVer 후보를 사용한다. 0.x 개발 단계에서 공개 계약의 변경과 migration을 명시한다. Alpha/Beta/RC는 배포 범위와 검증 조건을 명시한다. Stable은 실제 G7 및 별도 출시 승인 후 사용한다. Hotfix도 변경 범위, 보안 및 회귀 검증, 배포 증거, 승인 절차를 유지한다.

제품, CLI/wire, PAHP, database schema, cache format, plugin API, parser, policy 및 artifact format의 버전을 분리한다. 지원 조합을 호환성 표에 기록한다. 하위 호환성은 실제 시험으로 판단한다. 사용자 데이터 migration은 backup, 현재 version 확인, 검증, 복구 경로를 요구한다. 복구 시 이전 승인 또는 삭제된 기록을 자동 복원하지 않는다.

## 6. CI/CD 후보

| 단계 | 검증 |
|---|---|
| Source | 기준 commit, diff, format, 정책 및 보호 경로 |
| Build | 고정 toolchain, dependency lock, 빌드 결과 |
| Test | 단위·통합·회귀·실제 AT 및 실패 원본 |
| Security | 경계 시험, dependency/secret scan 및 라이선스 |
| Package | OS/architecture별 archive, SBOM, notice, digest |
| Candidate | 실제 설치, 첫 검색, MCP 범위, 제거 및 복구 |
| Release | 독립 증거, 공개 주장, 승인된 후보 게시 |

CI는 최소 권한을 적용한다. 외부 PR의 비신뢰 코드에 signing secret 및 release 권한을 제공하지 않는다. PR 검사와 보호된 출시 workflow의 권한을 분리한다. CI action 및 도구는 검토한 버전으로 고정한다. 실행 증거는 commit, tree, 환경, 명령, 실제 종료 결과, 테스트 수 및 artifact digest에 연결한다. CI 성공 표시만으로 모든 요구사항을 통과했다고 판단하지 않는다. 불필요한 AI 호출 없이 결정적 검사부터 실행한다.

동일 소스의 빌드 재현성 및 결정성을 측정한다. 완전 재현 빌드를 입증하지 못하면 해당 제한을 기록한다. provenance와 SBOM은 실제 배포물과 연결한다. 이번 단계에서는 workflow 파일을 만들거나 실행하지 않는다.

## 7. 공급망 및 라이선스

자체 코드는 기존 Apache-2.0 LICENSE를 유지한다. 외부 구성 요소는 source URL, 정확한 version/commit, digest, license, transitive dependencies, 재배포 의무, 고지 및 보안 검토를 기록한다. 라이선스 미확인, 출처 불명 및 정책 위반 구성 요소는 통합·배포를 보류한다. 프로세스 분리만으로 라이선스 의무가 소멸한다고 주장하지 않는다.

SPDX/CycloneDX, SHA-256, Sigstore/TUF, dependency scanner 및 SBOM generator는 채택 후보로 유지한다. 최신 버전, 서명 방식, 라이선스 및 실제 지원은 Phase 0과 배포 전 별도 검증한다. 취약점 스캔의 무검출은 절대 안전을 뜻하지 않는다.

ReleaseManifest 후보: release version, source commit/tree, build environment, artifact name/platform/architecture/size/digest, SBOM ref/digest, license notices, signature/provenance refs, compatibility evidence, install/rollback evidence, gate refs, release approval. 서명 키의 trust root, 보관, 회전, 철회, 복구 및 metadata 만료 정책은 구현 전 검증한다. 비밀 키를 저장소에 넣지 않는다. 해시만으로 배포자의 신원을 증명하지 않는다.

## 8. 설치 및 배포

| 채널 후보 | 사용 조건 |
|---|---|
| GitHub release archive | 플랫폼별 검증된 binary/설치 절차 |
| Windows package manager | 공식 등록 및 안전한 설치/제거 시험 후 |
| Linux package/archive | 배포 대상 및 의존성 검증 후 |
| macOS package manager/archive | 실제 서명·설치·제거 환경 시험 후 |
| Source build | 고정 toolchain 및 라이선스와 재현 절차 |

초기 개발 빌드는 CLI archive를 우선 후보로 한다. 패키지 관리자 이름, 실제 설치 명령, 지원 OS 버전은 검증 전 확정하지 않는다. AI의 설치 요청에도 사용자의 승인, 신뢰 출처, digest 및 변경 범위를 적용한다. 검증되지 않은 원격 스크립트를 자동 실행하는 방법을 기본 설치 경로로 사용하지 않는다. 관리자 권한, 전역 설정, 상시 데몬을 기본 요구하지 않는다.

RIM의 계획·백업·현재성·소유권·복구 계약을 적용한다. 중복 설치, 부분 실패, 동시 설정 변경 및 사용자 후속 수정 보존을 시험한다. 업데이트는 새 배포물을 검증한 후 적용한다. 실패 시 승인된 복구 후보를 사용한다. 이전 버전으로 자동 downgrade하지 않는다. 모든 배포물이 검증된 source 및 동일 artifact digest와 일치해야 한다. 재빌드하면 새 후보로 검증한다.

## 9. 공개 기여 및 보안 대응

공개 기여는 issue/PR의 범위, 재현 방법, 테스트 및 라이선스 출처를 요구하는 방향으로 설계한다. AI 생성 코드도 동일한 검토를 적용한다. CONTRIBUTING.md, SECURITY.md, Code of Conduct와 DCO/CLA 선택은 향후 사용자 검토를 요구한다. 이번에는 법적 동의 절차를 확정하거나 정책을 활성화하지 않는다.

취약점 보고 채널은 공개 전 민감 정보를 보호할 수 있는 공식 방법을 우선한다. 접수, 분류, 재현, 영향 버전 확인, 완화, 패치, 독립 검증, 공개 및 업데이트를 기록한다. 실제 심각도와 대응 일정은 증거와 운영 능력에 따라 결정한다. 취약한 버전은 지원 표에 표시한다. 비밀이 유출된 경우 추가 공개를 차단하고 공식 철회 절차를 검토한다. 자동 원격 삭제, 자격 증명 교체 또는 사용자 환경 수정은 별도 승인 없이는 하지 않는다.

## 10. 공개 주장 및 출시 조건

ClaimRecord 후보: claim_id, text, metric, measurement kind, unit, denominator, environment, model/host version, target version, evidence refs, uncertainty, limitations, reviewed revision. 연구 가설을 실측 수치로 게시하지 않는다. API 토큰 절감률을 구독 한도 절감률로 환산하지 않는다. 지원 표는 실제 실행한 기능과 OS/host 조합으로 제한한다.

정식 출시에는 다음 조건이 필요하다.
- 현재 대상에 적용되는 G0~G7 검증 및 명시 승인.
- 모든 필수 SRS 수용 시험과 보호된 독립 평가.
- 실제 artifact의 무결성, SBOM, 라이선스, 서명 및 복구 확인.
- 알려진 필수 품질·보안 위반의 해결.
- 선택 기능의 지원 및 제외 범위 기록.
- 공개 성능/호환성 주장과 원본 증거 연결.
- 정확한 artifact 및 배포 채널에 바인딩한 별도 RELEASE 승인.

하나라도 필수 조건이 부족하면 출시 NO-GO다. 증거와 승인 모두 갖춘 후보라도 실제 게시를 자동으로 수행하지 않는다. 게시 후 원격 artifact 및 metadata를 확인한다. 문제 발생 시 배포 중지 또는 검증된 복구를 별도 승인으로 수행한다.

## 11. 요구사항 추적

| 항목 | SRS | 최초 Phase |
|---|---|---|
| 출처 및 라이선스 | REL-001, BEN-002 | 0 |
| 소스·빌드·시험 연결 | REL-002 | 1 |
| 안전 설치/제거 | API-005/006, SEC-010 | 1 |
| 확장 보호 | SEC-013 | 5 |
| SBOM·무결성·복구 | REL-003/004, SEC-014 | 6 |
| 호환성·공개 SDK | NFR-007, API-009 | 6 |
| 독립 평가 | BEN-007 | 7 |
| 출시 승인 및 주장 | REL-005/006 | 7 |

## 12. 초기 통합 점검 및 시험

기준 SRS, 추적표, WBS를 실제 원격 파일에서 읽었다. 131개 요구사항, 42개 작업, 59개 의존성, 8개 gate를 구조적으로 비교했다. [초기 설계 점검](design-016-reference/design-audit.md)에 5개 검토/보류 항목을 기록했다. 모든 설계 문장의 의미적 일치나 전체 SRS AT를 검증한 결과는 아니다.

합성 참조 시험 55개는 gate 후보, 승인 바인딩, 통합, 출시 및 공개 주장 분기를 검증했다. 실제 인증, 서명, CI, 설치, 배포, 통합 및 제품 성능을 검증하지 않았다. PUBLISH_CANDIDATE는 게시 승인이 아니다.

미결: 전체 설계 승인, 초기 점검 항목 해결, Phase 0 실제 출처/라이선스/기술 시험, 구현 언어/의존성 선정, 보호 CI 및 실제 OS 환경, 배포 채널, trust root, 제품 버전, 보안 보고 절차 및 담당자.

DESIGN-001~016 초안 작성 완료. 다음 단계: 통합 설계 검토 및 미결 정리, 이후 P0-01~09 실제 타당성 검증의 별도 승인. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO / AUTHORIZATION NONE.
