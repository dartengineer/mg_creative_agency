import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { projects } from "@/lib/projects";
import { InvoiceEditor } from "@/components/billing/Editors";

export default async function NewInvoicePage({ params }: PageProps<"/admin/projects/[id]/invoices/new">) {
  await requireManager();
  const { id } = await params;
  const project = await projects.get(id);
  if (!project) notFound();
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/admin/projects/${project.id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project.title}</Link>
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">New invoice</h1>
        <p className="mt-1 text-ink/60">
          For extra work or agreed exceptions. Deposit invoices are created automatically when a quotation is accepted, and the balance
          invoice from the project page.
        </p>
      </div>
      <InvoiceEditor projectId={project.id} defaultTitle={`Additional work — ${project.title}`} />
    </div>
  );
}
