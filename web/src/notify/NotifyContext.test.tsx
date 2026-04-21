import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NotifyProvider, useNotify } from './NotifyContext';

function Probe() {
  const { banner, notify, dismiss } = useNotify();
  return (
    <div>
      <button type="button" onClick={() => notify('Hello banner')}>
        notify
      </button>
      <button type="button" onClick={dismiss}>
        dismiss
      </button>
      <span data-testid="banner">{banner ?? 'none'}</span>
    </div>
  );
}

describe('NotifyProvider', () => {
  it('sets banner via notify and clears via dismiss', async () => {
    const user = userEvent.setup();
    render(
      <NotifyProvider>
        <Probe />
      </NotifyProvider>,
    );

    expect(screen.getByTestId('banner')).toHaveTextContent('none');

    await user.click(screen.getByRole('button', { name: 'notify' }));
    expect(screen.getByTestId('banner')).toHaveTextContent('Hello banner');

    await user.click(screen.getByRole('button', { name: 'dismiss' }));
    expect(screen.getByTestId('banner')).toHaveTextContent('none');
  });

  it('throws when useNotify is used outside NotifyProvider', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => renderHook(() => useNotify())).toThrow(
        /useNotify must be used within NotifyProvider/,
      );
    } finally {
      err.mockRestore();
    }
  });
});
