import "dotenv/config";

import assert from "node:assert/strict";
import { test } from "node:test";

import { prisma } from "../../lib/db";
import {
  activatePlanForOrg,
  deactivatePlanForOrg,
  listPlans,
  updatePlanForOrg,
} from "./repository";

test("lists and deactivates plans only within the current gym", async () => {
  const first = await prisma.organization.create({ data: { name: "Isolation A" } });
  const second = await prisma.organization.create({ data: { name: "Isolation B" } });

  try {
    const own = await prisma.plan.create({ data: { name: "Test A", price: 100, durationDays: 30, organizationId: first.id } });
    const other = await prisma.plan.create({ data: { name: "Test B", price: 200, durationDays: 30, organizationId: second.id } });

    assert.deepEqual((await listPlans(first.id)).map((plan) => plan.id), [own.id]);
    assert.deepEqual((await listPlans(second.id)).map((plan) => plan.id), [other.id]);

    assert.equal((await deactivatePlanForOrg(first.id, other.id)).count, 0);
    assert.equal((await prisma.plan.findUniqueOrThrow({ where: { id: other.id } })).active, true);
    assert.equal((await deactivatePlanForOrg(first.id, own.id)).count, 1);
    assert.equal((await prisma.plan.findUniqueOrThrow({ where: { id: own.id } })).active, false);
  } finally {
    await prisma.organization.deleteMany({ where: { id: { in: [first.id, second.id] } } });
    await prisma.$disconnect();
  }
});

test("updates and reactivates plans only within the current gym", async () => {
  const first = await prisma.organization.create({ data: { name: "Edit A" } });
  const second = await prisma.organization.create({ data: { name: "Edit B" } });

  try {
    const own = await prisma.plan.create({ data: { name: "Mensual", price: 800, durationDays: 30, organizationId: first.id } });
    const taken = await prisma.plan.create({ data: { name: "Trimestral", price: 2000, durationDays: 90, organizationId: first.id } });
    const other = await prisma.plan.create({ data: { name: "Anual", price: 8000, durationDays: 365, organizationId: second.id } });

    // Another gym's plan is untouched.
    assert.equal((await updatePlanForOrg(first.id, other.id, { name: "Hackeado", price: "1", durationDays: 1 })).count, 0);
    assert.equal((await prisma.plan.findUniqueOrThrow({ where: { id: other.id } })).name, "Anual");

    // The same name may exist in a different gym.
    assert.equal((await updatePlanForOrg(first.id, own.id, { name: "Anual", price: "150.50", durationDays: 60 })).count, 1);
    const updated = await prisma.plan.findUniqueOrThrow({ where: { id: own.id } });
    assert.equal(updated.name, "Anual");
    assert.equal(updated.price.toFixed(2), "150.50");
    assert.equal(updated.durationDays, 60);

    // A repeated name inside the same gym violates the unique constraint.
    await assert.rejects(
      updatePlanForOrg(first.id, own.id, { name: "Trimestral", price: "150.50", durationDays: 60 }),
      (error: unknown) => (error as { code?: string }).code === "P2002",
    );

    // Reactivation only applies to deactivated plans of the same gym.
    await deactivatePlanForOrg(first.id, own.id);
    assert.equal((await activatePlanForOrg(second.id, own.id)).count, 0);
    assert.equal((await prisma.plan.findUniqueOrThrow({ where: { id: own.id } })).active, false);
    assert.equal((await activatePlanForOrg(first.id, taken.id)).count, 0);
    assert.equal((await activatePlanForOrg(first.id, own.id)).count, 1);
    assert.equal((await prisma.plan.findUniqueOrThrow({ where: { id: own.id } })).active, true);
  } finally {
    await prisma.organization.deleteMany({ where: { id: { in: [first.id, second.id] } } });
    await prisma.$disconnect();
  }
});
