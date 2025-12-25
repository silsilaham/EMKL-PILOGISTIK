import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { printInvoice, printInvoiceDotMatrix, PrintInvoiceData } from '@/lib/printInvoice';
import { formatCurrency, formatDate } from '@/lib/format';
import { companyInfo } from '@/config/company';
import { Printer, X } from 'lucide-react';

interface InvoiceData {
  id: string;
  invoice_number?: string;
  invoiceNumber?: string;
  job_number?: string;
  jobNumber?: string;
  date: string;
  due_date?: string;
  dueDate?: string;
  customer_name?: string;
  customer?: string;
  tax_type?: 'ppn' | 'non-ppn' | 'ppn-dibebaskan';
  taxType?: 'ppn' | 'non-ppn' | 'ppn-dibebaskan';
  items: Array<{
    id?: string;
    description: string;
    quantity: number;
    unit_price?: number;
    unitPrice?: number;
    amount: number;
  }>;
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
}

interface InvoicePreviewDialogProps {
  invoice: InvoiceData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const taxTypeLabels: Record<string, string> = {
  'ppn': 'Kena PPN (11%)',
  'non-ppn': 'Tidak Kena PPN',
  'ppn-dibebaskan': 'PPN Dibebaskan',
};

export function InvoicePreviewDialog({ invoice, open, onOpenChange }: InvoicePreviewDialogProps) {
  if (!invoice) return null;

  const invoiceNumber = invoice.invoice_number || invoice.invoiceNumber || '';
  const jobNumber = invoice.job_number || invoice.jobNumber || '';
  const dueDate = invoice.due_date || invoice.dueDate || '';
  const customerName = invoice.customer_name || invoice.customer || '';
  const taxType = invoice.tax_type || invoice.taxType || 'ppn';

  const getPrintData = (): PrintInvoiceData => ({
    invoiceNumber,
    jobNumber,
    date: invoice.date,
    dueDate,
    customer: customerName,
    taxType: taxType as 'ppn' | 'non-ppn' | 'ppn-dibebaskan',
    items: invoice.items.map(item => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unit_price || item.unitPrice || 0,
      amount: item.amount,
    })),
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    total: invoice.total,
    notes: invoice.notes,
  });

  const handlePrint = () => {
    printInvoice(getPrintData());
  };

  const handlePrintDotMatrix = () => {
    printInvoiceDotMatrix(getPrintData());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl flex items-center gap-2">
            Preview Invoice - {invoiceNumber}
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] w-full">
          <div className="bg-card border rounded-lg p-6 space-y-6">
            {/* Header */}
            <div className="flex justify-between items-start border-b pb-4">
              <div>
                <h2 className="text-2xl font-bold text-primary">{companyInfo.name}</h2>
                <p className="text-sm text-muted-foreground">{companyInfo.address}</p>
                <p className="text-sm text-muted-foreground">{companyInfo.city}</p>
              </div>
              <div className="text-right">
                <h3 className="text-3xl font-bold">INVOICE</h3>
                <p className="text-primary font-semibold">{invoiceNumber}</p>
              </div>
            </div>

            {/* Info Section */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs uppercase text-muted-foreground mb-1">Ditagihkan Kepada</p>
                <p className="font-semibold text-lg">{customerName}</p>
              </div>
              <div className="text-right space-y-1">
                <p><span className="text-muted-foreground">No. Job Order:</span> <span className="font-medium">{jobNumber}</span></p>
                <p><span className="text-muted-foreground">Tanggal:</span> <span className="font-medium">{formatDate(invoice.date)}</span></p>
                <p><span className="text-muted-foreground">Jatuh Tempo:</span> <span className="font-medium">{formatDate(dueDate)}</span></p>
                <p>
                  <span className="text-muted-foreground">Jenis Pajak:</span>{' '}
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    taxType === 'ppn' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                    taxType === 'non-ppn' ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400' :
                    'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                  }`}>
                    {taxTypeLabels[taxType]}
                  </span>
                </p>
              </div>
            </div>

            {/* Items Table */}
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-primary text-primary-foreground">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs uppercase font-semibold w-12">No</th>
                    <th className="px-4 py-3 text-left text-xs uppercase font-semibold">Deskripsi</th>
                    <th className="px-4 py-3 text-center text-xs uppercase font-semibold w-16">Qty</th>
                    <th className="px-4 py-3 text-right text-xs uppercase font-semibold w-32">Harga</th>
                    <th className="px-4 py-3 text-right text-xs uppercase font-semibold w-32">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item, index) => (
                    <tr key={item.id || index} className="border-b last:border-0">
                      <td className="px-4 py-3 text-center">{index + 1}</td>
                      <td className="px-4 py-3">{item.description}</td>
                      <td className="px-4 py-3 text-center">{item.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono">{formatCurrency(item.unit_price || item.unitPrice || 0)}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end">
              <div className="w-72 space-y-2">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-mono">{formatCurrency(invoice.subtotal)}</span>
                </div>
                {taxType === 'ppn' && (
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">PPN (11%)</span>
                    <span className="font-mono">{formatCurrency(invoice.tax)}</span>
                  </div>
                )}
                {taxType === 'ppn-dibebaskan' && (
                  <div className="flex justify-between py-2 border-b">
                    <span className="text-muted-foreground">PPN</span>
                    <span className="italic">DIBEBASKAN</span>
                  </div>
                )}
                <div className="flex justify-between py-3 bg-primary text-primary-foreground rounded-lg px-4 -mx-2">
                  <span className="font-semibold">TOTAL</span>
                  <span className="font-mono font-bold">{formatCurrency(invoice.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="gap-2 sm:gap-0 flex-wrap">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="w-4 h-4 mr-2" />
            Tutup
          </Button>
          <Button variant="outline" onClick={handlePrintDotMatrix}>
            <Printer className="w-4 h-4 mr-2" />
            Cetak Dot Matrix
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Cetak Invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
