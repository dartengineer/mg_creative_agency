import Link from "next/link";
import { notFound } from "next/navigation";
import { requireManager } from "@/lib/auth";
import { projects } from "@/lib/projects";
import { getService } from "@/lib/site";
import { getSettings } from "@/lib/settings";
import { QuoteEditor } from "@/components/billing/Editors";
import { isoDay } from "@/lib/format";

export default async function NewQuotePage({ params }: PageProps<"/admin/projects/[id]/quotes/new">) {
  const { billing } = await getSettings();
  await requireManager();
  const { id } = await params;
  const project = await projects.get(id);
  if (!project) notFound();
  const validUntil = isoDay(billing.quoteValidDays);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/admin/projects/${project.id}`} className="text-sm font-medium text-ink/55 hover:text-brand-700">← {project.title}</Link>
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-brand-900">New quotation</h1>
        <p className="mt-1 text-ink/60">The client sees it in their portal once you send it, and can accept it online.</p>
      </div>
      <QuoteEditor
        projectId={project.id}
        defaults={{
          title: project.title,
          summary: project.description,
          deliverables: "",
          timeline: "",
          revisions: 2,
          items: project.services.map((s) => ({ description: getService(s)?.name ?? s, quantity: 1, unit_price: 0 })),
          discount: 0,
          tax_percent: billing.vatPercent,
          deposit_percent: billing.depositPercent,
          valid_until: validUntil,
          terms: billing.defaultTerms,
        }}
      />
    </div>
  );
}
