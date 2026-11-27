package com.smarttest.repository;

import com.smarttest.model.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface UserRepository extends JpaRepository<User, String> {}

@Repository
public interface RequirementRepository extends JpaRepository<Requirement, String> {
    List<Requirement> findByModule(String module);
}

@Repository
public interface TestSuiteRepository extends JpaRepository<TestSuite, String> {}

@Repository
public interface TestCaseRepository extends JpaRepository<TestCase, String> {
    List<TestCase> findByTestLevel(String testLevel);
    List<TestCase> findByRequirementId(String requirementId);
}

@Repository
public interface TestCycleRepository extends JpaRepository<TestCycle, String> {
    List<TestCycle> findByTestLevel(String testLevel);
}

@Repository
public interface TestExecutionRepository extends JpaRepository<TestExecution, String> {
    List<TestExecution> findByCycleId(String cycleId);
    List<TestExecution> findByTestCaseId(String testCaseId);
    List<TestExecution> findByCycleIdAndTestCaseId(String cycleId, String testCaseId);
}

@Repository
public interface DefectRepository extends JpaRepository<Defect, String> {
    List<Defect> findBySeverity(String severity);
    List<Defect> findByStatus(String status);
    List<Defect> findByAssignedTo(String assignedTo);
}

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, String> {
    List<AuditLog> findTop50ByOrderByTimestampDesc();
}

@Repository
public interface ReportSnapshotRepository extends JpaRepository<ReportSnapshot, String> {
    List<ReportSnapshot> findAllByOrderBySavedAtDesc();
}

@Repository
public interface ReleaseSignOffRepository extends JpaRepository<ReleaseSignOff, String> {}
