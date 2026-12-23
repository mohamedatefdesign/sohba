import { afterEach, describe, expect, it, vi } from 'vitest';
import { notify } from '@/lib/adhan';

afterEach(() => vi.unstubAllGlobals());

/** Android Chrome: the constructor exists but throws */
function androidNotification(permission = 'granted') {
  return Object.assign(
    vi.fn(function () {
      throw new TypeError('Illegal constructor');
    }),
    { permission },
  );
}

describe('notify', () => {
  it('uses the service worker registration where the constructor throws', async () => {
    const showNotification = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('Notification', androidNotification());
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue({ showNotification }) } });
    await expect(notify('أذان', 'دلوقتي')).resolves.toBe(true);
    expect(showNotification).toHaveBeenCalledWith('أذان', expect.objectContaining({ body: 'دلوقتي', icon: '/sohba/icons/icon-192.png', tag: 'sohba-adhan' }));
  });

  it('falls back to the constructor without a registration', async () => {
    const ctor = Object.assign(vi.fn(), { permission: 'granted' });
    vi.stubGlobal('Notification', ctor);
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue(undefined) } });
    await expect(notify('t', 'b')).resolves.toBe(true);
    expect(ctor).toHaveBeenCalledOnce();
  });

  it('falls back when showNotification rejects', async () => {
    const ctor = Object.assign(vi.fn(), { permission: 'granted' });
    vi.stubGlobal('Notification', ctor);
    const showNotification = vi.fn().mockRejectedValue(new TypeError('no active worker'));
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue({ showNotification }) } });
    await expect(notify('t', 'b')).resolves.toBe(true);
    expect(ctor).toHaveBeenCalledOnce();
  });

  it('is false when nothing can show it', async () => {
    vi.stubGlobal('Notification', androidNotification());
    vi.stubGlobal('navigator', {});
    await expect(notify('t', 'b')).resolves.toBe(false);
  });

  it('is false without permission', async () => {
    const showNotification = vi.fn();
    vi.stubGlobal('Notification', androidNotification('default'));
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: vi.fn().mockResolvedValue({ showNotification }) } });
    await expect(notify('t', 'b')).resolves.toBe(false);
    expect(showNotification).not.toHaveBeenCalled();
  });
});
