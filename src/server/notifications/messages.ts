import { managuaDayNumber } from "@/server/dues/dates";

export type OverdueReminderRecipient = {
  firstName: string;
  lastName: string;
  phone: string | null;
  nextPaymentDate: Date | null;
  plan: { name: string; price: { toString(): string } } | null;
};

const digitsOnly = (value: string) => value.replace(/\D/g, "");

/**
 * E.164 without "+", for Nicaragua (+505) landline/mobile numbers.
 * Returns null when the number cannot be recognized.
 */
export function normalizePhoneForWhatsApp(phone: string): string | null {
  let digits = digitsOnly(phone);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 8) return `505${digits}`;
  if (digits.startsWith("505") && digits.length >= 11) return digits;
  return null;
}

export function formatNio(amount: { toString(): string }): string {
  const value = Number(amount.toString());
  if (!Number.isFinite(value)) return "";
  return `C$ ${value.toLocaleString("es-NI", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Whole Nicaragua calendar days between the due date and today (≥ 1 when overdue). */
export function daysOverdue(nextPaymentDate: Date, now: Date): number {
  const days = Math.round(
    (managuaDayNumber(now) - managuaDayNumber(nextPaymentDate)) / 86_400_000,
  );
  return Math.max(1, days);
}

/**
 * Positional parameters for the approved Meta template
 * ({{1}} socio, {{2}} gimnasio, {{3}} plan, {{4}} monto, {{5}} días de atraso).
 */
export function buildOverdueReminderParams(input: {
  member: OverdueReminderRecipient;
  organizationName: string;
  now: Date;
}): string[] {
  const { member, organizationName, now } = input;
  const fullName = `${member.firstName} ${member.lastName}`.trim();
  return [
    fullName,
    organizationName,
    member.plan?.name ?? "tu membresía",
    member.plan ? formatNio(member.plan.price) : "",
    member.nextPaymentDate
      ? String(daysOverdue(member.nextPaymentDate, now))
      : "1",
  ];
}
