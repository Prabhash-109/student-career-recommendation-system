/**
 * 1-Click PDF Roadmap Exporter Utility
 * Generates a branded, high-resolution, vector-crisp printable Career Dossier & Learning Roadmap.
 */

export const exportRoadmapToPDF = (roadmap, user = {}, profile = {}) => {
  if (!roadmap) {
    alert('No active roadmap to export!');
    return;
  }

  const printWindow = window.open('', '_blank', 'width=950,height=1000');
  if (!printWindow) {
    alert('Please allow popups to download your PDF roadmap.');
    return;
  }

  const studentName = user.name || 'Student';
  const collegeName = profile.college || 'Engineering University';
  const branchName = profile.branch || 'Computer Science';
  const yearName = profile.academicYear || '3rd Year';
  const cgpa = profile.cgpa ? `${profile.cgpa} / 10.0` : 'N/A';
  const exportDate = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const {
    careerTitle = 'Software Engineer',
    timelineDuration = '6 Months (Standard)',
    targetWeeklyHours = 15,
    completionPercentage = 0,
    completedTasksCount = 0,
    totalTasks = 0,
    nextRecommendedSkill = 'Core Fundamentals',
    stages = [],
  } = roadmap;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${studentName} - ${careerTitle} Learning Roadmap</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      line-height: 1.5;
      font-size: 13px;
    }

    .no-print-bar {
      background: #6366f1;
      color: white;
      padding: 12px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 600;
      font-size: 14px;
      box-shadow: 0 2px 10px rgba(99, 102, 241, 0.3);
    }

    .print-btn {
      background: #ffffff;
      color: #4f46e5;
      border: none;
      padding: 8px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      font-size: 13px;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1);
    }

    @media print {
      .no-print-bar {
        display: none !important;
      }
    }

    .dossier-wrapper {
      max-width: 820px;
      margin: 0 auto;
      padding: 24px;
    }

    /* Branded Header */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-icon {
      width: 38px;
      height: 38px;
      background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 20px;
      font-weight: 800;
    }

    .brand-title {
      font-size: 18px;
      font-weight: 800;
      color: #1e1b4b;
      letter-spacing: -0.5px;
    }

    .brand-subtitle {
      font-size: 10px;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      font-weight: 700;
    }

    .report-meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
    }

    .badge-official {
      background: #ecfdf5;
      color: #059669;
      border: 1px solid #a7f3d0;
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 10px;
      font-weight: 700;
      display: inline-block;
      margin-bottom: 4px;
    }

    /* Student & Career Hero */
    .hero-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 20px;
      display: grid;
      grid-template-columns: 2fr 1.3fr;
      gap: 16px;
    }

    .hero-career-title {
      font-size: 20px;
      font-weight: 800;
      color: #1e293b;
      margin: 0 0 4px 0;
    }

    .student-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
      font-size: 11.5px;
      margin-top: 8px;
    }

    .student-grid-item span:first-child {
      color: #64748b;
      font-weight: 600;
    }

    .student-grid-item span:last-child {
      color: #0f172a;
      font-weight: 700;
      margin-left: 4px;
    }

    /* Metrics Summary */
    .metrics-box {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .progress-track {
      width: 100%;
      height: 9px;
      background: #e2e8f0;
      border-radius: 10px;
      overflow: hidden;
      margin: 6px 0;
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #6366f1, #10b981);
      width: ${completionPercentage}%;
      border-radius: 10px;
    }

    .metrics-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #475569;
      font-weight: 600;
    }

    /* Roadmap Stages */
    .section-title {
      font-size: 14px;
      font-weight: 800;
      color: #1e293b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 22px 0 12px 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .section-title::after {
      content: '';
      flex: 1;
      height: 1px;
      background: #e2e8f0;
    }

    .stage-card {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      margin-bottom: 14px;
      page-break-inside: avoid;
      overflow: hidden;
    }

    .stage-header {
      background: #f1f5f9;
      padding: 10px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #e2e8f0;
    }

    .stage-title {
      font-weight: 700;
      font-size: 13px;
      color: #1e293b;
    }

    .stage-meta {
      font-size: 11px;
      color: #64748b;
      font-weight: 600;
    }

    .task-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }

    .task-table th {
      background: #fafafa;
      text-align: left;
      padding: 6px 12px;
      color: #64748b;
      font-weight: 700;
      font-size: 10.5px;
      border-bottom: 1px solid #e2e8f0;
    }

    .task-table td {
      padding: 8px 12px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: top;
    }

    .task-table tr:last-child td {
      border-bottom: none;
    }

    .status-badge-done {
      background: #ecfdf5;
      color: #047857;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }

    .status-badge-pending {
      background: #eff6ff;
      color: #2563eb;
      padding: 2px 7px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }

    .resource-pill {
      display: inline-block;
      background: #f1f5f9;
      color: #334155;
      padding: 1px 6px;
      border-radius: 4px;
      font-size: 9.5px;
      font-weight: 600;
      margin: 1px 3px 1px 0;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <span>🎓 Student Career Advisor • Printable Career Dossier</span>
    <button class="print-btn" onclick="window.print()">🖨️ Save as PDF / Print</button>
  </div>

  <div class="dossier-wrapper">
    <!-- Header -->
    <div class="header">
      <div class="brand">
        <div class="brand-icon">🎓</div>
        <div>
          <div class="brand-title">CareerAdvisor</div>
          <div class="brand-subtitle">Smart Career Recommendation Engine</div>
        </div>
      </div>
      <div class="report-meta">
        <div class="badge-official">✓ Verified AI Learning Path</div>
        <div>Issued: <strong>${exportDate}</strong></div>
        <div>Pacing: <strong>${timelineDuration}</strong></div>
      </div>
    </div>

    <!-- Student & Career Hero Card -->
    <div class="hero-card">
      <div>
        <div style="font-size: 11px; text-transform: uppercase; color: #6366f1; font-weight: 800; letter-spacing: 0.5px;">Target Career Goal</div>
        <h1 class="hero-career-title">${careerTitle}</h1>
        <div class="student-grid">
          <div class="student-grid-item"><span>Student:</span><span>${studentName}</span></div>
          <div class="student-grid-item"><span>College:</span><span>${collegeName}</span></div>
          <div class="student-grid-item"><span>Branch:</span><span>${branchName}</span></div>
          <div class="student-grid-item"><span>Year / CGPA:</span><span>${yearName} (${cgpa})</span></div>
        </div>
      </div>

      <div class="metrics-box">
        <div>
          <div style="font-size: 10.5px; font-weight: 700; color: #475569; display: flex; justify-content: space-between;">
            <span>Roadmap Mastery</span>
            <span style="color: #4f46e5; font-size: 13px;">${completionPercentage}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill"></div>
          </div>
        </div>

        <div class="metrics-row" style="margin-top: 6px;">
          <span>Completed Tasks:</span>
          <span><strong>${completedTasksCount} / ${totalTasks}</strong></span>
        </div>
        <div class="metrics-row">
          <span>Weekly Commitment:</span>
          <span><strong>${targetWeeklyHours} hrs/week</strong></span>
        </div>
        <div class="metrics-row" style="margin-top: 4px; padding-top: 4px; border-top: 1px dashed #e2e8f0; font-size: 10px;">
          <span style="color: #6366f1;">Next Actionable Skill:</span>
          <span style="color: #0f172a;"><strong>${nextRecommendedSkill}</strong></span>
        </div>
      </div>
    </div>

    <!-- Stages & Curriculum -->
    <div class="section-title">Milestone Curriculum & Action Plan</div>

    ${stages
      .map(
        (stage) => `
      <div class="stage-card">
        <div class="stage-header">
          <div class="stage-title">
            Stage ${stage.stageNumber}: ${stage.title}
          </div>
          <div class="stage-meta">
            ${stage.focusArea || 'Core Competency'} • ~${stage.durationWeeks} Weeks
          </div>
        </div>
        <table class="task-table">
          <thead>
            <tr>
              <th style="width: 28%;">Milestone Task</th>
              <th style="width: 42%;">Target Skill & Description</th>
              <th style="width: 12%; text-align: center;">Hours</th>
              <th style="width: 18%; text-align: right;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${(stage.tasks || [])
              .map(
                (task) => `
              <tr>
                <td>
                  <strong>${task.title}</strong>
                  ${
                    task.resources && task.resources.length > 0
                      ? `<div style="margin-top: 3px;">
                          ${task.resources
                            .slice(0, 2)
                            .map((r) => `<span class="resource-pill">📺 ${r.title.slice(0, 24)}...</span>`)
                            .join('')}
                        </div>`
                      : ''
                  }
                </td>
                <td style="color: #475569;">
                  <div><strong>${task.skillName || 'Skill'}</strong></div>
                  <div style="font-size: 10.5px; color: #64748b;">${task.description || ''}</div>
                </td>
                <td style="text-align: center; font-weight: 700; color: #334155;">
                  ~${task.estimatedHours || 10}h
                </td>
                <td style="text-align: right;">
                  ${
                    task.isCompleted
                      ? `<span class="status-badge-done">✓ ${task.isAlreadyKnown ? 'Mastered' : 'Completed'}</span>`
                      : `<span class="status-badge-pending">⏳ To Learn</span>`
                  }
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `
      )
      .join('')}
  </div>

  <script>
    // Automatically trigger print dialog once styles are loaded
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 400);
    };
  </script>
</body>
</html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
};
