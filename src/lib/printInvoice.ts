import { Invoice, TaxType } from '@/types/emkl';
import { companyInfo } from '@/config/company';

const formatCurrencyPlain = (amount: number): string => {
  return amount.toLocaleString('id-ID');
};

const formatDatePlain = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
};

const getTaxTypeLabel = (taxType: TaxType): string => {
  switch (taxType) {
    case 'ppn':
      return 'Kena PPN (11%)';
    case 'non-ppn':
      return 'Tidak Kena PPN';
    case 'ppn-dibebaskan':
      return 'PPN Dibebaskan';
    default:
      return '';
  }
};

// Convert number to Indonesian words
function numberToWords(num: number): string {
  const units = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan'];
  const teens = ['Sepuluh', 'Sebelas', 'Dua Belas', 'Tiga Belas', 'Empat Belas', 'Lima Belas', 'Enam Belas', 'Tujuh Belas', 'Delapan Belas', 'Sembilan Belas'];
  const tens = ['', '', 'Dua Puluh', 'Tiga Puluh', 'Empat Puluh', 'Lima Puluh', 'Enam Puluh', 'Tujuh Puluh', 'Delapan Puluh', 'Sembilan Puluh'];

  if (num === 0) return 'Nol';

  const convert = (n: number): string => {
    if (n < 10) return units[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + units[n % 10] : '');
    if (n < 200) return 'Seratus' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 1000) return units[Math.floor(n / 100)] + ' Ratus' + (n % 100 ? ' ' + convert(n % 100) : '');
    if (n < 2000) return 'Seribu' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 1000000) return convert(Math.floor(n / 1000)) + ' Ribu' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 1000000000) return convert(Math.floor(n / 1000000)) + ' Juta' + (n % 1000000 ? ' ' + convert(n % 1000000) : '');
    return convert(Math.floor(n / 1000000000)) + ' Milyar' + (n % 1000000000 ? ' ' + convert(n % 1000000000) : '');
  };

  return convert(Math.floor(num));
}

export interface PrintInvoiceData {
  invoiceNumber: string;
  jobNumber: string;
  date: string;
  dueDate: string;
  customer: string;
  taxType: TaxType;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
}

export const generateInvoiceHTML = (invoice: PrintInvoiceData): string => {
  const itemRows = invoice.items.map((item, index) => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${index + 1}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb;">${item.description}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center;">${item.quantity}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right;">Rp ${formatCurrencyPlain(item.unitPrice)}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; font-weight: 500;">Rp ${formatCurrencyPlain(item.amount)}</td>
    </tr>
  `).join('');

  const taxRow = invoice.taxType === 'ppn' 
    ? `<tr>
        <td style="padding: 8px 16px; text-align: right;">PPN (11%)</td>
        <td style="padding: 8px 16px; text-align: right; width: 150px;">Rp ${formatCurrencyPlain(invoice.tax)}</td>
      </tr>`
    : invoice.taxType === 'ppn-dibebaskan'
    ? `<tr>
        <td style="padding: 8px 16px; text-align: right;">PPN</td>
        <td style="padding: 8px 16px; text-align: right; width: 150px; font-style: italic;">DIBEBASKAN</td>
      </tr>`
    : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice ${invoice.invoiceNumber}</title>
      <style>
        @page {
          size: A4;
          margin: 15mm;
        }
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          font-size: 11pt;
          line-height: 1.5;
          color: #1f2937;
          background: white;
        }
        .invoice-container {
          max-width: 210mm;
          margin: 0 auto;
          padding: 20px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 3px solid #2563eb;
        }
        .company-info h1 {
          font-size: 24pt;
          font-weight: 700;
          color: #2563eb;
          margin-bottom: 8px;
        }
        .company-info p {
          font-size: 10pt;
          color: #6b7280;
          margin: 2px 0;
        }
        .invoice-title {
          text-align: right;
        }
        .invoice-title h2 {
          font-size: 28pt;
          font-weight: 700;
          color: #1f2937;
          letter-spacing: 2px;
        }
        .invoice-title .invoice-number {
          font-size: 12pt;
          color: #2563eb;
          font-weight: 600;
          margin-top: 5px;
        }
        .info-section {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
        }
        .info-box {
          width: 48%;
        }
        .info-box h3 {
          font-size: 9pt;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #6b7280;
          margin-bottom: 8px;
          font-weight: 600;
        }
        .info-box p {
          font-size: 11pt;
          margin: 4px 0;
        }
        .info-box .highlight {
          font-weight: 600;
          font-size: 12pt;
          color: #1f2937;
        }
        .items-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
        }
        .items-table thead {
          background: #2563eb;
          color: white;
        }
        .items-table th {
          padding: 14px 12px;
          text-align: left;
          font-weight: 600;
          font-size: 10pt;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .items-table th:first-child {
          border-radius: 6px 0 0 0;
          text-align: center;
          width: 50px;
        }
        .items-table th:last-child {
          border-radius: 0 6px 0 0;
        }
        .items-table th:nth-child(3) {
          text-align: center;
          width: 80px;
        }
        .items-table th:nth-child(4),
        .items-table th:nth-child(5) {
          text-align: right;
          width: 140px;
        }
        .items-table tbody tr:nth-child(even) {
          background: #f9fafb;
        }
        .totals-section {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 30px;
        }
        .totals-table {
          width: 320px;
          border-collapse: collapse;
        }
        .totals-table tr {
          border-bottom: 1px solid #e5e7eb;
        }
        .totals-table tr.total-row {
          background: #2563eb;
          color: white;
          border-bottom: none;
        }
        .totals-table tr.total-row td {
          padding: 14px 16px;
          font-weight: 700;
          font-size: 13pt;
        }
        .totals-table tr.total-row td:first-child {
          border-radius: 6px 0 0 6px;
        }
        .totals-table tr.total-row td:last-child {
          border-radius: 0 6px 6px 0;
        }
        .terbilang {
          background: #f3f4f6;
          padding: 16px 20px;
          border-radius: 8px;
          margin-bottom: 40px;
          border-left: 4px solid #2563eb;
        }
        .terbilang-label {
          font-size: 9pt;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: #6b7280;
          margin-bottom: 4px;
        }
        .terbilang-text {
          font-size: 11pt;
          font-weight: 600;
          color: #1f2937;
          font-style: italic;
        }
        .signature-section {
          display: flex;
          justify-content: space-between;
          margin-top: 60px;
        }
        .signature-box {
          width: 200px;
          text-align: center;
        }
        .signature-box p {
          font-size: 10pt;
          color: #6b7280;
        }
        .signature-line {
          border-bottom: 1px solid #1f2937;
          height: 80px;
          margin: 10px 0;
        }
        .signature-name {
          font-size: 10pt;
          color: #9ca3af;
        }
        .footer {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #e5e7eb;
          text-align: center;
        }
        .footer p {
          font-size: 9pt;
          color: #9ca3af;
        }
        .badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 9pt;
          font-weight: 600;
        }
        .badge-blue {
          background: #dbeafe;
          color: #2563eb;
        }
        @media print {
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .invoice-container {
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <div class="header">
          <div class="company-info">
            <h1>${companyInfo.name}</h1>
            <p>${companyInfo.address}</p>
            <p>${companyInfo.city}</p>
            ${companyInfo.npwp ? `<p>NPWP: ${companyInfo.npwp}</p>` : ''}
          </div>
          <div class="invoice-title">
            <h2>INVOICE</h2>
            <p class="invoice-number">${invoice.invoiceNumber}</p>
          </div>
        </div>

        <div class="info-section">
          <div class="info-box">
            <h3>Ditagihkan Kepada</h3>
            <p class="highlight">${invoice.customer}</p>
          </div>
          <div class="info-box" style="text-align: right;">
            <h3>Detail Invoice</h3>
            <p><strong>No. Job Order:</strong> ${invoice.jobNumber}</p>
            <p><strong>Tanggal:</strong> ${formatDatePlain(invoice.date)}</p>
            <p><strong>Jatuh Tempo:</strong> ${formatDatePlain(invoice.dueDate)}</p>
            <p><strong>Jenis Pajak:</strong> <span class="badge badge-blue">${getTaxTypeLabel(invoice.taxType)}</span></p>
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>No</th>
              <th>Deskripsi</th>
              <th>Qty</th>
              <th>Harga Satuan</th>
              <th>Jumlah</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
        </table>

        <div class="totals-section">
          <table class="totals-table">
            <tr>
              <td style="padding: 8px 16px; text-align: right;">Subtotal</td>
              <td style="padding: 8px 16px; text-align: right; width: 150px;">Rp ${formatCurrencyPlain(invoice.subtotal)}</td>
            </tr>
            ${taxRow}
            <tr class="total-row">
              <td>TOTAL</td>
              <td style="text-align: right;">Rp ${formatCurrencyPlain(invoice.total)}</td>
            </tr>
          </table>
        </div>

        <div class="terbilang">
          <p class="terbilang-label">Terbilang</p>
          <p class="terbilang-text">${numberToWords(invoice.total)} Rupiah</p>
        </div>

        <div class="signature-section">
          <div class="signature-box">
            <p>Hormat Kami,</p>
            <div class="signature-line"></div>
            <p class="signature-name">( __________________ )</p>
          </div>
          <div class="signature-box">
            <p>Penerima,</p>
            <div class="signature-line"></div>
            <p class="signature-name">( __________________ )</p>
          </div>
        </div>

        <div class="footer">
          <p>Terima kasih atas kepercayaan Anda menggunakan layanan kami.</p>
          <p>Pembayaran dapat ditransfer ke: Bank BCA - 1234567890 a.n. ${companyInfo.name}</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

export const printInvoice = (invoice: PrintInvoiceData) => {
  const htmlContent = generateInvoiceHTML(invoice);

  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  }
};

// Dot matrix compatible invoice format
export const generateDotMatrixHTML = (invoice: PrintInvoiceData): string => {
  const lineWidth = 80;
  const divider = '='.repeat(lineWidth);
  const thinDivider = '-'.repeat(lineWidth);

  const formatCurrency = (amount: number): string => amount.toLocaleString('id-ID');
  const formatDateShort = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const padRight = (str: string, length: number): string => {
    return str.length >= length ? str.substring(0, length) : str + ' '.repeat(length - str.length);
  };
  const padLeft = (str: string, length: number): string => {
    return str.length >= length ? str.substring(0, length) : ' '.repeat(length - str.length) + str;
  };
  const centerText = (str: string, width: number): string => {
    const padding = Math.max(0, width - str.length);
    const leftPad = Math.floor(padding / 2);
    const rightPad = padding - leftPad;
    return ' '.repeat(leftPad) + str + ' '.repeat(rightPad);
  };

  let content = '';
  content += '\n';
  content += `<div class="company-name">${companyInfo.name.toUpperCase()}</div>\n`;
  content += centerText(companyInfo.address, lineWidth) + '\n';
  content += centerText(companyInfo.city, lineWidth) + '\n';
  if (companyInfo.npwp) {
    content += centerText('NPWP: ' + companyInfo.npwp, lineWidth) + '\n';
  }
  content += divider + '\n';
  content += centerText('I N V O I C E', lineWidth) + '\n';
  content += divider + '\n';
  content += '\n';

  content += padRight(`No. Invoice  : ${invoice.invoiceNumber}`, 40);
  content += padRight(`Tanggal      : ${formatDateShort(invoice.date)}`, 40) + '\n';
  content += padRight(`No. Job Order: ${invoice.jobNumber}`, 80) + '\n';
  content += padRight(`Customer     : ${invoice.customer}`, 80) + '\n';
  content += padRight(`Jenis Pajak  : ${getTaxTypeLabel(invoice.taxType)}`, 80) + '\n';
  content += '\n';

  content += thinDivider + '\n';
  content += padRight('No.', 5);
  content += padRight('Deskripsi', 35);
  content += padLeft('Qty', 8);
  content += padLeft('Harga Satuan', 16);
  content += padLeft('Jumlah', 16) + '\n';
  content += thinDivider + '\n';

  invoice.items.forEach((item, index) => {
    content += padRight(String(index + 1) + '.', 5);
    content += padRight(item.description.substring(0, 33), 35);
    content += padLeft(String(item.quantity), 8);
    content += padLeft(formatCurrency(item.unitPrice), 16);
    content += padLeft(formatCurrency(item.amount), 16) + '\n';
  });

  content += thinDivider + '\n';

  const labelWidth = 60;
  const valueWidth = 20;

  content += padRight('', labelWidth - 10) + padRight('Subtotal', 10) + padLeft('Rp ' + formatCurrency(invoice.subtotal), valueWidth) + '\n';
  
  if (invoice.taxType === 'ppn') {
    content += padRight('', labelWidth - 10) + padRight('PPN (11%)', 10) + padLeft('Rp ' + formatCurrency(invoice.tax), valueWidth) + '\n';
  } else if (invoice.taxType === 'ppn-dibebaskan') {
    content += padRight('', labelWidth - 10) + padRight('PPN', 10) + padLeft('DIBEBASKAN', valueWidth) + '\n';
  } else {
    content += padRight('', labelWidth - 10) + padRight('PPN', 10) + padLeft('-', valueWidth) + '\n';
  }

  content += divider + '\n';
  content += padRight('', labelWidth - 10) + padRight('TOTAL', 10) + padLeft('Rp ' + formatCurrency(invoice.total), valueWidth) + '\n';
  content += divider + '\n';

  content += '\n';
  content += padRight('Terbilang:', lineWidth) + '\n';
  content += padRight(numberToWords(invoice.total) + ' Rupiah', lineWidth) + '\n';
  content += '\n';
  content += thinDivider + '\n';
  content += '\n';

  const signatureWidth = 26;
  content += padRight('', 4) + padRight(centerText('Hormat Kami,', signatureWidth), signatureWidth);
  content += padRight('', 24);
  content += padRight(centerText('Penerima,', signatureWidth), signatureWidth) + '\n';
  content += '\n\n\n\n';
  content += padRight('', 4) + padRight(centerText('( __________________ )', signatureWidth), signatureWidth);
  content += padRight('', 24);
  content += padRight(centerText('( __________________ )', signatureWidth), signatureWidth) + '\n';

  content += '\n';
  content += thinDivider + '\n';
  content += centerText('Terima kasih atas kepercayaan Anda', lineWidth) + '\n';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Invoice ${invoice.invoiceNumber}</title>
      <style>
        @page {
          size: auto;
          margin: 10mm;
        }
        body {
          font-family: 'Courier New', Courier, monospace;
          font-size: 14pt;
          line-height: 1.4;
          white-space: pre;
          margin: 0;
          padding: 20px;
          background: white;
          color: black;
        }
        .invoice-container {
          max-width: 800px;
          margin: 0 auto;
          text-align: center;
        }
        .invoice-content {
          text-align: left;
          display: inline-block;
          width: 100%;
        }
        .company-name {
          font-size: 30pt;
          font-weight: bold;
          text-align: center;
          white-space: normal;
          margin-bottom: 8px;
        }
        .header-info {
          text-align: center;
          font-size: 14pt;
          margin-bottom: 5px;
        }
        .divider {
          text-align: center;
          font-size: 14pt;
        }
        .content-row {
          font-size: 14pt;
        }
        @media print {
          body {
            font-size: 12pt;
          }
          .company-name {
            font-size: 30pt;
          }
          .header-info, .divider, .content-row {
            font-size: 12pt;
          }
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <div class="invoice-content">${content}</div>
      </div>
    </body>
    </html>
  `;
};

export const printInvoiceDotMatrix = (invoice: PrintInvoiceData) => {
  const htmlContent = generateDotMatrixHTML(invoice);

  const printWindow = window.open('', '_blank', 'width=800,height=600');
  if (printWindow) {
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  }
};
