package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "requirements")
public class Requirement {
    @Id
    private String id;
    private String code;
    private String title;
    private String module;
    @Column(length = 2000)
    private String description;
    private String priority;
    private String status;
    private String version;

    public Requirement() {}
    public Requirement(String id, String code, String title, String module, String description, String priority, String status, String version) {
        this.id = id; this.code = code; this.title = title; this.module = module; this.description = description; this.priority = priority; this.status = status; this.version = version;
    }
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getModule() { return module; }
    public void setModule(String module) { this.module = module; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getVersion() { return version; }
    public void setVersion(String version) { this.version = version; }
}
