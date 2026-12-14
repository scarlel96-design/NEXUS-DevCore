# DESIGN-004 reference schema and synthetic checks

이 디렉터리는 데이터 설계의 검증용 참조안이다. 생산 DB 또는 migration이 아니다. Python 표준 라이브러리 및 FTS5를 포함한 SQLite로 재현한다.

```sh
python verify.py
```

실행 환경: ChatGPT 격리 Linux 컨테이너, SQLite 3.46.1, 임시 DB, 명시적 트랜잭션. 실제 제품 및 사용자 데이터는 사용하지 않았다. 명령은 Python assertion을 비활성화하는 -O 옵션 없이 실행한다.

## 실제 결과: 23/23 PASS

```text
SQLite 3.46.1 checks 23 PASS
PASS state.sql foreign keys enabled
PASS state.sql version
PASS derived.sql foreign keys enabled
PASS derived.sql version
PASS cross-workspace snapshot
PASS cross-workspace artifact
PASS cross-workspace verdict link
PASS exit status required
PASS nonexit code forbidden
PASS verified memory requires evidence reference
PASS unknown usage cannot be zero
PASS transaction rollback
PASS cannot publish building generation
PASS cannot retire active generation
PASS missing same-generation symbol file
PASS missing same-generation relation endpoint
PASS active generation scoped FTS
PASS cache dependency cascade
PASS integrity_check
PASS foreign_key_check
PASS integrity_check
PASS foreign_key_check
PASS derived deletion preserves evidence
```

| 파일 | SHA-256 |
|---|---|
| state.sql | b6e344707a69c349f705f93cd89483a05e8ed347433a15cfbff13aa65068ee1c |
| derived.sql | 160ad0bbf2914029009e7e9253b2acf8ba26a8f3f00caa86a8861b01c9fa739e |
| verify.py | 793360076adad3a4127d399d457f92bde24e2d0db8c1a4dca580d78835c69f00 |

제약: synthetic fixture의 구조적 검사다. 일부 cross-workspace FK 검사 및 세대 전이만 검사한다. 동일 workspace의 evidence와 verdict 입력 일치, 직접 SQL 쓰기 제한, full DAG, 정책/권한, 실제 강제 종료·WAL·backup/migration, 캐시 hit 판정, FTS 일관성, 성능 및 모든 플랫폼은 검증하지 않았다. FTS5 shadow tables는 계산에서 제외한다. 해당 SQL은 제품 기능 또는 보안 인증의 근거가 아니다.
