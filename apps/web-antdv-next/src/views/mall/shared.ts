import dayjs from 'dayjs';

export const ORDER_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待发货' },
  1: { color: 'blue', label: '已发货' },
  2: { color: 'green', label: '已完成' },
  3: { color: 'default', label: '已取消' },
  4: { color: 'purple', label: '已退款' },
};

export function fmtDateTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function num(value: any) {
  return Number(value || 0);
}

export function money(value: any) {
  return `¥${num(value).toFixed(2)}`;
}

export function signedNum(value: any) {
  const n = num(value);
  return n > 0 ? `+${n}` : `${n}`;
}
