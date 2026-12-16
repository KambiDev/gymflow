import { prisma } from "@/lib/db";

export function listPlans(organizationId: string) {
  return prisma.plan.findMany({
    where: { organizationId },
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
  });
}

export function findPlanForOrg(organizationId: string, id: string) {
  return prisma.plan.findFirst({ where: { id, organizationId } });
}

export function updatePlanForOrg(
  organizationId: string,
  id: string,
  data: { name: string; price: string; durationDays: number },
) {
  return prisma.plan.updateMany({ where: { id, organizationId }, data });
}

export function deactivatePlanForOrg(organizationId: string, id: string) {
  return prisma.plan.updateMany({
    where: { id, organizationId, active: true },
    data: { active: false },
  });
}

export function activatePlanForOrg(organizationId: string, id: string) {
  return prisma.plan.updateMany({
    where: { id, organizationId, active: false },
    data: { active: true },
  });
}
