package com.smarttest.repository;

import com.smarttest.model.TestExecution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TestExecutionRepository extends JpaRepository<TestExecution, String> {
    List<TestExecution> findByCycleId(String cycleId);
    List<TestExecution> findByTestCaseId(String testCaseId);
    List<TestExecution> findByCycleIdAndTestCaseId(String cycleId, String testCaseId);
}
