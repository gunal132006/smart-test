package com.smarttest.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {
    @Id
    private String id;
    private String name;
    private String regNo;
    private String role; // TEST_MANAGER, TESTER, DEVELOPER, ADMIN
    private String email;
    private String avatar;
    private String title;

    public User() {}
    public User(String id, String name, String regNo, String role, String email, String avatar, String title) {
        this.id = id; this.name = name; this.regNo = regNo; this.role = role; this.email = email; this.avatar = avatar; this.title = title;
    }
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getRegNo() { return regNo; }
    public void setRegNo(String regNo) { this.regNo = regNo; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
}
