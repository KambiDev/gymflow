import assert from "node:assert/strict";
import { test } from "node:test";

import {
  WhatsAppSendError,
  sendTemplateMessage,
  whatsappConfigFromEnv,
} from "./whatsapp";

const config = {
  token: "secret-token-value",
  phoneNumberId: "12345",
  template: "recordatorio_vencimiento",
};

test("requires every WhatsApp setting before enabling sends", () => {
  assert.equal(whatsappConfigFromEnv({}), null);
  assert.equal(
    whatsappConfigFromEnv({
      WHATSAPP_TOKEN: "a",
      WHATSAPP_PHONE_NUMBER_ID: "b",
    }),
    null,
  );
  assert.deepEqual(
    whatsappConfigFromEnv({
      WHATSAPP_TOKEN: "a",
      WHATSAPP_PHONE_NUMBER_ID: "b",
      WHATSAPP_TEMPLATE_OVERDUE: "c",
    }),
    { token: "a", phoneNumberId: "b", template: "c" },
  );
});

test("posts one template message with positional parameters", async () => {
  let captured: { url: string; init?: RequestInit } = { url: "" };
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    captured = { url: String(url), init };
    return new Response("{}", { status: 200 });
  }) as unknown as typeof fetch;

  await sendTemplateMessage(
    config,
    "50588888888",
    config.template,
    ["Ana López", "Gym Demo", "Mensual", "C$ 1,500.00", "2"],
    fetchImpl,
  );

  assert.equal(
    captured.url,
    "https://graph.facebook.com/v21.0/12345/messages",
  );
  const headers = new Headers(captured.init?.headers);
  assert.equal(headers.get("Authorization"), `Bearer ${config.token}`);
  assert.deepEqual(JSON.parse(String(captured.init?.body)), {
    messaging_product: "whatsapp",
    to: "50588888888",
    type: "template",
    template: {
      name: "recordatorio_vencimiento",
      language: { code: "es" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", value: "Ana López" },
            { type: "text", value: "Gym Demo" },
            { type: "text", value: "Mensual" },
            { type: "text", value: "C$ 1,500.00" },
            { type: "text", value: "2" },
          ],
        },
      ],
    },
  });
});

test("reports provider errors without leaking the token", async () => {
  const fetchImpl = (async () =>
    new Response(
      JSON.stringify({ error: { message: "Template not found", code: 131047 } }),
      { status: 400 },
    )) as unknown as typeof fetch;

  await assert.rejects(
    sendTemplateMessage(config, "50588888888", config.template, ["a"], fetchImpl),
    (error: unknown) => {
      assert.ok(error instanceof WhatsAppSendError);
      assert.match(error.message, /400/);
      assert.match(error.message, /Template not found/);
      assert.ok(!error.message.includes(config.token));
      return true;
    },
  );
});

test("propagates network failures", async () => {
  const fetchImpl = (async () => {
    throw new Error("network down");
  }) as unknown as typeof fetch;

  await assert.rejects(
    sendTemplateMessage(config, "50588888888", config.template, ["a"], fetchImpl),
    /network down/,
  );
});
