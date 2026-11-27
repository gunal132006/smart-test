package com.smarttest.model;

import jakarta.persistence.*;

@Entity
@Table(name = "release_sign_off")
public class ReleaseSignOff {
    @Id
    private String id = "CURRENT";
    private String status;
    @Column(name = "signed_by")
    private String by;
    private String role;
    private String at;
    @Column(length = 2000)
    private String notes;

    public ReleaseSignOff() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getBy() { return by; }
    public void setBy(String by) { this.by = by; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getAt() { return at; }
    public void setAt(String at) { this.at = at; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
