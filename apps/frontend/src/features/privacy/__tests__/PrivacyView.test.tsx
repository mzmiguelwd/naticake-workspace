// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PRIVACY_CONTROLLER, PRIVACY_MESSAGES } from '../privacy.constants';
import { PrivacyView } from '../PrivacyView';

describe('PrivacyView', () => {
  afterEach(cleanup);

  it('shows every section of the policy', () => {
    render(<PrivacyView />);

    expect(screen.getByRole('heading', { level: 1, name: PRIVACY_MESSAGES.title })).toBeTruthy();
    for (const section of PRIVACY_MESSAGES.sections) {
      expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeTruthy();
    }
  });

  it('says who is responsible and how to reach them', () => {
    render(<PrivacyView />);

    const mentionsEmail = (text: string) => text.includes(PRIVACY_CONTROLLER.email);
    expect(screen.getAllByText(mentionsEmail).length).toBeGreaterThan(0);
    expect(screen.getByText(/Superintendencia de Industria y Comercio/)).toBeTruthy();
  });
});
