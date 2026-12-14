# 참조 시험 재실행

기준 8a95f6e2d78fb1ff7d77e865f168fdbc018265e7. Windows-11-10.0.26300-SP0 AMD64, Python 3.14.7, SQLite 3.50.4, Node v24.16.0. 루트에서 PowerShell로 실행했다. 두 명령 모두 exit 0. [기존 실행 로그](reference.log) · [교차 점검 로그](crosscheck.log).

```powershell
python -X utf8 docs/development/final-design-audit/r01/replay.py > docs/development/final-design-audit/r01/reference.log
node docs/development/final-design-audit/r01/crosscheck.cjs | Tee-Object -FilePath docs/development/final-design-audit/r01/crosscheck.log
```

재실행 시 기존 증거를 보존하려면 리디렉션과 Tee-Object를 생략한다. 기준과 그 부모의 Git 객체가 필요하다. [replay.py](replay.py)는 원래 docs 62개를 LF 정규화 후 비교한다. Python 최적화를 끈다. 각 명령의 입력은 해당 디렉터리의 원본 스크립트와 내장 fixture다. D004는 두 SQL과 임시 DB를, D015는 SRS와 WBS도 읽는다.

| 대상 | 실제 명령 | 성공 | 실패 | exit |
|---|---|---:|---:|---:|
| DDL/FK/FTS | `python docs/architecture/design-004-reference/verify.py` | 23 | 0 | 0 |
| 선택·출력·Delta | `node docs/architecture/design-005-reference/verify.js` | 29 | 0 | 0 |
| 기억·인계 | `node docs/architecture/design-006-reference/verify.js` | 41 | 0 | 0 |
| DAG·판정 | `node docs/architecture/design-007-reference/verify.js` | 61 | 0 | 0 |
| 보안 결정 | `node docs/architecture/design-008-reference/verify.js` | 62 | 0 | 0 |
| 집계·추천 | `node docs/architecture/design-009-reference/verify.js` | 61 | 0 | 0 |
| 연동·복구 | `node docs/architecture/design-010-reference/verify.js` | 58 | 0 | 0 |
| 확장 | `node docs/architecture/design-011-reference/verify.js` | 74 | 0 | 0 |
| UI·픽셀 | `node docs/architecture/design-012-reference/verify.js` | 61 | 0 | 0 |
| 한도·세대 | `node docs/architecture/design-013-reference/verify.js` | 62 | 0 | 0 |
| 지표·gate | `node docs/architecture/design-014-reference/verify.js` | 56 | 0 | 0 |
| WBS 구조 | `node docs/architecture/design-015-reference/verify.js` | 구조 실행 1회 | 0 | 0 |
| 출시 판단 | `node docs/architecture/design-016-reference/verify.js` | 55 | 0 | 0 |

기존 13개 스크립트 모두 완료. 이름이 출력된 검사는 643건 성공, 0건 실패. D015는 131/42/8과 정렬 결과를 반환한다. 구조 실행을 개별 검사 수에 더하지 않았다. D004의 과거 3.46.1 환경과 다르다. 같은 이름의 무결성 검사도 DB별 실행 단위로 센다.

[별도 검사](crosscheck.cjs)는 D015 validate를 원본에서 읽는다. 메모리 복사본에만 부정 입력을 적용했다. README의 구조 8건과 부정 10건을 재구성했다. D016 design-audit의 대조 항목 10건도 재구성했다. 이전 설계 15개는 부모 47e78af에서 확인했다. 28건 성공, 0건 실패. 역사적 671 = 643 + 18 + 10과 범주별 수가 맞는다. 과거 격리 환경의 원래 28개 실행 fixture 자체는 별도 파일이 없어 동일 실행 NOT RUN이다.

## 합격 수 밖의 반례

D009 cost와 D014 summarize 계산 본문을 읽어 같은 합성 행과 동등한 수치 검사를 적용했다. 단위는 USD-micro다. 각 행에 measurement와 kind를 모두 넣었다. OBS는 탐색 관찰이며 PASS 수에 포함하지 않았다.

| 입력 | D009 | D014 수용당 비용 | 해석 |
|---|---:|---:|---|
| 현재 독립 필수 PASS 100 | 100 | 100 | 정상 대조 |
| current=false인 PASS 100 | 100 | null | 전자는 상태 문자열만 센다 |
| 현재 PASS 100 + 취소 50 | null | 150 | 전자는 취소 상태 자체를 거절 |

D009의 사전 정규화 가정을 명시해야 한다. 이 차이는 제품 결함 재현이 아니다. D007은 minimum을 결과 행에서 읽는다. D008은 집행 여부를 입력으로 받는다. D010/011은 예시 스키마와 제품 파서의 상호 호환성을 입증하지 않는다. D012의 배열 비교는 실제 렌더링이 아니다. D013은 실제 OS 한도를 설정하지 않는다. D014는 계산 예시다. D016 승인은 현재성 등 입력의 진위를 검증하지 않는다.

기존 실행 파일 중 미실행 0개. 제품 AT 131개, 실제 호스트·OS 격리, WAL 경쟁, 패키지 설치, 사용자 시험, 유료 호출, 성능 벤치마크는 NOT RUN이다. 참조 검사의 성공을 이들 결과에 전용하지 않는다.
