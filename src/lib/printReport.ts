import { companyInfo } from '@/config/company';

const formatCurrency = (amount: number): string => {
  return 'Rp ' + amount.toLocaleString('id-ID');
};

const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

interface PrintReportOptions {
  title: string;
  subtitle?: string;
  orientation?: 'portrait' | 'landscape';
  columns: { header: string; accessor: string | ((row: any) => string); align?: 'left' | 'center' | 'right' }[];
  data: any[];
  summary?: { label: string; value: string }[];
  printDate?: string;
}

const generateReportHTML = (options: PrintReportOptions): string => {
  const { title, subtitle, orientation = 'portrait', columns, data, summary, printDate } = options;
  const date = printDate || new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

  const getRowValue = (row: any, accessor: string | ((row: any) => string)): string => {
    if (typeof accessor === 'function') {
      return accessor(row);
    }
    return String(row[accessor] ?? '-');
  };

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title} - ${companyInfo.name}</title>
      <style>
        @page {
          size: A4 ${orientation};
          margin: 15mm;
        }
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          font-size: 10pt;
          line-height: 1.4;
          color: #333;
        }
        .header {
          text-align: center;
          margin-bottom: 20px;
          padding-bottom: 15px;
          border-bottom: 2px solid #333;
        }
        .company-name {
          font-size: 18pt;
          font-weight: bold;
          margin-bottom: 5px;
        }
        .company-info {
          font-size: 9pt;
          color: #666;
        }
        .report-title {
          font-size: 14pt;
          font-weight: bold;
          margin-top: 10px;
        }
        .report-subtitle {
          font-size: 10pt;
          color: #666;
          margin-top: 3px;
        }
        .report-meta {
          font-size: 9pt;
          color: #666;
          margin-top: 5px;
        }
        .summary-grid {
          display: flex;
          gap: 15px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }
        .summary-card {
          padding: 12px 16px;
          border: 1px solid #ddd;
          border-radius: 6px;
          min-width: 150px;
        }
        .summary-label {
          font-size: 9pt;
          color: #666;
          margin-bottom: 4px;
        }
        .summary-value {
          font-size: 14pt;
          font-weight: bold;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          padding: 8px 10px;
          text-align: left;
          border-bottom: 1px solid #eee;
        }
        th {
          background: #f5f5f5;
          font-weight: 600;
          font-size: 9pt;
          border-bottom: 2px solid #ddd;
        }
        td {
          font-size: 9pt;
        }
        .text-right {
          text-align: right;
        }
        .text-center {
          text-align: center;
        }
        .footer {
          margin-top: 30px;
          padding-top: 15px;
          border-top: 1px solid #ddd;
          font-size: 8pt;
          color: #999;
          text-align: center;
        }
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">${companyInfo.name}</div>
        <div class="company-info">${companyInfo.address}, ${companyInfo.city}</div>
        ${companyInfo.npwp ? `<div class="company-info">NPWP: ${companyInfo.npwp}</div>` : ''}
        <div class="report-title">${title.toUpperCase()}</div>
        ${subtitle ? `<div class="report-subtitle">${subtitle}</div>` : ''}
        <div class="report-meta">Tanggal Cetak: ${date}</div>
      </div>

      ${summary && summary.length > 0 ? `
        <div class="summary-grid">
          ${summary.map(s => `
            <div class="summary-card">
              <div class="summary-label">${s.label}</div>
              <div class="summary-value">${s.value}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <table>
        <thead>
          <tr>
            ${columns.map(col => `<th class="${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''}">${col.header}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${data.map((row, index) => `
            <tr>
              ${columns.map(col => `<td class="${col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''}">${getRowValue({ ...row, _index: index + 1 }, col.accessor)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        Dicetak oleh ${companyInfo.name} - ${date}
      </div>
    </body>
    </html>
  `;
};

export const printReport = (options: PrintReportOptions) => {
  const htmlContent = generateReportHTML(options);

  const printWindow = window.open('', '_blank', 'width=1200,height=800');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  }
};

// Helper functions for common report types
export const printPaymentsReport = (payments: any[], invoices: any[]) => {
  const getInvoiceDetails = (invoiceId: string) => invoices.find((inv: any) => inv.id === invoiceId);
  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0);

  printReport({
    title: 'Laporan Pembayaran',
    orientation: 'landscape',
    columns: [
      { header: 'No.', accessor: '_index', align: 'center' },
      { header: 'Tanggal', accessor: (row) => formatDate(row.payment_date) },
      { header: 'No. Invoice', accessor: (row) => getInvoiceDetails(row.invoice_id)?.invoice_number || '-' },
      { header: 'Customer', accessor: (row) => getInvoiceDetails(row.invoice_id)?.customer_name || '-' },
      { header: 'Metode', accessor: (row) => row.payment_method === 'transfer' ? 'Transfer Bank' : row.payment_method === 'cash' ? 'Tunai' : 'Giro/Cek' },
      { header: 'No. Referensi', accessor: (row) => row.reference_number || '-' },
      { header: 'Jumlah', accessor: (row) => formatCurrency(row.amount), align: 'right' },
    ],
    data: payments,
    summary: [
      { label: 'Total Pembayaran', value: formatCurrency(totalPayments) },
      { label: 'Jumlah Transaksi', value: String(payments.length) },
    ],
  });
};

export const printProfitLossReport = (data: any[], totals: { revenue: number; cost: number; profit: number }) => {
  printReport({
    title: 'Laporan Laba Rugi',
    orientation: 'landscape',
    columns: [
      { header: 'No.', accessor: '_index', align: 'center' },
      { header: 'No. Job Order', accessor: 'jobNumber' },
      { header: 'Customer', accessor: 'customer' },
      { header: 'Pendapatan', accessor: (row) => formatCurrency(row.totalRevenue), align: 'right' },
      { header: 'Biaya', accessor: (row) => formatCurrency(row.totalCost), align: 'right' },
      { header: 'Laba/Rugi', accessor: (row) => formatCurrency(row.profit), align: 'right' },
      { header: 'Margin', accessor: (row) => `${row.profitMargin.toFixed(1)}%`, align: 'right' },
    ],
    data: data,
    summary: [
      { label: 'Total Pendapatan', value: formatCurrency(totals.revenue) },
      { label: 'Total Biaya', value: formatCurrency(totals.cost) },
      { label: 'Total Laba', value: formatCurrency(totals.profit) },
    ],
  });
};

export const printActivityReport = (data: any[]) => {
  printReport({
    title: 'Laporan Kegiatan',
    orientation: 'landscape',
    columns: [
      { header: 'No.', accessor: '_index', align: 'center' },
      { header: 'Tanggal', accessor: (row) => formatDate(row.date) },
      { header: 'No. Job Order', accessor: 'job_number' },
      { header: 'Aktivitas', accessor: 'activity' },
      { header: 'Deskripsi', accessor: 'description' },
      { header: 'Status', accessor: 'status' },
      { header: 'Keterangan', accessor: (row) => row.remarks || '-' },
    ],
    data: data,
  });
};

export const printOperationalCostReport = (data: any[], totalCosts: number) => {
  printReport({
    title: 'Laporan Biaya Operasional',
    orientation: 'landscape',
    columns: [
      { header: 'No.', accessor: '_index', align: 'center' },
      { header: 'Tanggal', accessor: (row) => formatDate(row.date) },
      { header: 'No. Job Order', accessor: 'job_number' },
      { header: 'Deskripsi', accessor: 'description' },
      { header: 'Jumlah', accessor: (row) => formatCurrency(Number(row.amount)), align: 'right' },
      { header: 'Catatan', accessor: (row) => row.notes || '-' },
    ],
    data: data,
    summary: [
      { label: 'Total Biaya', value: formatCurrency(totalCosts) },
      { label: 'Jumlah Item', value: String(data.length) },
    ],
  });
};

export const printContainerReport = (data: any[]) => {
  printReport({
    title: 'Laporan Container & Sopir',
    orientation: 'landscape',
    columns: [
      { header: 'No.', accessor: '_index', align: 'center' },
      { header: 'No. Job', accessor: 'job_number' },
      { header: 'Customer', accessor: 'customer_name' },
      { header: 'No. Container', accessor: 'container_number' },
      { header: 'Ukuran', accessor: 'container_size' },
      { header: 'No. Seal', accessor: 'seal_number' },
      { header: 'Berat (Kg)', accessor: (row) => row.weight?.toLocaleString('id-ID') || '0' },
      { header: 'Nama Sopir', accessor: 'driver_name' },
      { header: 'No. HP', accessor: 'driver_phone' },
      { header: 'No. Truck', accessor: 'truck_number' },
    ],
    data: data,
  });
};
