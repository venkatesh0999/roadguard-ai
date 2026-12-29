import { sanitizeCsvCell } from './sanitize';

export function exportReportsToCsv(reports, filename = 'roadguard-reports.csv') {
  const headers = [
    'Report ID',
    'Title',
    'Category',
    'Severity',
    'Status',
    'Detection Status',
    'Address',
    'City',
    'Latitude',
    'Longitude',
    'Created At',
    'Resolved At',
    'Admin Remarks',
  ];

  const rows = reports.map((r) =>
    [
      r.report_code,
      r.title,
      r.category,
      r.severity,
      r.report_status,
      r.detection_status,
      r.address,
      r.city,
      r.latitude,
      r.longitude,
      r.created_at,
      r.resolved_at || '',
      r.admin_remarks || '',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
