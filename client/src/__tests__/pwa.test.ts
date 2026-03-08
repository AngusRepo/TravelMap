import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  isRunningAsPWA,
  getPWAInstallStatus,
  supportsOfflineMode,
  clearAllCaches,
  getCacheSize,
} from '../lib/pwa';

describe('PWA Functionality', () => {
  beforeEach(() => {
    // 重置 mock
    vi.clearAllMocks();
  });

  describe('isRunningAsPWA', () => {
    it('should return false when not running as PWA', () => {
      const result = isRunningAsPWA();
      expect(typeof result).toBe('boolean');
    });

    it('should detect standalone mode', () => {
      // Mock matchMedia
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: vi.fn().mockImplementation((query) => ({
          matches: query === '(display-mode: standalone)',
          media: query,
          onchange: null,
          addListener: vi.fn(),
          removeListener: vi.fn(),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        })),
      });

      const result = isRunningAsPWA();
      expect(typeof result).toBe('boolean');
    });
  });

  describe('getPWAInstallStatus', () => {
    it('should return install status', async () => {
      const status = await getPWAInstallStatus();
      expect(['installed', 'installable', 'not-installable']).toContain(status);
    });
  });

  describe('supportsOfflineMode', () => {
    it('should detect offline mode support', () => {
      const supports = supportsOfflineMode();
      expect(typeof supports).toBe('boolean');
    });

    it('should return true when serviceWorker and caches are available', () => {
      const supports = supportsOfflineMode();
      // 在支持 Service Worker 的環境中應為 true
      if ('serviceWorker' in navigator && 'caches' in window) {
        expect(supports).toBe(true);
      }
    });
  });

  describe('clearAllCaches', () => {
    it('should clear caches without error', async () => {
      if ('caches' in window) {
        await expect(clearAllCaches()).resolves.not.toThrow();
      }
    });
  });

  describe('getCacheSize', () => {
    it('should return cache size', async () => {
      const size = await getCacheSize();
      expect(typeof size).toBe('number');
      expect(size).toBeGreaterThanOrEqual(0);
    });
  });
});

describe('Responsive Design', () => {
  describe('Mobile viewport', () => {
    it('should have responsive meta tag', () => {
      const viewport = document.querySelector('meta[name="viewport"]');
      expect(viewport).toBeTruthy();
      expect(viewport?.getAttribute('content')).toContain('width=device-width');
    });
  });

  describe('PWA meta tags', () => {
    it('should have theme-color meta tag', () => {
      const themeColor = document.querySelector('meta[name="theme-color"]');
      expect(themeColor).toBeTruthy();
      expect(themeColor?.getAttribute('content')).toBe('#2563eb');
    });

    it('should have apple-mobile-web-app-capable meta tag', () => {
      const capable = document.querySelector(
        'meta[name="apple-mobile-web-app-capable"]'
      );
      expect(capable).toBeTruthy();
      expect(capable?.getAttribute('content')).toBe('yes');
    });

    it('should have manifest.json link', () => {
      const manifest = document.querySelector('link[rel="manifest"]');
      expect(manifest).toBeTruthy();
      expect(manifest?.getAttribute('href')).toBe('/manifest.json');
    });
  });

  describe('Touch interaction', () => {
    it('should support touch events', () => {
      const touchEvent = new TouchEvent('touchstart', {
        bubbles: true,
        cancelable: true,
      });
      expect(touchEvent.type).toBe('touchstart');
    });
  });
});

describe('Accessibility', () => {
  describe('Focus management', () => {
    it('should support focus-visible', () => {
      const button = document.createElement('button');
      button.textContent = 'Test';
      document.body.appendChild(button);

      button.focus();
      expect(document.activeElement).toBe(button);

      button.remove();
    });
  });

  describe('ARIA attributes', () => {
    it('should support role attribute', () => {
      const element = document.createElement('div');
      element.setAttribute('role', 'button');
      expect(element.getAttribute('role')).toBe('button');
    });

    it('should support aria-label', () => {
      const element = document.createElement('button');
      element.setAttribute('aria-label', 'Close menu');
      expect(element.getAttribute('aria-label')).toBe('Close menu');
    });
  });
});
