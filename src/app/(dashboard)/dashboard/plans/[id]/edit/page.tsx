import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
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
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-6 p-6 lg:p-10">
      <Link
        href="/dashboard/plans"
        className={buttonVariants({
          variant: "ghost",
          size: "sm",
          className: "self-start",
        })}
      >
        ← Volver a planes
      </Link>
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
