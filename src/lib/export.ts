export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  columns: { header: string; key: string; format?: (value: any, row: T) => string }[],
  filename: string
) {
  // Create CSV header
  const headers = columns.map((col) => `"${col.header}"`).join(',');

  // Create CSV rows
  const rows = data.map((row) =>
    columns
      .map((col) => {
        const value = col.key.split('.').reduce((obj, key) => obj?.[key], row);
        const formattedValue = col.format ? col.format(value, row) : value;
        // Escape quotes and wrap in quotes
        const stringValue = String(formattedValue ?? '').replace(/"/g, '""');
        return `"${stringValue}"`;
      })
      .join(',')
  );

  // Combine header and rows
  const csv = [headers, ...rows].join('\n');

  // Add BOM for Excel compatibility with UTF-8
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });

  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatDateForExport(date: string): string {
  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatCurrencyForExport(amount: number): string {
  return amount.toLocaleString('id-ID');
}

export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  filename: string
) {
  if (data.length === 0) return;

  // Get headers from first row
  const headers = Object.keys(data[0]);
  
  // Create CSV header
  const headerRow = headers.map(h => `"${h}"`).join(',');

  // Create CSV rows
  const rows = data.map((row) =>
    headers
      .map((key) => {
        const value = row[key];
        const stringValue = String(value ?? '').replace(/"/g, '""');
        return `"${stringValue}"`;
      })
      .join(',')
  );

  // Combine header and rows
  const csv = [headerRow, ...rows].join('\n');

  // Add BOM for Excel compatibility with UTF-8
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });

  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
