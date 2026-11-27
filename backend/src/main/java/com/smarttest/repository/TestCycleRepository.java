package com.smarttest.repository;

import com.smarttest.model.TestCycle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TestCycleRepository extends JpaRepository<TestCycle, String> {
    List<TestCycle> findByTestLevel(String testLevel);
}
