package com.smarttest.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.*;

import java.util.Map;

@Entity
@Table(name = "report_snapshots")
public class ReportSnapshot {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Id
    private String id;
    private String type;
    private String typeLabel;
    private String title;
    private String savedAt;
    private String savedBy;

    @JsonIgnore
    @Column(columnDefinition = "TEXT")
    private String payloadJson;

    public ReportSnapshot() {}

    @JsonProperty("data")
    public Map<String, Object> getData() {
        if (payloadJson == null || payloadJson.isBlank()) return null;
        try {
            return MAPPER.readValue(payloadJson, new TypeReference<>() {});
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("data")
    public void setData(Map<String, Object> data) {
        if (data == null) {
            this.payloadJson = null;
            return;
        }
        try {
            this.payloadJson = MAPPER.writeValueAsString(data);
        } catch (Exception e) {
            this.payloadJson = "{}";
        }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getTypeLabel() { return typeLabel; }
    public void setTypeLabel(String typeLabel) { this.typeLabel = typeLabel; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSavedAt() { return savedAt; }
    public void setSavedAt(String savedAt) { this.savedAt = savedAt; }
    public String getSavedBy() { return savedBy; }
    public void setSavedBy(String savedBy) { this.savedBy = savedBy; }
}
