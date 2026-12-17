import "dotenv/config";

import assert from "node:assert/strict";
import { test } from "node:test";
import bcrypt from "bcryptjs";

import { prisma } from "../../lib/db";
import {
  createOrganization,
  findOrganization,
  setOrganizationContact,
  setOrganizationPaidUntil,
  setOrganizationStatus,
} from "./repository";
import { contactSchema } from "./validation";

test("provisions an administrator atomically and toggles only the selected gym", async () => {
  const other = await prisma.organization.create({
    data: { name: "Other org test" },
  });
  let createdId: string | undefined;
  try {
    const fields = {
      name: "Provisioning test",
      contactName: "Test Owner",
      contactEmail: `owner-${crypto.randomUUID()}@example.test`,
      contactPhone: null,
      adminPassword: crypto.randomUUID(),
    };
    const created = await createOrganization(fields);
    createdId = created.id;
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: fields.contactEmail },
    });
    assert.equal(admin.organizationId, created.id);
    assert.equal(admin.role, "admin");
    assert.notEqual(admin.passwordHash, fields.adminPassword);
    assert.equal(
      await bcrypt.compare(fields.adminPassword, admin.passwordHash),
      true,
    );

    assert.equal(
      (await setOrganizationStatus(created.id, "suspended")).count,
      1,
    );
    assert.equal((await findOrganization(created.id))?.status, "suspended");
    assert.equal((await findOrganization(other.id))?.status, "active");
    assert.equal((await setOrganizationStatus(created.id, "active")).count, 1);
    assert.equal(
      (await setOrganizationStatus("does-not-exist", "suspended")).count,
      0,
    );
    const paidUntil = new Date("2026-12-01T05:59:59.999Z");
    assert.equal(
      (await setOrganizationPaidUntil(created.id, paidUntil)).count,
      1,
    );
    assert.equal(
      (
        await findOrganization(created.id)
      )?.subscriptionPaidUntil?.toISOString(),
      paidUntil.toISOString(),
    );
    assert.equal((await setOrganizationPaidUntil(created.id, null)).count, 1);
    assert.equal(
      (await findOrganization(created.id))?.subscriptionPaidUntil,
      null,
    );
    assert.equal(
      (await findOrganization(other.id))?.subscriptionPaidUntil,
      null,
    );
  } finally {
    await prisma.organization.deleteMany({
      where: { id: { in: [other.id, ...(createdId ? [createdId] : [])] } },
    });
    await prisma.$disconnect();
  }
});

test("updates contact details of one gym without touching users or other gyms", async () => {
  const first = await prisma.organization.create({
    data: {
      name: "Contact A",
      contactName: "Old Name",
      contactEmail: "old-contact@a.test",
      contactPhone: "11111111",
    },
  });
  const second = await prisma.organization.create({
    data: { name: "Contact B", contactName: "Other Owner" },
  });
  try {
    const admin = await prisma.user.create({
      data: {
        email: "gym-admin@a.test",
        name: "Old Name",
        passwordHash: "not-a-real-hash",
        role: "admin",
        organizationId: first.id,
      },
    });

    // Normalization belongs to contactSchema (the action parses before saving).
    const details = contactSchema.parse({
      contactName: " New Name ",
      contactEmail: "NEW@A.TEST",
      contactPhone: "",
    });
    assert.equal(
      (await setOrganizationContact("does-not-exist", details)).count,
      0,
    );
    assert.equal((await setOrganizationContact(first.id, details)).count, 1);

    const updated = await prisma.organization.findUniqueOrThrow({
      where: { id: first.id },
    });
    assert.equal(updated.contactName, "New Name");
    assert.equal(updated.contactEmail, "new@a.test");
    assert.equal(updated.contactPhone, null);

    const other = await prisma.organization.findUniqueOrThrow({
      where: { id: second.id },
    });
    assert.equal(other.contactName, "Other Owner");

    // Contact edits never change user accounts: the admin still signs in with
    // the original email.
    const unchanged = await prisma.user.findUniqueOrThrow({
      where: { id: admin.id },
    });
    assert.equal(unchanged.email, "gym-admin@a.test");
    assert.equal(unchanged.name, "Old Name");
  } finally {
    await prisma.organization.deleteMany({
      where: { id: { in: [first.id, second.id] } },
    });
    await prisma.$disconnect();
  }
});
