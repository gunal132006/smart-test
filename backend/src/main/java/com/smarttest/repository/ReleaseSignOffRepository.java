package com.smarttest.repository;

import com.smarttest.model.ReleaseSignOff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReleaseSignOffRepository extends JpaRepository<ReleaseSignOff, String> {}
