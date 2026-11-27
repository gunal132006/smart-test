// SmartTest Unified REST API Server
// Full implementation of all endpoints for the SmartTest Architecture
// Can be run with `node backend/server.js`

const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;

// Initial seed data
const db = {
  health: {
    status: 'UP',
    application: 'SmartTest Service (REST API)',
    version: '2.0',
    relationalStore: 'Active / Relational In-Memory Schema',
    timestamp: new Date().toISOString()
  },
  users: [
    { id: 'USR-01', name: 'System Admin', role: 'ADMIN', email: 'admin@smarttest.local', avatar: 'SA', title: 'System Administrator & Governance' },
    { id: 'USR-02', name: 'Test Manager', role: 'TEST_MANAGER', email: 'manager@smarttest.local', avatar: 'TM', title: 'QA Lead & Release Sign-Off' },
    { id: 'USR-03', name: 'QA Tester', role: 'TESTER', email: 'tester@smarttest.local', avatar: 'QT', title: 'Test Design & Execution' },
    { id: 'USR-04', name: 'Developer', role: 'DEVELOPER', email: 'developer@smarttest.local', avatar: 'DV', title: 'Defect Triage & Code Fixes' }
  ],
  requirements: [
    { id: 'REQ-001', code: 'REQ-01', title: 'User Authentication & Role-Based Access Control', module: 'Authentication', description: 'Enforce JWT/Session authentication with explicit role segregation.', priority: 'HIGH', status: 'ACTIVE', version: '1.2' },
    { id: 'REQ-002', code: 'REQ-02', title: 'Test Case Design & Versioning', module: 'Test Management', description: 'Author test cases with preconditions, steps, expected results, priority, and immutable version increments.', priority: 'HIGH', status: 'ACTIVE', version: '1.0' },
    { id: 'REQ-003', code: 'REQ-03', title: 'Requirement-to-Test Traceability Matrix (RTM)', module: 'Traceability', description: 'Bi-directional links between business requirements and verification test cases with coverage calculation.', priority: 'CRITICAL', status: 'ACTIVE', version: '1.1' },
    { id: 'REQ-004', code: 'REQ-04', title: 'Level-Wise Test Execution Engine', module: 'Execution', description: 'Organize test runs strictly by level: Unit, Integration, System, and Acceptance (UAT).', priority: 'CRITICAL', status: 'ACTIVE', version: '1.0' },
    { id: 'REQ-005', code: 'REQ-05', title: 'Automated Defect Dispatching on Failure', module: 'Defect Tracking', description: 'Automatically triggers defect report pre-populated with test logs when test fails.', priority: 'HIGH', status: 'ACTIVE', version: '1.0' },
    { id: 'REQ-006', code: 'REQ-06', title: 'Defect Lifecycle & Retest Verification', module: 'Defect Tracking', description: 'Full state machine from NEW to VERIFIED_CLOSED with re-testing workflow.', priority: 'HIGH', status: 'ACTIVE', version: '1.0' },
    { id: 'REQ-007', code: 'REQ-07', title: 'Live Quality Analytics & Reporting Dashboard', module: 'Reporting', description: 'Executive quality KPIs, pass rates, defect density, RTM coverage and export options.', priority: 'MEDIUM', status: 'ACTIVE', version: '1.0' },
    { id: 'REQ-008', code: 'REQ-08', title: 'Cost-Cognizant Regression Prioritization & Defect Prediction', module: 'AI & Research', description: 'Algorithms for test prioritization and empirical defect risk classification.', priority: 'HIGH', status: 'ACTIVE', version: '2.0' }
  ],
  testCases: [
    { id: 'TC-001', title: 'Validate Admin Role Elevation with Correct Credentials', requirementId: 'REQ-001', testLevel: 'UNIT', priority: 'P1_CRITICAL', version: '1.0', status: 'APPROVED', executionStatus: 'PASSED' },
    { id: 'TC-002', title: 'Verify RTM Bi-Directional Hyperlinking Integrity', requirementId: 'REQ-003', testLevel: 'INTEGRATION', priority: 'P1_CRITICAL', version: '1.1', status: 'APPROVED', executionStatus: 'PASSED' },
    { id: 'TC-003', title: 'Verify Defect Auto-Dispatch on Execution Failure', requirementId: 'REQ-005', testLevel: 'INTEGRATION', priority: 'P2_HIGH', version: '1.0', status: 'APPROVED', executionStatus: 'FAILED' },
    { id: 'TC-004', title: 'End-to-End Test Cycle Execution and Report Sign-off', requirementId: 'REQ-007', testLevel: 'SYSTEM', priority: 'P1_CRITICAL', version: '1.0', status: 'APPROVED', executionStatus: 'PASSED' },
    { id: 'TC-005', title: 'UAT Sign-off by QA Lead & Test Manager', requirementId: 'REQ-007', testLevel: 'ACCEPTANCE', priority: 'P1_CRITICAL', version: '1.0', status: 'APPROVED', executionStatus: 'PASSED' }
  ],
  testCycles: [
    { id: 'CYC-01', name: 'Sprint 24 Unit Smoke Verification', testLevel: 'UNIT', status: 'COMPLETED', environment: 'Dev In-Memory', passRate: 100 },
    { id: 'CYC-02', name: 'Integration & API Traceability Sweep', testLevel: 'INTEGRATION', status: 'IN_PROGRESS', environment: 'Staging Rest API', passRate: 75 },
    { id: 'CYC-03', name: 'System E2E Regression Pass', testLevel: 'SYSTEM', status: 'PENDING', environment: 'Staging Clustered', passRate: 0 },
    { id: 'CYC-04', name: 'UAT Production Mirror Quality Gate Review', testLevel: 'ACCEPTANCE', status: 'PENDING', environment: 'Production Mirror', passRate: 0 }
  ],
  defects: [
    { id: 'DEF-001', title: 'Token timeout not expiring after 15m in Session Manager', testCaseId: 'TC-003', severity: 'S2_MAJOR', priority: 'P1_HIGH', status: 'IN_PROGRESS', assignee: 'Developer', reporter: 'QA Tester' },
    { id: 'DEF-002', title: 'CSV Export encoding mismatch on UTF-8 special characters', testCaseId: 'TC-004', severity: 'S3_MINOR', priority: 'P3_LOW', status: 'FIXED', assignee: 'Developer', reporter: 'Test Manager' }
  ],
  executions: [
    { id: 'EX-001', testCaseId: 'TC-001', testCycleId: 'CYC-01', status: 'PASSED', tester: 'QA Tester', durationSeconds: 24, timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 'EX-002', testCaseId: 'TC-002', testCycleId: 'CYC-02', status: 'PASSED', tester: 'QA Tester', durationSeconds: 41, timestamp: new Date(Date.now() - 1800000).toISOString() },
    { id: 'EX-003', testCaseId: 'TC-003', testCycleId: 'CYC-02', status: 'FAILED', tester: 'QA Tester', durationSeconds: 62, timestamp: new Date(Date.now() - 900000).toISOString() }
  ]
};

function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  res.setHeader('Content-Type', 'application/json');

  // Health
  if (pathname === '/api/v1/health') {
    db.health.timestamp = new Date().toISOString();
    res.writeHead(200);
    res.end(JSON.stringify(db.health));
    return;
  }

  // Sync endpoint (dumps all relational tables for frontend)
  if (pathname === '/api/v1/sync') {
    res.writeHead(200);
    res.end(JSON.stringify({
      users: db.users,
      requirements: db.requirements,
      testCases: db.testCases,
      cycles: db.testCycles,
      defects: db.defects,
      executions: db.executions
    }));
    return;
  }

  // Metrics Endpoint
  if (pathname === '/api/v1/reports/metrics') {
    const totalTests = db.testCases.length;
    const totalExecutions = db.executions.length;
    const passedExecutions = db.executions.filter(e => e.status === 'PASSED').length;
    const passRate = totalExecutions > 0 ? Math.round((passedExecutions / totalExecutions) * 100) : 100;
    const openDefects = db.defects.filter(d => d.status !== 'VERIFIED_CLOSED').length;
    const criticalDefects = db.defects.filter(d => d.severity === 'S1_CRITICAL').length;

    res.writeHead(200);
    res.end(JSON.stringify({
      totalTests,
      totalExecutions,
      passRate,
      openDefects,
      criticalDefects
    }));
    return;
  }

  // Requirements
  if (pathname === '/api/v1/requirements') {
    if (req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(db.requirements));
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const newReq = {
        id: body.id || `REQ-${String(db.requirements.length + 1).padStart(3, '0')}`,
        code: body.code || `REQ-${String(db.requirements.length + 1).padStart(2, '0')}`,
        title: body.title || 'Untitled Requirement',
        module: body.module || 'General',
        description: body.description || '',
        priority: body.priority || 'MEDIUM',
        status: body.status || 'ACTIVE',
        version: body.version || '1.0'
      };
      db.requirements.push(newReq);
      res.writeHead(201);
      res.end(JSON.stringify(newReq));
      return;
    }
  }

  // Test Cases
  if (pathname === '/api/v1/test-cases') {
    if (req.method === 'GET') {
      const level = parsedUrl.query.level;
      const list = level ? db.testCases.filter(t => t.testLevel === level.toUpperCase()) : db.testCases;
      res.writeHead(200);
      res.end(JSON.stringify(list));
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const newTc = {
        id: body.id || `TC-${String(db.testCases.length + 1).padStart(3, '0')}`,
        title: body.title || 'Untitled Test Case',
        requirementId: body.requirementId || 'REQ-001',
        testLevel: body.testLevel || 'SYSTEM',
        priority: body.priority || 'P2_HIGH',
        version: '1.0',
        status: 'APPROVED',
        executionStatus: 'NOT_RUN'
      };
      db.testCases.push(newTc);
      res.writeHead(201);
      res.end(JSON.stringify(newTc));
      return;
    }
  }

  // Test Cycles
  if (pathname === '/api/v1/test-cycles') {
    if (req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(db.testCycles));
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const newCycle = {
        id: body.id || `CYC-${String(db.testCycles.length + 1).padStart(2, '0')}`,
        name: body.name || 'New Cycle',
        testLevel: body.testLevel || 'SYSTEM',
        status: 'PENDING',
        environment: body.environment || 'Staging',
        passRate: 0
      };
      db.testCycles.push(newCycle);
      res.writeHead(201);
      res.end(JSON.stringify(newCycle));
      return;
    }
  }

  // Executions
  if (pathname === '/api/v1/executions') {
    if (req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(db.executions));
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const newExec = {
        id: body.id || `EX-${String(db.executions.length + 1).padStart(3, '0')}`,
        testCaseId: body.testCaseId,
        testCycleId: body.testCycleId,
        status: body.status || 'PASSED',
        tester: body.tester || 'QA Tester',
        durationSeconds: body.durationSeconds || 15,
        timestamp: new Date().toISOString()
      };
      db.executions.push(newExec);
      // Update test case status
      const tc = db.testCases.find(t => t.id === newExec.testCaseId);
      if (tc) tc.executionStatus = newExec.status;
      res.writeHead(201);
      res.end(JSON.stringify(newExec));
      return;
    }
  }

  // Defects
  if (pathname === '/api/v1/defects') {
    if (req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(db.defects));
      return;
    }
    if (req.method === 'POST') {
      const body = await readBody(req);
      const newDefect = {
        id: body.id || `DEF-${String(db.defects.length + 1).padStart(3, '0')}`,
        title: body.title || 'Untitled Defect',
        testCaseId: body.testCaseId || 'TC-001',
        severity: body.severity || 'S2_MAJOR',
        priority: body.priority || 'P2_HIGH',
        status: 'NEW',
        assignee: body.assignee || 'Developer',
        reporter: body.reporter || 'Test Manager',
        createdAt: new Date().toISOString()
      };
      db.defects.push(newDefect);
      res.writeHead(201);
      res.end(JSON.stringify(newDefect));
      return;
    }
  }

  // Users
  if (pathname === '/api/v1/users') {
    res.writeHead(200);
    res.end(JSON.stringify(db.users));
    return;
  }

  // Catch-all
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Endpoint not found', path: pathname }));
});

server.listen(PORT, () => {
  console.log(`SmartTest REST API service running on http://localhost:${PORT}`);
  console.log(`Health endpoint: http://localhost:${PORT}/api/v1/health`);
  console.log(`Sync endpoint: http://localhost:${PORT}/api/v1/sync`);
});
