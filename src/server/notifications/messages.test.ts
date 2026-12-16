import assert from "node:assert/strict";
import { test } from "node:test";

import {
  buildOverdueReminderParams,
  daysOverdue,
  formatNio,
  normalizePhoneForWhatsApp,
} from "./messages";

test("normalizes Nicaraguan phone numbers to E.164 without plus", () => {
  assert.equal(normalizePhoneForWhatsApp("8888 8888"), "50588888888");
  assert.equal(normalizePhoneForWhatsApp("+505 8888-8888"), "50588888888");
  assert.equal(normalizePhoneForWhatsApp("(505) 8888 8888"), "50588888888");
  assert.equal(normalizePhoneForWhatsApp("0050588888888"), "50588888888");
  assert.equal(normalizePhoneForWhatsApp("88888888"), "50588888888");
  assert.equal(normalizePhoneForWhatsApp(""), null);
  assert.equal(normalizePhoneForWhatsApp("12345"), null);
  assert.equal(normalizePhoneForWhatsApp("505"), null);
  assert.equal(normalizePhoneForWhatsApp("sin telefono"), null);
});

test("formats amounts as Nicaraguan córdobas", () => {
  const amount = (value: string) => ({ toString: () => value });
  assert.equal(formatNio(amount("1500")), "C$ 1,500.00");
  assert.equal(formatNio(amount("850.5")), "C$ 850.50");
  assert.equal(formatNio(amount("abc")), "");
});

test("counts whole Nicaragua calendar days of delay", () => {
  assert.equal(
    daysOverdue(
      new Date("2026-11-01T06:00:00Z"),
      new Date("2026-11-03T12:00:00Z"),
    ),
    2,
  );
  // 2026-11-02T05:59:59Z is still 2026-11-01 on the Nicaragua calendar.
  assert.equal(
    daysOverdue(
      new Date("2026-11-02T05:59:59Z"),
      new Date("2026-11-02T12:00:00Z"),
    ),
    1,
  );
  // A same-morning due date still reports at least one day.
  assert.equal(
    daysOverdue(
      new Date("2026-11-02T05:59:59Z"),
      new Date("2026-11-02T06:00:00Z"),
    ),
    1,
  );
});

test("builds the five positional template parameters", () => {
  const now = new Date("2026-11-03T12:00:00Z");
  assert.deepEqual(
    buildOverdueReminderParams({
      member: {
        firstName: "Ana",
        lastName: "López",
        phone: "88888888",
        nextPaymentDate: new Date("2026-11-01T06:00:00Z"),
        plan: { name: "Mensual", price: { toString: () => "1500" } },
      },
      organizationName: "Gym Demo",
      now,
    }),
    ["Ana López", "Gym Demo", "Mensual", "C$ 1,500.00", "2"],
  );
  assert.deepEqual(
    buildOverdueReminderParams({
      member: {
        firstName: "Beto",
        lastName: "Ruiz",
        phone: null,
        nextPaymentDate: null,
        plan: null,
      },
      organizationName: "Gym Demo",
      now,
    }),
    ["Beto Ruiz", "Gym Demo", "tu membresía", "", "1"],
  );
});
