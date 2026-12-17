import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db";
import { dueDateWindow } from "@/server/dues/dates";

export type CheckInResult = "registered" | "duplicate" | "notFound";

const PAGE_SIZE = 10;

/** Half-open interval covering one Nicaragua calendar day. */
function nicaraguaDay(now: Date) {
  const { today } = dueDateWindow(now);
  return { gte: today, lt: new Date(today.getTime() + 86_400_000) };
}

/**
 * One entry per active member of the gym per Nicaragua day. The check and the
 * insert share a serializable transaction so a double click cannot record two
 * entries.
 */
export async function registerAttendanceForOrg(
  organizationId: string,
  memberId: string,
  now = new Date(),
): Promise<CheckInResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const member = await tx.member.findFirst({
            where: { id: memberId, organizationId, status: "active" },
            select: { id: true },
          });
          if (!member) return "notFound";

          const existing = await tx.attendance.findFirst({
            where: {
              organizationId,
              memberId,
              checkedInAt: nicaraguaDay(now),
            },
            select: { id: true },
          });
          if (existing) return "duplicate";

          await tx.attendance.create({
            data: { organizationId, memberId, checkedInAt: now },
          });
          return "registered";
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < 2
      )
        continue;
      throw error;
    }
  }
  throw new Error("No se pudo registrar la entrada.");
}

/** Today's entries for the gym, newest first. */
export async function listAttendanceToday(
  organizationId: string,
  now = new Date(),
) {
  const where: Prisma.AttendanceWhereInput = {
    organizationId,
    checkedInAt: nicaraguaDay(now),
  };
  const [entries, total] = await Promise.all([
    prisma.attendance.findMany({
      where,
      select: {
        id: true,
        checkedInAt: true,
        memberId: true,
        member: {
          select: {
            firstName: true,
            lastName: true,
            plan: { select: { name: true } },
          },
        },
      },
      orderBy: [{ checkedInAt: "desc" }, { id: "desc" }],
      take: 200,
    }),
    prisma.attendance.count({ where }),
  ]);
  return { entries, total, pageSize: 200 };
}

/** Member ids that already have today's entry, for the register buttons. */
export async function listCheckedInMemberIds(
  organizationId: string,
  now = new Date(),
) {
  const rows = await prisma.attendance.findMany({
    where: { organizationId, checkedInAt: nicaraguaDay(now) },
    select: { memberId: true },
  });
  return new Set(rows.map((row) => row.memberId));
}

/** Active members of the gym for the check-in search box. */
export async function searchActiveMembersForCheckIn(
  organizationId: string,
  query: string,
  page: number,
) {
  const terms = query.trim().slice(0, 80).split(/\s+/).filter(Boolean);
  const where: Prisma.MemberWhereInput = {
    organizationId,
    status: "active",
    AND: terms.map((term) => ({
      OR: [
        { firstName: { contains: term, mode: "insensitive" } },
        { lastName: { contains: term, mode: "insensitive" } },
        { phone: { contains: term } },
      ],
    })),
  };

  const [members, total] = await Promise.all([
    prisma.member.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        plan: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.member.count({ where }),
  ]);

  return { members, total, pageSize: PAGE_SIZE };
}
