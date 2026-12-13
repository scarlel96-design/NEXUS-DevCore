# NEXUS DevCore 기술 선정 및 아키텍처 결정

상태: R16 기반 설계 후보. 제품 구현 승인이 아니다. 상세 분석은 [R16 전문](NEXUS-DevCore_Integrated_Research_R16.md)을 참조한다.

## 제품 경계

기존 LLM, IDE, 에이전트를 대체하지 않는다. 검색·컨텍스트·기억·작업 상태·검증·보안을 제공하는 로컬 제어 계층을 구축한다. 핵심 기능에 GPU, 유료 API, 원격 DB, 필수 사용자 계정을 요구하지 않는다. 지원하지 않는 언어와 호스트에는 공통 텍스트/Git/CLI 기능으로 폴백한다.

## 결정 원장

| ID | 설계 방향 | 상태 |
|---|---|---|
| ADR-001 | Rust 우선 모듈형 모놀리스. 동일 기능 Go 비교. 기본 다중 런타임 및 마이크로서비스 제외 | PROPOSED |
| ADR-002 | SQLite/FTS5 로컬 저장. 증거·승인 데이터와 재생성 가능한 색인·캐시 분리 | PROPOSED |
| ADR-003 | ripgrep 기준선 → RepoMap/Tree-sitter/CBM 비교 → 필요한 SCIP/LSP 의미 해석 | EXPERIMENTAL |
| ADR-004 | 원문 및 종료 상태 보존형 선택적 출력 축약. 파서 미지원 시 원본 폴백 | EXPERIMENTAL |
| ADR-005 | 안정 접두사 및 콘텐츠 기반 캐시. 실제 의존성으로 무효화. 시맨틱 답변 자동 반환은 초기 비활성 | PROPOSED |
| ADR-006 | 출처·검증 상태·최신성·승인 권한을 분리한 기억 및 인수인계 | PROPOSED |
| ADR-007 | 단일 에이전트 우선. DAG와 담당권, 작업 공간 분리 및 통합 시 재검증 | PROPOSED |
| ADR-008 | 독립 실행 증거로 완료 판정. 위험도가 높거나 영향 범위를 모르면 전체 검증 | PROPOSED |
| ADR-009 | 로컬 CLI → 제한된 읽기 전용 MCP 서버 → 공식 호스트별 어댑터 | PROPOSED |
| ADR-010 | 최적화 정책은 비용·품질·시간 비교 후 활성화. 효과 없으면 복귀 | PROPOSED |
| ADR-011 | 최소 권한, 전송 통제, 비신뢰 입력, OS별 격리, 설치·제거 안전성 | REQUIRED DESIGN |
| ADR-012 | 모델 라우팅, 복수 AI, UI 검증, GUI, WASM 및 기업 기능은 선택 확장 | HOLD |
| ADR-013 | 자체 코드 Apache-2.0. 외부 코드 및 배포 구성의 라이선스 별도 검토 | REQUIRED DESIGN |

## 논리 모듈

Core Runtime, Context Engine, Intelligence Engine, Memory Engine, Workflow Engine, Verification Engine, Security & Policy, Adaptive Optimization Controller. Universal Integration은 공통 인터페이스 계층이다. AI Model Pack, Agent Pack, Visual Quality Pack, Extension SDK/Studio는 선택 확장이다. 모듈은 논리 경계이며 개별 프로세스나 crate를 모두 즉시 생성하는 요구가 아니다.

## 우선 기술 비교

| 대상 | 검토 방식 |
|---|---|
| Rust/Clap, Go | 동일 기능·빌드 설정·OS로 시작시간/RSS/배포/개발 비용 비교 |
| SQLite/FTS5, Git, 콘텐츠 해시 | 로컬 저장·검색·트랜잭션·복구; 지원 버전과 취약점 확인 |
| ripgrep, Tree-sitter, ast-grep, Aider RepoMap | 텍스트·구문·심볼 검색의 정확도/비용 비교 |
| Codebase Memory MCP, CodeGraph, Serena/SolidLSP, SCIP/LSP | 하이브리드 인덱스·정확도·자원·라이선스 비교. 고정 버전 검증 전 직접 통합 금지 |
| RTK, Headroom, Context Mode, Repomix, LLMLingua | 출력·컨텍스트 최적화 비교군. 압축률 단독으로 채택하지 않음 |
| TokenEconomizer, ProjectMem, AgentMemory, MemTrace, Beads | 경험, 기억, 작업 관리의 원리 및 재사용 후보 |
| rmcp, Agent Skills, AGENTS.md, Agent Plugins | 공개 인터페이스·지원 범위 검증 |
| ACP, A2A, OpenTelemetry, Wasmtime | 확장 후보. 필수 런타임 아님 |
| 컴파일러, 테스트 러너, SARIF, Gitleaks, OSV-Scanner, cargo-deny | 검증 결과와 공급망 증거 통합 |
| Playwright, axe-core, Pixelmatch, Lighthouse, DTCG | 선택적 시각적 품질 검증 |
| Harbor, Hyperfine, Criterion | 별도 평가 인프라 후보 |

이 표의 라이브러리와 프로젝트명은 후보 목록이다. 최신 버전, 유지보수 상태, 개별 기능 및 라이선스 보장은 [근거 원장](EVIDENCE-REGISTER.md)의 검증을 거친다.

## 범용 지원 전략

Windows/Linux/macOS를 우선 검증한다. WSL, VM, 컨테이너, 원격 작업공간은 별도 시험한다. Python, TypeScript/JavaScript, Rust/Go, C/C++ 등에서 텍스트·구문·의미·컴파일/실행 분석 수준을 구분한다. C#, Java, Kotlin, Swift, Zig, PHP, Ruby, HTML/CSS, SQL, Dart, Lua, R, PowerShell, Bash, Assembly, CUDA 등으로 단계적 확장을 연구한다. Codex와 Claude Code를 우선 호스트로 검토한다. 나머지 AI와 IDE는 공식 능력 확인 후 지원한다. 모든 기능을 모든 환경에서 제공한다고 주장하지 않는다.

## 성능 정책

장기 탐색 목표는 전체 토큰 25~50%, 성공 작업당 API 비용 20~40%, 개발 완료 시간 20~40%, 반복 분석 50~80%, 인수인계 컨텍스트 70~90%, 불필요 검증 시간 30~60%, 불필요 고성능 모델 호출 30~60% 감소다. 각 지표의 분모는 다르다. 절감률을 합산하지 않는다. CLI p95 50ms, 기본 Core 64MiB, 기본 배포 30MiB도 검증 전 목표다. 구독 사용량과 API 비용을 환산하지 않는다.

## 변경 승인

모든 결정은 제안 또는 요구 설계다. 고정 버전 감사와 PoC를 거쳐 ADOPT/CONDITIONAL/HOLD/REJECT를 기록한다. 중대한 보안·라이선스·품질 위반은 다른 점수로 상쇄할 수 없다.
