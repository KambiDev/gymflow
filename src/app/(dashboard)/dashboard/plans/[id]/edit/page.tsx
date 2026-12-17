import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requireOrgSession } from "@/lib/session";
import { updatePlan } from "@/server/actions/plans";
import { findPlanForOrg } from "@/server/plans/repository";

import { PlanForm } from "../../plan-form";

export const instant = false;
export const metadata: Metadata = { title: "Editar plan" };

export default async function EditPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireOrgSession();
  const { id } = await params;
  const plan = await findPlanForOrg(session.user.organizationId, id);
  if (!plan) notFound();

  const action = updatePlan.bind(null, plan.id);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6 lg:p-10">
      <Card>
        <CardHeader>
          <CardTitle>Editar plan</CardTitle>
          <CardDescription>
            {plan.name}. Los cambios aplican a cobros futuros; los períodos ya
            cobrados no cambian.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PlanForm
            action={action}
            initial={plan}
            submitLabel="Guardar cambios"
            successMessage="Plan actualizado correctamente."
          />
        </CardContent>
      </Card>
    </main>
  );
}
