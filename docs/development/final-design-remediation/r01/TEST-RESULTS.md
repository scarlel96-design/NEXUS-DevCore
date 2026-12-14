# 재현 결과

Windows 11 AMD64, Python 3.14.7, SQLite 3.50.4, Node v24.16.0. 저장소 루트에서 PowerShell로 실행했다. Git 원본과 부모 객체가 필요하다. 재실행 시 기존 원로그를 보존하려면 리디렉션을 생략하거나 새 파일을 지정한다.

```powershell
python -X utf8 docs/development/final-design-remediation/r01/regress.py baseline > docs/development/final-design-remediation/r01/baseline.log
python -X utf8 docs/development/final-design-remediation/r01/regress.py candidate > docs/development/final-design-remediation/r01/candidate.log
node docs/development/final-design-remediation/r01/test_contracts.cjs > docs/development/final-design-remediation/r01/contracts.log
python -B -X utf8 docs/development/final-design-remediation/r01/test_approval.py > docs/development/final-design-remediation/r01/sqlite.log
```

| 구분 | 성공 | 실패 | exit | 증거 |
|---|---:|---:|---:|---|
| 감사 커밋 원본 13개 | 명명 검사 643 | 0 | 0 | [baseline.log](baseline.log) |
| 감사 당시 별도 재구성 D015·016 | 28 | 0 | 0 | 같은 로그 끝. OBS 3건은 관찰값 |
| 정정 트리 13개 | 명명 검사 643 | 0 | 0 | [candidate.log](candidate.log) |
| 신규 F01 | 정상·보존 12 / 부정 29 | 0 | 0 | [contracts.log](contracts.log) |
| 신규 F10 | 정상 2 / 부정 29 | 0 | 0 | 같은 로그 VER 행 |
| 두 구현 경로 교차 | 3 | 0 | 0 | 같은 로그 CROSS 행 |
| 실제 임시 SQLite | 33 | 0 | 0 | [sqlite.log](sqlite.log) |

원본과 정정은 같은 검사 모집단의 전후 실행이다. 합산하지 않는다. 기존 671은 과거 보고 수다. 이번 28은 감사 R01에서 재구성한 검사다. 과거 격리 원본 28개의 동일 fixture는 미확보다. 신규 75개 JS 판정에는 교차 3건을 이미 포함했다. SQLite 33건은 조건별 assertion 수다. 동시 소비는 두 연결의 한 경합 사례다.

## 회귀의 범위

[regress.py](regress.py)는 감사 SHA의 docs만 임시 폴더에 풀고 원본 replay.py와 crosscheck.cjs를 실행한다. 원본 3개 관찰과 구조 점검 로그가 감사 로그와 일치했다. 정정 경로는 13개 명령의 exit와 전체 PASS 이름·순서를 원로그와 대조한다. D015는 명명 검사 대신 JSON 출력 전체를 대조한다. 개별 명령과 stdout·stderr는 로그에 있다.

| 참조 | 변경 여부 | 전후 동일한 검사 수 |
|---|---|---:|
| D004 | state.sql 변경, verify.py 보존 | 23 |
| D007 | 보호 계획과 fixture 변경 | 61 |
| D009 | 원장 어댑터와 명시적 판정 근거 | 61 |
| D014 | 원장 어댑터와 비용 gate | 56 |
| D005·006·008·010·011·012·013·016 | 스크립트 보존 | 29·41·62·58·74·61·62·55 |
| D015 | WBS와 검사 보존 | 구조 실행 1회, 명명 검사 0 |

원래 assertions의 기대 상태·수치는 유지했다. D007은 snapshot·policy·plan 필드명을 대응시켰다. D009·014 정상 fixture에는 증거와 계획을 명시했다. 개발 중 NOT_RUN 행에 남은 양수 비용 때문에 D014가 null을 역참조했다. 모순은 비용 미확정으로 처리하고 할당은 보존했다. 최종 회귀는 통과했다.

[신규 JS](test_contracts.cjs)는 두 참조 파일의 내보낸 함수를 호출한다. 감사 로그의 상태·현재성·비용 배열을 먼저 대조한다. 새 계약의 증거 필드 세 개를 양쪽에 똑같이 공급한다. 근거 없는 옛 행만으로는 성공을 만들지 않는다. [SQLite 시험](test_approval.py)은 파일 DB와 두 쓰기 연결, 실제 backup API, 감사 PK 충돌에 따른 트랜잭션 롤백을 사용했다. journal=delete다.

NOT RUN: 제품 AT 131건, 과거 원본 격리 fixture 동일 실행, 실제 외부 명령·인증·OS 격리·보호 CI, 강제 전원 차단, WAL, 이전 운영 스키마 이행, 공급자·계약 과금 검증, Phase 0·1. 참조 PASS는 제품 승인 근거가 아니다.
