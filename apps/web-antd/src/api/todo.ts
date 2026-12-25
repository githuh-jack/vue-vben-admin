import { requestClient } from '#/api/request';

/**
 * 个人待办接口
 * 后端统一挂载在 /system/todo 下（网关 StripPrefix 后为 /todo）
 */
export namespace TodoApi {
  export interface Group {
    id?: number;
    name: string;
    color?: string;
    sort?: number;
    todoCount?: number;
    doneCount?: number;
  }

  export interface Item {
    id?: number;
    groupId?: null | number;
    groupName?: string;
    groupColor?: string;
    title: string;
    content?: string;
    /** 0普通 1重要 2紧急 */
    priority?: number;
    /** 事项颜色标签，为空继承分组颜色 */
    color?: string;
    /** 0待办 1已完成 */
    status?: number;
    dueTime?: null | string;
    allDay?: number;
    /** iCalendar RRULE，空表示单次事项 */
    rrule?: string;
    rruleUntil?: null | string;
    remindEnabled?: number;
    /** 提前提醒分钟数，逗号分隔 */
    remindOffsets?: string;
    remindTime?: null | string;
    finishTime?: null | string;
    sort?: number;
    /** 以下为展示字段 */
    nextOccurTime?: null | string;
    occurDone?: boolean;
    overdue?: boolean;
    doneTimes?: number;
  }

  export interface CalendarItem {
    itemId: number;
    groupId?: null | number;
    groupName?: string;
    title: string;
    color?: string;
    priority?: number;
    occurTime: string;
    done?: boolean;
    skipped?: boolean;
  }

  export interface Notification {
    id: number;
    messageId?: number;
    /** 关联待办事项ID，点击提醒可定位 */
    itemId?: null | number;
    title?: string;
    content?: string;
    readStatus?: number;
    createTime?: string;
  }

  export interface Stats {
    active: number;
    completed: number;
    todayTodo: number;
    todayDone: number;
    overdue: number;
    completionRate: number;
    weekTrend: { count: number; date: string }[];
    groups: {
      color?: string;
      done: number;
      id: number;
      name: string;
      total: number;
    }[];
  }

  export interface ItemQuery {
    groupId?: number;
    keyword?: string;
    status?: number;
    ungrouped?: boolean;
    view?: string;
  }
}

export function getTodoGroups() {
  return requestClient.get<TodoApi.Group[]>('/system/todo/group/list');
}

export function saveTodoGroup(data: TodoApi.Group) {
  return requestClient.post<number>('/system/todo/group/save', data);
}

export function removeTodoGroup(id: number) {
  return requestClient.post<void>(`/system/todo/group/remove/${id}`);
}

export function reorderTodoGroups(ids: number[]) {
  return requestClient.post<void>('/system/todo/group/reorder', { ids });
}

export function getTodoItems(params: TodoApi.ItemQuery) {
  return requestClient.get<TodoApi.Item[]>('/system/todo/item/list', { params });
}

export function saveTodoItem(data: TodoApi.Item) {
  return requestClient.post<number>('/system/todo/item/save', data);
}

export function removeTodoItem(id: number) {
  return requestClient.post<void>(`/system/todo/item/remove/${id}`);
}

export function completeTodoItem(id: number, occurTime?: string) {
  return requestClient.post<void>('/system/todo/item/complete', { id, occurTime });
}

export function uncompleteTodoItem(id: number, occurTime?: string) {
  return requestClient.post<void>('/system/todo/item/uncomplete', { id, occurTime });
}

export function skipTodoOccurrence(id: number, occurTime?: string) {
  return requestClient.post<void>('/system/todo/item/skip', { id, occurTime });
}

export function moveTodoItem(id: number, groupId: null | number) {
  return requestClient.post<void>('/system/todo/item/move', { groupId, id });
}

export function getTodoCalendar(start: string, end: string) {
  return requestClient.get<TodoApi.CalendarItem[]>('/system/todo/calendar', {
    params: { end, start },
  });
}

export function getTodoStats() {
  return requestClient.get<TodoApi.Stats>('/system/todo/stats');
}

export function getTodoNotifications(unreadOnly = false, limit = 20) {
  return requestClient.get<TodoApi.Notification[]>(
    '/system/todo/notification/list',
    { params: { limit, unreadOnly } },
  );
}

export function getTodoUnreadCount() {
  return requestClient.get<number>('/system/todo/notification/unread');
}

export function markTodoNotificationRead(id: number) {
  return requestClient.post<void>(`/system/todo/notification/read/${id}`);
}

export function markAllTodoNotificationsRead() {
  return requestClient.post<void>('/system/todo/notification/readAll');
}
