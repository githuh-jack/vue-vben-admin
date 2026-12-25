import dayjs from 'dayjs';

import type { TodoApi } from '#/api/todo';

/** 待办颜色预设色板 */
export const TODO_COLORS = [
  '#1677ff',
  '#52c41a',
  '#faad14',
  '#f5222d',
  '#722ed1',
  '#eb2f96',
  '#13c2c2',
  '#fa8c16',
  '#8c8c8c',
];

export const PRIORITY_META: Record<
  number,
  { color: string; label: string }
> = {
  0: { color: 'default', label: '普通' },
  1: { color: 'orange', label: '重要' },
  2: { color: 'red', label: '紧急' },
};

export const DEFAULT_PRIORITY_META = { color: 'default', label: '普通' };

const WEEK_LABEL: Record<string, string> = {
  FR: '五',
  MO: '一',
  SA: '六',
  SU: '日',
  TH: '四',
  TU: '二',
  WE: '三',
};

/** 事项展示颜色：自身颜色 > 分组颜色 > 默认蓝 */
export function itemColor(item: TodoApi.Item) {
  if (item.color) {
    return item.color;
  }
  if (item.groupColor) {
    return item.groupColor;
  }
  return '#1677ff';
}

/** 解析 RRULE 片段 */
export function rruleValue(rrule: string | undefined, key: string) {
  if (!rrule) {
    return undefined;
  }
  const matched = new RegExp(`${key}=([^;]+)`).exec(rrule);
  return matched?.[1];
}

/** 循环规则的中文描述 */
export function repeatText(rrule?: string) {
  if (!rrule) {
    return '';
  }
  const freq = rruleValue(rrule, 'FREQ');
  const interval = Number(rruleValue(rrule, 'INTERVAL') || 1);
  const byDay = rruleValue(rrule, 'BYDAY');
  const byMonthDay = rruleValue(rrule, 'BYMONTHDAY');
  const count = rruleValue(rrule, 'COUNT');
  const until = rruleValue(rrule, 'UNTIL');
  const unitMap: Record<string, string> = {
    DAILY: '天',
    MONTHLY: '月',
    WEEKLY: '周',
    YEARLY: '年',
  };
  if (!freq || !unitMap[freq]) {
    return '自定义循环';
  }
  let text = interval > 1 ? `每${interval}${unitMap[freq]}` : '';
  if (freq === 'DAILY') {
    text = interval > 1 ? `每${interval}天` : '每天';
  } else if (freq === 'WEEKLY') {
    if (byDay === 'MO,TU,WE,TH,FR') {
      text = interval > 1 ? `每${interval}周工作日` : '每个工作日';
    } else if (byDay) {
      const days = byDay.split(',').map((d) => `周${WEEK_LABEL[d] ?? d}`).join('、');
      text = interval > 1 ? `每${interval}周 ${days}` : `每周 ${days}`;
    } else {
      text = interval > 1 ? `每${interval}周` : '每周';
    }
  } else if (freq === 'MONTHLY') {
    text = interval > 1 ? `每${interval}月` : '每月';
    if (byMonthDay) {
      text += `${byMonthDay}日`;
    }
  } else if (freq === 'YEARLY') {
    text = interval > 1 ? `每${interval}年` : '每年';
  }
  if (count) {
    text += `，共${count}次`;
  } else if (until && until.length >= 8) {
    text += `，至${until.slice(0, 4)}-${until.slice(4, 6)}-${until.slice(6, 8)}`;
  }
  return text;
}

/** 到期时间友好展示 */
export function formatDue(time?: null | string) {
  if (!time) {
    return '';
  }
  const target = dayjs(time);
  if (!target.isValid()) {
    return time;
  }
  const today = dayjs().startOf('day');
  const diff = target.startOf('day').diff(today, 'day');
  let prefix = target.format('MM-DD HH:mm');
  if (diff === 0) {
    prefix = `今天 ${target.format('HH:mm')}`;
  } else if (diff === 1) {
    prefix = `明天 ${target.format('HH:mm')}`;
  } else if (diff === -1) {
    prefix = `昨天 ${target.format('HH:mm')}`;
  } else if (diff > 1 && diff < 7) {
    prefix = `周${'日一二三四五六'.charAt(target.day())} ${target.format('HH:mm')}`;
  }
  return prefix;
}

/** 提醒文案 */
export function remindText(item: TodoApi.Item) {
  if (item.remindEnabled !== 1) {
    return '';
  }
  const offsets = (item.remindOffsets || '')
    .split(',')
    .filter(Boolean)
    .map(Number);
  if (offsets.length === 0) {
    return '准时提醒';
  }
  return offsets
    .sort((a, b) => a - b)
    .map((minute) => {
      if (minute === 0) {
        return '准时';
      }
      if (minute % 1440 === 0) {
        return `提前${minute / 1440}天`;
      }
      if (minute % 60 === 0) {
        return `提前${minute / 60}小时`;
      }
      return `提前${minute}分钟`;
    })
    .join('、');
}
