import dayjs from 'dayjs';

export const ORDER_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待支付' },
  1: { color: 'blue', label: '待发货' },
  2: { color: 'cyan', label: '已发货' },
  3: { color: 'green', label: '已完成' },
  4: { color: 'default', label: '已取消' },
  5: { color: 'red', label: '已退款' },
};

export const PAY_METHODS = ['微信支付', '支付宝', '银行卡', '余额'];

export const EXPRESS_COMPANIES = ['顺丰速运', '京东物流', '中通快递', '圆通速递', '韵达快递'];

export function fmtDateTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function num(value: any) {
  return Number(value || 0);
}

export function money(value: any) {
  return `¥${num(value).toFixed(2)}`;
}
