# 보안과 데이터 무결성

[D008](../../../architecture/DESIGN-008-SECURITY-ARCHITECTURE.md) §1~14의 위협 경계와 D004~007, D010~013, D016의 소비 경로를 대조했다. S는 합성 분기, DB는 임시 DB에서의 제한된 제약, D는 설계 선언이다. 어떤 행도 제품 집행 확인을 의미하지 않는다.

| 위험 | 통제 위치와 현재 증거 | 승인 후 독립적으로 확인할 실패 조건 |
|---|---|---|
| 작업공간 혼합 | RUN 식별·D004 복합 FK, DB | 다른 worktree의 승인·실행·증거가 현재 조회에 나타남 |
| 경로 오판 | SEC Path Guard·RUN 실제 열기, D | 경로 교체·링크·reparse·대소문자 별칭에서 승인 객체와 열린 객체가 다름 |
| 권한 우회 | IF-03/11, D008 authorize S | 미확인 주체·정책·격리에서 실행 또는 쓰기 발생 |
| 승인 재사용 | D008 소비 조건 S, D004 최소 필드 DB | 동시 소비가 둘 다 성공하거나 복원 이전 승인이 다시 유효함 |
| 지시 주입 | TACF·D010 expose/invoke S | 저장소·도구 설명·로그·기억이 권한 또는 정책을 바꿈 |
| 비밀 노출 | SADP·disclose S | 분할 표식이 stderr·FTS·cache·진단·감사·백업·MCP에 남음 |
| 외부 전송 | SEC Egress·ProcessPolicy S | 허용되지 않은 수신자·자식에 자료나 환경 비밀 전달 |
| 구식 캐시 | D004 세대 제약 DB, GAMV/EAVC S | 같은 시그니처에서 본문·도구·환경 변경 뒤 이전 PASS 재사용 |
| 인계 권한 | D006 importPacket S | issuer의 승인·lease가 수신자에게 부여되거나 pending_steps가 실행됨 |
| 증거 변조 | D007 verdict·D008 protectedEvidence S | stale 입력·대체 시험·삭제된 원본·자체 보고를 현재 독립 PASS로 수용 |
| 공급망 | D011 manifest/admit 및 D016 release S | 실제 payload와 SBOM·고지·서명 대상이 다른데 활성화 |
| 설치·업데이트 | D010 RIM 및 D011 activation S | 단계별 중단 후 기존 설정 손실 또는 검증 전 전환 |
| 데이터 손실 | D004 rollback·derived 폐기 DB | 공간 고갈 시 영구 기록 제거, 복구 시 삭제 자료 재노출 |
| 동시 실행 | revision·epoch·예약 후보 S | 낡은 writer 수용, 활성 세대 조기 회수, 취소 뒤 자식 잔류 |
| OS 격리 | D008 capability report S | 요청한 파일·네트워크·프로세스 제한 중 하나라도 집행되지 않는데 시작 |

## 집행 계약 제안

주체·작업공간·operation·실행 파일 identity·argv·cwd·공개 범위·정책을 한 요청에 결속한다. 승인 필요 여부는 신뢰된 정책이 정한다. 민감한 인수는 제한 참조로 남긴다. 시계 역행, 철회, 세대 미상 또는 필수 감사 기록 불능이면 위험 작업을 중단한다.

한 state 트랜잭션에서 현재 revision과 만료를 비교한다. 일회 승인은 조건부 소비 행 수가 정확히 1일 때만 허용한다. 시작 의도와 감사 기록을 함께 커밋한 뒤 실행한다. 외부 부작용과 DB 쓰기는 원자적이지 않다. 완료 기록이 없으면 UNKNOWN/INTERRUPTED로 남긴다. 자동 재실행하지 않는다. 복원은 새 세대에서 삭제 원장·artifact·정책을 재대조한다. 소모 승인을 되살리지 않는다.

D004 verdict_evidence FK는 같은 workspace까지만 묶는다. snapshot과 policy 일치는 별도 검증한다. 독립 검증자는 보호 계획의 필수 시험 ID·최소 수·도구 해시와 실제 수집 결과를 대조한다. 쓰기 주체가 보호 영역을 바꿀 수 있으면 BLOCKED다. 동일 사용자 세션 분리만으로 독립을 선언하지 않는다.

D008 §7의 Windows handle/ACL·Job Objects, Linux 제한 API·cgroups, macOS sandbox·VM은 비교 후보다. 세 OS 모두 실제 기능별 집행은 UNCONFIRMED다. 프로세스 개수 제한으로 파일·전송 차단까지 추정하지 않는다. WSL·컨테이너·원격은 별도 행으로 남긴다. 필수 격리가 없으면 BLOCKED다. 이미 허용된 저위험 조회만 별도 평가한다.

공식 [MCP 도구 규격](https://modelcontextprotocol.io/specification/2025-06-18/server/tools#security-considerations)의 접근 통제와 입력 검증을 목록·호출 양쪽에서 확인한다. 로컬 응답도 공개로 센다. 호스트가 별도로 전송하거나 실행한 동작은 NEXUS의 집행 실적으로 세지 않는다.
