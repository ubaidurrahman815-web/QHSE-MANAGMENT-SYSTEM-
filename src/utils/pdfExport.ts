export const generatePDF = (title: string, content: string, additionalData?: Record<string, any>) => {
  const logoUrl = '/picture1.jpg';

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups for PDF generation');
    return;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${title} - Marina Facility Management</title>
      <style>
        @media print {
          @page {
            margin: 20mm;
            size: A4;
          }
          body {
            margin: 0;
            padding: 0;
          }
          .no-print {
            display: none !important;
          }
        }

        body {
          font-family: Arial, sans-serif;
          color: #1f2937;
          line-height: 1.6;
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 20px;
          border-bottom: 3px solid #0066cc;
          margin-bottom: 30px;
        }

        .logo {
          height: 80px;
        }

        .company-info {
          text-align: right;
        }

        .company-name {
          font-size: 20px;
          font-weight: bold;
          color: #0066cc;
          margin-bottom: 5px;
        }

        .company-subtitle {
          font-size: 14px;
          color: #6b7280;
        }

        .document-title {
          font-size: 24px;
          font-weight: bold;
          color: #111827;
          margin-bottom: 10px;
        }

        .document-date {
          font-size: 12px;
          color: #6b7280;
          margin-bottom: 30px;
        }

        .content {
          margin-bottom: 30px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }

        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e5e7eb;
        }

        th {
          background-color: #f3f4f6;
          font-weight: 600;
          color: #374151;
        }

        .footer {
          margin-top: 50px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          font-size: 12px;
          color: #6b7280;
          text-align: center;
        }

        .button-container {
          text-align: center;
          margin: 20px 0;
          padding: 20px;
          background-color: #f9fafb;
        }

        .print-button {
          background-color: #0066cc;
          color: white;
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          cursor: pointer;
          margin-right: 10px;
        }

        .print-button:hover {
          background-color: #0059b3;
        }

        .close-button {
          background-color: #6b7280;
          color: white;
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          font-size: 16px;
          cursor: pointer;
        }

        .close-button:hover {
          background-color: #4b5563;
        }
      </style>
    </head>
    <body>
      <div class="button-container no-print">
        <button class="print-button" onclick="window.print()">Print / Save as PDF</button>
        <button class="close-button" onclick="window.close()">Close</button>
      </div>

      <div class="header">
        <img src="${logoUrl}" alt="Marina Facility Management" class="logo" />
        <div class="company-info">
          <div class="company-name">Marina Facility Management</div>
          <div class="company-subtitle">QHSE Management System</div>
        </div>
      </div>

      <div class="document-title">${title}</div>
      <div class="document-date">Generated: ${new Date().toLocaleString()}</div>

      <div class="content">
        ${content}
      </div>

      <div class="footer">
        <p>Marina Facility Management LLC - QHSE Management System</p>
        <p>This is a computer-generated document and does not require a signature.</p>
      </div>
    </body>
    </html>
  `;

  printWindow.document.write(html);
  printWindow.document.close();
};

export const exportIncidentToPDF = (incident: any, reporter: any) => {
  const content = `
    <h2>Incident Details</h2>
    <table>
      <tr>
        <th>Field</th>
        <th>Value</th>
      </tr>
      <tr>
        <td><strong>Title</strong></td>
        <td>${incident.title}</td>
      </tr>
      <tr>
        <td><strong>Description</strong></td>
        <td>${incident.description}</td>
      </tr>
      <tr>
        <td><strong>Incident Type</strong></td>
        <td>${incident.incident_type.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}</td>
      </tr>
      <tr>
        <td><strong>Severity</strong></td>
        <td>${incident.severity.toUpperCase()}</td>
      </tr>
      <tr>
        <td><strong>Status</strong></td>
        <td>${incident.status.toUpperCase()}</td>
      </tr>
      <tr>
        <td><strong>Location</strong></td>
        <td>${incident.location}</td>
      </tr>
      <tr>
        <td><strong>Date Occurred</strong></td>
        <td>${new Date(incident.date_occurred).toLocaleString()}</td>
      </tr>
      <tr>
        <td><strong>Reported By</strong></td>
        <td>${reporter?.full_name || 'N/A'}</td>
      </tr>
      <tr>
        <td><strong>Reported On</strong></td>
        <td>${new Date(incident.created_at).toLocaleString()}</td>
      </tr>
    </table>
  `;

  generatePDF(`Incident Report - ${incident.title}`, content);
};

export const exportComplianceToPDF = (compliance: any, responsiblePerson: any) => {
  const daysUntilExpiry = Math.ceil(
    (new Date(compliance.expiry_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const content = `
    <h2>Statutory Compliance Certificate</h2>
    <table>
      <tr>
        <th>Field</th>
        <th>Value</th>
      </tr>
      <tr>
        <td><strong>Certificate Name</strong></td>
        <td>${compliance.certificate_name}</td>
      </tr>
      ${compliance.certificate_number ? `
      <tr>
        <td><strong>Certificate Number</strong></td>
        <td>${compliance.certificate_number}</td>
      </tr>
      ` : ''}
      <tr>
        <td><strong>Category</strong></td>
        <td>${compliance.category.toUpperCase()}</td>
      </tr>
      <tr>
        <td><strong>Issuing Authority</strong></td>
        <td>${compliance.issuing_authority}</td>
      </tr>
      <tr>
        <td><strong>Issue Date</strong></td>
        <td>${new Date(compliance.issue_date).toLocaleDateString()}</td>
      </tr>
      <tr>
        <td><strong>Expiry Date</strong></td>
        <td>${new Date(compliance.expiry_date).toLocaleDateString()} (${daysUntilExpiry >= 0 ? `${daysUntilExpiry} days remaining` : 'EXPIRED'})</td>
      </tr>
      <tr>
        <td><strong>Status</strong></td>
        <td style="color: ${daysUntilExpiry < 0 ? '#dc2626' : daysUntilExpiry <= 30 ? '#ca8a04' : '#16a34a'}">
          ${compliance.status.toUpperCase()}
        </td>
      </tr>
      ${responsiblePerson ? `
      <tr>
        <td><strong>Responsible Person</strong></td>
        <td>${responsiblePerson.full_name} (${responsiblePerson.department || 'N/A'})</td>
      </tr>
      ` : ''}
      ${compliance.notes ? `
      <tr>
        <td><strong>Notes</strong></td>
        <td>${compliance.notes}</td>
      </tr>
      ` : ''}
    </table>
  `;

  generatePDF(`Compliance Certificate - ${compliance.certificate_name}`, content);
};

export const exportRiskAssessmentToPDF = (risk: any) => {
  const getRiskLevel = (level: number) => {
    if (level >= 20) return 'EXTREME';
    if (level >= 15) return 'HIGH';
    if (level >= 10) return 'MODERATE';
    if (level >= 5) return 'LOW';
    return 'VERY LOW';
  };

  const content = `
    <h2>Risk Assessment</h2>
    <table>
      <tr>
        <th>Field</th>
        <th>Value</th>
      </tr>
      <tr>
        <td><strong>Title</strong></td>
        <td>${risk.title}</td>
      </tr>
      <tr>
        <td><strong>Description</strong></td>
        <td>${risk.description}</td>
      </tr>
      <tr>
        <td><strong>Area</strong></td>
        <td>${risk.area}</td>
      </tr>
      <tr>
        <td><strong>Hazard Type</strong></td>
        <td>${risk.hazard_type}</td>
      </tr>
      <tr>
        <td><strong>Likelihood</strong></td>
        <td>${risk.likelihood} / 5</td>
      </tr>
      <tr>
        <td><strong>Consequence</strong></td>
        <td>${risk.consequence} / 5</td>
      </tr>
      <tr>
        <td><strong>Risk Level</strong></td>
        <td style="color: ${risk.risk_level >= 20 ? '#dc2626' : risk.risk_level >= 15 ? '#ea580c' : risk.risk_level >= 10 ? '#ca8a04' : '#16a34a'}">
          ${risk.risk_level} - ${getRiskLevel(risk.risk_level)}
        </td>
      </tr>
      <tr>
        <td><strong>Control Measures</strong></td>
        <td>${risk.control_measures}</td>
      </tr>
      <tr>
        <td><strong>Review Date</strong></td>
        <td>${new Date(risk.review_date).toLocaleDateString()}</td>
      </tr>
      <tr>
        <td><strong>Status</strong></td>
        <td>${risk.status.toUpperCase()}</td>
      </tr>
    </table>
  `;

  generatePDF(`Risk Assessment - ${risk.title}`, content);
};
