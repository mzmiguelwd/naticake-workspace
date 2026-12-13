/** Builds a Meta "messages" webhook payload with the given messages. */
export function buildWebhookPayload(
  messages: Record<string, unknown>[],
  extra: { statuses?: Record<string, unknown>[]; name?: string } = {},
) {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA_ID',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { display_phone_number: '15550000000', phone_number_id: 'PHONE_ID' },
              contacts: [{ wa_id: '573001234567', profile: { name: extra.name ?? 'Laura' } }],
              messages,
              ...(extra.statuses ? { statuses: extra.statuses } : {}),
            },
          },
        ],
      },
    ],
  };
}

export const textMessage = (id: string, body: string) => ({
  id,
  from: '573001234567',
  timestamp: '1796572800',
  type: 'text',
  text: { body },
});
