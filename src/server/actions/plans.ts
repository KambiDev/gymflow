"use server";

import { Prisma } from "@/generated/prisma/client";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/db";
import { requireOrgSession } from "@/lib/session";
import {
  activatePlanForOrg,
  deactivatePlanForOrg,
  updatePlanForOrg,
} from "@/server/plans/repository";
import { planSchema } from "@/server/plans/validation";

export type PlanFormState = { error?: string; success?: boolean };

export async function createPlan(
  _state: PlanFormState,
  formData: FormData,
): Promise<PlanFormState> {
  const session = await requireOrgSession();
  const parsed = planSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
    durationDays: formData.get("durationDays"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  }

  try {
    await prisma.plan.create({
      data: { ...parsed.data, organizationId: session.user.organizationId },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Ya existe un plan con ese nombre en tu gimnasio." };
    }
    throw error;
  }

  revalidatePath("/dashboard/plans");
  return { success: true };
}

export async function updatePlan(
  planId: string,
  _state: PlanFormState,
  formData: FormData,
): Promise<PlanFormState> {
  const session = await requireOrgSession();
  if (!planId || planId.length > 100) return { error: "Plan no encontrado." };

  const parsed = planSchema.safeParse({
    name: formData.get("name"),
    price: formData.get("price"),
    durationDays: formData.get("durationDays"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Revisa los datos." };
  }

  try {
    const updated = await updatePlanForOrg(
      session.user.organizationId,
      planId,
      parsed.data,
    );
    if (updated.count === 0) return { error: "Plan no encontrado." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Ya existe un plan con ese nombre en tu gimnasio." };
    }
    throw error;
  }

  revalidatePath("/dashboard/plans");
  revalidatePath(`/dashboard/plans/${planId}/edit`);
  return { success: true };
}

export async function deactivatePlan(formData: FormData) {
  const session = await requireOrgSession();
  const id = formData.get("id");

  if (typeof id !== "string" || !id || id.length > 100) {
    return;
  }

  await deactivatePlanForOrg(session.user.organizationId, id);

  revalidatePath("/dashboard/plans");
}

export async function activatePlan(formData: FormData) {
  const session = await requireOrgSession();
  const id = formData.get("id");

  if (typeof id !== "string" || !id || id.length > 100) {
    return;
  }

  await activatePlanForOrg(session.user.organizationId, id);

  revalidatePath("/dashboard/plans");
}
