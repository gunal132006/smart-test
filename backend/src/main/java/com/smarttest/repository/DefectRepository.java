package com.smarttest.repository;

import com.smarttest.model.Defect;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DefectRepository extends JpaRepository<Defect, String> {
    List<Defect> findBySeverity(String severity);
    List<Defect> findByStatus(String status);
    List<Defect> findByAssignedTo(String assignedTo);
}
