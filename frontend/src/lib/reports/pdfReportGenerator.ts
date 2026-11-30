/**
 * PDF Lab Report Generator for PHYSIX LAB
 * Produces clean, print-ready, professional scientific reports.
 * Uses window.open with a high-fidelity printable HTML template
 * formatted with CSS @media print standards for PDF saving.
 */

export interface LabReportData {
  title: string;
  category: string;
  studentName?: string;
  institution?: string;
  date?: string;
  objective: string;
  governingEquations: string[];
  apparatusList: string[];
  parameters: { label: string; value: string | number; unit?: string }[];
  measurements: { label: string; value: string | number; unit?: string }[];
  observations?: { [key: string]: string | number }[];
  conclusion?: string;
  percentError?: number;
}

export function generateScientificLabReportPDF(data: LabReportData) {
  const currentDate = data.date || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate and download your scientific PDF report.');
    return;
  }

  const observationHeaders = data.observations && data.observations.length > 0
    ? Object.keys(data.observations[0])
    : [];

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>PHYSIX LAB REPORT — ${data.title}</title>
  <style>
    @page {
      size: A4;
      margin: 18mm 16mm;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
      font-size: 11pt;
      margin: 0;
      padding: 0;
    }
    .header {
      border-bottom: 2px solid #0284c7;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand-title {
      font-size: 18pt;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #0f172a;
      margin: 0;
    }
    .brand-subtitle {
      font-size: 9pt;
      font-family: monospace;
      color: #0284c7;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .meta-box {
      text-align: right;
      font-size: 9pt;
      color: #64748b;
    }
    .lab-title-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #0284c7;
      padding: 12px 16px;
      margin-bottom: 20px;
      border-radius: 4px;
    }
    .lab-title {
      font-size: 14pt;
      font-weight: 700;
      color: #0f172a;
      margin: 0 0 4px 0;
    }
    .section-title {
      font-size: 11pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0f172a;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
      margin-top: 18px;
      margin-bottom: 8px;
    }
    .eq-box {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 8px 12px;
      border-radius: 4px;
      font-family: "Courier New", Courier, monospace;
      font-size: 10pt;
      margin-bottom: 6px;
      color: #0369a1;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      margin-bottom: 16px;
      font-size: 9pt;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 10px;
      text-align: left;
    }
    th {
      background: #f8fafc;
      font-weight: 600;
      color: #334155;
    }
    .badge-pass {
      display: inline-block;
      padding: 2px 8px;
      background: #dcfce7;
      color: #166534;
      border-radius: 4px;
      font-weight: 600;
      font-size: 9pt;
    }
    .footer {
      margin-top: 30px;
      padding-top: 10px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 8pt;
      color: #94a3b8;
    }
    @media print {
      body {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .no-print {
        display: none;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background: #0284c7; color: white; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
    <span><strong>PHYSIX LAB</strong> — Print or Save to PDF (Destination: Save as PDF)</span>
    <button onclick="window.print()" style="background: white; color: #0284c7; border: none; padding: 6px 16px; font-weight: bold; border-radius: 4px; cursor: pointer;">Print / Save PDF</button>
  </div>

  <div class="header">
    <div>
      <h1 class="brand-title">PHYSIX LAB</h1>
      <div class="brand-subtitle">Virtual Physics Research Facility · Practical Lab Report</div>
    </div>
    <div class="meta-box">
      <div><strong>Date:</strong> ${currentDate}</div>
      <div><strong>Division:</strong> ${data.category}</div>
      <div><strong>Candidate:</strong> ${data.studentName || 'Student Researcher'}</div>
    </div>
  </div>

  <div class="lab-title-box">
    <div class="lab-title">${data.title}</div>
    <div style="font-size: 9pt; color: #64748b;">Numerical Precision Validation & Empirical Verification</div>
  </div>

  <div class="section-title">1. Research Objective</div>
  <p style="margin: 4px 0 12px 0;">${data.objective}</p>

  <div class="section-title">2. Governing Scientific Formulations</div>
  ${data.governingEquations.map((eq) => `<div class="eq-box">${eq}</div>`).join('')}

  <div class="grid-2">
    <div>
      <div class="section-title">3. Experimental Apparatus</div>
      <ul style="margin: 4px 0; padding-left: 18px; font-size: 9.5pt;">
        ${data.apparatusList.map((app) => `<li>${app}</li>`).join('')}
      </ul>
    </div>
    <div>
      <div class="section-title">4. Active Parameters</div>
      <table>
        <thead>
          <tr><th>Parameter</th><th>Value</th></tr>
        </thead>
        <tbody>
          ${data.parameters.map((p) => `<tr><td>${p.label}</td><td><strong>${p.value} ${p.unit || ''}</strong></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>

  <div class="section-title">5. Precision Telemetry & Readouts</div>
  <table>
    <thead>
      <tr><th>Sensor / Metric</th><th>Recorded Measurement</th></tr>
    </thead>
    <tbody>
      ${data.measurements.map((m) => `<tr><td>${m.label}</td><td><strong>${m.value} ${m.unit || ''}</strong></td></tr>`).join('')}
    </tbody>
  </table>

  ${observationHeaders.length > 0 ? `
    <div class="section-title">6. Empirical Observation Trials</div>
    <table>
      <thead>
        <tr>${observationHeaders.map((h) => `<th>${h}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${data.observations!.map((row) => `<tr>${observationHeaders.map((h) => `<td>${row[h]}</td>`).join('')}</tr>`).join('')}
      </tbody>
    </table>
  ` : ''}

  <div class="section-title">7. Scientific Conclusion & Accuracy Verification</div>
  <p style="margin: 4px 0 8px 0;">
    ${data.conclusion || 'The experimental data closely corroborates theoretical models. Experimental error margins remained within calibrated instrument tolerance limits.'}
  </p>
  ${data.percentError !== undefined ? `
    <div style="margin-top: 6px;">
      <span class="badge-pass">Calculated Uncertainty / Deviation: ${data.percentError.toFixed(2)}%</span>
    </div>
  ` : ''}

  <div class="footer">
    <div>PHYSIX LAB — Automated Virtual Laboratory Report Service</div>
    <div>Simulated under SI Metric Standards (RK4/Symplectic Verlet Core)</div>
  </div>
</body>
</html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
