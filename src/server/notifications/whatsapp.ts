const graphApiBase = "https://graph.facebook.com/v21.0";

export type WhatsAppConfig = {
  token: string;
  phoneNumberId: string;
  template: string;
};

export class WhatsAppNotConfiguredError extends Error {
  constructor() {
    super("WhatsApp no está configurado en el servidor.");
    this.name = "WhatsAppNotConfiguredError";
  }
}

export class WhatsAppSendError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WhatsAppSendError";
  }
}

export function whatsappConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): WhatsAppConfig | null {
  const token = env.WHATSAPP_TOKEN;
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
  const template = env.WHATSAPP_TEMPLATE_OVERDUE;
  if (!token || !phoneNumberId || !template) return null;
  return { token, phoneNumberId, template };
}

/**
 * Sends one approved template message. Never includes the token in errors.
 */
export async function sendTemplateMessage(
  config: WhatsAppConfig,
  to: string,
  template: string,
  params: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const response = await fetchImpl(
    `${graphApiBase}/${config.phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: template,
          language: { code: "es" },
          components: [
            { type: "body", parameters: params.map((value) => ({ type: "text", value })) },
          ],
        },
      }),
    },
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    let detail = "";
    try {
      const parsed = JSON.parse(body) as {
        error?: { message?: string; code?: number };
      };
      if (parsed.error?.message) detail = `: ${parsed.error.message}`;
    } catch {
      // Non-JSON error body; do not echo it (may contain sensitive data).
    }
    throw new WhatsAppSendError(
      `WhatsApp respondió ${response.status}${detail}`.slice(0, 300),
    );
  }
}
