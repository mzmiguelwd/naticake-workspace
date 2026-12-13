import { createGraphRequester } from '../../shared/meta/graph.client.js';
import { WHATSAPP_LIMITS } from './whatsapp.constants.js';
import { WhatsAppApiError } from './whatsapp.errors.js';
import type { WhatsAppMessenger } from './whatsapp.types.js';

export interface WhatsAppClientConfig {
  accessToken: string;
  phoneNumberId: string;
  graphApiVersion: string;
  /** Injectable for tests. Defaults to the global fetch. */
  fetchFn?: typeof fetch;
  /** Abort a Graph API call after this many milliseconds. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 10_000;

/** Meta rejects interactive fields over their limits: cut with an ellipsis instead. */
const clip = (value: string, max: number) =>
  value.length <= max ? value : `${value.slice(0, max - 1)}…`;

interface SendResponse {
  messages?: { id?: string }[];
}

interface MediaInfo {
  url?: string;
  mime_type?: string;
}

/** Minimal WhatsApp Cloud API client (RF-HT14-9): text, template and media download. */
export function createWhatsAppClient({
  accessToken,
  phoneNumberId,
  graphApiVersion,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: WhatsAppClientConfig): WhatsAppMessenger {
  const graph = createGraphRequester({
    accessToken,
    graphApiVersion,
    timeoutMs,
    fetchFn,
    toError: (failure) =>
      new WhatsAppApiError(
        failure.status,
        failure.code,
        [failure.message ?? `WhatsApp API responded ${failure.status}`, failure.details]
          .filter(Boolean)
          .join(' | '),
      ),
  });
  const call = graph.call;

  async function sendMessage(payload: Record<string, unknown>) {
    const response = await call(graph.url(`${phoneNumberId}/messages`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        ...payload,
      }),
    });
    const body = (await response.json().catch(() => null)) as SendResponse | null;

    return { waMessageId: body?.messages?.[0]?.id ?? null };
  }

  return {
    sendText(to, text) {
      return sendMessage({
        to,
        type: 'text',
        text: { preview_url: true, body: text.slice(0, WHATSAPP_LIMITS.textMaxLength) },
      });
    },

    sendButtons(to, body, buttons) {
      return sendMessage({
        to,
        type: 'interactive',
        interactive: {
          type: 'button',
          body: { text: clip(body, WHATSAPP_LIMITS.interactiveBodyMax) },
          action: {
            buttons: buttons.slice(0, WHATSAPP_LIMITS.maxButtons).map((button) => ({
              type: 'reply',
              reply: { id: button.id, title: clip(button.title, WHATSAPP_LIMITS.buttonTitleMax) },
            })),
          },
        },
      });
    },

    sendProductList(to, { catalogId, header, body, footer, sections }) {
      let remaining = WHATSAPP_LIMITS.productListMaxItems;
      const limited = sections
        .slice(0, WHATSAPP_LIMITS.productListMaxSections)
        .map((section) => {
          const ids = section.productRetailerIds.slice(0, Math.max(remaining, 0));
          remaining -= ids.length;
          return { section, ids };
        })
        .filter(({ ids }) => ids.length > 0);

      return sendMessage({
        to,
        type: 'interactive',
        interactive: {
          type: 'product_list',
          header: { type: 'text', text: clip(header, WHATSAPP_LIMITS.productListHeaderMax) },
          body: { text: clip(body, WHATSAPP_LIMITS.interactiveBodyMax) },
          ...(footer
            ? { footer: { text: clip(footer, WHATSAPP_LIMITS.productListHeaderMax) } }
            : {}),
          action: {
            catalog_id: catalogId,
            sections: limited.map(({ section, ids }) => ({
              title: clip(section.title, WHATSAPP_LIMITS.listSectionTitleMax),
              product_items: ids.map((id) => ({ product_retailer_id: id })),
            })),
          },
        },
      });
    },

    sendList(to, body, buttonLabel, sections) {
      let remaining = WHATSAPP_LIMITS.listMaxRows;
      const limited = sections
        .map((section) => {
          const rows = section.rows.slice(0, Math.max(remaining, 0));
          remaining -= rows.length;
          return { ...section, rows };
        })
        .filter((section) => section.rows.length > 0);

      return sendMessage({
        to,
        type: 'interactive',
        interactive: {
          type: 'list',
          body: { text: clip(body, WHATSAPP_LIMITS.interactiveBodyMax) },
          action: {
            button: clip(buttonLabel, WHATSAPP_LIMITS.listButtonMax),
            sections: limited.map((section) => ({
              title: clip(section.title, WHATSAPP_LIMITS.listSectionTitleMax),
              rows: section.rows.map((row) => ({
                id: row.id,
                title: clip(row.title, WHATSAPP_LIMITS.listRowTitleMax),
                ...(row.description
                  ? { description: clip(row.description, WHATSAPP_LIMITS.listRowDescriptionMax) }
                  : {}),
              })),
            })),
          },
        },
      });
    },

    sendTemplate(to, { name, languageCode, bodyParameters }) {
      return sendMessage({
        to,
        type: 'template',
        template: {
          name,
          language: { code: languageCode },
          components: bodyParameters.length
            ? [
                {
                  type: 'body',
                  parameters: bodyParameters.map((text) => ({ type: 'text', text })),
                },
              ]
            : [],
        },
      });
    },

    async downloadMedia(mediaId) {
      // Two steps: the media id resolves to a short-lived URL that also needs the token.
      const infoResponse = await call(graph.url(encodeURIComponent(mediaId)));
      const info = (await infoResponse.json()) as MediaInfo;
      if (!info.url) throw new WhatsAppApiError(502, undefined, 'Media URL missing in response');

      const fileResponse = await call(info.url);
      const data = Buffer.from(await fileResponse.arrayBuffer());

      return { data, mimeType: info.mime_type ?? fileResponse.headers.get('content-type') ?? '' };
    },
  };
}
