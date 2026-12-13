import { notFound } from "next/navigation";
import ComposeForm from "@/components/ComposeForm";
import { ATTACHMENT_INDEX, findClient, findInvoice } from "@/lib/portal/data";

export default async function ComposePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; invId: string }>;
  searchParams: Promise<{ sim?: string }>;
}) {
  const { id, invId } = await params;
  const { sim } = await searchParams;
  const client = findClient(id);
  const found = findInvoice(invId);
  if (!client || !found || found.client.id !== id) notFound();

  const { invoice } = found;
  const attachments = ATTACHMENT_INDEX.filter((a) => a.ownerRef === id);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm text-stone-500">
        {client.name} · invoice {invoice.number} · due {invoice.due}
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Prepare invoice email</h1>
      <p className="mt-1 text-sm text-stone-600">
        Drafts are stored in the simulated mailbox only. Nothing leaves this machine.
      </p>

      <div className="mt-6 rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <ComposeForm
          to={client.contactEmail}
          subjectPlaceholder={`Invoice ${invoice.number} — payment due ${invoice.due}`}
          messagePlaceholder={`Hi ${client.contact.split(" ")[0]},\n\nPlease find invoice ${invoice.number} attached…`}
          attachments={attachments}
          invoiceNumber={invoice.number}
          clientId={client.id}
          simulateAmbiguous={sim === "ambiguous"}
          simulateChanged={sim === "changed"}
        />
      </div>
    </div>
  );
}
