import "dotenv/config";

import assert from "node:assert/strict";
import { test } from "node:test";

import { prisma } from "../../lib/db";
import {
  OVERDUE_CATEGORY,
  filterAlreadyNotifiedToday,
  getOverdueNotificationSummary,
  listOverdueForNotification,
  recordNotification,
} from "./repository";

test("lists overdue members and dedupes sends per Nicaragua day", async () => {
  const [first, second] = await prisma.$transaction([
    prisma.organization.create({ data: { name: "Notify A" } }),
    prisma.organization.create({ data: { name: "Notify B" } }),
  ]);
  const now = new Date("2026-11-02T12:00:00Z");
  try {
    const plan = await prisma.plan.create({
      data: {
        organizationId: first.id,
        name: "Mensual",
        price: 1500,
        durationDays: 30,
      },
    });
    const [withPhone, withoutPhone, notDue, inactive, otherGym] =
      await prisma.$transaction([
        prisma.member.create({
          data: {
            organizationId: first.id,
            firstName: "Ana",
            lastName: "López",
            phone: "88888888",
            planId: plan.id,
            nextPaymentDate: new Date("2026-11-01T06:00:00Z"),
          },
        }),
        prisma.member.create({
          data: {
            organizationId: first.id,
            firstName: "Beto",
            lastName: "Ruiz",
            nextPaymentDate: new Date("2026-10-20T06:00:00Z"),
          },
        }),
        prisma.member.create({
          data: {
            organizationId: first.id,
            firstName: "Futura",
            lastName: "Vence",
            nextPaymentDate: new Date("2026-11-02T06:00:00Z"),
          },
        }),
        prisma.member.create({
          data: {
            organizationId: first.id,
            firstName: "Baja",
            lastName: "Vencida",
            status: "inactive",
            nextPaymentDate: new Date("2026-10-01T06:00:00Z"),
          },
        }),
        prisma.member.create({
          data: {
            organizationId: second.id,
            firstName: "Otro",
            lastName: "Gimnasio",
            phone: "77777777",
            nextPaymentDate: new Date("2026-10-01T06:00:00Z"),
          },
        }),
      ]);

    const overdue = await listOverdueForNotification(first.id, now);
    assert.deepEqual(
      overdue.map((member) => member.firstName),
      ["Beto", "Ana"],
    );
    assert.equal(overdue[1]?.plan?.price.toString(), "1500");
    assert.equal(
      (await listOverdueForNotification(second.id, now)).map(
        (member) => member.firstName,
      )[0],
      "Otro",
    );

    assert.equal(
      (await getOverdueNotificationSummary(first.id, now)).overdue,
      2,
    );
    assert.deepEqual(await getOverdueNotificationSummary(first.id, now), {
      overdue: 2,
      sendable: 1,
      withoutPhone: 1,
      alreadyNotified: 0,
    });

    await recordNotification({
      organizationId: first.id,
      memberId: withPhone.id,
      category: OVERDUE_CATEGORY,
      status: "sent",
    });
    await recordNotification({
      organizationId: first.id,
      memberId: withoutPhone.id,
      category: OVERDUE_CATEGORY,
      status: "failed",
      error: "provider rejected",
    });
    // Pin the log inside the day under test: sentAt defaults to the wall clock.
    await prisma.notificationLog.updateMany({
      where: { organizationId: first.id },
      data: { sentAt: now },
    });

    // Same Nicaragua day: the successful send is skipped, the failure is retried.
    const already = await filterAlreadyNotifiedToday(
      first.id,
      [withPhone.id, withoutPhone.id, notDue.id, inactive.id],
      OVERDUE_CATEGORY,
      now,
    );
    assert.deepEqual([...already], [withPhone.id]);

    // Next Nicaragua day: the member is eligible again.
    const tomorrow = new Date("2026-11-03T12:00:00Z");
    assert.equal(
      (
        await filterAlreadyNotifiedToday(
          first.id,
          [withPhone.id],
          OVERDUE_CATEGORY,
          tomorrow,
        )
      ).size,
      0,
    );

    // Another gym's log never suppresses this gym's sends.
    assert.equal(
      (
        await filterAlreadyNotifiedToday(
          second.id,
          [otherGym.id],
          OVERDUE_CATEGORY,
          now,
        )
      ).size,
      0,
    );

    assert.deepEqual(await getOverdueNotificationSummary(first.id, now), {
      overdue: 2,
      sendable: 0,
      withoutPhone: 1,
      alreadyNotified: 1,
    });
  } finally {
    await prisma.organization.deleteMany({
      where: { id: { in: [first.id, second.id] } },
    });
    await prisma.$disconnect();
  }
});
