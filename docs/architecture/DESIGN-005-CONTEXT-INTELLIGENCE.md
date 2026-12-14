# DESIGN-005 — Context & Intelligence

- 버전: 0.1.0
- 상태: DRAFT / 승인 대기
- 기준 commit: 78202d5a5fbda40afd46047cc0c2822f123b8c4e
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data Architecture](DESIGN-004-DATA-ARCHITECTURE.md)
- 범위: CTX-001~010, INT-001~011 및 RUN/SEC/VER 관련 제약. IF-06/07을 상세화한다.
- 참조 시험: [design-005-reference](design-005-reference/README.md). 생산 코드가 아니다.

## 1. 목표와 경계

모델이 읽는 전체 파일과 반복 로그를 줄인다. 필수 근거와 현재 코드 및 검증 조건을 보존한다. 정확도와 완료 비용을 함께 평가한다. Core에는 유료 AI 호출이 필요하지 않다. 호스트가 직접 읽는 파일과 프롬프트는 통제 범위 밖일 수 있다. 호스트 전체 토큰 감소를 보장하지 않는다.

Context Engine과 Intelligence Engine은 별도 책임을 유지한다. APP가 IF-06/07을 호출한다. 모든 파일 접근, 원본 조회 및 외부 전송은 IF-03/05/11을 거친다. 엔진은 다른 엔진의 DB나 외부 프로세스를 직접 호출하지 않는다.

```mermaid
flowchart TD
 Q[Task and constraints] --> A[Application Services]
 A --> I[ACIE search and analysis]
 I --> E[EACG and source references]
 A --> M[Memory and evidence views]
 E --> C[BACS Context Composer]
 M --> C
 L[Authorized run records] --> N[NALC Output View]
 N --> C
 C --> V[Freshness and disclosure checks]
 V --> H[Host or CLI]
```

## 2. ACIE: 분석 경로

| 단계 | 제공 능력 | 후보 | 실패 시 |
|---|---|---|---|
| CI-0 | 파일, 텍스트, 정규식, Git | ripgrep/내장 탐색 | 명시적 제한 |
| CI-1 | CST/AST, 구문 경계, 선언 | Tree-sitter, ast-grep | 텍스트 후보로 반환 |
| CI-2 | 심볼 관계, import, 호출 후보 | RepoMap, CBM, 자체 관계 인덱스 | 미해결 관계 표시 |
| CI-3 | 정의, 참조, 타입, 오버로드 | LSP/SCIP/컴파일러 | 정확한 해석 불가 표시 |
| CI-4 | 빌드/실행/테스트 관측 | 승인된 언어 도구 | BLOCKED/미검증 |

분석 수준은 기능 및 증거의 범위다. 높은 숫자가 모든 질의에서 더 정확하다는 보장은 없다. 기능별 capability를 확인한다. 작업 요구 정확도, 분석기 지원, 최신성, 시간 및 자원 예산을 비교한다. 가장 낮은 충분한 수준을 선택한다. 정확한 참조를 요구하는 질의에서 단순 문자열 일치를 확정 참조로 반환하지 않는다. CI-4 실행은 별도 승인과 VER 검증을 필요로 한다.

### 2.1 검색

1. 작업공간 및 공개 범위를 확인한다.
2. 현재 snapshot과 인덱스 세대를 대조한다.
3. 정확한 경로·심볼·문자열 후보를 검색한다.
4. 필요 시 구문 또는 관계 검색으로 확대한다.
5. 필요한 정확도를 지원하면 의미 분석기를 호출한다.
6. 원문을 읽고 콘텐츠 digest와 범위를 확인한다.
7. 공개 정책을 적용하고 결과 및 제한을 반환한다.

기본 후보 점수는 정확 식별자, 경로, 작업 관련성, 직접 의존성 및 변경 범위를 사용한다. 점수는 검색 정확도 확률이 아니다. FTS와 텍스트 검색은 동등한 토크나이저가 아니다. 부분 문자열, 기호, 대소문자, 비 ASCII 식별자의 fixture를 별도 시험한다. 정규식과 파일 크기, 결과 수, 총 읽기 바이트 및 실행 기한에 상한을 둔다. 제외 및 비밀 정책은 모든 검색 경로에 적용한다. 정책 불명확 시 검색 결과에서 제외한다. 비신뢰 저장소의 설정으로 권한을 넓히지 않는다.

### 2.2 지원 능력

언어별 지원 표는 parser, grammar version, declaration, reference, type, call, test impact, position encoding, limitations를 개별 표시한다. Python/JS/TS/Rust/Go/C/C++는 초기 시험 후 지원 범위를 확정한다. 나머지 언어 및 DSL은 CI-0부터 시작한다. 매크로, reflection, 동적 import, 생성 코드, 외부 서비스 및 다중 빌드 구성은 불완전할 수 있다. 미지원 기능을 동일 수준으로 광고하지 않는다.

## 3. EACG: 증거 기반 코드 관계

| 필드 | 의미 |
|---|---|
| RelationId | 작업공간 및 세대 내 관계 ID |
| source | SourceRef 또는 타입이 명시된 node ref |
| target | resolved node ref 또는 unresolved descriptor |
| kind | DEFINES, REFERENCES, CALLS, IMPORTS, DEPENDS_ON, SATISFIES, TESTS, SUPPORTS 등 |
| confidence | VERIFIED, INFERRED, HEURISTIC, UNRESOLVED |
| freshness | CURRENT, STALE, UNKNOWN |
| provenance | 분석기 ID/버전, 규칙 ID, snapshot, 원문 범위 또는 실행 증거 |
| coverage | 적용 구성, 누락 입력 및 알려진 한계 |

VERIFIED는 지정된 분석기가 정해진 입력 및 구성에서 확인했다는 의미다. 런타임 전체의 참조를 보장하지 않는다. 최신성과 확신 수준은 분리한다. 권한 및 요구사항 승인은 별도 상태다. 두 후보가 상충하면 출처를 보존하고 확정 판단을 보류한다. 관계가 없다는 결과와 분석이 불가능하다는 결과를 구분한다.

DESIGN-004의 relation 참조 SQL은 양 끝 심볼이 있는 관계만 표현한다. 후속 생산 스키마에서는 unresolved_relation 또는 typed endpoint를 추가한다. 가짜 심볼을 만들어 미해결 관계를 숨기지 않는다. Context Fabric은 프로젝트 요구사항, 코드, 테스트, 설계 결정, 증거의 typed node 및 edge를 연결한다. 자동 추정 링크는 INFERRED로 표시한다. 요구사항과 테스트의 authoritative 연결은 검토 또는 명시적 출처를 요구한다. Phase 4 이전에는 해당 도메인이 없을 수 있다.

## 4. Delta Engine

파일 감시 및 Git diff는 후보 변경 목록이다. 실제 snapshot manifest의 콘텐츠를 비교한다. 추가, 삭제, 이동, 생성 파일, 미추적 파일, 빌드 옵션 및 분석기 변경을 포함한다. 이동은 보수적으로 삭제와 추가로 취급할 수 있다.

### 4.1 증분 알고리즘

```text
compare old manifest and new manifest
seed = added + modified + deleted paths
affected = reverse transitive closure(seed, old and new known edges)
if dependency coverage incomplete or environment changed:
    rebuild or expand to known safe scope
analyze affected inputs
validate results and publish new generation atomically
revalidate current snapshot before serving
```

삭제된 파일의 이전 역방향 관계를 보존한다. 순환 관계에는 visited set을 적용한다. 신규 심볼, import 해석 또는 전체 설정 변경이 영향 범위를 확대할 수 있다. 새 분석에서 추가 관계가 발견되면 안정된 범위까지 확대하거나 전체 재구축한다. 분석기 버전, 문법, 도구 설정, lockfile 및 정책 변경 시 관련 캐시를 무효화한다. 불완전한 동적 관계는 전체 또는 안전한 상위 범위의 검증을 요구한다. 함수 시그니처가 동일해도 본문 변화는 무시하지 않는다.

BUILDING/READY/RETIRED 세대 규칙은 DESIGN-004를 따른다. 게시 전 원문 digest 및 FTS 일관성을 확인한다. 이전 인덱스의 READY 상태만으로 현재성을 인정하지 않는다. 읽기와 파일 변경의 경합이 확인되면 STALE 또는 제한된 재시도를 반환한다.

## 5. BACS: 예산 기반 컨텍스트 선택

필수 정보와 선택 정보를 구분한다. 작업 제약, 필수 계약, 검증 조건 및 필요한 원문은 필수 집합으로 표시한다. 단순한 점수 순위로 필수 정보를 삭제하지 않는다.

ContextCandidate: id, kind, source_refs, required, estimated_cost, cost_source, rank_features, dependencies, freshness, sensitivity, disclosure_state. ContextPacket: schema_version, workspace_id, snapshot, items, required_set, omission metadata, source_handles, budget, measurement kind, completeness, limitations.

### 5.1 예산 산정 및 선택

가용 예산은 host가 공개한 최대치, 사용자가 지정한 예산 및 응답/추론 예약량 중 실제 확인 가능한 값으로 계산한다. 직렬화와 도구 스키마 비용을 포함한다. 호스트의 숨은 메시지 및 실제 context budget을 모르면 UNKNOWN 또는 추정으로 기록한다. 토크나이저 미지원 시 보수적인 문자·바이트 제한을 사용하고 토큰 실측으로 표시하지 않는다.

먼저 권한과 현재성을 확인한다. 필수 정보의 dependency closure를 구한다. 필수 집합을 정확한 serialization 단위로 계측한다. 예산을 초과하면 INCOMPLETE 및 분할/추가 조회 계획을 반환한다. 공개가 거부된 필수 정보는 DENIED 또는 안전한 부분 작업으로 분리한다. 선택 후보는 고정된 관련도 순위와 비용 예산으로 결정적으로 선택한다. 동일 점수는 안정적인 ID 순서로 정렬한다. 겹치는 원문 범위는 같은 콘텐츠 digest에서만 안전하게 합친다. 합친 결과의 비용을 다시 측정한다. 관련 원문과 의존성을 분리하여 의미를 바꾸지 않는다.

후보 점수 연구식: S=(w_r R+w_d D+w_e E+w_q Q)/(T+1)^alpha. R은 작업 관련성, D는 의존성, E는 근거 가치, Q는 품질/위험 요구, T는 예상 토큰 비용이다. 가중치와 alpha는 실측 전 확정하지 않는다. 초기 참조 시험은 고정 rank와 주어진 합성 비용을 사용한다. 최적 knapsack 또는 실제 tokenizer 검증이 아니다.

최종 ContextPacket을 직렬화한 후 다시 예산을 검사한다. 필수 집합의 존재, 권한, 출처, 최신성 및 완전성을 검증한다. 선택 후보의 누락 이유를 표시한다. 민감하거나 금지된 항목의 이름과 개수도 공개 정책을 따른다.

### 5.2 Progressive Disclosure

첫 응답은 필수 근거 및 제한된 후보를 제공한다. 추가 조회는 불투명한 SourceRef/handle을 사용한다. handle은 권한 부여가 아니다. 범위, expiry, 작업공간, 콘텐츠 digest 및 현재 정책을 조회 시 다시 검사한다. 원본 변경, 삭제, 보존 만료 및 접근 거부를 구분한다. 원문이 없으면 복구 가능하다고 주장하지 않는다. 호스트가 추가 조회를 지원하지 않으면 독립 CLI 또는 명시적 분할 결과를 제공한다.

### 5.3 RepoMap 및 prefix 정책

정의/참조 그래프에서 작업 관련 심볼을 선정한다. PageRank 또는 그래프 순위는 비교 후보이며 정확도 보장이 아니다. 시그니처와 필요한 계약 및 관련 원문을 연결한다. 전체 저장소 덤프는 기본값이 아니다. stable prefix를 제어할 수 있는 공식 호스트 기능에서만 적용한다. 이전 프롬프트 접두사를 반복 재작성하지 않는다. provider cache와 로컬 결과 캐시를 구분한다. 캐시 적중량, 실제 청구, 재조회 및 최종 성공률을 함께 측정한다. 호스트가 제공하지 않는 모델 제어 기능을 가정하지 않는다.

## 6. NALC: 정보 손실 통제형 출력 처리

### 6.1 실행 및 출력 계약

입력은 실제 RunRecord 및 승인된 출력 스트림이다. parser는 tool ID, tool version, format, stream, encoding 및 capability를 선언한다. 가능한 경우 신뢰된 구조화 진단 형식을 사용한다. 텍스트 내용으로 실제 exit code를 추정하지 않는다. stderr가 비어 있어도 성공을 추정하지 않는다. 종료 상태는 원본 RunRecord와 별도 필드로 유지한다.

| 종류 | 처리 |
|---|---|
| 종료 상태/신호/timeout/cancel | 무조건 보존 |
| 오류/실패 테스트/스택/보안 진단 | 정책 범위 내 보존; 축약 금지 |
| 경고/변경 내용/컴파일 위치 | 보존 우선 |
| 반복 진행 메시지 | 신뢰된 parser가 허용한 동일 연속 메시지만 초기 축약 |
| 미확인 형식/혼합 출력 | 정책 적용 원본 조회 |
| 소스 코드/Git diff | 원문 보존; 기본 자동 축약 금지 |

RAW는 무조건적인 민감 정보 공개를 뜻하지 않는다. 정책을 적용한 원본 또는 접근 거부다. 원본 저장이 금지되거나 만료되면 복구 불가 상태를 표시한다. 초기 참조안은 원본 참조를 확보할 수 없는 경우 추가 축약하지 않는다. 비밀 정보 마스킹이 필요한 필수 진단은 REDACTED/INCOMPLETE로 명시한다. 원문 복원 가능성이 없으면 lossless라고 주장하지 않는다.

### 6.2 출력 뷰

OutputView: run_ref, actual_termination, parser_identity, mode, ordered_diagnostics, omission_ranges, raw_artifact_ref, availability, redaction, completeness. 원본 범위는 생산 설계에서 stream ID와 byte offset을 사용한다. 참조 시험은 합성 record index만 사용한다.

단계별 모드: POLICY_RAW (기본 폴백), STRICT (허용된 반복 제거), BALANCED (검증된 도구별 구조화), EXPERIMENTAL (학습 기반 압축, 기본 비활성). 기존 NALC LOSSLESS 표기는 승인된 원본의 정확한 복원 및 무손실 조건이 검증된 경우에만 사용한다.

오류의 반복은 횟수 자체가 증거일 수 있다. 기본 모드에서 중복 오류와 경고를 제거하지 않는다. 출력 순서와 stdout/stderr 경계를 보존한다. 대용량 출력·인코딩·ANSI·partial line·binary·interactive TTY·파이프의 처리 범위는 명시한다. 자원 한도 도달 시 누락을 표시하며 성공으로 오인하지 않는다. 지원하지 않는 대화형 명령의 자동 wrapping을 금지한다.

## 7. 내부 계약 및 외부 재사용

| 구성 | 인터페이스 | 초기 책임 |
|---|---|---|
| AnalysisRouter | IF-07 | query capability 및 수준 결정 |
| TextSearch/SourceResolver | IF-07/05 | scoped search와 원문 참조 |
| SyntaxIndexer/RelationIndex | IF-07 | 증분 분석 및 증거 링크 |
| DeltaEngine | IF-02/05/07 | 변경 범위 및 세대 게시 |
| ContextComposer/BudgetValidator | IF-06 | 필수 집합, 선택, 최종 예산 |
| OutputNormalizer/OriginalResolver | IF-06/04/05 | 실제 실행 결과와 승인된 원본 |
| ContextValidator | IF-06/03/11 | 최신성, 권한, 누락 상태 |

호스트나 플러그인에서 전달한 allow flag, 토큰 수, digest, 실행 성공 및 relation confidence를 그대로 신뢰하지 않는다. 실제 조회와 보호된 도구에서 검증한다. 외부 파서와 분석기는 별도 권한 및 자원 제한을 따른다. 비신뢰 parser의 output도 데이터다.

| 후보 | 검토 목적 | 채택 조건 |
|---|---|---|
| ripgrep | 텍스트 기준선 | 경로·인코딩·결과·자원 시험 |
| Tree-sitter/ast-grep | 구조 분석 | 문법·정확도·라이선스·오류 회복 |
| Codebase Memory MCP (CBM) | 코드 그래프 재사용 후보 | 고정 버전, 범위/최신성/자원/라이선스 검증 |
| Aider RepoMap | 예산 기반 저장소 구조 | 동일 예산 근거 회수 비교 |
| LSP/SCIP | 정확한 의미 질의 | 언어별 능력, 시작비용, 설정 실행 위험 |
| RTK/Context Mode/Repomix/Headroom | 최적화 비교군 | 종료·원문·비용·성공률·라이선스 |
| LLMLingua 계열 | 실험적 압축 | 코드 계약 보존 및 비열등성 입증 후 |

이 표는 후보 목록이다. 최신 버전 및 라이선스를 이번 작업에서 재검증하지 않았다. 직접 코드 통합은 P0 감사 및 승인 이후 결정한다. NEXUS는 MCP 소비 기능을 기본 필수화하지 않는다. 읽기 전용 NEXUS MCP 제공과 외부 MCP 소비를 구분한다.

## 8. 실패와 안전한 폴백

| 상황 | 결과 |
|---|---|
| 필수 정보가 예산 초과 | INCOMPLETE, 분할 요청 |
| 필수 정보 권한 거부 | DENIED, 노출 금지 |
| snapshot 변경 | STALE 또는 재조회 |
| 파서/언어 미지원 | 텍스트 또는 정책 원본 |
| 정확한 의미 해석 실패 | UNRESOLVED, 확정 참조 금지 |
| 의존성 불완전 | 분석 확대 및 전체 검증 |
| 캐시 또는 원본 누락 | 재분석, MISSING 표시 |
| 출력/시간/메모리 상한 | RESOURCE_LIMIT 및 명시적 부분 결과 |

정확도나 보안 제약을 낮추는 silent fallback은 금지한다. 최적화 효용이 없으면 기준선으로 복귀한다.

## 9. 요구사항과 구현 단계

| 설계 항목 | SRS | Phase |
|---|---|---|
| 텍스트 및 원문 검색 | INT-001~003 | 1 |
| NALC 최소 출력 뷰 | CTX-001~004 | 1 |
| ACIE/EACG/Delta | INT-004~009, RUN-011 | 2 |
| BACS/Progressive Disclosure/prefix | CTX-005~009 | 2 |
| Context Fabric 및 영향 분석 | INT-010~011, VER-008 | 4 |
| 학습 기반 압축 | CTX-010 | 5 (실험) |
| 보안·캐시·자원 | RUN-007~009, SEC-001/003/007/008/011 | 각 기능 도입 시 |

Phase 1에서 전 언어의 의미 그래프 또는 영구 기억을 요구하지 않는다. 모든 필수 SRS와 수용 기준은 유지한다.

## 10. 평가 및 참고 시험

실제 비교군: 기존 호스트, 출력 최적화만, 검색만, 결합. 동일 모델/과제/입력/권한/판정기/환경. 정확한 원문 범위·필수 정보 recall/precision, 실패 누락, 재조회, 전체 토큰, cache token, 비용, 시간, 작업 성공률 및 최대 RSS를 기록한다. cold/warm/변경 후 조건을 분리한다. 필수 진단 누락 또는 무단 공개는 정의된 시험에서 0건이어야 한다. 압축률 단독으로 채택하지 않는다.

| 시험군 | 추가 검증 대상 |
|---|---|
| NALC | 실제 Git/빌드/테스트 출력, encoding, stdout/stderr, 종료 신호, secret fixture |
| BACS | 실제 tokenizer/serialization, 필수 dependency closure, 겹치는 원문, 정책 및 예산 |
| ACIE | 다언어 골드 라벨, 동명 심볼, 타입·오버로드, parser 오류, 동적 해석 |
| Delta | 추가/삭제/이동, 새 관계, 설정/문법 변경, watcher 누락, 전체 재구축 동등성 |
| EACG | 미해결·상충 관계, 출처, snapshot 경합, 실제 영향 분석 |
| 종합 | 재작업 및 실패 비용, prefix caching, 호스트 연동, 독립 품질 시험 |

이번 합성 참조 시험은 29개 판단 규칙을 실행했다. 제품의 실제 토큰 절감, 분석기 정확도, 전체 인덱스 동등성, 운영체제 경계, 보안, 파서, DB 통합 및 LLM 실험은 수행하지 않았다. 모든 SRS AT 시험은 별도 수행이 필요하다.

## 11. 미결 사항

실제 tokenizer, ranking weights, cache key canonicalization, unresolved relation schema, 증분 segment 구조, 지원 parser/호스트 버전, 자원 상한, 실패율·비열등성 기준은 후속 검증 대상이다. 참조 알고리즘은 고정 점수와 합성 입력을 사용하는 설계 검토용이다. 외부 기술 채택 또는 제품 구현 승인이 아니다.

다음: DESIGN-006 Memory & Handoff. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
