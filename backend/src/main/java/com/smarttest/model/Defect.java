package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "defects")
public class Defect {
    @Id
    private String id;
    private String code;
    private String title;
    @Column(length = 2000)
    private String description;
    @Column(length = 2000)
    private String stepsToReproduce;
    private String severity; // CRITICAL, MAJOR, MINOR, TRIVIAL
    private String priority; // P1, P2, P3, P4
    private String status;   // NEW, ASSIGNED, IN_PROGRESS, FIXED, RETEST, VERIFIED_CLOSED, REOPENED
    private String testCaseId;
    private String requirementId;
    private String testCycleId;
    private String testLevel;
    private String reportedBy;
    private String assignedTo;
    private String createdAt;
    @Column(length = 2000)
    private String resolutionSummary;
    private Boolean retestPending;

    public Defect() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getStepsToReproduce() { return stepsToReproduce; }
    public void setStepsToReproduce(String stepsToReproduce) { this.stepsToReproduce = stepsToReproduce; }
    public String getSeverity() { return severity; }
    public void setSeverity(String severity) { this.severity = severity; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getTestCaseId() { return testCaseId; }
    public void setTestCaseId(String testCaseId) { this.testCaseId = testCaseId; }
    public String getRequirementId() { return requirementId; }
    public void setRequirementId(String requirementId) { this.requirementId = requirementId; }
    public String getTestCycleId() { return testCycleId; }
    public void setTestCycleId(String testCycleId) { this.testCycleId = testCycleId; }
    public String getTestLevel() { return testLevel; }
    public void setTestLevel(String testLevel) { this.testLevel = testLevel; }
    public String getReportedBy() { return reportedBy; }
    public void setReportedBy(String reportedBy) { this.reportedBy = reportedBy; }
    public String getAssignedTo() { return assignedTo; }
    public void setAssignedTo(String assignedTo) { this.assignedTo = assignedTo; }
    public String getCreatedAt() { return createdAt; }
    public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    public String getResolutionSummary() { return resolutionSummary; }
    public void setResolutionSummary(String resolutionSummary) { this.resolutionSummary = resolutionSummary; }
    public Boolean getRetestPending() { return retestPending; }
    public void setRetestPending(Boolean retestPending) { this.retestPending = retestPending; }
}
