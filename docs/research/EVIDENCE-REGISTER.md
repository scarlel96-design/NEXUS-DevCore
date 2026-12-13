# 근거 원장 및 재검증 목록

기준일: 2026-12-14. R16의 연구 결과를 보존하되 이번 문서화에서는 외부 연구·제품의 원문을 전수 재검증하지 않았다. 과거의 확인 표시는 당시 보고된 확인 기록이다. 제품 채택을 위해서는 출처 원문, 고정 버전, 구체적 구간, 측정 조건 및 원본 실행 증거를 확보한다.

| 상태 | 의미 |
|---|---|
| REPORTED | 기존 보고서의 주장 또는 외부 결과. 본 작업에서 재현하지 않음 |
| PROPOSED | 설계안, 목표 또는 연구 가설 |
| CHECKED-CALCULATION | 제시된 입력 수치의 산술 검산. 원시 데이터 검증 아님 |
| HOLD | 근거·라이선스·환경·권한 미확보 |
| REJECT-AS-STATED | 현재 표현을 설계 근거로 사용하지 않음 |

## 핵심 주장 원장

| ID | 주장/후보 | 출처 또는 확인 경로 | 상태 및 필수 확인 |
|---|---|---|---|
| EV-001 | Aider RepoMap: 구문/그래프 순위 기반 컨텍스트 | [공식 문서](https://aider.chat/docs/repomap.html) | REPORTED; 소스 고정, 토큰 예산 및 회수율 |
| EV-002 | Tree-sitter 증분 파싱, LSP/SCIP 의미 분석 | [Tree-sitter](https://github.com/tree-sitter/tree-sitter), [LSP](https://microsoft.github.io/language-server-protocol/), [SCIP](https://github.com/scip-code/scip) | REPORTED; 문법별 정확도·라이선스 |
| EV-003 | Serena GPL-3.0-or-later, SolidLSP MIT 구분 | [저장소](https://github.com/oraios/serena), LICENSE | HOLD; 태그별 파일 및 의존성 확인. 전체를 MIT 취급 금지 |
| EV-004 | CBM: Linux 커널 약 2,800만 LOC 3분 | [CBM](https://github.com/DeusData/codebase-memory-mcp) | REPORTED; 자체 벤치마크, 분석 범위·플랫폼·버전·재현 |
| EV-005 | 726초→1.4초의 534배 주장 | 신규 AI 보고서, 원자료 미확보 | CHECKED-CALCULATION: 표시값 비율 518.57배; 원자료 HOLD |
| EV-006 | 시맨틱 캐시 67.3% 활용, 98.7% 직접 반환 정확도라는 R16 정정 | [논문 후보](https://arxiv.org/abs/2601.11687) | REPORTED; 원문 표·분모 확인. 토큰 절감과 혼동 금지 |
| EV-007 | LLMLingua-2 정확도 52.0%→25.6% | 원문 미특정; [LLMLingua](https://github.com/microsoft/LLMLingua) | HOLD; 과제·모델·압축 방식 확인 |
| EV-008 | RTK 독립 시험에서 비용 절감 미보장 | [JetBrains 후보](https://blog.jetbrains.com/ai/2026/07/rtk-claude-code-token-savings/), [Quesma 후보](https://quesma.com/blog/does-rtk-make-ai-coding-cheaper/) | REPORTED; 날짜·비용 분모·대조군 및 원시 데이터 확인 |
| EV-009 | TokenEconomizer 비용 절감 18.4~30.9% | [프로젝트 후보](https://tokeneconomizer.github.io/), [논문 후보](https://arxiv.org/abs/2610.22732) | REPORTED; 논문·코드·라이선스·독립 재현 |
| EV-010 | AI 생산성에 관한 상충 실험 | [METR 후보](https://arxiv.org/abs/2507.09089), [Cui 등 후보](https://www.mertdemirer.com/Papers/Demirer_AI_productivity.pdf) | REPORTED; 완료시간/과제량을 별도 비교 |
| EV-011 | SQLite WAL 결함과 수정 버전 | [SQLite WAL](https://www.sqlite.org/wal.html) | HOLD; 현재 지원 버전·공식 수정 내역·재현 확인 |
| EV-012 | MCP 역할 및 제품별 보안 | [MCP](https://modelcontextprotocol.io/), [CVE-2025-53773](https://nvd.nist.gov/vuln/detail/CVE-2025-53773) | REPORTED; 제품 취약점을 프로토콜 자체 결함으로 일반화 금지 |
| EV-013 | MemTrace, AgentRoom, CCA | [후보 1](https://arxiv.org/abs/2610.04838), [후보 2](https://arxiv.org/abs/2608.23740), [후보 3](https://arxiv.org/abs/2512.10398) | HOLD; 논문 존재·저자·정체성·성능·라이선스 재확인 |
| EV-014 | Rust vs Go 10~11배 | 신규 AI 보고서, 원본 미확보 | HOLD; 특정 연산 일반화 금지 |
| EV-015 | 과거 합성 UI/캐시/기타 시험 | R01~R16 보고 기록 | REPORTED; 원본 코드·로그·환경 등록 후 재현 |
| EV-016 | R09 모델 라우팅 및 R11 최신 프로토콜 변경 수치·날짜 | R01~R16 보고 기록 | HOLD; 공식 규격, 공급자 문서, 원문 연구 재검증 |
| EV-017 | R13 벤치마크의 최신 버전·오염·평가 오류 | R01~R16 보고 기록 | HOLD; 고정 데이터셋·실험·라이선스 확인 |
| EV-018 | NEXUS의 전체 토큰·비용·시간 개선 | [연구 결정](RESEARCH-DECISIONS.md) | PROPOSED; 제품 실측 미수행 |

R16의 가중합 재계산을 이번 작업에서 입력값으로 재확인했다. Tree-sitter 8.35, LSP 7.80, 증분 7.70, 시맨틱 캐시 7.90, 출력 8.40, 기억 7.70, 압축 6.80, 멀티 에이전트 5.55, 라우팅 6.80. 입력 점수는 전문가 판단이 아닌 보고서의 정성 점수이며 제품 실측이 아니다. 726/1.4=518.57이다. 반올림 전 원자료는 확보되지 않았다.

## 라이선스 검증 항목

MIT/BSD/ISC/Apache-2.0/Unlicense/공개 도메인 표기, MPL-2.0 파일 단위 의무, LGPL 링크·배포 의무, GPL/AGPL 결합·배포·네트워크 의무, BUSL/Elastic 등 비표준 제한을 개별 검토한다. 외부 프로세스 경계만으로 의무 면제를 가정하지 않는다. GPL 계열은 상업 이용 자체를 금지하지 않는다. Apache-2.0과 GPLv2-only 결합의 비호환성을 별도 고려한다. Serena, RTK, Semgrep 규칙, LSP 서버, Tree-sitter 문법, LiteLLM 등은 구성 요소와 버전을 분리한다. [GNU 라이선스 목록](https://www.gnu.org/licenses/license-list.html)은 추가 확인 경로다.

## 증거 등록 필드

claim_id, source_url, title, author, publication_date, accessed_at, source_kind, version_or_commit, license, quote_or_location, measured_quantity, unit, denominator, environment, baseline, limitations, artifact_digest, verification_status, reviewer, supersedes.

동일 논문을 반복 인용한 보고서는 독립 증거로 집계하지 않는다. 이전 연구의 구체적인 날짜·성능·버전·라이선스가 위 목록에 없더라도 해당 주장에 동일한 검증 규칙을 적용한다.
