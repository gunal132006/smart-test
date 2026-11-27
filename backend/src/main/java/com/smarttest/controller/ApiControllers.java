package com.smarttest.controller;

import com.smarttest.model.*;
import com.smarttest.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
public class ApiControllers {

    @Autowired private DataSource dataSource;
    @Autowired private UserRepository userRepository;
    @Autowired private RequirementRepository requirementRepository;
    @Autowired private TestSuiteRepository testSuiteRepository;
    @Autowired private TestCaseRepository testCaseRepository;
    @Autowired private TestCycleRepository testCycleRepository;
    @Autowired private TestExecutionRepository executionRepository;
    @Autowired private DefectRepository defectRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private ReportSnapshotRepository reportSnapshotRepository;
    @Autowired private ReleaseSignOffRepository releaseSignOffRepository;

    // Health Endpoint
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> res = new LinkedHashMap<>();
        String dbProduct = "Unknown";
        boolean dbUp = false;
        try (Connection conn = dataSource.getConnection()) {
            dbProduct = conn.getMetaData().getDatabaseProductName();
            dbUp = conn.isValid(2);
        } catch (Exception e) {
            res.put("dbError", e.getMessage());
        }
        res.put("status", dbUp ? "UP" : "DEGRADED");
        res.put("application", "SmartTest Capstone Service");
        res.put("version", "2.0");
        res.put("database", dbProduct);
        res.put("databaseConnected", dbUp);
        res.put("userCount", dbUp ? userRepository.count() : 0);
        res.put("timestamp", new Date());
        return ResponseEntity.ok(res);
    }

    // Full State Sync Endpoint
    @GetMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncAll() {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("users", userRepository.findAll());
        payload.put("requirements", requirementRepository.findAll());
        payload.put("suites", testSuiteRepository.findAll());
        payload.put("testCases", testCaseRepository.findAll());
        payload.put("cycles", testCycleRepository.findAll());
        payload.put("executions", executionRepository.findAll());
        payload.put("defects", defectRepository.findAll());
        payload.put("logs", auditLogRepository.findTop50ByOrderByTimestampDesc());
        payload.put("reports", reportSnapshotRepository.findAllByOrderBySavedAtDesc());
        payload.put("signOff", releaseSignOffRepository.findById("CURRENT").orElse(null));
        return ResponseEntity.ok(payload);
    }

    // Users
    @GetMapping("/users")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    // Requirements Endpoints (Module 1)
    @GetMapping("/requirements")
    public List<Requirement> getAllRequirements() {
        return requirementRepository.findAll();
    }

    @PostMapping("/requirements")
    public Requirement createRequirement(@RequestBody Requirement req) {
        if (req.getId() == null || req.getId().isBlank()) {
            req.setId("REQ-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        return requirementRepository.save(req);
    }

    @PutMapping("/requirements/{id}")
    public ResponseEntity<Requirement> updateRequirement(@PathVariable String id, @RequestBody Requirement updates) {
        return requirementRepository.findById(id).map(existing -> {
            if (updates.getCode() != null) existing.setCode(updates.getCode());
            if (updates.getTitle() != null) existing.setTitle(updates.getTitle());
            if (updates.getModule() != null) existing.setModule(updates.getModule());
            if (updates.getDescription() != null) existing.setDescription(updates.getDescription());
            if (updates.getPriority() != null) existing.setPriority(updates.getPriority());
            if (updates.getStatus() != null) existing.setStatus(updates.getStatus());
            if (updates.getVersion() != null) existing.setVersion(updates.getVersion());
            return ResponseEntity.ok(requirementRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Test Suites Endpoints
    @GetMapping("/suites")
    public List<TestSuite> getAllSuites() {
        return testSuiteRepository.findAll();
    }

    @PostMapping("/suites")
    public TestSuite createSuite(@RequestBody TestSuite suite) {
        if (suite.getId() == null || suite.getId().isBlank()) {
            suite.setId("TS-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        return testSuiteRepository.save(suite);
    }

    // Test Cases Endpoints (Module 1)
    @GetMapping("/test-cases")
    public List<TestCase> getAllTestCases(@RequestParam(required = false) String level) {
        if (level != null && !level.isEmpty()) {
            return testCaseRepository.findByTestLevel(level);
        }
        return testCaseRepository.findAll();
    }

    @PostMapping("/test-cases")
    public TestCase createTestCase(@RequestBody TestCase tc) {
        if (tc.getId() == null || tc.getId().isBlank()) {
            tc.setId("TC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        return testCaseRepository.save(tc);
    }

    @PutMapping("/test-cases/{id}")
    public ResponseEntity<TestCase> updateTestCase(@PathVariable String id, @RequestBody TestCase tc) {
        return testCaseRepository.findById(id).map(existing -> {
            if (tc.getCode() != null) existing.setCode(tc.getCode());
            if (tc.getTitle() != null) existing.setTitle(tc.getTitle());
            if (tc.getDescription() != null) existing.setDescription(tc.getDescription());
            if (tc.getPreconditions() != null) existing.setPreconditions(tc.getPreconditions());
            if (tc.getExpectedResult() != null) existing.setExpectedResult(tc.getExpectedResult());
            if (tc.getTestLevel() != null) existing.setTestLevel(tc.getTestLevel());
            if (tc.getPriority() != null) existing.setPriority(tc.getPriority());
            if (tc.getStatus() != null) existing.setStatus(tc.getStatus());
            if (tc.getVersion() != null) existing.setVersion(tc.getVersion());
            if (tc.getRequirementId() != null) existing.setRequirementId(tc.getRequirementId());
            if (tc.getSuiteId() != null) existing.setSuiteId(tc.getSuiteId());
            if (tc.getSteps() != null && !tc.getSteps().isEmpty()) existing.setSteps(tc.getSteps());
            return ResponseEntity.ok(testCaseRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/test-cases/{id}")
    public ResponseEntity<Void> deleteTestCase(@PathVariable String id) {
        if (!testCaseRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        testCaseRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Test Cycles (Level Planner - Module 2)
    @GetMapping("/test-cycles")
    public List<TestCycle> getAllTestCycles() {
        return testCycleRepository.findAll();
    }

    @PostMapping("/test-cycles")
    public TestCycle createTestCycle(@RequestBody TestCycle cycle) {
        if (cycle.getId() == null || cycle.getId().isBlank()) {
            cycle.setId("CYC-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        return testCycleRepository.save(cycle);
    }

    @PutMapping("/test-cycles/{id}")
    public ResponseEntity<TestCycle> updateTestCycle(@PathVariable String id, @RequestBody TestCycle updates) {
        return testCycleRepository.findById(id).map(existing -> {
            if (updates.getTitle() != null) existing.setTitle(updates.getTitle());
            if (updates.getTestLevel() != null) existing.setTestLevel(updates.getTestLevel());
            if (updates.getEnvironment() != null) existing.setEnvironment(updates.getEnvironment());
            if (updates.getStatus() != null) existing.setStatus(updates.getStatus());
            if (updates.getStartDate() != null) existing.setStartDate(updates.getStartDate());
            if (updates.getCompletedDate() != null) existing.setCompletedDate(updates.getCompletedDate());
            if (updates.getPlannedBy() != null) existing.setPlannedBy(updates.getPlannedBy());
            return ResponseEntity.ok(testCycleRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Executions (Result Recorder - Module 2)
    @GetMapping("/executions")
    public List<TestExecution> getAllExecutions() {
        return executionRepository.findAll();
    }

    @PostMapping("/executions")
    public TestExecution recordExecution(@RequestBody TestExecution execution) {
        if (execution.getCycleId() != null && execution.getTestCaseId() != null) {
            List<TestExecution> existing = executionRepository.findByCycleIdAndTestCaseId(
                    execution.getCycleId(), execution.getTestCaseId());
            if (!existing.isEmpty()) {
                TestExecution target = existing.get(0);
                target.setStatus(execution.getStatus());
                target.setActualResult(execution.getActualResult());
                target.setNotes(execution.getNotes());
                target.setDurationSeconds(execution.getDurationSeconds());
                target.setExecutedBy(execution.getExecutedBy());
                target.setExecutedAt(execution.getExecutedAt());
                target.setDefectId(execution.getDefectId());
                return executionRepository.save(target);
            }
        }
        if (execution.getId() == null || execution.getId().isBlank()) {
            execution.setId("EXEC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        return executionRepository.save(execution);
    }

    // Defects (Defect Lifecycle - Module 3)
    @GetMapping("/defects")
    public List<Defect> getAllDefects(@RequestParam(required = false) String status, @RequestParam(required = false) String severity) {
        if (status != null && !status.isEmpty()) {
            return defectRepository.findByStatus(status);
        }
        if (severity != null && !severity.isEmpty()) {
            return defectRepository.findBySeverity(severity);
        }
        return defectRepository.findAll();
    }

    @PostMapping("/defects")
    public Defect createDefect(@RequestBody Defect defect) {
        if (defect.getId() == null || defect.getId().isBlank()) {
            defect.setId("DEF-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        }
        if (defect.getCode() == null || defect.getCode().isBlank()) {
            defect.setCode(defect.getId());
        }
        return defectRepository.save(defect);
    }

    @PutMapping("/defects/{id}")
    public ResponseEntity<Defect> updateDefect(@PathVariable String id, @RequestBody Defect updates) {
        return defectRepository.findById(id).map(existing -> {
            if (updates.getTitle() != null) existing.setTitle(updates.getTitle());
            if (updates.getDescription() != null) existing.setDescription(updates.getDescription());
            if (updates.getStepsToReproduce() != null) existing.setStepsToReproduce(updates.getStepsToReproduce());
            if (updates.getStatus() != null) {
                existing.setStatus(updates.getStatus());
                if ("FIXED".equals(updates.getStatus())) {
                    existing.setRetestPending(true);
                } else if ("VERIFIED_CLOSED".equals(updates.getStatus())) {
                    existing.setRetestPending(false);
                }
            }
            if (updates.getResolutionSummary() != null) existing.setResolutionSummary(updates.getResolutionSummary());
            if (updates.getAssignedTo() != null) existing.setAssignedTo(updates.getAssignedTo());
            if (updates.getSeverity() != null) existing.setSeverity(updates.getSeverity());
            if (updates.getPriority() != null) existing.setPriority(updates.getPriority());
            if (updates.getRetestPending() != null) existing.setRetestPending(updates.getRetestPending());
            return ResponseEntity.ok(defectRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Audit Logs
    @GetMapping("/logs")
    public List<AuditLog> getLogs() {
        return auditLogRepository.findTop50ByOrderByTimestampDesc();
    }

    @PostMapping("/logs")
    public AuditLog createLog(@RequestBody AuditLog log) {
        if (log.getId() == null || log.getId().isBlank()) {
            log.setId("LOG-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        return auditLogRepository.save(log);
    }

    // Report Snapshots
    @GetMapping("/reports")
    public List<ReportSnapshot> getReports() {
        return reportSnapshotRepository.findAllByOrderBySavedAtDesc();
    }

    @PostMapping("/reports")
    public ReportSnapshot saveReport(@RequestBody ReportSnapshot report) {
        if (report.getId() == null || report.getId().isBlank()) {
            report.setId("RPT-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        return reportSnapshotRepository.save(report);
    }

    @DeleteMapping("/reports/{id}")
    public ResponseEntity<Void> deleteReport(@PathVariable String id) {
        if (!reportSnapshotRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        reportSnapshotRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // Release Sign-Off
    @GetMapping("/sign-off")
    public ResponseEntity<ReleaseSignOff> getSignOff() {
        return ResponseEntity.ok(releaseSignOffRepository.findById("CURRENT").orElse(null));
    }

    @PostMapping("/sign-off")
    public ResponseEntity<ReleaseSignOff> setSignOff(@RequestBody(required = false) ReleaseSignOff signOff) {
        if (signOff == null || signOff.getStatus() == null) {
            releaseSignOffRepository.deleteById("CURRENT");
            return ResponseEntity.noContent().build();
        }
        signOff.setId("CURRENT");
        return ResponseEntity.ok(releaseSignOffRepository.save(signOff));
    }

    @DeleteMapping("/sign-off")
    public ResponseEntity<Void> clearSignOff() {
        if (releaseSignOffRepository.existsById("CURRENT")) {
            releaseSignOffRepository.deleteById("CURRENT");
        }
        return ResponseEntity.noContent().build();
    }

    // Reset Workspace Data (preserves user accounts)
    @PostMapping("/reset")
    public ResponseEntity<Map<String, String>> resetWorkspace() {
        executionRepository.deleteAll();
        defectRepository.deleteAll();
        testCaseRepository.deleteAll();
        testCycleRepository.deleteAll();
        testSuiteRepository.deleteAll();
        requirementRepository.deleteAll();
        reportSnapshotRepository.deleteAll();
        releaseSignOffRepository.deleteAll();
        auditLogRepository.deleteAll();
        return ResponseEntity.ok(Map.of("status", "RESET_COMPLETE"));
    }

    // Quality Metrics & Report Summary (Module 4)
    @GetMapping("/reports/metrics")
    public Map<String, Object> getQualityMetrics() {
        long totalTests = testCaseRepository.count();
        long totalExecs = executionRepository.count();
        long passCount = executionRepository.findAll().stream().filter(e -> "PASS".equalsIgnoreCase(e.getStatus())).count();
        long openDefects = defectRepository.findAll().stream().filter(d -> !"VERIFIED_CLOSED".equalsIgnoreCase(d.getStatus())).count();
        long criticalDefects = defectRepository.findAll().stream().filter(d -> "CRITICAL".equalsIgnoreCase(d.getSeverity()) && !"VERIFIED_CLOSED".equalsIgnoreCase(d.getStatus())).count();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalTests", totalTests);
        metrics.put("totalExecutions", totalExecs);
        metrics.put("passRate", totalExecs > 0 ? (passCount * 100.0) / totalExecs : 0.0);
        metrics.put("openDefects", openDefects);
        metrics.put("criticalDefects", criticalDefects);
        return metrics;
    }
}
