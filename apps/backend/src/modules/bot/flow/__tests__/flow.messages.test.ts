import { describe, expect, it } from 'vitest';

import { WHATSAPP_LIMITS } from '../../../whatsapp/whatsapp.constants.js';
import { FLOW_MESSAGES } from '../flow.messages.js';

const BUTTON_GROUPS = {
  menuButtons: FLOW_MESSAGES.menuButtons,
  cartButtons: FLOW_MESSAGES.cartButtons,
  methodButtons: FLOW_MESSAGES.methodButtons,
  confirmButtons: FLOW_MESSAGES.confirmButtons,
};

describe('flow button titles', () => {
  // Longer titles are cut with "…" before sending, which customers see as a broken button.
  it.each(Object.entries(BUTTON_GROUPS))('%s fit WhatsApp reply buttons', (_group, buttons) => {
    for (const title of Object.values(buttons)) {
      expect(title.length, title).toBeLessThanOrEqual(WHATSAPP_LIMITS.buttonTitleMax);
    }
  });
});
