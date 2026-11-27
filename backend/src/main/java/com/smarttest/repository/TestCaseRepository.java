package com.smarttest.repository;

import com.smarttest.model.TestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TestCaseRepository extends JpaRepository<TestCase, String> {
    List<TestCase> findByTestLevel(String testLevel);
    List<TestCase> findByRequirementId(String requirementId);
}
