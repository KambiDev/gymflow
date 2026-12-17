import "dotenv/config";

import assert from "node:assert/strict";
import { test } from "node:test";

import { prisma } from "../../lib/db";
import {
  listAttendanceToday,
  listCheckedInMemberIds,
  registerAttendanceForOrg,
  searchActiveMembersForCheckIn,
} from "./repository";

test("registers one entry per active member per Nicaragua day within the gym", async () => {
  const first = await prisma.organization.create({
    data: { name: "Attendance A" },
  });
  const second = await prisma.organization.create({
    data: { name: "Attendance B" },
  });
  const now = new Date("2026-11-02T12:00:00Z");
  const tomorrow = new Date("2026-11-03T12:00:00Z");

  try {
    const active = await prisma.member.create({
      data: {
        organizationId: first.id,
        firstName: "Ana",
        lastName: "López",
        phone: "88888888",
        status: "active",
      },
    });
    const inactive = await prisma.member.create({
      data: {
        organizationId: first.id,
        firstName: "Beto",
        lastName: "Ruiz",
        status: "inactive",
      },
    });
    const other = await prisma.member.create({
      data: {
        organizationId: second.id,
        firstName: "Carla",
        lastName: "Díaz",
        status: "active",
      },
    });

    // Active member of the gym: registered once, then deduplicated.
    assert.equal(
      await registerAttendanceForOrg(first.id, active.id, now),
      "registered",
    );
    assert.equal(
      await registerAttendanceForOrg(first.id, active.id, now),
      "duplicate",
    );

    // Inactive members and members of another gym are rejected.
    assert.equal(
      await registerAttendanceForOrg(first.id, inactive.id, now),
      "notFound",
    );
    assert.equal(
      await registerAttendanceForOrg(first.id, other.id, now),
      "notFound",
    );
    assert.equal(
      await registerAttendanceForOrg(second.id, other.id, now),
      "registered",
    );

    // The next Nicaragua day opens a new entry.
    assert.equal(
      await registerAttendanceForOrg(first.id, active.id, tomorrow),
      "registered",
    );

    // Today's list only covers this gym and this day.
    const today = await listAttendanceToday(first.id, now);
    assert.equal(today.total, 1);
    assert.equal(today.entries[0]?.memberId, active.id);
    assert.equal(today.entries[0]?.member.firstName, "Ana");
    assert.deepEqual([...(await listCheckedInMemberIds(first.id, now))], [
      active.id,
    ]);
    assert.equal((await listAttendanceToday(second.id, now)).total, 1);

    // Search only matches active members of the session gym.
    const found = await searchActiveMembersForCheckIn(first.id, "ana", 1);
    assert.deepEqual(
      found.members.map((member) => member.id),
      [active.id],
    );
    assert.equal(
      (await searchActiveMembersForCheckIn(first.id, "Beto", 1)).total,
      0,
    );
    assert.equal(
      (await searchActiveMembersForCheckIn(first.id, "Carla", 1)).total,
      0,
    );
    assert.equal(
      (await searchActiveMembersForCheckIn(first.id, "zzz", 1)).total,
      0,
    );
  } finally {
    await prisma.organization.deleteMany({
      where: { id: { in: [first.id, second.id] } },
    });
    await prisma.$disconnect();
  }
});
