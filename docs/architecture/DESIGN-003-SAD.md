# DESIGN-003 — 소프트웨어 아키텍처 명세서 (SAD)

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 설계 승인 대기
- 기준 커밋: 6e9656b30ecb1494d06b0ee93162d944a96b1753
- SRS blob: 517e25692d9097fbcd92b14e59afa075db50494b
- 선행 문서: [Master Design 요약](DESIGN-001-MASTER-DESIGN.md), [SRS](../requirements/DESIGN-002-SRS.md), [연구 결정](../research/RESEARCH-DECISIONS.md), [Phase 0](../development/PHASE-0-VALIDATION.md)
- 요구사항 추적: [131개 요구사항 배정표](DESIGN-003-TRACEABILITY.md)

## 1. 아키텍처 목표

기존 에이전트와 IDE의 기능을 보강한다. 필수 런타임은 로컬 모듈형 모놀리스다. Rust는 우선 후보이며 Go 비교 결과에 따라 변경할 수 있다. 논리 모듈을 모두 별도 crate 또는 프로세스로 생성하지 않는다. 필요성이 확인된 경계부터 분리한다. GUI, 원격 서비스, 모델 런타임 및 상시 데몬은 필수 요소가 아니다.

SRS의 131개 요구사항과 우선순위 및 최초 단계는 그대로 유지한다. 이 문서는 구현 방법을 제안한다. 요구사항과 충돌하면 SRS를 우선하고 변경 요청으로 해결한다. 외부 도구의 공개 인터페이스만 사용한다. 고정 버전과 라이선스 실사는 Phase 0에서 수행한다.

## 2. 시스템 컨텍스트

```mermaid
flowchart TD
  H[Human developer]
  A[Existing AI host]
  C[IDE / CI / SDK]
  I[Universal Integration]
  P[Application Services]
  E[Domain Engines]
  G[Guarded capability ports]
  R[Core Runtime adapters]
  S[Security and Policy]
  D[(Local stores)]
  T[Approved external tools]
  H --> I
  A --> I
  C --> I
  I --> P
  P --> E
  P --> G
  E --> G
  G --> S
  G --> R
  R --> S
  R --> D
  R --> T
```

화살표는 요청 흐름이다. 보안 판정은 별도 네트워크 호출을 요구하지 않는다. 호스트가 직접 실행하는 명령과 데이터 전송은 NEXUS 통제 밖에 있다. 해당 경계를 제품 문서 및 capability report에 명시한다.

## 3. 모듈 및 책임

| ID | 논리 모듈 | 책임 | 소유 상태 | 금지 |
|---|---|---|---|---|
| RUN | Core Runtime | 작업공간, 파일/프로세스 게이트웨이, 저장, 캐시, 자원, 복구 | 프로젝트·작업공간·실행 생명주기·저장 메타데이터 | 도메인 판정 임의 변경 |
| CTX | Context Engine | 로그 정규화, 원문 참조, 예산, 컨텍스트 구성 | 컨텍스트 계획·출력 뷰 | 종료 코드 추정, 필수 정보 제거 |
| INT | Intelligence Engine | 검색, 구문, 심볼, 관계, Delta, 영향 분석 | 재생성 가능한 분석 데이터 | 분석 불가를 확정 사실로 표시 |
| MEM | Memory Engine | 출처, 경험, 최신성, 인수인계 | 기억·경험·인수인계 | 승인 발급, 증거 자체 승격 |
| WRK | Workflow Engine | 작업, DAG, 상태, 담당권, 통합 계획 | 작업 상태·의존성·담당권 | 독립 PASS 또는 출시 승인 발급 |
| VER | Verification Engine | 검사 계획, 증거, 유효성, 판정 | 검증 계획·증거·검증 판정 | 미실행이나 자체 보고를 PASS로 인정 |
| SEC | Security & Policy | 권한·승인·출처·경계·전송·보존·격리 | 정책·승인 판정·감사 규칙 | 외부 데이터에 권한 부여 |
| OPT | Adaptive Optimization Controller | 사용량·비용·정책·효율 평가 | 계측 기록·최적화 정책 | 필수 보안 및 검증 약화 |
| API | Universal Integration | CLI, MCP, 호스트/IDE/SDK, 설치 복구 | 연동 상태·관리 설정 목록 | 엔진·DB 직접 우회 |
| APP | Application Services | 요청 조율·트랜잭션 경계·의존성 주입 | 요청 생명주기 | 권한 또는 판정 위조 |
| EXT | 선택 확장 | 모델·에이전트·시각·플러그인·Studio | 확장별 제한 상태 | 저장소·권한 우회 |
| QA | 평가·출시 도구 | 하네스·독립 판정기·라이선스·배포 증거 | 평가 및 출시 증거 | 제품 런타임 필수화 |

APP는 Core의 조율 계층이다. QA는 개발·평가 영역이다. 기존 8개 핵심 모듈 및 4개 선택 확장의 구분을 유지한다. 추적표의 세부 구성 요소는 책임 단위이며 독립 실행 서비스를 의미하지 않는다.

## 4. 의존성 및 물리 구조

### 4.1 목표 crate 그래프

Rust 후보 구조의 허용 직접 의존성이다. 외부 라이브러리 및 테스트 전용 의존성은 별도로 감사한다. 실제 Cargo manifest는 아직 없다.

| crate 후보 | 직접 의존성 |
|---|---|
| nexus-types | 없음 |
| nexus-ports | nexus-types |
| nexus-security | nexus-types, nexus-ports |
| nexus-runtime | nexus-types, nexus-ports, nexus-security |
| nexus-context | nexus-types, nexus-ports |
| nexus-intelligence | nexus-types, nexus-ports |
| nexus-memory | nexus-types, nexus-ports |
| nexus-workflow | nexus-types, nexus-ports |
| nexus-verification | nexus-types, nexus-ports |
| nexus-optimization | nexus-types, nexus-ports |
| nexus-core | nexus-types, nexus-ports, nexus-security, nexus-runtime, nexus-context, nexus-intelligence, nexus-memory, nexus-workflow, nexus-verification, nexus-optimization |
| nexus-integration | nexus-types, nexus-ports |
| nexus-cli | nexus-core, nexus-integration |
| nexus-extension-host | nexus-types, nexus-ports |
| nexus-bench | nexus-types, nexus-ports |

- nexus-types: 식별자, 값 타입, 오류, 데이터 계약. 파일 및 네트워크 I/O 없음.
- nexus-ports: 도메인에 필요한 제한 인터페이스. 구체 어댑터에 의존하지 않음.
- 도메인 엔진: types와 ports에만 의존. 다른 도메인 엔진을 직접 import하지 않음.
- nexus-runtime: 포트 구현 및 보안 집행. 승인된 경로만 외부 I/O를 실행.
- nexus-security: 정책 판정. 저장소 및 시간 조회는 제한 포트를 주입. runtime에 의존하지 않음.
- nexus-core: 구성 루트와 Application Services. 엔진 입력 및 결과를 조율.
- nexus-integration: 전송 및 호스트별 변환. 주입받은 ApplicationPort만 호출.
- nexus-cli: 진입점. core 및 integration 조립.
- nexus-extension-host: 선택 확장 실행 경계. 기본 배포에는 필수 아님.
- nexus-bench: 평가 전용. 별도 제품 실행 및 관측.

도메인 엔진 간 직접 의존은 금지한다. Context Engine은 Intelligence Engine을 직접 생성하지 않는다. APP가 검색 결과와 기억 뷰를 전달한다. 필요한 조회는 제한 포트를 주입한다. 포트 구현에서 상위 서비스를 재진입하여 순환 호출하지 않는다.

Phase 0 프로토타입은 제품과 분리한다. Phase 1은 nexus-types, nexus-core, nexus-cli의 최소 3개 crate 후보로 시작한다. ports와 나머지 엔진은 필요 시 core 내부 모듈로 구현한다. 논리 경계를 유지하고 재사용 근거가 확인된 시점에 crate를 추출한다. 선택 확장 및 benchmark는 기본 배포와 분리한다.

목표 crate 그래프의 순환을 이번 문서 작성 시 검사한다. 실제 Cargo manifest, feature graph 및 런타임 재진입은 구현 후 별도로 검사한다.

## 5. 실행 및 배포 관점

| 모드 | 프로세스 | 기본 정책 |
|---|---|---|
| CLI | 명령별 단일 Core 프로세스 | 필요한 저장소와 모듈만 초기화 |
| 로컬 MCP | 호스트가 실행하는 stdio 서버 | 제한된 읽기 기능; 임의 셸 및 파일 쓰기 미제공 |
| 외부 분석기 | 제한된 child process | 버전·경로·환경·자원·권한 검사 |
| Session worker / Indexer | 선택 프로세스 또는 스레드 | 기본 비활성; 이득 검증 후 사용 |
| 원격 API / Studio | 선택 확장 | 별도 인증·권한·전송·호환성 검증 후 |
| 평가 하네스 | 별도 실행 환경 | 보호된 판정기 및 고정 입력 사용 |

동시 실행에는 작업공간별 상태와 자원 예산을 적용한다. 기본 CLI에 상시 서버를 요구하지 않는다. I/O 작업과 CPU 분석을 분리한다. 큐, 출력 및 동시 실행 수에 상한을 둔다. Tokio/Rayon의 필요성은 Phase 0과 프로파일링으로 판단한다. 취소 토큰과 기한을 포트에 전달한다. 외부 작업 강제 종료는 OS별 지원을 확인한다. 프로세스 종료가 이미 발생한 부작용을 되돌리지는 않는다.

## 6. 공통 인터페이스 계약

인터페이스 ID는 내부 설계 추적용이다. 실제 Rust signature와 wire schema는 후속 설계에서 결정한다. 모든 작업은 명시적인 RequestContext, capability 및 작업공간 범위를 가진다. 큰 결과는 제한된 페이지 또는 정책에 따른 원본 참조로 반환한다.

| ID | Port / service | 입력 | 결과 및 실패 |
|---|---|---|---|
| IF-01 | ApplicationPort | RequestContext, versioned request | typed response, status, diagnostics; unsupported 거부 |
| IF-02 | WorkspacePort | workspace ID, snapshot request | WorkspaceSnapshot, freshness; 미확인 상태 표시 |
| IF-03 | CapabilityGate | subject, capability, target, approval ref | allow/deny, policy revision; default deny |
| IF-04 | ExecutionPort | command, args, cwd, limits | RunRecord, artifact refs; 실제 종료/취소/timeout 구분 |
| IF-05 | StateStore / ArtifactPort | scoped record, expected revision, content | transaction result, version, authorized artifact ref |
| IF-06 | ContextPort | task, source views, evidence, budget | ContextPacket / OutputView, omissions, freshness |
| IF-07 | IntelligencePort | scoped query, snapshot, analysis level | SearchResult / ImpactResult, evidence, unknowns |
| IF-08 | MemoryPort | scoped query/record, snapshot | MemoryView / HandoffPacket; authority not transferred |
| IF-09 | WorkflowPort | task command, revision, claim epoch | task state, dependency results; stale write reject |
| IF-10 | VerificationPort | plan, input snapshot, run evidence | scoped verdict, evidence refs, missing checks |
| IF-11 | PolicyPort | operation, disclosure/isolation request | scoped decision, reason, policy revision |
| IF-12 | OptimizationPort | measurements, baseline, task features | recommendation / bounded policy, uncertainty |
| IF-13 | IntegrationPort | capabilities, installation plan, protocol version | supported actions, reversible changes, errors |
| IF-14 | ExtensionPort | manifest, bounded request, granted capabilities | validated output, failure/quarantine indication |
| IF-15 | EvaluationPort | pinned case, environment, baseline, oracle | raw results, comparison, limitations, evidence |

### 6.1 Rust 형태 예시 (컴파일 전 설계)

```rust
trait WorkspacePort {
    fn snapshot(&self, ctx: &RequestContext)
        -> Result<WorkspaceSnapshot, NexusError>;
}
trait IntelligencePort {
    fn search(&self, ctx: &RequestContext, query: SearchQuery)
        -> Result<SearchResult, NexusError>;
}
trait ContextPort {
    fn compose(&self, ctx: &RequestContext, input: ContextInput)
        -> Result<ContextPacket, NexusError>;
}
trait ExecutionPort {
    fn run(&self, ctx: &RequestContext, command: CommandSpec)
        -> Result<RunRecord, NexusError>;
}
trait VerificationPort {
    fn evaluate(&self, ctx: &RequestContext, input: VerificationInput)
        -> Result<ScopedVerdict, NexusError>;
}
```

타입 정의, 비동기 방식, 수명 및 객체 안전성은 상세 설계에서 결정한다. 실행 포트는 호출자의 self-reported allow 값에 의존하지 않는다. 신뢰된 권한 계층이 실제 대상과 작업공간을 검사한다. 예시는 제품 소스 및 컴파일 증거가 아니다.

### 6.2 공통 값 모델

| 타입 | 필수 의미 |
|---|---|
| RequestContext | 요청 ID, 인증된 주체 참조, 작업공간 ID, operation scope, 정책 버전, deadline/cancel |
| WorkspaceSnapshot | project/workspace ID, Git 상태, 미커밋/미추적 입력, 관련 환경·도구·정책 식별자, completeness |
| SourceRef | 상대 경로, 원문 범위, 콘텐츠 식별자, 분석기 및 snapshot |
| EvidenceRef | 실행 ID, 검증 입력, 도구·정책 버전, 결과 식별자, 보존 상태 |
| ContextPacket | 필수 제약, 원문 참조, 선택 이유, 비용 추정과 출처, 생략 범위, freshness |
| RunRecord | 명령·작업공간·입력, 실행 상태, 실제 종료 정보, 원본 참조 |
| ScopedVerdict | 검증 범위, 판정, 필요한 증거, 누락 검증, 입력과 정책 |
| UsageEvent | 공급자·모델, 측정 유형, 단위, 비용 출처, 실패/재시도 및 요청 연결 |

경로와 ID를 신뢰된 값으로 가정하지 않는다. 저장소 조회 및 실제 파일 접근에서 권한을 확인한다. 미측정 값은 0과 구분한다. 검증, 최신성 및 승인 상태는 별도 속성이다.

## 7. 실행 시나리오

### 7.1 검색 및 컨텍스트 생성

```mermaid
sequenceDiagram
  participant H as Host/CLI
  participant A as Application
  participant G as Guarded ports
  participant I as Intelligence
  participant M as Memory
  participant C as Context
  H->>A: Scoped request
  A->>G: Authorize and obtain snapshot
  A->>I: Search with snapshot
  I->>G: Authorized source access
  I-->>A: Source refs and confidence
  opt Memory available
    A->>M: Query valid records
    M-->>A: Evidence-bound memory
  end
  A->>C: Compose with constraints and budget
  C-->>A: Context packet or incomplete
  A->>G: Revalidate freshness and disclosure
  A-->>H: Scoped result and omissions
```

Phase 1은 텍스트 검색 및 원문 참조를 제공한다. Phase 2에서 구문·관계·컨텍스트를 추가한다. Phase 3 전에는 영구 기억을 요구하지 않는다. 필수 정보가 예산에 맞지 않으면 INCOMPLETE 또는 작업 분할을 사용한다. 동시 변경 시 snapshot 재검증 후 제한된 재시도 또는 STALE 응답을 사용한다.

### 7.2 승인된 실행 및 출력 뷰

APP는 명령, 인수, 작업 디렉터리 및 자원 제한을 확인한다. ExecutionGateway는 실제 실행 직전에 권한과 경계를 검사한다. 실행 전에 시작 기록을 남긴다. 실제 종료 코드 또는 신호, 취소, timeout을 수집한다. 비밀 정책을 적용한 출력 뷰를 생성한다. 미지원 파서는 정책 범위 내 원본 조회로 폴백한다. 원본 보존이 금지되면 사유와 생략 상태를 표시한다. 원본이 없는데 복구 가능하다고 주장하지 않는다. 빈 출력으로 성공을 추정하지 않는다. 로컬 읽기 전용 MCP에는 임의 명령 실행을 노출하지 않는다.

### 7.3 증분 변경과 무효화

감시 이벤트는 힌트다. Git, 파일 내용, 설정 및 관련 외부 입력을 비교한다. Delta Engine이 재분석 범위를 계산한다. 완료된 인덱스 세대를 게시한다. 신규 세대와 이전 세대를 혼합한 확정 결과를 제공하지 않는다. 캐시, 기억 및 검증의 의존성을 검사한다. 무효화 처리가 지연되어도 소비 시점에 최신성을 확인한다. 불완전한 의존성은 재분석 또는 재검증으로 폴백한다.

### 7.4 작업 수행 및 검증

APP는 WRK의 작업 상태와 허용 범위를 조회한다. VER가 필수 검증 계획을 구성한다. INT의 영향 분석 및 OPT의 추천을 입력으로 사용한다. 추천은 필수 정책을 완화하지 못한다. 신뢰된 실행 경로가 검증기를 실행한다. 증거에 실행 입력 및 검증 정책을 연결한다. VER만 검증 범위 내 판정을 생성한다. WRK는 판정 및 필요한 승인에 따라 상태를 전이한다. 실제 병합과 출시는 별도 권한을 확인한다. 검증 후 입력이 변경되면 이전 판정의 현재 유효성을 제거한다.

Phase 1의 최소 EvidenceRecorder는 Phase 4의 전체 Workflow/Verification Engine을 요구하지 않는다. 실행 증거를 기록하되 전체 작업 PASS를 보장하지 않는다. Phase 3의 Handoff는 Phase 4 이전에도 서술된 작업 상태를 전달할 수 있다. 미검증 작업과 권한 미승계를 명시한다.

## 8. 데이터 및 일관성

| 저장 영역 | 권위 있는 작성 서비스 | 복구 정책 |
|---|---|---|
| project/workspace/config | RUN | 트랜잭션 및 설정 복구 |
| index/symbol/relation | INT | 재구축 가능; 분석 세대 단위 게시 |
| context/output view/cache | CTX/RUN (뷰와 캐시 분리) | 재생성 또는 폐기; 원본은 별도 정책 |
| requirement/decision/memory/handoff | MEM/WRK (유형별 단일 소유자) | 영구 기록 및 변경 이력 |
| task/dependency/lease | WRK | revision 및 claim epoch 비교 |
| run/evidence/verdict | RUN/VER (실행/판정 분리) | 증거 보존 및 현재 유효성 재검사 |
| approval/audit | SEC 정책 및 RUN 저장 | 보호 및 보존; 캐시 제거에서 제외 |
| usage/policy | OPT | 출처·측정 유형·정책 이력 |

물리 DB 개수, journal mode, 스키마 및 SQL 인덱스는 DESIGN-004에서 결정한다. SQLite WAL은 후보이며 지원 버전 및 동시 실행 시험이 선행된다. 상태 변경과 같은 트랜잭션에 outbox 이벤트를 기록하는 방식을 검토한다. 이벤트 중복은 ID로 제거한다. 재시작 후 미처리 이벤트를 재생한다. 정확히 한 번의 외부 실행을 보장하지 않는다.

외부 명령, 파일 변경 및 DB 트랜잭션은 하나의 원자적 작업이 아니다. 시작 기록을 먼저 남긴다. 완료 결과가 없는 실행은 UNKNOWN/INTERRUPTED로 복구한다. 부작용이 불명확하면 자동 재실행하지 않는다. 아티팩트 저장 및 메타데이터 실패를 별도로 복구한다. 원본 증거가 없으면 PASS 재사용을 차단한다.

## 9. 보안 및 신뢰 경계

| 경계 | 비신뢰 입력 또는 위험 | 집행 위치 |
|---|---|---|
| TB-01 호스트 → API | 명령, 프롬프트, MCP arguments | 형식·주체·작업공간 검증 |
| TB-02 저장소 → Core | 악성 코드, 링크, 문서 지시 | 경로 경계, 열린 대상 확인, 데이터 분류 |
| TB-03 Core → 외부 도구 | 실행 권한, 환경 변수, 자원 | ExecutionGateway 및 OS 제한 |
| TB-04 Core → 호스트/네트워크 | 소스, 로그, 비밀 | Disclosure/EgressGate 및 출력 정책 |
| TB-05 확장 → Core | 플러그인 권한·결과·장애 | 별도 프로세스/격리 및 제한 RPC |
| TB-06 영구 상태 → 판정 | 기억·캐시·증거 변조/최신성 | 출처·입력·정책 검사 및 접근 제한 |
| TB-07 작업자 → 검증기 | 테스트 변경·판정 위조 | 독립 검증 환경 및 보호 정책 |

권한은 인증된 주체, 명시적 승인 범위, NEXUS 정책 및 실제 OS 권한의 교집합이다. read-only MCP도 외부 호스트에 대한 공개 경계다. 호스트의 후속 클라우드 전송을 NEXUS가 통제하지 못할 수 있다. 비신뢰 내용으로 승인이나 정책을 변경하지 않는다. 위험한 권한 검사가 불가능하면 거부한다.

경로 정규화만으로 TOCTOU, 심볼릭 링크 및 Windows reparse point 경합을 방어했다고 판단하지 않는다. 열린 대상/핸들 및 OS별 경계 검증을 설계한다. 상세 구현은 DESIGN-008 및 Phase 0 시험으로 결정한다. 외부 프로세스 분리와 Git worktree는 단독 보안 샌드박스가 아니다. 같은 OS 계정의 악성 프로세스 및 비신뢰 네이티브 코드에 대한 강제 보호를 보장하지 않는다. 강제 격리가 요구되는데 불가능하면 BLOCKED다.

감사 로그에 비밀을 기록하지 않는다. 해시만으로 신뢰된 실행 증거 또는 변조 방지가 확보되지는 않는다. 보호된 검증기, 권한 분리 및 실제 실행 경로가 필요하다. 상세 키 관리, 파일 보호, 암호화 및 보존 정책은 DESIGN-008에서 확정한다.

## 10. 오류 및 복구

| 오류 | 의미 | 대응 |
|---|---|---|
| INVALID_REQUEST | 형식/범위/버전 오류 | 실행 없이 수정 안내 |
| UNSUPPORTED | 미지원 도구/언어/능력 | 안전한 공통 기능 또는 제한 |
| DENIED | 권한/승인/공개 거부 | 실행·전송 금지, 감사 |
| STALE | 입력/정책/증거 변경 | 재검증 또는 오래된 상태 표시 |
| INCOMPLETE | 근거·예산·의존성 부족 | 추가 조회/범위 확대/분할 |
| RESOURCE_LIMIT | 시간/메모리/큐/디스크 상한 | 제한된 중단 또는 명시적 부분 결과 |
| TIMEOUT/CANCELLED | 기한/사용자 취소 | 실제 종료 상태 기록, 부작용 확인 |
| TOOL_FAILED | 외부 실행/프로토콜 실패 | 오류 증거 반환 |
| CONFLICT | revision/claim epoch/동시 변경 | 새 상태 조회, 자동 덮어쓰기 금지 |
| CORRUPT_STATE | 저장소/증거 무결성 오류 | 격리·복구, 필수 판정 차단 |
| INTERNAL | 내부 오류 | 요청 실패, 안전한 진단, 필요 시 재시작 |

응답 상태, 작업 상태 및 검증 판정을 구분한다. CLI exit code와 MCP 오류 인코딩은 DESIGN-010에서 정한다. 재시도는 안전한 멱등 읽기 또는 명시적으로 승인된 작업으로 제한한다. 폴백은 보안 정책과 원래 완료 기준을 약화하지 않는다. 진단에서 비밀을 제거하고 요청 ID로 추적한다.

## 11. 동시성·자원·관측성

작업공간별 상태를 구분한다. DB writer 경합에는 제한된 대기 및 충돌 처리를 적용한다. 장시간 파일 검색, 외부 실행 및 모델 호출 중 DB 쓰기 트랜잭션을 유지하지 않는다. claim epoch 및 revision은 제출 시점에도 검사한다. 만료 lease는 외부 프로세스의 파일 쓰기를 자동 중지하지 않는다. 작업공간 분리와 통합 게이트를 적용한다.

지연 초기화, 제한 출력, bounded queue 및 cache eviction을 사용한다. Core와 외부 프로세스의 자원 사용량을 따로 기록한다. 필수 GPU가 없다. 원격 telemetry는 기본 비활성이다. 계측이 불가능하면 미측정으로 기록한다. 사용량 및 최적화 정책은 권한과 검증 판정을 변경하지 못한다.

## 12. 기술 선택 및 단계별 배치

| 영역 | 후보 | 검증 조건 |
|---|---|---|
| 언어/CLI | Rust/Clap; Go 비교 | P0-04 동일 기능 비교 |
| 저장 | SQLite/FTS5, 콘텐츠 해시 | P0-05 안정성·복구·검색 |
| 검색/코드 | ripgrep, Tree-sitter, ast-grep, CBM, RepoMap | P0-06 정확도·자원·라이선스 |
| 의미 분석 | LSP/SCIP | 언어별 capability 및 온디맨드 시험 |
| 호스트 | CLI, rmcp 후보, Codex/Claude Code | P0-07 공식 API 및 보안 경계 |
| 최적화 | 보수적 NALC, BACS, AOP | 실효성·비열등성·추가 비용 비교 |
| 선택 확장 | WASM/JSON-RPC, Playwright, Studio | 격리·호환성·실효성·별도 승인 |
| 평가 | Harbor/Hyperfine/Criterion 후보 | 제품과 분리, 고정 버전 검증 |

Phase 1은 RUN, API, SEC의 최소 기능과 INT 텍스트 검색, CTX 출력 뷰, OPT 계측, VER 최소 실행 증거를 대상으로 한다. Phase 2는 구조·의미 분석 및 컨텍스트를 확장한다. Phase 3은 기억과 인수인계를 추가한다. Phase 4는 작업 및 전체 검증을 추가한다. Phase 5~7은 선택 확장과 배포 및 출시 검증을 수행한다. SRS의 단계별 수용 기준을 유지한다.

## 13. 추적 및 설계 검증

[추적표](DESIGN-003-TRACEABILITY.md)는 SRS의 각 요구사항에 주 책임 구성 요소, 인터페이스 군, 협력 영역 및 수용 시험 ID를 연결한다. 시험 ID는 SRS 규칙을 유지한다. 이 표는 시험 실행을 증명하지 않는다. 문서 작성 시 ID 누락·중복 및 목표 crate 그래프의 정적 순환을 검사한다. 실제 구현은 NOT_IMPLEMENTED / NOT_VERIFIED다.

향후 검증: Cargo dependency 및 feature graph, 외부 I/O 우회, OS별 경계와 경합, 중단 복구, 스냅샷 변경, 캐시 오류, 이벤트 중복, 호스트 설정 경쟁, 보호된 판정기, 실제 benchmark. 수용 기준 및 증거는 독립 검증 환경에서 확인한다.

## 14. 미결 결정 및 후속 문서

| ID | 결정 보류 사항 | 해결 단계 |
|---|---|---|
| OD-01 | Rust/Go 비교 및 고정 의존성 | P0-04 |
| OD-02 | DB 분리, SQLite 버전·journal·복구·schema | DESIGN-004 |
| OD-03 | 캐시 키, snapshot canonicalization, 인덱스 세대 | DESIGN-004/005 |
| OD-04 | 기억·인수인계·이벤트 데이터 규격 | DESIGN-006 |
| OD-05 | 작업·검증 상태 전이, 증거 보호 | DESIGN-007/008 |
| OD-06 | OS별 강제 격리, 승인, 암호화 및 전송 | DESIGN-008 |
| OD-07 | 비용 측정 및 정책의 실제 가용성 | DESIGN-009 |
| OD-08 | CLI/MCP 프로토콜, 호스트, 설치 및 오류 코드 | DESIGN-010 |
| OD-09 | 확장 ABI/RPC, UI, 자원 및 평가 | DESIGN-011~014 |
| OD-10 | 단계 작업 및 출시 승인 | DESIGN-015/016 |

이번 문서는 추가적인 아키텍처 제안이다. 외부 기술의 원문 감사 또는 제품 실행 시험은 수행하지 않았다. Phase 0 실제 검증 HOLD, Phase 1 구현 HOLD, 출시 NO-GO.
