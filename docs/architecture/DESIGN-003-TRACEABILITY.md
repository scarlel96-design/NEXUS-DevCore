# DESIGN-003 — 요구사항 아키텍처 추적표

- 기준: DESIGN-002 V0.1, commit 6e9656b30ecb1494d06b0ee93162d944a96b1753, blob 517e25692d9097fbcd92b14e59afa075db50494b
- 상태: DRAFT. 구현 및 시험 미수행.
- 주 책임은 요구사항의 설계 구성 요소다. 협력 영역과 인터페이스 군은 해당 요구사항 분류의 관련 후보를 나타낸다. 직접 crate 의존성이 아니다. 상세 메서드 및 시험 데이터는 후속 명세에서 결정한다.
- 모든 AT ID는 SRS의 규칙을 유지한다. 전 행 NOT_VERIFIED. Phase, 우선순위, 수용 기준은 원본 SRS를 따른다.

| 요구사항 | Phase | 우선순위 | 주 책임 구성 요소 | 인터페이스 군 | 협력 영역 | 수용 시험 ID |
|---|---:|---|---|---|---|---|
| SYS-001 | 0 | M | APP/Boundary | IF-01 | RUN/SEC/API | AT-SYS-001 |
| SYS-002 | 1 | M | RUN/OfflineCore | IF-02/03/04/05 | RUN/SEC/API | AT-SYS-002 |
| SYS-003 | 1 | M | API/CapabilityRegistry | IF-01/13 | RUN/SEC/API | AT-SYS-003 |
| SYS-004 | 1 | M | SEC/ChangeApproval | IF-03/11 | RUN/SEC/API | AT-SYS-004 |
| SYS-005 | 1 | M | API/CapabilityRegistry | IF-01/13 | RUN/SEC/API | AT-SYS-005 |
| SYS-006 | 1 | M | API/CLI | IF-01/13 | RUN/SEC/API | AT-SYS-006 |
| RUN-001 | 1 | M | RUN/WorkspaceRegistry | IF-02/03/04/05 | SEC | AT-RUN-001 |
| RUN-002 | 1 | M | RUN/SnapshotService | IF-02/03/04/05 | SEC | AT-RUN-002 |
| RUN-003 | 1 | M | RUN/ExecutionGateway | IF-02/03/04/05 | SEC | AT-RUN-003 |
| RUN-004 | 1 | M | RUN/ExecutionGateway | IF-02/03/04/05 | SEC | AT-RUN-004 |
| RUN-005 | 1 | M | RUN/TransactionStore | IF-02/03/04/05 | SEC | AT-RUN-005 |
| RUN-006 | 1 | M | RUN/StoreBoundary | IF-02/03/04/05 | SEC | AT-RUN-006 |
| RUN-007 | 1 | M | RUN/CacheManager | IF-02/03/04/05 | SEC | AT-RUN-007 |
| RUN-008 | 1 | M | RUN/CacheManager | IF-02/03/04/05 | SEC | AT-RUN-008 |
| RUN-009 | 1 | M | RUN/ResourceGovernor | IF-02/03/04/05 | SEC | AT-RUN-009 |
| RUN-010 | 1 | M | RUN/ConfigManager | IF-02/03/04/05 | SEC | AT-RUN-010 |
| RUN-011 | 2 | M | RUN/SnapshotService | IF-02/03/04/05 | SEC | AT-RUN-011 |
| RUN-012 | 3 | M | RUN/RecoveryManager | IF-02/03/04/05 | SEC | AT-RUN-012 |
| CTX-001 | 1 | M | CTX/OutputNormalizer | IF-06 | INT/RUN/SEC | AT-CTX-001 |
| CTX-002 | 1 | M | CTX/OutputNormalizer | IF-06 | INT/RUN/SEC | AT-CTX-002 |
| CTX-003 | 1 | M | CTX/OriginalResolver | IF-06 | INT/RUN/SEC | AT-CTX-003 |
| CTX-004 | 1 | M | CTX/OutputNormalizer | IF-06 | INT/RUN/SEC | AT-CTX-004 |
| CTX-005 | 2 | M | CTX/ContextComposer | IF-06 | INT/RUN/SEC | AT-CTX-005 |
| CTX-006 | 2 | M | CTX/BudgetValidator | IF-06 | INT/RUN/SEC | AT-CTX-006 |
| CTX-007 | 2 | M | CTX/ContextComposer | IF-06 | INT/RUN/SEC | AT-CTX-007 |
| CTX-008 | 2 | S | CTX/PrefixPlanner | IF-06 | INT/RUN/SEC | AT-CTX-008 |
| CTX-009 | 2 | S | CTX/ProgressiveDisclosure | IF-06 | INT/RUN/SEC | AT-CTX-009 |
| CTX-010 | 5 | E | CTX/CompressionAdapter | IF-06 | INT/RUN/SEC | AT-CTX-010 |
| INT-001 | 1 | M | INT/TextSearch | IF-07 | RUN/SEC | AT-INT-001 |
| INT-002 | 1 | M | INT/SourceResolver | IF-07 | RUN/SEC | AT-INT-002 |
| INT-003 | 1 | M | INT/SearchPolicy | IF-07 | RUN/SEC | AT-INT-003 |
| INT-004 | 2 | M | INT/SyntaxIndexer | IF-07 | RUN/SEC | AT-INT-004 |
| INT-005 | 2 | M | INT/AnalysisRouter | IF-07 | RUN/SEC | AT-INT-005 |
| INT-006 | 2 | M | INT/RelationIndex | IF-07 | RUN/SEC | AT-INT-006 |
| INT-007 | 2 | M | INT/DeltaEngine | IF-07 | RUN/SEC | AT-INT-007 |
| INT-008 | 2 | S | INT/RepoMap | IF-07 | RUN/SEC | AT-INT-008 |
| INT-009 | 2 | S | INT/SemanticAdapter | IF-07 | RUN/SEC | AT-INT-009 |
| INT-010 | 4 | M | INT/ImpactAnalyzer | IF-07 | RUN/SEC | AT-INT-010 |
| INT-011 | 4 | S | INT/ContextFabric | IF-07 | RUN/SEC | AT-INT-011 |
| MEM-001 | 3 | M | MEM/RecordStore | IF-08 | RUN/SEC/VER | AT-MEM-001 |
| MEM-002 | 3 | M | MEM/ProvenanceValidator | IF-08 | RUN/SEC/VER | AT-MEM-002 |
| MEM-003 | 3 | M | MEM/RecordStore | IF-08 | RUN/SEC/VER | AT-MEM-003 |
| MEM-004 | 3 | M | MEM/FreshnessValidator | IF-08 | RUN/SEC/VER | AT-MEM-004 |
| MEM-005 | 3 | M | MEM/RetentionService | IF-08 | RUN/SEC/VER | AT-MEM-005 |
| MEM-006 | 3 | S | MEM/ExperienceSearch | IF-08 | RUN/SEC/VER | AT-MEM-006 |
| MEM-007 | 3 | M | MEM/HandoffCodec | IF-08 | RUN/SEC/VER | AT-MEM-007 |
| MEM-008 | 3 | M | MEM/HandoffCodec | IF-08 | RUN/SEC/VER | AT-MEM-008 |
| MEM-009 | 3 | M | MEM/CheckpointReader | IF-08 | RUN/SEC/VER | AT-MEM-009 |
| MEM-010 | 5 | E | MEM/ExperienceSearch | IF-08 | RUN/SEC/VER | AT-MEM-010 |
| WRK-001 | 4 | M | WRK/TaskRegistry | IF-09 | RUN/SEC/VER | AT-WRK-001 |
| WRK-002 | 4 | M | WRK/DependencyPlanner | IF-09 | RUN/SEC/VER | AT-WRK-002 |
| WRK-003 | 4 | M | WRK/StateMachine | IF-09 | RUN/SEC/VER | AT-WRK-003 |
| WRK-004 | 4 | M | WRK/ScopeValidator | IF-09 | RUN/SEC/VER | AT-WRK-004 |
| WRK-005 | 4 | M | WRK/PlanPolicy | IF-09 | RUN/SEC/VER | AT-WRK-005 |
| WRK-006 | 4 | M | WRK/TaskRegistry | IF-09 | RUN/SEC/VER | AT-WRK-006 |
| WRK-007 | 5 | S | WRK/LeaseManager | IF-09 | RUN/SEC/VER | AT-WRK-007 |
| WRK-008 | 5 | S | WRK/IntegrationPlanner | IF-09 | RUN/SEC/VER | AT-WRK-008 |
| VER-001 | 1 | M | VER/EvidenceRecorder | IF-10 | RUN/SEC/INT | AT-VER-001 |
| VER-002 | 1 | M | VER/EvidenceRecorder | IF-10 | RUN/SEC/INT | AT-VER-002 |
| VER-003 | 4 | M | VER/VerificationPlanner | IF-10 | RUN/SEC/INT | AT-VER-003 |
| VER-004 | 4 | M | VER/VerdictEngine | IF-10 | RUN/SEC/INT | AT-VER-004 |
| VER-005 | 4 | M | VER/ProtectedTestGuard | IF-10 | RUN/SEC/INT | AT-VER-005 |
| VER-006 | 4 | M | VER/VerificationPlanner | IF-10 | RUN/SEC/INT | AT-VER-006 |
| VER-007 | 4 | S | VER/ContractChecker | IF-10 | RUN/SEC/INT | AT-VER-007 |
| VER-008 | 4 | M | VER/EvidenceValidator | IF-10 | RUN/SEC/INT | AT-VER-008 |
| VER-009 | 4 | S | VER/TestImpactSelector | IF-10 | RUN/SEC/INT | AT-VER-009 |
| VER-010 | 4 | M | VER/ProtectedTestGuard | IF-10 | RUN/SEC/INT | AT-VER-010 |
| SEC-001 | 1 | M | SEC/TrustClassifier | IF-03/11 | RUN/API | AT-SEC-001 |
| SEC-002 | 1 | M | SEC/PolicyEvaluator | IF-03/11 | RUN/API | AT-SEC-002 |
| SEC-003 | 1 | M | SEC/PathGuard | IF-03/11 | RUN/API | AT-SEC-003 |
| SEC-004 | 1 | M | SEC/IsolationPolicy | IF-03/11 | RUN/API | AT-SEC-004 |
| SEC-005 | 1 | M | SEC/ApprovalValidator | IF-03/11 | RUN/API | AT-SEC-005 |
| SEC-006 | 1 | M | SEC/EgressGuard | IF-03/11 | RUN/API | AT-SEC-006 |
| SEC-007 | 1 | M | SEC/Redactor | IF-03/11 | RUN/API | AT-SEC-007 |
| SEC-008 | 1 | M | SEC/ArtifactPolicy | IF-03/11 | RUN/API | AT-SEC-008 |
| SEC-009 | 1 | M | SEC/ProcessPolicy | IF-03/11 | RUN/API | AT-SEC-009 |
| SEC-010 | 1 | M | SEC/AuditPolicy | IF-03/11 | RUN/API | AT-SEC-010 |
| SEC-011 | 1 | M | SEC/DisclosurePolicy | IF-03/11 | RUN/API | AT-SEC-011 |
| SEC-012 | 1 | M | SEC/BoundaryManifest | IF-03/11 | RUN/API | AT-SEC-012 |
| SEC-013 | 5 | M | SEC/ExtensionPolicy | IF-03/11 | RUN/API | AT-SEC-013 |
| SEC-014 | 6 | M | SEC/UpdatePolicy | IF-03/11 | RUN/API | AT-SEC-014 |
| OPT-001 | 1 | M | OPT/UsageLedger | IF-12 | RUN/VER/SEC | AT-OPT-001 |
| OPT-002 | 1 | M | OPT/UsageNormalizer | IF-12 | RUN/VER/SEC | AT-OPT-002 |
| OPT-003 | 1 | M | OPT/UsageLedger | IF-12 | RUN/VER/SEC | AT-OPT-003 |
| OPT-004 | 1 | M | OPT/CostAggregator | IF-12 | RUN/VER/SEC | AT-OPT-004 |
| OPT-005 | 1 | M | OPT/PolicyRegistry | IF-12 | RUN/VER/SEC | AT-OPT-005 |
| OPT-006 | 5 | S | OPT/PolicySelector | IF-12 | RUN/VER/SEC | AT-OPT-006 |
| OPT-007 | 5 | M | OPT/PolicySelector | IF-12 | RUN/VER/SEC | AT-OPT-007 |
| OPT-008 | 5 | S | OPT/LoopDetector | IF-12 | RUN/VER/SEC | AT-OPT-008 |
| API-001 | 1 | M | API/CLI | IF-01/13 | APP/RUN/SEC | AT-API-001 |
| API-002 | 1 | M | API/HostAdapter | IF-01/13 | APP/RUN/SEC | AT-API-002 |
| API-003 | 1 | M | API/McpServer | IF-01/13 | APP/RUN/SEC | AT-API-003 |
| API-004 | 1 | M | API/CapabilityRegistry | IF-01/13 | APP/RUN/SEC | AT-API-004 |
| API-005 | 1 | M | API/IntegrationManager | IF-01/13 | APP/RUN/SEC | AT-API-005 |
| API-006 | 1 | M | API/IntegrationManager | IF-01/13 | APP/RUN/SEC | AT-API-006 |
| API-007 | 2 | S | API/ProtocolCodec | IF-01/13 | APP/RUN/SEC | AT-API-007 |
| API-008 | 3 | M | API/ProtocolCodec | IF-01/13 | APP/RUN/SEC | AT-API-008 |
| API-009 | 6 | S | API/ExtensionBridge | IF-01/13 | APP/RUN/SEC | AT-API-009 |
| EXT-001 | 5 | E | EXT/ModelPack | IF-14 | APP/RUN/SEC | AT-EXT-001 |
| EXT-002 | 5 | E | EXT/AgentPack | IF-14 | APP/RUN/SEC | AT-EXT-002 |
| EXT-003 | 5 | E | EXT/VisualPack | IF-14 | APP/RUN/SEC | AT-EXT-003 |
| EXT-004 | 5 | E | EXT/VisualPack | IF-14 | APP/RUN/SEC | AT-EXT-004 |
| EXT-005 | 6 | S | EXT/PluginManifest | IF-14 | APP/RUN/SEC | AT-EXT-005 |
| EXT-006 | 6 | E | EXT/PluginRuntime | IF-14 | APP/RUN/SEC | AT-EXT-006 |
| EXT-007 | 6 | S | EXT/Studio | IF-14 | APP/RUN/SEC | AT-EXT-007 |
| UX-001 | 1 | M | API/CLI | IF-01/13 | APP/API | AT-UX-001 |
| UX-002 | 1 | M | API/Diagnostics | IF-01/13 | APP/API | AT-UX-002 |
| UX-003 | 1 | M | API/IntegrationManager | IF-01/13 | APP/API | AT-UX-003 |
| UX-004 | 1 | M | OPT/PolicyRegistry | IF-12 | APP/API | AT-UX-004 |
| UX-005 | 1 | S | RUN/ResourceGovernor | IF-02/03/04/05 | APP/API | AT-UX-005 |
| UX-006 | 6 | S | API/Documentation | IF-01/13 | APP/API | AT-UX-006 |
| NFR-001 | 1 | M | QA/Compatibility | IF-15 | RUN/QA | AT-NFR-001 |
| NFR-002 | 1 | M | RUN/OfflineCore | IF-02/03/04/05 | RUN/QA | AT-NFR-002 |
| NFR-003 | 1 | M | RUN/PlatformAdapter | IF-02/03/04/05 | RUN/QA | AT-NFR-003 |
| NFR-004 | 1 | M | RUN/ResourceMeter | IF-02/03/04/05 | RUN/QA | AT-NFR-004 |
| NFR-005 | 2 | M | QA/Performance | IF-15 | RUN/QA | AT-NFR-005 |
| NFR-006 | 3 | M | RUN/RecoveryManager | IF-02/03/04/05 | RUN/QA | AT-NFR-006 |
| NFR-007 | 6 | S | API/ProtocolCodec | IF-01/13 | RUN/QA | AT-NFR-007 |
| BEN-001 | 0 | M | QA/BenchmarkHarness | IF-15 | OPT/VER/QA | AT-BEN-001 |
| BEN-002 | 0 | M | QA/DependencyAudit | IF-15 | OPT/VER/QA | AT-BEN-002 |
| BEN-003 | 0 | M | QA/OracleValidation | IF-15 | OPT/VER/QA | AT-BEN-003 |
| BEN-004 | 1 | M | QA/BenchmarkHarness | IF-15 | OPT/VER/QA | AT-BEN-004 |
| BEN-005 | 1 | M | QA/ReportValidator | IF-15 | OPT/VER/QA | AT-BEN-005 |
| BEN-006 | 1 | M | QA/AdoptionGate | IF-15 | OPT/VER/QA | AT-BEN-006 |
| BEN-007 | 7 | M | QA/ReleaseEvaluation | IF-15 | OPT/VER/QA | AT-BEN-007 |
| REL-001 | 0 | M | QA/DependencyAudit | IF-15 | QA/SEC/RUN | AT-REL-001 |
| REL-002 | 1 | M | QA/BuildEvidence | IF-15 | QA/SEC/RUN | AT-REL-002 |
| REL-003 | 6 | M | QA/ReleaseManifest | IF-15 | QA/SEC/RUN | AT-REL-003 |
| REL-004 | 6 | M | RUN/RecoveryManager | IF-02/03/04/05 | QA/SEC/RUN | AT-REL-004 |
| REL-005 | 7 | M | QA/ReleaseGate | IF-15 | QA/SEC/RUN | AT-REL-005 |
| REL-006 | 7 | M | QA/ReportValidator | IF-15 | QA/SEC/RUN | AT-REL-006 |

## 구조적 문서 검사

| 항목 | 결과 |
|---|---|
| SRS 요구사항 | 131 |
| 추적표 행 | 131 |
| ID 중복 | 0 |
| 주 책임 미배정 | 0 |
| 수용 시험 ID 누락 | 0 |
| 목표 crate 그래프 노드 | 15 |
| 정적 그래프 순환 | 없음 |
| 실제 구현·시험 | 미수행 |

최초 추출 규칙이 2자 분류 UX를 제외했다. 추출 규칙을 수정한 후 전체 131개 ID를 검사했다. 구조적 검사만 수행했다. 의미적 충분성, 실제 Cargo graph, 시험 구현 및 제품 품질은 검증하지 않았다.
