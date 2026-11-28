import type { DemoLength } from '../types';

export interface DummyDataset {
  pdf: Record<string, unknown>;
  /** Number of table rows to draw in the editor preview. */
  rows: number;
}

const shared = {
  logo: 'https://via.placeholder.com/140x60?text=LOGO',
  qrCode: 'https://via.placeholder.com/100x100?text=QR',
  signature: { data: 'https://via.placeholder.com/200x60?text=Signature' },
};

const short: DummyDataset = {
  rows: 4,
  pdf: {
    ...shared,
    documentNumber: 'INV-1',
    documentTitle: 'Invoice',
    issueDate: '28 Jul 26',
    dueDate: '28 Aug 26',
    sender: { name: 'Acme', address: '1 Market St', phone: '123', email: 'a@b.co' },
    receiver: { name: 'Jo', address: '2 Oak Rd', phone: '456', email: 'j@k.co' },
    items: [
      {
        description: 'Item A', qty: 1, price: '₹100', total: '₹100',
        gstRate: '18%', taxAmount: '₹18', amount: '₹100', selected: true,
      },
      {
        description: 'Item B', qty: 2, price: '₹50', total: '₹100',
        gstRate: '18%', taxAmount: '₹18', amount: '₹100', selected: false,
      },
      {
        description: 'Item C', qty: 1, price: '₹75', total: '₹75',
        gstRate: '12%', taxAmount: '₹9', amount: '₹75', selected: true,
      },
      {
        description: 'Item D', qty: 3, price: '₹25', total: '₹75',
        gstRate: '12%', taxAmount: '₹9', amount: '₹75', selected: false,
      },
    ],
    subTotal: '₹350',
    discount: '₹0',
    tax: '₹0',
    total: '₹350',
    amountPaid: '₹0',
    amountDue: '₹350',
    notes: 'Thanks.',
    paymentInformation: 'Bank transfer',
    footer: 'Acme',
  },
};

const medium: DummyDataset = {
  rows: 18,
  pdf: {
    ...shared,
    documentNumber: 'INV-2026-0417',
    documentTitle: 'Tax Invoice',
    issueDate: '28 November 2026',
    dueDate: '28 December 2026',
    sender: {
      name: 'Acme Supplies Private Limited',
      address: '402, fourth floor, Business Park, Andheri East, Mumbai, Maharashtra 400069',
      phone: '+91 98765 43210',
      email: 'billing@acmesupplies.example.com',
    },
    receiver: {
      name: 'Rohan Sharma',
      address: 'B-12, Palm Grove Residency, Baner Road, Pune, Maharashtra 411045',
      phone: '+91 91234 56789',
      email: 'rohan.sharma@example.com',
    },
    items: Array.from({ length: 18 }, (_, i) => {
      const qty = i % 3 + 1;
      const unit = 1200 + i * 175;
      const total = qty * unit;
      const rate = 5 + (i % 3) * 5;
      return {
        description: `Service package ${i + 1} — monthly retainer and support`,
        qty,
        price: `₹${unit.toLocaleString('en-IN')}`,
        total: `₹${total.toLocaleString('en-IN')}`,
        gstRate: `${rate}%`,
        taxAmount: `₹${Math.round((total * rate) / 100).toLocaleString('en-IN')}`,
        amount: `₹${total.toLocaleString('en-IN')}`,
        selected: i % 4 !== 0,
      };
    }),
    subTotal: '₹48,600',
    discount: '₹1,000',
    tax: '₹4,320',
    total: '₹51,920',
    amountPaid: '₹10,000',
    amountDue: '₹41,920',
    notes: 'Please pay by the due date. A late fee of 1.5% per month applies after 30 days.',
    paymentInformation: 'HDFC Bank · A/C 1234567890 · IFSC HDFC0001234 · UPI acme@hdfc',
    footer: 'Acme Supplies Private Limited · GSTIN 27AABCU9603R1ZM · Confidential',
  },
};

const long: DummyDataset = {
  rows: 55,
  pdf: {
    ...shared,
    documentNumber: 'INV-2026-000000417-SUPER-LONG-REFERENCE',
    documentTitle: 'Detailed Tax Invoice with Extended Description of Services and Terms',
    issueDate: 'Monday, 28 November 2026',
    dueDate: 'Monday, 28 December 2026 (30 days from date of issue)',
    sender: {
      name: 'Acme Supplies and Technical Services Private Limited',
      address:
        '402, fourth floor, North Wing, Business Park, Near Metro Station, Andheri East, Mumbai, Maharashtra 400069, India',
      phone: '+91 98765 43210 (office) · +91 98765 43211 (accounts)',
      email: 'billing.department.desktop@acmesupplies.example.com',
    },
    receiver: {
      name: 'Rohan Sharma, Chief Procurement Officer, Operations Division',
      address:
        'B-12, Palm Grove Residency, Second Cross, Baner Road, Near Balewadi Stadium, Pune, Maharashtra 411045, India',
      phone: '+91 91234 56789 · +91 91234 56790 (fax)',
      email: 'rohan.sharma.procurement.operations@example.com',
    },
    items: Array.from({ length: 55 }, (_, i) => {
      const qty = i % 5 + 1;
      const unit = 999 + i * 233;
      const total = qty * unit;
      const rate = 5 + (i % 3) * 5;
      return {
        description: `Line item ${i + 1} — detailed description of the professional services rendered during the billing period, including planning, execution, review and reporting activities`,
        qty,
        price: `₹${unit.toLocaleString('en-IN')}`,
        total: `₹${total.toLocaleString('en-IN')}`,
        gstRate: `${rate}%`,
        taxAmount: `₹${Math.round((total * rate) / 100).toLocaleString('en-IN')}`,
        amount: `₹${total.toLocaleString('en-IN')}`,
        selected: i % 3 !== 0,
      };
    }),
    subTotal: '₹2,84,591',
    discount: '₹5,000',
    tax: '₹25,163',
    total: '₹3,04,754',
    amountPaid: '₹50,000',
    amountDue: '₹2,54,754',
    notes:
      'Payment is due within thirty (30) days of the invoice date. Please include the invoice number as the reference in all remittances. Interest at the rate of 1.5% per month will be charged on overdue amounts. For any queries regarding this invoice, please contact the accounts department during business hours (09:00–18:00 IST, Monday to Friday).',
    paymentInformation:
      'HDFC Bank · Account name: Acme Supplies and Technical Services Private Limited · A/C 1234567890 · IFSC HDFC0001234 · SWIFT HDFCINBB · UPI acme.accounts@hdfc',
    footer:
      'Acme Supplies and Technical Services Private Limited · GSTIN 27AABCU9603R1ZM · CIN U99999MH2026PTC000001 · This document is confidential and intended solely for the addressee.',
  },
};

export const DUMMY_DATASETS: Record<DemoLength, DummyDataset> = { short, medium, long };

/** Resolve a dotted Handlebars-style path against a dummy dataset. */
export function resolveDummyPath(path: string, dataset: DummyDataset): unknown {
  const parts = path.replace(/[{}]/g, '').trim().split('.');
  // Template placeholders are usually `{{pdf.x}}`; dataset already holds `pdf`.
  if (parts[0] === 'pdf') parts.shift();
  let current: unknown = dataset.pdf;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}
