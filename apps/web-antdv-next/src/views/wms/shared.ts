import dayjs from 'dayjs';

export const INBOUND_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '待收货' },
  1: { color: 'orange', label: '已收货' },
  2: { color: 'green', label: '已上架' },
  3: { color: 'default', label: '已取消' },
};

export const OUTBOUND_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '待分配' },
  1: { color: 'orange', label: '待拣货' },
  2: { color: 'cyan', label: '已拣货' },
  3: { color: 'green', label: '已发货' },
  4: { color: 'default', label: '已取消' },
};

export const STOCKTAKE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '待盘点' },
  1: { color: 'orange', label: '盘点中' },
  2: { color: 'green', label: '已完成' },
  3: { color: 'default', label: '已取消' },
};

export const INBOUND_TYPES = [
  { label: '采购入库', value: '采购入库' },
  { label: '退货入库', value: '退货入库' },
  { label: '其他入库', value: '其他入库' },
];

export const OUTBOUND_TYPES = [
  { label: '销售出库', value: '销售出库' },
  { label: '领料出库', value: '领料出库' },
  { label: '其他出库', value: '其他出库' },
];

export const ZONE_TYPES = [
  { label: '收货区', value: '收货区' },
  { label: '存储区', value: '存储区' },
  { label: '拣货区', value: '拣货区' },
  { label: '发货区', value: '发货区' },
];

export const LOCATION_TYPES = [
  { label: '货架', value: '货架' },
  { label: '地堆', value: '地堆' },
  { label: '托盘', value: '托盘' },
];

export function fmtDateTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function fmtDate(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD') : '-';
}

export function toDate(value: any) {
  return value ? dayjs(value).format('YYYY-MM-DD') : undefined;
}

export function num(value: any) {
  return Number(value || 0);
}

export function money(value: any) {
  return `¥${num(value).toFixed(2)}`;
}
