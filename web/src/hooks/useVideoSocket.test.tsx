import { render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useVideoSocket } from './useVideoSocket';

const { mockIo, mockSocket, getApiBaseUrlMock } = vi.hoisted(() => {
  const mockSocket = {
    on: vi.fn(),
    off: vi.fn(),
    disconnect: vi.fn(),
  };
  const mockIo = vi.fn(() => mockSocket);
  const getApiBaseUrlMock = vi.fn(() => 'http://localhost:3000');
  return { mockIo, mockSocket, getApiBaseUrlMock };
});

vi.mock('socket.io-client', () => ({
  io: mockIo,
}));

vi.mock('../config', () => ({
  getApiBaseUrl: () => getApiBaseUrlMock(),
}));

function Harness({
  token,
  user,
  onShared,
}: {
  token: string | null;
  user: { id: string; email: string } | null;
  onShared: (m: string) => void;
}) {
  useVideoSocket(token, user, onShared);
  return null;
}

describe('useVideoSocket', () => {
  afterEach(() => {
    vi.clearAllMocks();
    getApiBaseUrlMock.mockReturnValue('http://localhost:3000');
  });

  it('does not open a socket without token or user', () => {
    const onShared = vi.fn();
    const { unmount } = render(
      <Harness token={null} user={null} onShared={onShared} />,
    );
    expect(mockIo).not.toHaveBeenCalled();
    unmount();
  });

  it('uses relative /events URL when API base is empty (proxy mode)', async () => {
    getApiBaseUrlMock.mockReturnValue('');
    const onShared = vi.fn();
    render(
      <Harness
        token="jwt"
        user={{ id: '1', email: 'a@b.com' }}
        onShared={onShared}
      />,
    );

    await waitFor(() => {
      expect(mockIo).toHaveBeenCalledWith(
        '/events',
        expect.objectContaining({ auth: { token: 'jwt' } }),
      );
    });
  });

  it('connects and invokes onShared when video.shared fires', async () => {
    const onShared = vi.fn();
    render(
      <Harness
        token="jwt"
        user={{ id: '1', email: 'a@b.com' }}
        onShared={onShared}
      />,
    );

    await waitFor(() => {
      expect(mockIo).toHaveBeenCalledWith(
        'http://localhost:3000/events',
        expect.objectContaining({
          auth: { token: 'jwt' },
        }),
      );
    });

    const videoHandler = mockSocket.on.mock.calls.find(
      (c) => c[0] === 'video.shared',
    )?.[1] as (p: {
      videoId: string;
      title: string;
      sharedByEmail: string;
    }) => void;

    expect(videoHandler).toBeDefined();
    videoHandler!({
      videoId: 'v1',
      title: 'My video',
      sharedByEmail: 'other@example.com',
    });

    expect(onShared).toHaveBeenCalledWith(
      'other@example.com shared: My video',
    );
  });

  it('disconnects on unmount', async () => {
    const onShared = vi.fn();
    const { unmount } = render(
      <Harness
        token="jwt"
        user={{ id: '1', email: 'a@b.com' }}
        onShared={onShared}
      />,
    );

    await waitFor(() => expect(mockIo).toHaveBeenCalled());
    unmount();

    expect(mockSocket.off).toHaveBeenCalledWith(
      'video.shared',
      expect.any(Function),
    );
    expect(mockSocket.disconnect).toHaveBeenCalled();
  });
});
