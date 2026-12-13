/**
 * Synthetic demo dataset for the local client portal.
 * Everything here is fabricated; no real people, companies or invoices.
 */

export interface PortalClient {
  id: string;
  name: string;
  contact: string;
  contactEmail: string;
  address: string;
  projects: { id: string; name: string; status: string }[];
  invoices: {
    id: string;
    number: string;
    issued: string;
    due: string;
    amount: number;
    currency: string;
    projectId: string;
    lineItems: { description: string; qty: number; rate: number }[];
    file: string;
  }[];
}

export const PORTAL_CLIENTS: PortalClient[] = [
  {
    id: "aurora-bakery",
    name: "Aurora Bakery",
    contact: "Marta Lindqvist",
    contactEmail: "billing@aurorabakery.example",
    address: "14 Quarry Road, Leeds LS2 4PD",
    projects: [{ id: "p-aurora-site", name: "Brand refresh & packaging", status: "invoiced" }],
    invoices: [
      {
        id: "inv-1041", number: "INV-1041", issued: "2026-02-01", due: "2026-03-01",
        amount: 1240, currency: "GBP", projectId: "p-aurora-site",
        lineItems: [
          { description: "Packaging design — 6 SKUs", qty: 1, rate: 880 },
          { description: "Artwork production", qty: 4, rate: 90 },
        ],
        file: "INV-1041.pdf",
      },
    ],
  },
  {
    id: "blue-ridge-studio",
    name: "Blue Ridge Studio",
    contact: "Owen Park",
    contactEmail: "hello@blueridge.example",
    address: "2 Foundry Lane, Bristol BS1 6QH",
    projects: [{ id: "p-blue-site", name: "Photography site build", status: "invoiced" }],
    invoices: [
      {
        id: "inv-1042", number: "INV-1042", issued: "2026-02-05", due: "2026-03-05",
        amount: 860.5, currency: "GBP", projectId: "p-blue-site",
        lineItems: [
          { description: "Gallery build", qty: 1, rate: 640 },
          { description: "Image optimisation", qty: 6, rate: 36.75 },
        ],
        file: "INV-1042.pdf",
      },
    ],
  },
  {
    id: "cobalt-fitness",
    name: "Cobalt Fitness",
    contact: "Priya Raman",
    contactEmail: "accounts@cobaltfitness.example",
    address: "Unit 7, Dockside, Cardiff CF10 4PA",
    projects: [{ id: "p-cobalt-app", name: "Booking app UI", status: "invoiced" }],
    invoices: [
      {
        id: "inv-1043", number: "INV-1043", issued: "2026-02-08", due: "2026-03-10",
        amount: 415, currency: "GBP", projectId: "p-cobalt-app",
        lineItems: [{ description: "Screen design (3 screens)", qty: 3, rate: 138.33 }],
        file: "INV-1043.pdf",
      },
    ],
  },
  {
    id: "dune-and-co",
    name: "Dune & Co",
    contact: "Sam Okafor",
    contactEmail: "ap@duneco.example",
    address: "88 Colville Mews, London W11 2DA",
    projects: [{ id: "p-dune-retail", name: "Retail rollout", status: "invoiced" }],
    invoices: [
      {
        id: "inv-1044", number: "INV-1044", issued: "2026-02-11", due: "2026-03-13",
        amount: 2200, currency: "GBP", projectId: "p-dune-retail",
        lineItems: [{ description: "Rollout artwork", qty: 1, rate: 2200 }],
        file: "INV-1044.pdf",
      },
    ],
  },
  {
    id: "everline-media",
    name: "Everline Media",
    contact: "Tessa Moreau",
    contactEmail: "finance@everlinemedia.example",
    address: "5 Halyard Street, Glasgow G1 3RN",
    projects: [{ id: "p-everline-campaign", name: "Q1 campaign", status: "invoiced" }],
    invoices: [
      {
        id: "inv-1045", number: "INV-1045", issued: "2026-02-14", due: "2026-03-16",
        amount: 990, currency: "GBP", projectId: "p-everline-campaign",
        lineItems: [{ description: "Campaign assets", qty: 1, rate: 990 }],
        file: "INV-1045.pdf",
      },
    ],
  },
];

/** Explicit attachment identifiers known to the portal (used for preflight). */
export const ATTACHMENT_INDEX = PORTAL_CLIENTS.flatMap((c) =>
  c.invoices.map((inv) => ({
    id: inv.number,
    file: inv.file,
    label: `${inv.number} — ${c.name} — ${inv.currency} ${inv.amount.toFixed(2)}`,
    ownerRef: c.id,
  })),
);

export function findClient(id: string) {
  return PORTAL_CLIENTS.find((c) => c.id === id);
}

export function findInvoice(id: string) {
  for (const c of PORTAL_CLIENTS) {
    const inv = c.invoices.find((i) => i.id === id || i.number === id);
    if (inv) return { client: c, invoice: inv };
  }
  return null;
}

/** Sample client CSV, including deliberate failures. See docs/CAPABILITIES.md. */
export const SAMPLE_CSV = `client_name,contact_email,invoice_number,amount_due,due_date,notes
Aurora Bakery,billing@aurorabakery.example,INV-1041,1240.00,2026-03-01,Net 30 — thank you
Blue Ridge Studio,hello@blueridge.example,INV-1042,860.50,2026-03-05,
Blue Ridge Studio,hello@blueridge.example,INV-1042,860.50,2026-03-05,
Cobalt Fitness,accounts@cobaltfitness,INV-1043,415.00,2026-03-10,
Dune & Co,ap@duneco.example,INV-9999,2200.00,2026-03-13,Invoice not raised yet
Everline Media,finance@everlinemedia.example,INV-1045,990.00,2026-03-16,Payment terms extended
`;
