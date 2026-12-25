/**
 * 桌面客户端桥接层：同时兼容 Electron（preload 注入的 window.aladdinDesktop）
 * 与 Tauri 2（withGlobalTauri 提供的 window.__TAURI__），页面代码无需区分运行时。
 */

interface NotifyPayload {
  body: string;
  itemId?: number;
  title: string;
}

interface SessionPayload {
  apiBase: string;
  token: string;
}

interface DesktopBridge {
  getAutoLaunch?: () => Promise<boolean>;
  notify?: (payload: NotifyPayload) => void;
  onFocus?: (callback: (itemId: number) => void) => void;
  setAlwaysOnTop?: (value: boolean) => Promise<boolean | void> | void;
  setAutoLaunch?: (value: boolean) => Promise<boolean | void> | void;
  syncSession?: (payload: SessionPayload) => void;
}

interface TauriGlobal {
  core?: {
    invoke: (command: string, args?: Record<string, unknown>) => Promise<unknown>;
  };
  event?: {
    listen: (
      name: string,
      handler: (event: { payload: unknown }) => void,
    ) => Promise<unknown>;
  };
}

declare global {
  interface Window {
    __TAURI__?: TauriGlobal;
    aladdinDesktop?: DesktopBridge;
  }
}

function tauriBridge(): DesktopBridge | undefined {
  const api = window.__TAURI__;
  if (!api?.core) {
    return undefined;
  }
  const invoke = api.core.invoke;
  return {
    getAutoLaunch: async () => Boolean(await invoke('get_auto_launch')),
    notify: (payload) => {
      void invoke('show_notification', {
        body: payload.body,
        title: payload.title,
      });
    },
    onFocus: (callback) => {
      void api.event?.listen('todo-focus', (event) => {
        callback(Number(event.payload));
      });
    },
    setAlwaysOnTop: async (value) =>
      Boolean(await invoke('set_always_on_top', { value })),
    setAutoLaunch: async (value) =>
      Boolean(await invoke('set_auto_launch', { value })),
    syncSession: (payload) => {
      void invoke('sync_session', {
        apiBase: payload.apiBase,
        token: payload.token,
      });
    },
  };
}

/** 当前是否运行在桌面客户端中 */
export function isDesktopApp() {
  return Boolean(window.aladdinDesktop || window.__TAURI__?.core);
}

/** 获取当前运行时的桌面桥接能力 */
export function desktopBridge(): DesktopBridge | undefined {
  return window.aladdinDesktop ?? tauriBridge();
}
