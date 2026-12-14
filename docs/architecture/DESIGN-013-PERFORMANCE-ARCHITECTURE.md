# DESIGN-013 — Performance Architecture

- 버전: 0.1.0
- 기준일: 2026-12-14
- 상태: DRAFT / 승인 대기
- 기준 commit: 8836968823f0847c9ab996337e7b3cd8cb674886
- 선행: [SRS](../requirements/DESIGN-002-SRS.md), [SAD](DESIGN-003-SAD.md), [Data](DESIGN-004-DATA-ARCHITECTURE.md), [Context](DESIGN-005-CONTEXT-INTELLIGENCE.md), [Security](DESIGN-008-SECURITY-ARCHITECTURE.md), [Optimization](DESIGN-009-OPTIMIZATION-ARCHITECTURE.md), [Plugin](DESIGN-011-PLUGIN-ARCHITECTURE.md), [UI/UX](DESIGN-012-UI-UX-DESIGN.md).
- 범위: RUN-005~012, NFR-001~006, INT-004/006/007, UX-005 및 BEN/SEC 제약. IF-02/04/05/12의 자원 계약 상세화.
- [성능 목표표](design-013-reference/performance-budget.md), [합성 참조 시험](design-013-reference/README.md).
- 제품 구현 또는 성능 인증이 아니다.

## 1. 목표 및 경계

Core의 시작 지연, 메모리, CPU 및 저장공간을 줄인다. 전체 작업 완료 시간과 비용도 평가한다. 필수 정확도·보안·검증·영구 기록을 희생하지 않는다. RUN이 자원 예약, 실행, 저장소 및 실제 제한을 관리한다. OPT가 계측 및 프로필을 추천한다. SEC가 강제 보호 요구를 결정한다. APP가 엔진을 조율한다. 각 엔진은 공통 자원 계약을 사용한다.

기본 실행은 로컬 모듈형 모놀리스다. Rust는 우선 후보이며 Go와 동일 기능의 P0 비교 이후 결정한다. 필수 상시 데몬, 별도 DB 서버, 다중 언어 런타임, GPU 및 클라우드 계정을 요구하지 않는다. MCP stdio server와 선택적 LSP의 프로세스 수명은 별도 관리한다. GUI와 확장은 별도 배포 후보이며 Core의 실행 필수 요소가 아니다.

## 2. 초기화 및 실행 경로

```mermaid
flowchart TD
 A[CLI request] --> B[Parse arguments]
 B --> C{Needs project access?}
 C -->|No| D[Help / version]
 C -->|Yes| E[Resolve identity and policy]
 E --> F[Open needed storage]
 F --> G[Initialize requested engine only]
 G --> H[Reserve resources]
 H --> I[Stream bounded work]
 I --> J[Validate freshness and return]
 J --> K[Release handles and reservations]
```

--help와 --version은 프로젝트 탐색, DB 생성, 전체 색인 및 네트워크 연결을 요구하지 않는다. doctor는 읽기 전용 탐지 기능이다. 외부 실행이 필요한 탐지에는 실행 정책을 적용한다. 작업공간 요청은 identity와 정책을 확인한 뒤 필요한 저장소만 연다. 명령에 필요하지 않은 파서, LSP, 확장 런타임, 모델 및 UI 기능을 초기화하지 않는다.

초기 프로세스는 전체 디렉터리 스캔을 강제하지 않는다. CI-0 텍스트 검색으로 먼저 유용한 결과를 제공한다. 인덱스 구축은 Phase 2 및 명시된 필요 조건에 따른다. 자동 업데이트 확인, 광범위한 watcher 및 백그라운드 인덱싱은 기본 실행에서 요구하지 않는다. 캐시가 없어도 지원 범위 내 기본 기능은 동작해야 한다.

## 3. 성능 예산 및 프로필

DESIGN-009의 ECO/BALANCED/PERFORMANCE 가설을 보존한다. 다음 값은 측정 전 목표다. 실제 기본값이나 강제 상한, 최소 요구 사양이 아니다.

| 프로필 | Core worker 목표 | Core 최대 RSS 목표 | 재생성 cache 목표 |
|---|---:|---:|---:|
| ECO | 2 | 128 MiB | 256 MiB |
| BALANCED | 4 | 256 MiB | 1 GiB |
| PERFORMANCE | 8 | 512 MiB | 4 GiB |

RSS 목표는 각각의 명시된 workload에 적용한다. Core worker 수는 CPU 분석 worker의 후보 상한이다. OS process/thread 총수와 같지 않다. cache 목표는 재생성 cache의 논리적 정책 기준이다. WAL, 임시 파일, 색인, 보호된 state 및 artifact가 별도로 공간을 사용할 수 있다. 전체 디스크 상한은 별도 계측 및 제한한다.

[성능 목표표](design-013-reference/performance-budget.md)는 시작 지연, 기본 배포 크기, 유휴 CPU 및 작업별 측정 계획을 정의한다. 목표를 달성하지 못하면 원인 및 tradeoff를 기록한다. 안전 정책이나 정확도를 낮춰 목표에 맞추지 않는다. 목표 변경은 근거 및 검토를 요구한다.

## 4. ARG 자원 계약 및 동시성

ResourceRequest 후보: request_id, workspace, operation, required capabilities, estimated memory bytes, CPU slots, output bytes, temporary disk bytes, deadline, priority, cancellation token. ResourceGrant 후보: reservation_id, scope, actual limits, enforced dimensions, expires, revision. 요청과 grant의 수치는 실제 OS 사용량과 구분한다.

1. 현재 권한과 필요한 강제 제한을 확인한다.
2. 작업별 요청량, 전체 예약량 및 작업공간 할당량을 비교한다.
3. 자원 예약을 원자적으로 기록한다.
4. 허용된 worker와 I/O queue에 작업을 배치한다.
5. 실행 중 실제 소비와 기한을 확인한다.
6. 안전한 종료 또는 취소 상태를 수집한다.
7. 실제 종료와 정리를 확인하고 예약을 반환한다.

메모리 상한은 예상 할당만으로 보장하지 않는다. 예약량 및 실제 peak RSS를 별도 관리한다. 여러 프로세스의 동시 실행에는 공유 예산을 집행할 수 있는 경로가 필요하다. 프로세스별 로컬 counter만으로 전체 한도를 보장하지 않는다. 높은 위험의 작업에서 필수 강제 제한이 없으면 BLOCKED다.

CPU-bound 작업과 I/O-bound 작업을 구분한다. 작은 CLI 명령은 동기 실행을 우선 검토한다. Tokio/Rayon 또는 별도 runtime은 측정된 필요가 있을 때 도입한다. 중첩 thread pool에 의한 oversubscription을 제한한다. 외부 compiler/LSP의 자체 thread 수와 비용도 기록한다. APC의 다중 AI 작업과 Core 내부 분석 병렬화는 별도 개념이다.

대기열에는 항목 수와 예상 bytes 상한을 둔다. 한도 도달 시 backpressure 또는 RESOURCE_LIMIT를 반환한다. deadline은 대기 시간을 포함한다. 취소는 CPU 분석의 중단 지점, 파일 읽기 및 subprocess 종료로 전달한다. 실행이 실제 종료되지 않았으면 예약을 즉시 해제하지 않는다. 우선순위 후보는 interactive read, required verification, background derived build 순이다. starvation 방지와 작업공간별 공정성은 실제 동시성 시험으로 확정한다. 정책 우선순위가 승인되지 않은 작업을 허용하지 않는다.

## 5. 메모리 및 출력 처리

원문, 토큰 및 검색 결과 전체를 동시에 보관하지 않는다. 파일 및 결과를 제한된 chunk로 읽는다. 반복 문자열 및 심볼 intern은 실제 RSS 감소와 해제 비용을 비교한다. 큰 파일 및 생성 산출물은 크기와 정책을 검사한다. 파일 mapping은 RSS, 주소 공간, 변경 경합 및 OS 차이를 검증한 이후 사용한다. mapping 자체가 메모리 무사용을 의미하지 않는다.

NALC의 입력은 실제 run record와 승인된 출력이다. stdout/stderr를 deadlock 없이 제한적으로 수집한다. 원본 보존이 허용되는 경우 보호된 artifact에 스트리밍할 수 있다. 출력 상한에 도달하면 누락된 bytes와 completeness를 표시한다. 필수 오류 및 검증 증거를 놓친 경우 성공 판정을 허용하지 않는다. 수집을 중단하면 자식 프로세스가 막힐 수 있으므로 drain, spool 또는 안전한 종료 정책을 검증한다. 실제 종료 결과와 출력 뷰 생성 실패를 구분한다. 이미 실행한 명령을 자동 반복하지 않는다.

검색·관계 탐색·context 구성에는 결과 수, 깊이, 읽은 bytes, deadline 및 메모리 상한을 적용한다. 제한된 결과를 완전한 검색으로 표시하지 않는다. 필수 근거가 예산을 초과하면 DESIGN-005의 INCOMPLETE 또는 분할 계획을 사용한다.

## 6. 저장소 및 SQLite

DESIGN-004의 state.sqlite, derived.sqlite, artifact 및 backup 분리를 유지한다. 영구 기록과 재생성 가능한 데이터는 서로 다른 보존 정책을 적용한다. 로컬 SQLite를 우선 후보로 유지한다. 실제 library, 지원 버전, compile options 및 WAL 안정성은 P0-05에서 결정한다.

짧은 write transaction, 적절한 prepared statement, 제한 batch 및 실제 query plan 분석을 사용한다. 모든 connection에서 foreign key 정책을 적용한다. 외부 명령과 AI 응답을 기다리는 동안 writer lock을 보유하지 않는다. 긴 reader와 writer 경합, busy handling, checkpoint 및 recovery를 시험한다. 영구 state의 durability를 성능 목적으로 임의 완화하지 않는다. WAL 사용 자체로 안전하거나 빠르다고 단정하지 않는다.

색인에는 필요한 열과 조회 패턴에 맞는 index를 사용한다. FTS5와 별도 symbol/relation index의 중복 저장 비용을 측정한다. tokenizer, index selectivity, 비 ASCII 식별자, update amplification 및 database file growth를 시험한다. 고정된 환경의 실제 query latency 및 disk bytes를 측정한다. DB page cache와 OS page cache의 영향을 구분한다. vacuum, checkpoint, backup 및 rebuild의 임시 공간을 미리 고려한다.

## 7. 증분 처리 및 generation 게시

파일 감시 이벤트는 힌트다. 실제 콘텐츠 digest 및 의존성 manifest를 확인한다. 변경 없는 파일의 파싱 결과는 조건이 일치할 때 재사용한다. 삭제·이동·설정·문법·도구 버전 및 새로운 관계의 영향을 포함한다. 불완전한 관계에서는 안전한 상위 범위 또는 전체 재구축을 수행한다.

DESIGN-004의 BUILDING/READY/RETIRED 계약을 유지한다. 완성되지 않은 세대를 활성화하지 않는다. 활성 pointer 전환 전 현재 snapshot, analyzer, scope 및 정책을 확인한다. 취소, 저장공간 부족 또는 무결성 오류 시 이전 세대를 보존한다. 이전 세대가 현재 코드와 다르면 STALE로 표시한다. 이미 사용 중인 generation은 참조가 종료되기 전 삭제하지 않는다.

세대 전체 복사는 정확성 검증용 기준선이다. segment 또는 structural sharing은 큰 저장소의 후보 방식이다. 변경 파일 수와 전체 파일 수, 영향 edge 수, 새로 쓰인 bytes, peak temporary disk를 별도 계측한다. 증분과 전체 재구축의 결과를 같은 snapshot에서 대조한다. 동등성이 없으면 성능 이득을 채택 근거로 사용하지 않는다.

## 8. Cache 및 디스크 압박 정책

재생성 cache에는 크기, 종류, scope, content digest, 마지막 접근, 현재 사용 참조, 보존 제한 및 재생성 가능 여부를 기록한다. 단순 LRU는 초기 비교 기준선이다. size-aware LRU 및 비용 기반 정책은 실측 후 선택한다. 조회 시 freshness 및 policy를 재검사한다. cache TTL을 유효성 검증 대신 사용하지 않는다.

| 항목 | 자원 압박 시 처리 |
|---|---|
| 미사용 재생성 cache | 우선 제거 후보 |
| 재구축 가능한 retired index | 참조 종료 후 제거 후보 |
| active/building generation | 자동 임의 삭제 금지 |
| state/requirement/memory | cache eviction 제외 |
| approval/audit/evidence/backup | cache eviction 제외 |
| 보존 대상 artifact | 별도 retention 정책과 승인 |

삭제 대상이 NEXUS 소유이며 재생성 가능하고 사용 중이 아닌지 확인한다. 후보 선정과 실제 삭제 사이의 lease, policy 및 파일 identity를 다시 검사한다. 예약된 디스크 공간을 유지한다. 보호된 state transaction 및 journal에 필요한 공간을 cache가 독점하지 못하게 한다. 충분한 공간이 확보되지 않으면 새 작업을 제한한다. 논리적 제거 bytes를 실제 확보한 디스크 공간과 동일시하지 않는다. 열린 파일, WAL, free pages 및 압축의 영향을 별도 측정한다.

## 9. 저사양 및 플랫폼별 지원

| 시험 환경 후보 | 용도 |
|---|---|
| 2 vCPU / 4 GiB RAM | ECO 제한 환경, Core 기본 기능 |
| 4 vCPU / 8 GiB RAM | 일반 개발 환경 기준 후보 |
| 8 vCPU / 16 GiB RAM | 대형 저장소 및 선택 기능 |
| 실제 Windows/Linux/macOS | OS별 시작, 파일 접근, 저장, 제거 및 제한 |

위 환경은 비교 시험용 구성이다. 최소 지원 사양 확정이 아니다. CPU 세대, 저장장치, 파일 시스템, 가상화, 전원 정책 및 OS 버전을 기록한다. 실제 하드웨어 시험과 VM/cgroup 제한 시험을 구분한다. HDD와 SSD, 저속 파일 시스템 및 원격 작업공간은 별도 조건이다. 네트워크 파일 시스템의 공유 SQLite는 기본 지원하지 않는다.

저사양 환경에서는 optional watcher, LSP, 고급 관계 분석, UI, 외부 모델 및 병렬 에이전트를 제한할 수 있다. 보안·필수 검증·데이터 보호를 비활성화하지 않는다. 필요한 기능을 실행할 수 없으면 제한 이유와 독립 CLI 대체 경로를 표시한다.

## 10. 성능 계측 및 시험 계획

PerformanceSample 후보: sample_id, operation, implementation/version, host/OS, workload ID 및 digest, profile, cold/warm classification, monotonic elapsed, CPU time, peak RSS, disk IO, allocated bytes, process scope, outcome, measurement kind, limitations. 시간 측정에는 단조 시간원을 사용한다. CPU time과 wall time을 구분한다. Core 및 child process tree를 각각 측정한다. 공유 메모리 때문에 단순 RSS 합이 실제 물리 메모리와 다를 수 있음을 표시한다.

유휴 CPU는 관측 기간의 CPU time 및 wall time과 CPU 수 정규화 방식을 명시한다. CLI 종료 후 상시 프로세스가 없어야 하는 기본 경로는 유휴 서버 측정과 구분한다. cache warm, 신규 process, OS page cache cold의 의미를 분리한다. 단순 재실행을 OS cold로 주장하지 않는다. p50/p95/p99, 최대값, 표본 수 및 실패/timeout을 함께 보고한다. nearest-rank quantile은 참조 계산 방식이다. 비교 통계 및 표본 크기는 DESIGN-014에서 확정한다.

| 시험군 | 조건 |
|---|---|
| 시작 | --version/help, doctor, 첫 검색; 신규 프로세스 |
| 검색 | 10k/100k/1M LOC 규모 후보; 정확도, cold/warm |
| 인덱스 | 최초 구축, 1파일/1% 변경, 삭제/이동/설정 변경 |
| 자원 | 제한 RAM/CPU/disk, queue saturation, cancellation |
| DB | writer 경쟁, crash recovery, WAL/rollback 비교 |
| 배포 | 압축 배포 크기, 설치 footprint, 실제 runtime dependency |
| 장기 | 반복 조회 및 변동 workload의 누수·cache 증가 |
| 통합 | 외부 도구 및 Core 전체 비용, 결과 품질 |

LOC만으로 복잡도를 설명하지 않는다. 파일 수, 전체 bytes, 언어, dependency graph 규모, ignore 규칙 및 생성 파일을 기록한다. 합성 fixture와 실제 저장소를 분리한다. OS 및 profile 간 동일 workload와 기준선으로 비교한다. 재현 가능한 도구 버전, 명령 및 raw 결과를 보존한다. 필수 안전 조건 실패는 성능 수치로 상쇄하지 않는다.

## 11. 요구사항 추적

| 설계 영역 | SRS | Phase |
|---|---|---|
| 독립 초기화 및 플랫폼 | NFR-001/002/003 | 1 |
| 시간·메모리·CPU·디스크 계측 | NFR-004, RUN-009 | 1 |
| 저자원 및 비활성 | UX-005, OPT-005 | 1 |
| 저장 및 캐시 분리 | RUN-005/006/007/008/010 | 1 |
| 증분 분석 및 세대 | RUN-011, INT-004/006/007, NFR-005 | 2 |
| 복구 및 보존 | RUN-012, NFR-006 | 3 |
| 비교 및 품질 제약 | BEN-001~006 | 해당 Phase |
| 독립 실제 프로젝트 평가 | BEN-007 | 7 |

최초 Phase와 수용 조건을 변경하지 않는다. 실제 제품의 AT 시험은 미수행이다.

## 12. 참조 시험 및 미결 사항

이번 작성 단계에서 62개 합성 판단 및 계산 시험을 수행했다. 자원 요청 admission, queue saturation, eviction 후보, 보호 기록 제외, generation 게시 후보, 스트리밍 byte 한도, quantile 및 성능 veto를 확인했다. 실제 메모리 할당, OS 자원 강제, 동시 예약 transaction, 디스크 정리, SQLite WAL, parser, 인덱스 성능, CLI 시작시간 및 실제 AI 사용량은 시험하지 않았다. 합성 CANDIDATE는 실행이나 채택 승인이 아니다.

미결: Rust/Go 선정, SQLite 고정 버전, allocator 및 async runtime, 실제 기본 profile, 파일 처리 전략, cache/segment 구조, OS별 제한 기술, benchmark 기준 환경 및 수치 목표 승인. 다음: DESIGN-014 Benchmark Specification. Phase 0 HOLD / Phase 1 HOLD / 출시 NO-GO.
