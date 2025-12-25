import { companyInfo } from '@/config/company';

interface ReceivableItem {
  invoice_number: string;
  customer_name: string;
  date: string;
  due_date: string;
  total: number;
  paid: number;
  remaining: number;
  status: 'paid' | 'overdue' | 'due_soon' | 'unpaid';
}

interface CustomerSummary {
  name: string;
  total: number;
  paid: number;
  remaining: number;
}

interface PrintReceivablesData {
  items: ReceivableItem[];
  customerSummary: CustomerSummary[];
  stats: {
    totalReceivables: number;
    overdueAmount: number;
    overdueCount: number;
    dueSoonAmount: number;
    dueSoonCount: number;
  };
  filterStatus: string;
  printDate: string;
}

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

const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'paid': return 'Lunas';
    case 'overdue': return 'Jatuh Tempo';
    case 'due_soon': return 'Segera Jatuh Tempo';
    default: return 'Belum Lunas';
  }
};

const getStatusColor = (status: string): string => {
  switch (status) {
    case 'paid': return '#22c55e';
    case 'overdue': return '#ef4444';
    case 'due_soon': return '#eab308';
    default: return '#6b7280';
  }
};

export const generateReceivablesHTML = (data: PrintReceivablesData): string => {
  const filterLabel = data.filterStatus === 'all' ? 'Semua' :
    data.filterStatus === 'unpaid' ? 'Belum Lunas' :
    data.filterStatus === 'due_soon' ? 'Segera Jatuh Tempo' :
    data.filterStatus === 'overdue' ? 'Jatuh Tempo' : 'Lunas';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Laporan Piutang - ${companyInfo.name}</title>
      <style>
        @page {
          size: A4 landscape;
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
        .report-meta {
          font-size: 9pt;
          color: #666;
          margin-top: 5px;
        }
        .stats-grid {
          display: flex;
          gap: 15px;
          margin-bottom: 20px;
        }
        .stat-card {
          flex: 1;
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 6px;
        }
        .stat-label {
          font-size: 9pt;
          color: #666;
          margin-bottom: 4px;
        }
        .stat-value {
          font-size: 14pt;
          font-weight: bold;
        }
        .stat-count {
          font-size: 8pt;
          color: #999;
        }
        .stat-overdue .stat-value { color: #ef4444; }
        .stat-due-soon .stat-value { color: #eab308; }
        .section-title {
          font-size: 11pt;
          font-weight: bold;
          margin-bottom: 10px;
          padding-bottom: 5px;
          border-bottom: 1px solid #ddd;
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
        }
        td {
          font-size: 9pt;
        }
        .text-right {
          text-align: right;
        }
        .font-bold {
          font-weight: bold;
        }
        .status-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 8pt;
          font-weight: 500;
          color: white;
        }
        .summary-table {
          width: 50%;
          margin-bottom: 20px;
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
        <div class="report-title">LAPORAN PIUTANG</div>
        <div class="report-meta">Tanggal Cetak: ${data.printDate} | Filter: ${filterLabel}</div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Piutang</div>
          <div class="stat-value">${formatCurrency(data.stats.totalReceivables)}</div>
        </div>
        <div class="stat-card stat-overdue">
          <div class="stat-label">Jatuh Tempo</div>
          <div class="stat-value">${formatCurrency(data.stats.overdueAmount)}</div>
          <div class="stat-count">${data.stats.overdueCount} invoice</div>
        </div>
        <div class="stat-card stat-due-soon">
          <div class="stat-label">Segera Jatuh Tempo</div>
          <div class="stat-value">${formatCurrency(data.stats.dueSoonAmount)}</div>
          <div class="stat-count">${data.stats.dueSoonCount} invoice</div>
        </div>
      </div>

      ${data.customerSummary.length > 0 ? `
        <div class="section-title">Ringkasan per Customer</div>
        <table class="summary-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th class="text-right">Total Tagihan</th>
              <th class="text-right">Dibayar</th>
              <th class="text-right">Sisa Piutang</th>
            </tr>
          </thead>
          <tbody>
            ${data.customerSummary.map(c => `
              <tr>
                <td>${c.name}</td>
                <td class="text-right">${formatCurrency(c.total)}</td>
                <td class="text-right">${formatCurrency(c.paid)}</td>
                <td class="text-right font-bold">${formatCurrency(c.remaining)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : ''}

      <div class="section-title">Detail Piutang</div>
      <table>
        <thead>
          <tr>
            <th>No. Invoice</th>
            <th>Customer</th>
            <th>Tanggal</th>
            <th>Jatuh Tempo</th>
            <th class="text-right">Total</th>
            <th class="text-right">Dibayar</th>
            <th class="text-right">Sisa</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.items.map(item => `
            <tr>
              <td>${item.invoice_number}</td>
              <td>${item.customer_name}</td>
              <td>${formatDate(item.date)}</td>
              <td>${formatDate(item.due_date)}</td>
              <td class="text-right">${formatCurrency(item.total)}</td>
              <td class="text-right">${formatCurrency(item.paid)}</td>
              <td class="text-right font-bold">${formatCurrency(item.remaining)}</td>
              <td>
                <span class="status-badge" style="background-color: ${getStatusColor(item.status)}">
                  ${getStatusLabel(item.status)}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="footer">
        Dicetak oleh ${companyInfo.name} - ${data.printDate}
      </div>
    </body>
    </html>
  `;
};

export const printReceivables = (data: PrintReceivablesData) => {
  const htmlContent = generateReceivablesHTML(data);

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
