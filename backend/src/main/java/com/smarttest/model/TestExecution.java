package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "test_executions")
public class TestExecution {
    @Id
    private String id;
    private String cycleId;
    private String testCaseId;
    private String status; // PASS, FAIL, BLOCKED, SKIPPED
    @Column(length = 2000)
    private String actualResult;
    @Column(length = 2000)
    private String notes;
    private Integer durationSeconds;
    private String executedBy;
    private String executedAt;
    private String defectId;

    public TestExecution() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCycleId() { return cycleId; }
    public void setCycleId(String cycleId) { this.cycleId = cycleId; }
    public String getTestCaseId() { return testCaseId; }
    public void setTestCaseId(String testCaseId) { this.testCaseId = testCaseId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getActualResult() { return actualResult; }
    public void setActualResult(String actualResult) { this.actualResult = actualResult; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
    public String getExecutedBy() { return executedBy; }
    public void setExecutedBy(String executedBy) { this.executedBy = executedBy; }
    public String getExecutedAt() { return executedAt; }
    public void setExecutedAt(String executedAt) { this.executedAt = executedAt; }
    public String getDefectId() { return defectId; }
    public void setDefectId(String defectId) { this.defectId = defectId; }
}
