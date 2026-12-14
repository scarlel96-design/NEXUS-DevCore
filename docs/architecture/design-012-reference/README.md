# DESIGN-012 합성 UI 및 시각 검증 판단 시험

격리 JavaScript 실행 환경에서 referenceSuite 함수를 직접 실행했다. Node.js 재현 명령: `node verify.js`. 별도 Node.js 실행은 수행하지 않았다.

결과: 61/61 PASS.

```text
PASS UX measured zero distinct
PASS UX unknown not zero
PASS UX missing reported value unknown
PASS UX estimate labeled
PASS UX invalid measurement
PASS UX verified scoped pass
PASS UX self report not pass
PASS UX stale pass not current
PASS UX denied result hidden
PASS UX missing evidence not pass
PASS UX unknown verdict
PASS UX explicit PARTIAL
PASS UX explicit FAIL
PASS UX explicit BLOCKED
PASS UX explicit NOT_RUN
PASS UX explicit STALE
PASS SETUP approved plan candidate
PASS SETUP cancellation no change
PASS SETUP missing scopeAllowed
PASS SETUP missing planPresent
PASS SETUP missing approved
PASS SETUP missing backupReady
PASS SETUP stale plan
PASS SETUP concurrent change
PASS PIXEL identical images
PASS PIXEL single pixel detected
PASS PIXEL ratio denominator
PASS PIXEL dimension mismatch
PASS PIXEL truncated data
PASS VISUAL scoped candidate only
PASS VISUAL identical image disabled action fails
PASS VISUAL identical image accessibility fails
PASS VISUAL overflow fails
PASS VISUAL unknown intent not pass
PASS VISUAL pixel only partial
PASS VISUAL empty results not run
PASS VISUAL empty plan blocked
PASS VISUAL duplicate check blocked
PASS VISUAL missing authorized
PASS VISUAL missing protectedBaseline
PASS VISUAL missing planTrusted
PASS VISUAL missing captureAvailable
PASS VISUAL environment mismatch stale
PASS VISUAL changed candidate stale
PASS VISUAL required blocked
PASS VISUAL required stale
PASS BASELINE reviewed update candidate
PASS BASELINE missing authorized
PASS BASELINE missing independentReview
PASS BASELINE missing provenance
PASS BASELINE missing candidateCurrent
PASS BASELINE missing scopeAllowed
PASS BASELINE missing backupReady
PASS BASELINE revision conflict
PASS CAPTURE authorized local candidate
PASS CAPTURE external not approved
PASS CAPTURE approved external candidate
PASS CAPTURE missing allowed
PASS CAPTURE missing classified
PASS CAPTURE missing redactionComplete
PASS CAPTURE missing recipientKnown
```

UX는 합성 상태의 표시 분기를 확인한다. SETUP은 변경 후보를 계산할 뿐 실제 설치나 파일 쓰기를 실행하지 않는다. PIXEL은 작은 2×2 합성 RGBA 배열의 정확한 차이만 계산한다. 실제 이미지 디코딩, 색 공간, 이미지 포맷, anti-aliasing, mask, 브라우저 렌더링을 시험하지 않는다. VISUAL은 신뢰된 fixture의 검사 상태를 집계한다. 실제 접근성, 클릭, 레이아웃, UI 의도 또는 테스트 실행 결과가 아니다. BASELINE과 CAPTURE는 합성 승인 및 정책 값을 사용한다. 실제 보안 집행, 변경 경쟁, 이미지 마스킹, 권한 철회 및 백업 복구를 검증하지 않았다. SCOPED_PASS_CANDIDATE는 독립 VER 판정이 아니다. SRS AT 및 제품 시험은 미수행이다.
