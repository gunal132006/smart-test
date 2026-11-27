package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "test_cycles")
public class TestCycle {
    @Id
    private String id;
    private String title;
    private String testLevel; // UNIT, INTEGRATION, SYSTEM, ACCEPTANCE
    private String environment;
    private String status;    // PLANNED, IN_PROGRESS, COMPLETED
    private String startDate;
    private String completedDate;
    private String plannedBy;

    public TestCycle() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTestLevel() { return testLevel; }
    public void setTestLevel(String testLevel) { this.testLevel = testLevel; }
    public String getEnvironment() { return environment; }
    public void setEnvironment(String environment) { this.environment = environment; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }
    public String getCompletedDate() { return completedDate; }
    public void setCompletedDate(String completedDate) { this.completedDate = completedDate; }
    public String getPlannedBy() { return plannedBy; }
    public void setPlannedBy(String plannedBy) { this.plannedBy = plannedBy; }
}
