/* ============================================================================
   FPA AI — Risk & Controls Studio · sample dataset
   Company: SAPBDC Consulting LLC — a US-based entity (Delaware).
   All amounts in USD. Deterministic sample data; no Math.random().
   ========================================================================== */
window.RCD = (function () {
  'use strict';

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967296;
  }

  var D = {};
  D.hash = hash;
  D.months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  D.quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  D.fy = 2026;
  D.todayLong = '5 November 2026';

  D.org = {
    name: 'SAPBDC Consulting LLC',
    entityType: 'US-based entity · Delaware limited liability company',
    hq: 'Wilmington, Delaware · United States',
    reportingCurrency: 'USD',
    fiscalYear: 'FY2026 (calendar year, Jan–Dec)'
  };

  D.entities = [
    { id: 'all', code: 'GROUP', name: 'Group consolidated', short: 'Group', weight: 1.00, region: 'Global' },
    { id: 'us', code: 'SBC-US', name: 'SAPBDC Consulting LLC (US HQ)', short: 'United States', weight: 0.56, region: 'North America' },
    { id: 'ca', code: 'SBC-CA', name: 'SAPBDC Consulting Canada Ltd.', short: 'Canada', weight: 0.13, region: 'North America' },
    { id: 'uk', code: 'SBC-UK', name: 'SAPBDC Consulting UK Ltd.', short: 'United Kingdom', weight: 0.20, region: 'EMEA' },
    { id: 'in', code: 'SBC-IN', name: 'SAPBDC Consulting India Pvt Ltd.', short: 'India', weight: 0.06, region: 'APAC' },
    { id: 'ae', code: 'SBC-AE', name: 'SAPBDC Consulting Middle East FZE', short: 'Middle East', weight: 0.05, region: 'EMEA' }
  ];

  D.policy = {
    riskAppetiteScore: 50,
    limitWarning: 0.85,
    covenantHeadroomMin: 0.15,
    controlPassTarget: 0.95,
    approvalSlaDays: 5,
    sodExceptionsLimit: 0,
    reviewCadence: 'Monthly risk committee · quarterly board audit review'
  };

  /* --------------------------------------------------------- counterparties -- */
  D.counterparties = [
    { id: 'CP-01', name: 'First Meridian Bank', type: 'Bank', entity: 'us', exposure: 42000000, limit: 60000000, rating: 'A', tenor: 'On demand', product: 'Operating deposits', owner: 'Treasury' },
    { id: 'CP-02', name: 'Atlantic Trust', type: 'Bank', entity: 'us', exposure: 28000000, limit: 35000000, rating: 'A+', tenor: 'On demand', product: 'Money market', owner: 'Treasury' },
    { id: 'CP-03', name: 'Northbridge Bank', type: 'Bank', entity: 'uk', exposure: 18000000, limit: 25000000, rating: 'A', tenor: 'On demand', product: 'Operating deposits', owner: 'Treasury' },
    { id: 'CP-04', name: 'Maple Financial', type: 'Bank', entity: 'ca', exposure: 9000000, limit: 15000000, rating: 'AA-', tenor: '30 days', product: 'Term deposit', owner: 'Treasury' },
    { id: 'CP-05', name: 'Emirates Trade Bank', type: 'Bank', entity: 'ae', exposure: 7800000, limit: 10000000, rating: 'A-', tenor: 'On demand', product: 'Operating deposits', owner: 'Treasury' },
    { id: 'CP-06', name: 'HDFC Corporate', type: 'Bank', entity: 'in', exposure: 4200000, limit: 8000000, rating: 'AAA', tenor: 'On demand', product: 'Operating deposits', owner: 'Treasury' },
    { id: 'CP-07', name: 'Meridian Health Systems', type: 'Customer', entity: 'us', exposure: 3450000, limit: 4200000, rating: 'A', tenor: 'Net 45', product: 'Trade receivable', owner: 'Credit' },
    { id: 'CP-08', name: 'Helix Biotech', type: 'Customer', entity: 'us', exposure: 1720000, limit: 1900000, rating: 'BB', tenor: 'Net 60', product: 'Trade receivable', owner: 'Credit' },
    { id: 'CP-09', name: 'Orbit Media', type: 'Customer', entity: 'us', exposure: 1420000, limit: 1500000, rating: 'B+', tenor: 'Net 30', product: 'Trade receivable', owner: 'Credit' },
    { id: 'CP-10', name: 'CloudCore Infrastructure', type: 'Supplier', entity: 'us', exposure: 3900000, limit: 5000000, rating: 'A', tenor: 'Net 30', product: 'Cloud services', owner: 'Procurement' },
    { id: 'CP-11', name: 'TalentBridge Partners', type: 'Supplier', entity: 'us', exposure: 3200000, limit: 4000000, rating: 'BBB', tenor: 'Net 60', product: 'Subcontractors', owner: 'Procurement' },
    { id: 'CP-12', name: 'EUR/USD rolling hedge', type: 'FX', entity: 'uk', exposure: 12000000, limit: 20000000, rating: 'n/a', tenor: 'Rolling 6m', product: 'FX forward', owner: 'Treasury' }
  ];

  /* -------------------------------------------------------------- covenants -- */
  D.covenants = [
    { id: 'COV-01', name: 'Net leverage', facility: 'Revolving credit facility', entity: 'all', direction: 'max', threshold: 3.5, actual: 2.4, unit: 'x', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'Group Treasurer' },
    { id: 'COV-02', name: 'Interest cover', facility: 'Revolving credit facility', entity: 'all', direction: 'min', threshold: 4.0, actual: 5.8, unit: 'x', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'Group Treasurer' },
    { id: 'COV-03', name: 'Debt service cover', facility: 'Term loan', entity: 'all', direction: 'min', threshold: 1.25, actual: 1.86, unit: 'x', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'Group Treasurer' },
    { id: 'COV-04', name: 'Current ratio', facility: 'Working capital line', entity: 'us', direction: 'min', threshold: 1.2, actual: 1.38, unit: 'x', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'US Controller' },
    { id: 'COV-05', name: 'Tangible net worth', facility: 'Term loan', entity: 'all', direction: 'min', threshold: 60, actual: 78.4, unit: '$M', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'Group Treasurer' },
    { id: 'COV-06', name: 'Capital expenditure', facility: 'Capex facility', entity: 'uk', direction: 'max', threshold: 18, actual: 14.2, unit: '$M', testDate: '31 Dec 2026', frequency: 'Quarterly', owner: 'UK Finance Director' },
    { id: 'COV-07', name: 'Minimum liquidity', facility: 'Revolving credit facility', entity: 'all', direction: 'min', threshold: 25, actual: 41.6, unit: '$M', testDate: '31 Dec 2026', frequency: 'Monthly', owner: 'Group Treasurer' }
  ];
  D.covenantTrend = {
    labels: ['Q2 25', 'Q3 25', 'Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26e'],
    leverage: [2.62, 2.55, 2.49, 2.44, 2.42, 2.41, 2.40],
    threshold: 3.5
  };

  /* -------------------------------------------------------------- approvals -- */
  D.approvals = [
    { id: 'AP-2401', title: 'CloudCore master services renewal', type: 'Vendor contract', entity: 'us', requestor: 'R. Nair', department: 'Technology', amount: 4800000, ageDays: 6, risk: 'High', approver: 'CFO', sod: false, submitted: '30 Oct 2026' },
    { id: 'AP-2402', title: 'TalentBridge subcontractor extension', type: 'Vendor contract', entity: 'us', requestor: 'K. Russo', department: 'Delivery', amount: 3100000, ageDays: 9, risk: 'High', approver: 'COO', sod: false, submitted: '27 Oct 2026' },
    { id: 'AP-2403', title: 'Helios data licence uplift', type: 'Software renewal', entity: 'uk', requestor: 'S. Patel', department: 'Data', amount: 2400000, ageDays: 3, risk: 'Medium', approver: 'CFO', sod: false, submitted: '2 Nov 2026' },
    { id: 'AP-2404', title: 'Orbit Media discount override', type: 'Commercial exception', entity: 'us', requestor: 'K. Russo', department: 'Sales', amount: 900000, ageDays: 11, risk: 'High', approver: 'CFO', sod: true, submitted: '25 Oct 2026' },
    { id: 'AP-2405', title: 'Dune Hospitality receivable write-off', type: 'Write-off', entity: 'ae', requestor: 'A. Haddad', department: 'Finance', amount: 620000, ageDays: 4, risk: 'High', approver: 'CFO', sod: false, submitted: '1 Nov 2026' },
    { id: 'AP-2406', title: 'Marketing spend reallocation', type: 'Budget transfer', entity: 'ca', requestor: 'M. Chen', department: 'Marketing', amount: 1300000, ageDays: 2, risk: 'Low', approver: 'COO', sod: false, submitted: '3 Nov 2026' },
    { id: 'AP-2407', title: 'Gulf facilities emergency works', type: 'Purchase order', entity: 'ae', requestor: 'A. Haddad', department: 'Facilities', amount: 450000, ageDays: 8, risk: 'Medium', approver: 'COO', sod: false, submitted: '28 Oct 2026' },
    { id: 'AP-2408', title: 'Helix Biotech credit limit increase', type: 'Credit approval', entity: 'us', requestor: 'J. Alvarez', department: 'Credit', amount: 1900000, ageDays: 5, risk: 'Medium', approver: 'CFO', sod: true, submitted: '31 Oct 2026' }
  ];

  /* --------------------------------------------------------------- controls -- */
  D.controls = [
    { id: 'CTRL-01', name: 'Revenue recognition review', area: 'Finance', entity: 'all', owner: 'Group Controller', frequency: 'Monthly', lastTest: 'Oct 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-02', name: 'Bank reconciliation', area: 'Treasury', entity: 'all', owner: 'Group Treasurer', frequency: 'Monthly', lastTest: 'Oct 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-03', name: 'Vendor master change review', area: 'Procurement', entity: 'us', owner: 'Procurement Lead', frequency: 'Quarterly', lastTest: 'Sep 2026', result: 'Partial', evidence: 'Partial', issues: 2, severity: 'Medium' },
    { id: 'CTRL-04', name: 'Credit limit approvals', area: 'Credit', entity: 'all', owner: 'Credit Manager', frequency: 'Monthly', lastTest: 'Oct 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-05', name: 'Journal entry dual approval', area: 'Finance', entity: 'all', owner: 'Group Controller', frequency: 'Monthly', lastTest: 'Oct 2026', result: 'Fail', evidence: 'Missing', issues: 3, severity: 'High' },
    { id: 'CTRL-06', name: 'Payment run dual release', area: 'Treasury', entity: 'all', owner: 'Group Treasurer', frequency: 'Every run', lastTest: 'Nov 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-07', name: 'Segregation-of-duties access review', area: 'IT & Finance', entity: 'all', owner: 'Head of IT', frequency: 'Quarterly', lastTest: 'Sep 2026', result: 'Partial', evidence: 'Partial', issues: 4, severity: 'High' },
    { id: 'CTRL-08', name: 'Covenant certificate preparation', area: 'Treasury', entity: 'all', owner: 'Group Treasurer', frequency: 'Quarterly', lastTest: 'Sep 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-09', name: 'Procurement three-way match', area: 'Procurement', entity: 'all', owner: 'Procurement Lead', frequency: 'Monthly', lastTest: 'Oct 2026', result: 'Pass', evidence: 'Complete', issues: 0, severity: '—' },
    { id: 'CTRL-10', name: 'FX hedge documentation', area: 'Treasury', entity: 'uk', owner: 'UK Finance Director', frequency: 'Quarterly', lastTest: 'Sep 2026', result: 'Partial', evidence: 'Partial', issues: 2, severity: 'Medium' }
  ];

  /* -------------------------------------------------------------- incidents -- */
  D.incidents = [
    { id: 'INC-091', title: 'Duplicate vendor payment', date: '24 Oct 2026', category: 'Payments', entity: 'us', severity: 'Medium', status: 'Closed', owner: 'Treasury', impact: '$180K recovered' },
    { id: 'INC-092', title: 'Late covenant certificate', date: '30 Sep 2026', category: 'Compliance', entity: 'all', severity: 'Low', status: 'Closed', owner: 'Treasury', impact: 'No breach' },
    { id: 'INC-093', title: 'SoD conflict in AP access', date: '28 Oct 2026', category: 'Access', entity: 'us', severity: 'High', status: 'Open', owner: 'Head of IT', impact: 'Remediation in flight' },
    { id: 'INC-094', title: 'Credit limit exceeded — Orbit Media', date: '2 Nov 2026', category: 'Credit', entity: 'us', severity: 'Medium', status: 'Open', owner: 'Credit', impact: '$1.42M exposure' },
    { id: 'INC-095', title: 'FX hedge documentation gap', date: '4 Nov 2026', category: 'Treasury', entity: 'uk', severity: 'Medium', status: 'Open', owner: 'UK Finance', impact: 'GBP 2.1M notional' }
  ];

  /* ----------------------------------------------------------- risk register -- */
  D.risks = [
    { id: 'R-01', name: 'Key-person dependency in delivery', category: 'People', entity: 'all', likelihood: 3, impact: 4, owner: 'COO', trend: 'stable', mitigation: 'Cross-training and succession plans' },
    { id: 'R-02', name: 'Customer concentration — Meridian', category: 'Commercial', entity: 'us', likelihood: 3, impact: 4, owner: 'CFO', trend: 'worsening', mitigation: 'New-logo programme and contract caps' },
    { id: 'R-03', name: 'FX volatility on GBP and INR', category: 'Market', entity: 'uk', likelihood: 4, impact: 3, owner: 'Treasury', trend: 'stable', mitigation: 'Rolling forward hedge programme' },
    { id: 'R-04', name: 'Cloud vendor outage', category: 'Technology', entity: 'all', likelihood: 2, impact: 5, owner: 'CTO', trend: 'stable', mitigation: 'Multi-region failover and SLAs' },
    { id: 'R-05', name: 'Revenue recognition error', category: 'Reporting', entity: 'all', likelihood: 2, impact: 4, owner: 'Group Controller', trend: 'improving', mitigation: 'Monthly contract review control' },
    { id: 'R-06', name: 'Credit losses in media and hospitality', category: 'Credit', entity: 'all', likelihood: 3, impact: 3, owner: 'Credit Manager', trend: 'worsening', mitigation: 'Limit monitoring and collections sprint' },
    { id: 'R-07', name: 'Data privacy and GDPR exposure', category: 'Compliance', entity: 'uk', likelihood: 2, impact: 5, owner: 'General Counsel', trend: 'stable', mitigation: 'DPIA programme and vendor audits' },
    { id: 'R-08', name: 'Subcontractor delivery quality', category: 'Operational', entity: 'in', likelihood: 3, impact: 3, owner: 'Delivery Director', trend: 'stable', mitigation: 'Quality gates and scorecards' },
    { id: 'R-09', name: 'Liquidity covenant breach', category: 'Treasury', entity: 'all', likelihood: 2, impact: 5, owner: 'Group Treasurer', trend: 'improving', mitigation: 'Monthly covenant forecast and headroom buffer' }
  ];
  D.riskTrend = { labels: ['Dec 25', 'Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26'], scores: [46, 45, 44, 43, 43, 42, 42, 41, 41, 40, 41, 41] };

  D.copilotPrompts = [
    'What is our current risk score?',
    'Which counterparties are near their limits?',
    'Are we compliant with covenants?',
    'What approvals are overdue?',
    'How are our controls performing?',
    'What are the top risks right now?'
  ];

  D.disclaimer = 'SAPBDC Consulting LLC is a US-based entity. Figures shown are illustrative sample data generated in your browser — no ERP, bank, GRC or trading system is connected and no money can move.';

  return D;
})();
