import { describe, expect, it } from 'vitest';

import { base64UrlToBytes, pushSupport } from '../notifications.utils';

const capable = { hasServiceWorker: true, hasPushManager: true, hasNotification: true };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0 Mobile';

describe('pushSupport', () => {
  it('asks iPhone users to install the app first', () => {
    expect(
      pushSupport({ ...capable, userAgent: IPHONE, maxTouchPoints: 5, standalone: false }),
    ).toBe('needs-install');
    expect(
      pushSupport({ ...capable, userAgent: IPHONE, maxTouchPoints: 5, standalone: true }),
    ).toBe('supported');
  });

  it('treats an iPad that reports a Mac as Apple mobile', () => {
    const ipad = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';
    expect(pushSupport({ ...capable, userAgent: ipad, maxTouchPoints: 5, standalone: false })).toBe(
      'needs-install',
    );
  });

  it('works in Android browsers, installed or not, and says when it cannot', () => {
    expect(
      pushSupport({ ...capable, userAgent: ANDROID, maxTouchPoints: 5, standalone: false }),
    ).toBe('supported');
    expect(
      pushSupport({
        ...capable,
        hasPushManager: false,
        userAgent: ANDROID,
        maxTouchPoints: 5,
        standalone: false,
      }),
    ).toBe('unsupported');
  });
});

describe('base64UrlToBytes', () => {
  it('decodes URL-safe base64 without padding', () => {
    expect(Array.from(base64UrlToBytes('AQID_-8'))).toEqual([1, 2, 3, 255, 239]);
  });
});
