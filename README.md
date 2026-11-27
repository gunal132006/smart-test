# SmartTest: Software Testing and Defect Management System

[![Status](https://img.shields.io/badge/Status-Production_Ready-emerald.svg)](#)
[![Stack](https://img.shields.io/badge/Stack-React_19_+_Spring_Boot-blue.svg)](#)

A unified web platform uniting **test case design**, **level-wise test execution**, **defect tracking**, and **live quality reporting** into one traceable system. Replaces scattered spreadsheets and fragmented bug trackers with a single shared relational architecture.

---

## 👥 Project Engineering Team

- **GOKUL D** (Reg No: `192921212`) — Lead System Architect & Administrator
- **GUNAL S** (Reg No: `192421198`) — QA Lead & Test Manager
- **MOHAMED ARSHAL K** (Reg No: `192421172`) — Senior QA Automation Tester
- **P VENKATA SAI PRADEEP REDDY** (Reg No: `192311364`) — Full Stack & Backend Developer

---

## 🎯 Architecture Diagram (Slide 7)

```
+-------------------------------------------------------------------------+
|                                 USERS                                   |
|       Test Manager   |   QA Tester   |   Developer   |   Admin          |
+-------------------------------------------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                           PRESENTATION LAYER                            |
|    Web Dashboard (UI)   |   Forms & Test Editor   |   Reports & RTM     |
|              (React / React Native for Web + Tailwind CSS)              |
+-------------------------------------------------------------------------+
                                     |  REST APIs (HTTP / JSON)
                                     v
+-------------------------------------------------------------------------+
|                           APPLICATION LAYER                             |
|  Test Case Mgmt  |  Level Execution Engine  |  Defect Tracking  | RTM   |
|                   (Java Spring Boot 3.x REST Services)                  |
+-------------------------------------------------------------------------+
                                     |  JPA / Hibernate
                                     v
+-------------------------------------------------------------------------+
|                              DATA LAYER                                 |
|  Test Cases   |   Executions   |   Defects   |   Users   |   Reports    |
|                (Shared Relational Database / H2 / PostgreSQL)           |
+-------------------------------------------------------------------------+
```

---

## 📦 Core Modules Implemented (Slides 11 – 14)

### Module 1: Test Case Management & Design
- **Traceability Matrix (RTM)**: Bi-directional linkage between business requirements and verification test cases with coverage calculation.
- **Test Case Authoring**: Step-by-step actions, preconditions, expected outcomes, priority levels, and category tagging.
- **Versioning**: Automatic immutable version increments (`v1.0` -> `v1.1`) upon editing to preserve test history.
- **Suites Grouping**: Logical categorization (Smoke & Security, Core Execution, Defect Triage, Database Persistence, Acceptance).

### Module 2: Test Execution & Level Management
- **Level Planner**: Organize test cycles strictly by testing level:
  1. *Unit Testing*
  2. *Integration Testing*
  3. *System Testing*
  4. *Acceptance Testing (UAT)*
- **Interactive Test Runner**: Real-time execution with active stopwatch timer, PASS, FAIL, BLOCKED, and SKIPPED controls.
- **Automated Defect Dispatching**: When a test fails, the system automatically triggers a defect report pre-populated with test details, steps, and expected vs actual outcomes.
- **Result Recorder**: Persistent logging of execution durations, tester notes, and timestamps.

### Module 3: Defect Tracking and Management
- **Severity & Priority Matrix**: S1 Critical, S2 Major, S3 Minor, S4 Trivial; P1 Immediate to P4 Low.
- **Lifecycle State Machine**: `NEW` -> `ASSIGNED` -> `IN_PROGRESS` -> `FIXED` -> `RETEST` -> `VERIFIED_CLOSED` (or `REOPENED`).
- **Interactive Kanban & Table Views**: Triage defects, assign to developers, record code fixes and commit notes.
- **Retest Verification Queue**: One-click re-testing flow that opens failed test cases back in the Test Runner.

### Module 4: Dashboard, Monitoring & Quality Reporting
- **Real-Time KPIs**: Pass rate %, Traceability coverage %, Open bugs count, Critical blocker count.
- **Interactive Visualizations**: SVG donut chart for execution outcomes, level-wise progress bars, defect severity breakdown.
- **Exportable Reports**:
  - *Executive Release Sign-Off Report* (Quality gates and formal sign-off)
  - *Requirements Traceability Matrix (RTM)* (Export to CSV / Print to PDF)
  - *Defect Analysis & Density Report* (Export to CSV / Print to PDF)
  - *Level-Wise Testing Summary*

### 🔬 Research Enhancements (Slides 4 & 18)
- **Empirical Defect Prediction**: Logistic risk classifier calculating defect probability for software modules based on LOC, McCabe Cyclomatic Complexity, and Code Churn (*Matloob et al. 2021 & Li et al. 2025*).
- **Cost-Cognizant Test Case Prioritization**: Prioritizes regression test vectors by fault-detection severity weight divided by execution cost (*Ahmed et al. 2022 PLoS ONE*).

---

## 🚀 Quick Start Guide

### 1. Run the Web Application Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

The frontend will start instantly at:
👉 **`http://localhost:5173`**

### 2. Run the Java Spring Boot Backend (Optional)

```bash
cd backend
mvn spring-boot:run
```

- **REST API Base URL**: `http://localhost:8080/api/v1`
- **H2 Database Web Console**: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:mem:smarttestdb`, User: `sa`, Password: `password`)

*(Note: If Maven is not installed, the web app operates with a built-in persistent relational store and can also connect to `node backend/server.js` on port 8080).*

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Tailwind CSS v4, Lucide Icons, Vite
- **Backend**: Java 17+, Spring Boot 3.x, Spring Web MVC, Spring Data JPA, H2 Relational Database
- **Architecture**: Role-Based Access Control (RBAC), bi-directional RTM, RESTful API
