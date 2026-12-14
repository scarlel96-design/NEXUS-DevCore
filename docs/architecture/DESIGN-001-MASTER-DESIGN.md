# DESIGN-001 — Master Design V0.1 기준 요약

상태: DRAFT. 2026-12-14 대화에서 수립한 Master Design V0.1의 저장소용 요약이다. 원문 전체의 전재가 아니다. R16 연구 결정 및 DESIGN-002 요구사항을 변경하지 않는다.

## 제품 경계

기존 AI 모델 및 IDE를 대체하지 않는 로컬 개발 최적화 인프라를 구축한다. 인간 개발자와 단일 에이전트도 핵심 기능을 사용할 수 있다. 필수 GPU, 유료 API, 원격 DB 및 사용자 계정이 없다. 자체 코어는 Apache-2.0을 기준으로 한다.

설계 원칙: AI-Agnostic, Language-Agnostic, Local-First, Quality-First, Evidence-Driven, Deterministic-First, Lightweight, Security-by-Design, Reversible, Extensible, Transparent, Human-Compatible.

## 논리 구조

Core Runtime, Context Engine, Intelligence Engine, Memory Engine, Workflow Engine, Verification Engine, Security & Policy, Adaptive Optimization Controller의 8개 핵심 모듈. Universal Integration은 CLI, MCP, Skills, Hooks, SDK 및 IDE 어댑터를 제공한다. AI Model Pack, Agent Pack, Visual Quality Pack, Extension SDK/Studio는 선택적 확장이다.

Context Fabric은 요구사항, 코드, 설계 결정, 테스트, 증거, 작업 사이의 출처 있는 관계를 연결한다. NALC/BACS, ACIE/EACG/Delta, EBPM/GAMV/FAER/PAHP, DTOE, AVE/EAVC/API Reality Guard, AOP, ARG, AMRE/APC/SCPE는 연구 단계의 모듈 내부 기술 후보다. 별도 엔진이나 세계 최초 기술로 주장하지 않는다.

저장소는 로컬 SQLite, Git, 재생성 가능한 색인, 콘텐츠 기반 캐시, 영구 증거를 중심으로 설계한다. Rust 우선 및 Go 비교, ripgrep, Tree-sitter, CBM, RepoMap, LSP/SCIP, rmcp 등은 Phase 0 검증 대상이다.

## 개발 단계

Phase 0 타당성 검증 → 1 Core MVP → 2 Code Intelligence → 3 Project Memory → 4 Quality & Workflow → 5 Advanced Optimization → 6 Ecosystem → 7 Verification & Release. GUI와 고급 자동화는 초기 필수 범위가 아니다. 보안, 실행 증거 및 계측의 최소 기능은 Phase 1부터 필요하다.

## 설계 문서 계획

| ID | 문서 |
|---|---|
| DESIGN-001 | Master Design |
| DESIGN-002 | SRS |
| DESIGN-003 | SAD |
| DESIGN-004 | Data Architecture |
| DESIGN-005 | Context & Intelligence |
| DESIGN-006 | Memory & Handoff |
| DESIGN-007 | Quality & Workflow |
| DESIGN-008 | Security Architecture |
| DESIGN-009 | Optimization Architecture |
| DESIGN-010 | Integration Protocol |
| DESIGN-011 | Plugin Architecture |
| DESIGN-012 | UI/UX Design |
| DESIGN-013 | Performance Architecture |
| DESIGN-014 | Benchmark Specification |
| DESIGN-015 | Development Roadmap |
| DESIGN-016 | Release & Governance |

성능 목표와 기능 수용 조건은 [SRS](../requirements/DESIGN-002-SRS.md)를 따른다. 실제 구현 및 시험은 미수행이다. Phase 0 HOLD, Phase 1 HOLD, 출시 NO-GO.
