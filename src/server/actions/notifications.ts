"use server";

import { revalidatePath } from "next/cache";

import { requireOrgAdmin } from "@/lib/session";
import {
  OVERDUE_CATEGORY,
  filterAlreadyNotifiedToday,
  listOverdueForNotification,
  recordNotification,
} from "@/server/notifications/repository";
import {
  buildOverdueReminderParams,
  normalizePhoneForWhatsApp,
} from "@/server/notifications/messages";
import {
  sendTemplateMessage,
  whatsappConfigFromEnv,
} from "@/server/notifications/whatsapp";

/** Safety cap per click; the rest is picked up on the next run. */
const MAX_SENDS_PER_RUN = 50;

export type SendRemindersState = {
  error?: string;
  result?: {
    sent: number;
    failed: number;
    skippedNoPhone: number;
    skippedAlreadySent: number;
  };
};

export async function sendOverdueReminders(
  _state: SendRemindersState,
  formData: FormData,
): Promise<SendRemindersState> {
  const session = await requireOrgAdmin();
  if (formData.get("confirm") !== "on")
    return { error: "Confirma el envío de recordatorios." };
  const organizationId = session.user.organizationId;
  const now = new Date();
  const config = whatsappConfigFromEnv();
  if (!config) {
    return {
      error:
        "WhatsApp no está configurado: faltan WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID o WHATSAPP_TEMPLATE_OVERDUE.",
    };
  }

  const members = await listOverdueForNotification(organizationId, now);
  const alreadyNotified = await filterAlreadyNotifiedToday(
    organizationId,
    members.map((member) => member.id),
    OVERDUE_CATEGORY,
    now,
  );

  const pending = members.filter(
    (member) => !alreadyNotified.has(member.id) && member.phone,
  );
  const skippedNoPhone = members.filter(
    (member) => !alreadyNotified.has(member.id) && !member.phone,
  ).length;

  let sent = 0;
  let failed = 0;
  for (const member of pending.slice(0, MAX_SENDS_PER_RUN)) {
    const to = normalizePhoneForWhatsApp(member.phone ?? "");
    if (!to) {
      await recordNotification({
        organizationId,
        memberId: member.id,
        category: OVERDUE_CATEGORY,
        status: "failed",
        error: "Teléfono no reconocido",
      });
      failed++;
      continue;
    }
    try {
      await sendTemplateMessage(
        config,
        to,
        config.template,
        buildOverdueReminderParams({
          member,
          organizationName: session.user.organizationName ?? "Gimnasio",
          now,
        }),
      );
      await recordNotification({
        organizationId,
        memberId: member.id,
        category: OVERDUE_CATEGORY,
        status: "sent",
      });
      sent++;
    } catch (error) {
      await recordNotification({
        organizationId,
        memberId: member.id,
        category: OVERDUE_CATEGORY,
        status: "failed",
        error: (error instanceof Error ? error.message : "Error desconocido").slice(
          0,
          300,
        ),
      });
      failed++;
    }
  }

  revalidatePath("/dashboard/alerts");
  revalidatePath("/dashboard");

  return {
    result: {
      sent,
      failed,
      skippedNoPhone,
      skippedAlreadySent: alreadyNotified.size,
    },
  };
}
