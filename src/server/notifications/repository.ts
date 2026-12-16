import type { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/db";
import { dueDateWindow } from "@/server/dues/dates";

export const OVERDUE_CATEGORY = "overdue";
export const WHATSAPP_CHANNEL = "whatsapp";

export type OverdueNotificationMember = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  nextPaymentDate: Date | null;
  plan: { name: string; price: Prisma.Decimal } | null;
};

const overdueWhere = (organizationId: string, now: Date): Prisma.MemberWhereInput => ({
  organizationId,
  status: "active",
  nextPaymentDate: { lt: dueDateWindow(now).today },
});

const overdueSelect = {
  id: true,
  firstName: true,
  lastName: true,
  phone: true,
  nextPaymentDate: true,
  plan: { select: { name: true, price: true } },
} satisfies Prisma.MemberSelect;

/** Active members past due in the session gym, oldest first. */
export async function listOverdueForNotification(
  organizationId: string,
  now = new Date(),
): Promise<OverdueNotificationMember[]> {
  return prisma.member.findMany({
    where: overdueWhere(organizationId, now),
    select: overdueSelect,
    orderBy: [{ nextPaymentDate: "asc" }, { id: "asc" }],
  });
}

/**
 * Members of the set already sent a successful notification for the
 * category during the current Nicaragua day (dedupe key for the log).
 */
export async function filterAlreadyNotifiedToday(
  organizationId: string,
  memberIds: string[],
  category: string,
  now = new Date(),
): Promise<Set<string>> {
  if (memberIds.length === 0) return new Set();
  const { today } = dueDateWindow(now);
  const nextDay = new Date(today.getTime() + 86_400_000);
  const rows = await prisma.notificationLog.findMany({
    where: {
      organizationId,
      category,
      status: "sent",
      memberId: { in: memberIds },
      sentAt: { gte: today, lt: nextDay },
    },
    select: { memberId: true },
  });
  return new Set(rows.map((row) => row.memberId));
}

export async function recordNotification(input: {
  organizationId: string;
  memberId: string;
  category: string;
  status: "sent" | "failed";
  error?: string;
}) {
  return prisma.notificationLog.create({
    data: {
      organizationId: input.organizationId,
      memberId: input.memberId,
      category: input.category,
      channel: WHATSAPP_CHANNEL,
      status: input.status,
      error: input.error ?? null,
    },
  });
}

export type OverdueNotificationSummary = {
  overdue: number;
  sendable: number;
  withoutPhone: number;
  alreadyNotified: number;
};

/** Counts shown in the confirmation dialog; read-only. */
export async function getOverdueNotificationSummary(
  organizationId: string,
  now = new Date(),
): Promise<OverdueNotificationSummary> {
  const members = await listOverdueForNotification(organizationId, now);
  const already = await filterAlreadyNotifiedToday(
    organizationId,
    members.map((member) => member.id),
    OVERDUE_CATEGORY,
    now,
  );
  let sendable = 0;
  let withoutPhone = 0;
  for (const member of members) {
    if (already.has(member.id)) continue;
    if (member.phone) sendable++;
    else withoutPhone++;
  }
  return {
    overdue: members.length,
    sendable,
    withoutPhone,
    alreadyNotified: already.size,
  };
}
