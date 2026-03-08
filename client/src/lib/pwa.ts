/**
 * PWA 初始化與管理模組
 * 負責 Service Worker 註冊、應用安裝提示、推送通知等功能
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

/**
 * 初始化 PWA 功能
 */
export async function initializePWA() {
  // 註冊 Service Worker
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register(
        '/service-worker.js',
        {
          scope: '/',
          updateViaCache: 'none',
        }
      );
      console.log('[PWA] Service Worker registered:', registration);

      // 檢查更新
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (
              newWorker.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              // 新版本可用，提示用戶
              notifyUpdateAvailable();
            }
          });
        }
      });

      // 定期檢查更新
      setInterval(() => {
        registration.update();
      }, 60 * 60 * 1000); // 每小時檢查一次
    } catch (error) {
      console.error('[PWA] Service Worker registration failed:', error);
    }
  }

  // 監聽安裝提示事件
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    showInstallPrompt();
  });

  // 監聽應用安裝事件
  window.addEventListener('appinstalled', () => {
    console.log('[PWA] App installed');
    deferredPrompt = null;
    hideInstallPrompt();
  });

  // 監聽應用顯示事件（從後台返回）
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      // 應用從後台返回，檢查是否有新數據
      syncPendingData();
    }
  });

  // 請求推送通知權限
  if ('Notification' in window && Notification.permission === 'default') {
    requestNotificationPermission();
  }
}

/**
 * 顯示安裝提示
 */
function showInstallPrompt() {
  if (!deferredPrompt) return;

  // 創建自訂安裝提示 UI
  const installPrompt = document.createElement('div');
  installPrompt.id = 'pwa-install-prompt';
  installPrompt.className =
    'fixed bottom-4 left-4 right-4 bg-blue-600 text-white p-4 rounded-lg shadow-lg flex items-center justify-between z-50';
  installPrompt.innerHTML = `
    <div>
      <p class="font-semibold">安裝 SmartTravelMap</p>
      <p class="text-sm opacity-90">將應用安裝到您的設備，隨時隨地規劃旅程</p>
    </div>
    <div class="flex gap-2">
      <button id="pwa-install-btn" class="bg-white text-blue-600 px-4 py-2 rounded font-semibold hover:bg-gray-100">
        安裝
      </button>
      <button id="pwa-dismiss-btn" class="bg-blue-700 px-4 py-2 rounded hover:bg-blue-800">
        稍後
      </button>
    </div>
  `;

  document.body.appendChild(installPrompt);

  const installBtn = document.getElementById('pwa-install-btn');
  const dismissBtn = document.getElementById('pwa-dismiss-btn');

  installBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log('[PWA] User response:', outcome);
      installPrompt.remove();
    }
  });

  dismissBtn?.addEventListener('click', () => {
    installPrompt.remove();
  });

  // 3 秒後自動隱藏（用戶可手動關閉）
  setTimeout(() => {
    if (installPrompt.parentNode) {
      installPrompt.style.opacity = '0';
      installPrompt.style.transition = 'opacity 0.3s';
      setTimeout(() => installPrompt.remove(), 300);
    }
  }, 10000);
}

/**
 * 隱藏安裝提示
 */
function hideInstallPrompt() {
  const prompt = document.getElementById('pwa-install-prompt');
  if (prompt) {
    prompt.remove();
  }
}

/**
 * 通知更新可用
 */
function notifyUpdateAvailable() {
  const updatePrompt = document.createElement('div');
  updatePrompt.className =
    'fixed top-4 left-4 right-4 bg-green-600 text-white p-4 rounded-lg shadow-lg flex items-center justify-between z-50';
  updatePrompt.innerHTML = `
    <div>
      <p class="font-semibold">新版本可用</p>
      <p class="text-sm opacity-90">SmartTravelMap 已更新，重新載入以獲得最新功能</p>
    </div>
    <button id="update-reload-btn" class="bg-white text-green-600 px-4 py-2 rounded font-semibold hover:bg-gray-100">
      重新載入
    </button>
  `;

  document.body.appendChild(updatePrompt);

  const reloadBtn = document.getElementById('update-reload-btn');
  reloadBtn?.addEventListener('click', () => {
    window.location.reload();
  });

  // 10 秒後自動隱藏
  setTimeout(() => {
    if (updatePrompt.parentNode) {
      updatePrompt.style.opacity = '0';
      updatePrompt.style.transition = 'opacity 0.3s';
      setTimeout(() => updatePrompt.remove(), 300);
    }
  }, 10000);
}

/**
 * 請求推送通知權限
 */
async function requestNotificationPermission() {
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      console.log('[PWA] Notification permission granted');
      // 訂閱推送通知
      subscribeToPushNotifications();
    }
  } catch (error) {
    console.error('[PWA] Notification permission request failed:', error);
  }
}

/**
 * 訂閱推送通知
 */
async function subscribeToPushNotifications() {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.VITE_VAPID_PUBLIC_KEY,
    });
    console.log('[PWA] Subscribed to push notifications:', subscription);
  } catch (error) {
    console.error('[PWA] Push subscription failed:', error);
  }
}

/**
 * 同步待發送的數據
 */
async function syncPendingData() {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await (registration as any).sync.register('sync-trips');
      console.log('[PWA] Background sync registered');
    } catch (error) {
      console.error('[PWA] Background sync registration failed:', error);
    }
  }
}

/**
 * 檢查是否在 PWA 模式下運行
 */
export function isRunningAsPWA(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true ||
    document.referrer.includes('android-app://')
  );
}

/**
 * 獲取 PWA 安裝狀態
 */
export async function getPWAInstallStatus(): Promise<'installed' | 'installable' | 'not-installable'> {
  if (!('serviceWorker' in navigator)) {
    return 'not-installable';
  }

  try {
    await navigator.serviceWorker.ready;
    return isRunningAsPWA() ? 'installed' : 'installable';
  } catch {
    return 'not-installable';
  }
}

/**
 * 手動觸發安裝提示
 */
export async function triggerInstallPrompt(): Promise<boolean> {
  if (!deferredPrompt) {
    return false;
  }

  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  return outcome === 'accepted';
}

/**
 * 檢查是否支持離線模式
 */
export function supportsOfflineMode(): boolean {
  return 'serviceWorker' in navigator && 'caches' in window;
}

/**
 * 清除所有緩存
 */
export async function clearAllCaches(): Promise<void> {
  if ('caches' in window) {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map((name) => caches.delete(name)));
    console.log('[PWA] All caches cleared');
  }
}

/**
 * 獲取緩存大小
 */
export async function getCacheSize(): Promise<number> {
  if (!('storage' in navigator) || !('estimate' in navigator.storage)) {
    return 0;
  }

  const estimate = await navigator.storage.estimate();
  return estimate.usage || 0;
}
