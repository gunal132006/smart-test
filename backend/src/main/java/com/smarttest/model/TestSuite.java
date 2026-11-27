package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "test_suites")
public class TestSuite {
    @Id
    private String id;
    private String name;
    @Column(length = 1000)
    private String description;
    private String module;

    public TestSuite() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getModule() { return module; }
    public void setModule(String module) { this.module = module; }
}
