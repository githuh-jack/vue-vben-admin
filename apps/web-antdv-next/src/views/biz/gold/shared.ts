import type { Dayjs } from 'dayjs';

import dayjs from 'dayjs';

import './gold.css';

export const goldRanges = [
  { key: '1m', label: '1月', days: 30 },
  { key: '3m', label: '3月', days: 90 },
  { key: '6m', label: '6月', days: 180 },
  { key: '1y', label: '1年', days: 365 },
  { key: 'all', label: '全部', days: 0 },
];

export function toNumber(value: unknown): null | number {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function fmtMoney(value: unknown) {
  const n = toNumber(value);
  return n === null ? '—' : n.toFixed(2);
}

export function fmtPrice(value: unknown) {
  const n = toNumber(value);
  return n === null ? '—' : n.toFixed(2);
}

export function fmtGrams(value: unknown) {
  const n = toNumber(value);
  return n === null ? '—' : n.toFixed(4);
}

export function fmtUnits(value: unknown) {
  const n = toNumber(value);
  return n === null ? '—' : String(Number(n.toFixed(4)));
}

export function pct(value: unknown) {
  const n = toNumber(value);
  return n === null ? '—' : `${(n * 100).toFixed(2)}%`;
}

export function signedMoney(value: unknown) {
  const n = toNumber(value) || 0;
  return `${n > 0 ? '+' : ''}${n.toFixed(2)}`;
}

export function signedPct(value: unknown) {
  const n = toNumber(value);
  if (n === null) return '—';
  const v = n * 100;
  return `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
}

export function tone(value: unknown) {
  const n = toNumber(value) || 0;
  if (n > 0) return 'up';
  if (n < 0) return 'down';
  return '';
}

export function goldPagination(pageSize = 10) {
  return {
    pageSize,
    showSizeChanger: true,
    showTotal: (total: number) => `共 ${total} 条`,
  };
}

export function disabledFutureDate(current: Dayjs) {
  return Boolean(current && current.isAfter(dayjs(), 'day'));
}

export function disabledStartDate(current: Dayjs, earliest: string) {
  if (!current) return false;
  if (current.isAfter(dayjs(), 'day')) return true;
  if (earliest && current.isBefore(dayjs(earliest), 'day')) {
    return true;
  }
  return false;
}
