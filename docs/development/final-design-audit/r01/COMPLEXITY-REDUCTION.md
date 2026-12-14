# 최소 Core와 확장 조건

| 순서 | 먼저 시도할 방법 | 더 복잡한 대안을 검토할 조건 |
|---|---|---|
| 1 표준 기능 | argv 배열·stream·단조 시계·정렬·bounded queue | 대상 OS의 경로·자식 수명 제어가 부족할 때만 전용 adapter |
| 2 기존 구현 | Git 상태, 정규식 검색, SQLite, 기존 컴파일러·테스트 러너 | 고정 소스·의존성 검토 후 동일 정답으로 비교 |
| 3 결정적 처리 | 필수 우선 선택, 점수 동률은 ID 순, 위상 정렬, 정확한 키 일치 | 미회수 근거와 반복 비용이 측정될 때만 새 순위기 |
| 4 공통 모듈 | SourceRef 검증, 정책 검사, usage 집계, 보존과 복구를 공유 | 강한 신뢰 경계가 필요하면 인터페이스만 공유 |
| 5 자체 개발 | 기존 구현 사이의 증거·권한·유효성 연결에 집중 | 비교군이 수용 조건에 실패하고 독립 개선이 확인될 때 |

## 기본값에서 뺄 것

| 후보 | 최소 대안 | 재검토 증거 |
|---|---|---|
| 무거운 async 실행기 | 동기 CLI와 제한된 reader/worker | 양방향 스트림·취소 교착 시험, 지연과 크기 비교 |
| 상시 데몬 | 요청별 실행, 선택 stdio 세션 종료 시 정리 | 반복 기동의 누적 손실이 유휴 비용보다 큼 |
| 추가 DB | state/derived 분리, 같은 저장 기술 | 쓰기 대기와 복구 목표가 구조적으로 양립 불가 |
| 벡터 DB | 정확 키와 FTS 경험 후보 | P5에서 의미 회수 개선이 색인·모델 비용을 초과 |
| 그래프 DB | endpoint와 역색인, 제한 깊이 순회 | 실제 대형 그래프에서 시간·디스크 한도 초과 |
| WASM | 내부 검토 adapter와 선언형 자료 | 격리·자원·라이선스 실증 뒤 선택 배포 |
| 복수 런타임 | Rust 또는 Go 중 하나. 언어 도구는 필요할 때만 | 언어별 추가 정확도와 설치 비용을 개별 보고 |
| 플러그인 관리 플랫폼 | 고정 registry, 미지원 버전 거절 | 외부 소비자와 호환 요구 확정 및 SEC-013 실증 |
| GUI | CLI와 구조화 출력, 동일 오류·복구 안내 | 독립 사용성 비교와 제거 후 동등성 확인 |
| 모델 자동 전환 | 기존 호스트 선택 유지 | 권한·예산·관측·품질을 동시에 충족하는 선택 팩 |

## 재사용 조사 메모

2026-12-14에 확인한 범위다. 후보를 제품에 추가하지 않았다.

- [ripgrep 14.1.1 옵션 구현](https://github.com/BurntSushi/ripgrep/blob/14.1.1/crates/core/flags/defs.rs#L3931-L3971)은 --no-config 처리를 정의한다. 설정 혼입을 줄이는 비교 조건이다. ignore 정책과 열린 객체 권한은 따로 시험한다. [COPYING](https://raw.githubusercontent.com/BurntSushi/ripgrep/14.1.1/COPYING)과 [MIT 원문](https://raw.githubusercontent.com/BurntSushi/ripgrep/14.1.1/LICENSE-MIT)에서 선택 조건과 고지 문구를 확인했다. 태그는 비교 지점이다. 실제 배포 binary와 전이 의존성은 미감사다.
- [Aider의 RepoMap 설명](https://aider.chat/docs/repomap.html)은 파일 관계 순위와 가변 예산을 설명한다. 고정 예산 BACS 대조군에는 직렬화 후 실제 크기를 기록한다. 알고리즘 비교와 코드 편입의 판단은 분리한다.
- [SQLite 백업 API](https://www.sqlite.org/backup.html)는 DB snapshot 후보다. 외부 artifact는 별도 manifest가 필요하다. [FTS5 문서](https://www.sqlite.org/fts5.html#external_content_tables)는 external content 사용 시 동기화 책임을 설명한다. 현재 D004 일반 FTS 테이블과 혼동하지 않는다.

CLI 전체 실행 비용이 줄지 않으면 인덱싱을 온디맨드로 유지한다. 엔진별 캐시는 하나의 키 검증기를 공유한다. EAVC에는 계획·판정기·정책 확인을 추가한다. 메모리와 승인 저장소를 성능 캐시로 합치지 않는다.
