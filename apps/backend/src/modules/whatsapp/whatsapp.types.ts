/** Normalized inbound message, independent of Meta's payload shape. */
export interface InboundMessage {
  waMessageId: string;
  /** Sender in E.164 without "+", as Meta sends it. */
  from: string;
  /** WhatsApp profile name, when Meta includes it. */
  profileName: string | null;
  receivedAt: Date;
  type: string;
  /** Text the customer wrote (or the button title they tapped). */
  text: string | null;
  /** Id of the tapped reply button or list row (guided flow), null for typed messages. */
  replyId: string | null;
  /** Cart sent from the WhatsApp catalog (native cart), null otherwise. */
  order: CatalogOrder | null;
  media: { kind: 'image' | 'document'; id: string; mimeType: string | null } | null;
  /** False for audio, video, stickers, location...: the bot answers with a fallback. */
  isSupported: boolean;
  /** Meta phone number id the message was sent to (multi-number safety). */
  phoneNumberId: string | null;
}

export interface ParsedWebhook {
  messages: InboundMessage[];
  /** Delivery/read receipts: acknowledged and counted, never sent to the bot (RF-HT14-8). */
  statusCount: number;
}

export interface CatalogOrder {
  catalogId: string | null;
  items: { productRetailerId: string; quantity: number }[];
}

export interface ProductListSection {
  /** Max 24 characters. */
  title: string;
  productRetailerIds: string[];
}

export interface ReplyButton {
  /** Returned in the webhook when tapped. */
  id: string;
  /** Max 20 characters (Meta limit). */
  title: string;
}

export interface ListRow {
  id: string;
  /** Max 24 characters. */
  title: string;
  /** Max 72 characters. */
  description?: string;
}

export interface ListSection {
  /** Max 24 characters. */
  title: string;
  rows: ListRow[];
}

/** Outbound side used by the bot. Implemented by the Cloud API client (or a fake in tests). */
export interface WhatsAppMessenger {
  sendText(to: string, body: string): Promise<{ waMessageId: string | null }>;
  /** Up to 3 reply buttons. */
  sendButtons(
    to: string,
    body: string,
    buttons: ReplyButton[],
  ): Promise<{ waMessageId: string | null }>;
  /** Multi-product message from the catalog: up to 30 products in up to 10 sections. */
  sendProductList(
    to: string,
    message: {
      catalogId: string;
      header: string;
      body: string;
      footer?: string;
      sections: ProductListSection[];
    },
  ): Promise<{ waMessageId: string | null }>;
  /** A list message: up to 10 rows in total across sections. */
  sendList(
    to: string,
    body: string,
    buttonLabel: string,
    sections: ListSection[],
  ): Promise<{ waMessageId: string | null }>;
  sendTemplate(
    to: string,
    template: { name: string; languageCode: string; bodyParameters: string[] },
  ): Promise<{ waMessageId: string | null }>;
  downloadMedia(mediaId: string): Promise<{ data: Buffer; mimeType: string }>;
}

/** Receives parsed inbound messages after the webhook has already answered 200. */
export type InboundHandler = (messages: InboundMessage[]) => Promise<void>;
