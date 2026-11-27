package com.smarttest.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "test_cases")
public class TestCase {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Id
    private String id;
    private String code;
    private String title;
    @Column(length = 2000)
    private String description;
    @Column(length = 1000)
    private String preconditions;
    @Column(length = 1000)
    private String expectedResult;
    private String testLevel; // UNIT, INTEGRATION, SYSTEM, ACCEPTANCE
    private String priority;  // CRITICAL, HIGH, MEDIUM, LOW
    private String status;    // ACTIVE, DRAFT, OBSOLETE
    private String version;   // 1.0, 1.1...
    private String requirementId;
    private String suiteId;
    private String author;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String stepsJson;

    public TestCase() {}

    @JsonProperty("steps")
    public List<Map<String, Object>> getSteps() {
        if (stepsJson == null || stepsJson.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return MAPPER.readValue(stepsJson, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    @JsonProperty("steps")
    public void setSteps(List<Map<String, Object>> steps) {
        if (steps == null) {
            this.stepsJson = null;
            return;
        }
        try {
            this.stepsJson = MAPPER.writeValueAsString(steps);
        } catch (Exception e) {
            this.stepsJson = "[]";
        }
    }

    public String getStepsJson() { return stepsJson; }
    public void setStepsJson(String stepsJson) { this.stepsJson = stepsJson; }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPreconditions() { return preconditions; }
    public void setPreconditions(String preconditions) { this.preconditions = preconditions; }
    public String getExpectedResult() { return expectedResult; }
    public void setExpectedResult(String expectedResult) { this.expectedResult = expectedResult; }
    public String getTestLevel() { return testLevel; }
    public void setTestLevel(String testLevel) { this.testLevel = testLevel; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
    public String getRequirementId() { return requirementId; }
    public void setRequirementId(String requirementId) { this.requirementId = requirementId; }
    public String getSuiteId() { return suiteId; }
    public void setSuiteId(String suiteId) { this.suiteId = suiteId; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
}
