package com.smarttest.repository;

import com.smarttest.model.ReportSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ReportSnapshotRepository extends JpaRepository<ReportSnapshot, String> {
    List<ReportSnapshot> findAllByOrderBySavedAtDesc();
}
