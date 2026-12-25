import type { TodoApi } from '#/api/todo';

import { onMounted, onUnmounted, ref } from 'vue';

import { useAppConfig } from '@vben/hooks';
import { useAccessStore } from '@vben/stores';

import { notification } from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  getTodoNotifications,
  getTodoUnreadCount,
  markTodoNotificationRead,
} from '#/api/todo';

import { desktopBridge } from './desktop-bridge';

const SHOWN_KEY = 'aladdin-todo-notify-shown';
/** 超过该时长的历史提醒只补未读数，不再弹窗，避免登录后集中轰炸 */
const FRESH_MINUTES = 60;
const POLL_INTERVAL = 60_000;

// ===== 模块级单例：布局顶栏与待办页面共用同一份轮询与状态 =====
const unread = ref(0);
const notifications = ref<TodoApi.Notification[]>([]);
const shown = new Set<number>(loadShown());
const openHandlers: Array<(notice?: TodoApi.Notification) => void> = [];
let timer: null | ReturnType<typeof setInterval> = null;
let polling = false;
let refCount = 0;

function loadShown() {
  try {
    const raw = localStorage.getItem(SHOWN_KEY);
    return new Set<number>(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set<number>();
  }
}

function persistShown() {
  localStorage.setItem(SHOWN_KEY, JSON.stringify([...shown].slice(-200)));
}

async function requestPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch {
      // 浏览器不支持时忽略
    }
  }
}

function openTodo(notice?: TodoApi.Notification) {
  const handler = openHandlers[openHandlers.length - 1];
  handler?.(notice);
}

function dispatch(item: TodoApi.Notification) {
  const title = item.title || '待办提醒';
  const body = item.content || '';
  const bridge = desktopBridge();
  if (bridge?.notify) {
    bridge.notify({ body, itemId: item.itemId ?? undefined, title });
    return;
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    const native = new Notification(title, { body });
    native.onclick = () => {
      window.focus();
      openTodo(item);
    };
    return;
  }
  notification.info({
    description: body,
    duration: 8,
    message: title,
    onClick: () => openTodo(item),
  });
}

/**
 * 把接口地址与登录态同步给桌面客户端，
 * 窗口关闭后由主进程继续轮询未读提醒
 */
function syncDesktopSession() {
  const bridge = desktopBridge();
  if (!bridge?.syncSession) {
    return;
  }
  try {
    const token = useAccessStore().accessToken;
    if (!token) {
      return;
    }
    const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
    bridge.syncSession({ apiBase: apiURL || '', token });
  } catch {
    // 应用尚未初始化时忽略，下次轮询再同步
  }
}

// 桌面客户端通知被点击后，由主进程回传事项ID，页面据此跳转定位
desktopBridge()?.onFocus?.((itemId) => {
  openTodo({ id: 0, itemId });
});

async function poll() {
  syncDesktopSession();
  if (polling) {
    return;
  }
  polling = true;
  try {
    const [count, unreadList, allList] = await Promise.all([
      getTodoUnreadCount(),
      getTodoNotifications(true, 10),
      getTodoNotifications(false, 30),
    ]);
    unread.value = count || 0;
    notifications.value = allList || [];
    const pending = (unreadList || []).filter(
      (item) => item.readStatus !== 1 && !shown.has(item.id),
    );
    for (const item of pending) {
      shown.add(item.id);
      const fresh =
        !item.createTime ||
        dayjs().diff(dayjs(item.createTime), 'minute') <= FRESH_MINUTES;
      if (fresh) {
        dispatch(item);
      }
    }
    if (pending.length > 0) {
      persistShown();
    }
  } catch {
    // 轮询失败静默处理，下一轮重试
  } finally {
    polling = false;
  }
}

async function read(id: number) {
  try {
    await markTodoNotificationRead(id);
    notifications.value = notifications.value.map((item) =>
      item.id === id ? { ...item, readStatus: 1 } : item,
    );
    unread.value = Math.max(0, unread.value - 1);
  } catch {
    // 忽略
  }
}

function ensureTimer() {
  if (timer) {
    return;
  }
  void poll();
  timer = setInterval(() => void poll(), POLL_INTERVAL);
}

/**
 * 待办提醒（站内信 -> 浏览器桌面通知 / 页面通知）
 * 多次调用共享同一份状态与轮询，避免重复弹窗
 */
export function useTodoNotify(onOpenHandler?: (notice?: TodoApi.Notification) => void) {
  if (onOpenHandler) {
    openHandlers.push(onOpenHandler);
  }
  onMounted(() => {
    refCount++;
    void requestPermission();
    ensureTimer();
  });
  onUnmounted(() => {
    refCount--;
    if (onOpenHandler) {
      const index = openHandlers.indexOf(onOpenHandler);
      if (index >= 0) {
        openHandlers.splice(index, 1);
      }
    }
    if (refCount <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  });
  return {
    notifications,
    poll,
    read,
    unread,
  };
}
