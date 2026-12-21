import dayjs from 'dayjs';

export const APPROVAL_TYPES = [
  { label: '请假', value: 'leave' },
  { label: '报销', value: 'expense' },
  { label: '采购', value: 'purchase' },
  { label: '用章', value: 'seal' },
  { label: '出差', value: 'travel' },
  { label: '其他', value: 'other' },
];

export const APPROVAL_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待审批' },
  1: { color: 'green', label: '已通过' },
  2: { color: 'red', label: '已驳回' },
  3: { color: 'default', label: '已撤销' },
};

export const ANNOUNCEMENT_TYPES = [
  { label: '通知', value: 'notice' },
  { label: '公告', value: 'announcement' },
  { label: '新闻', value: 'news' },
];

export const ANNOUNCEMENT_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'default', label: '草稿' },
  1: { color: 'green', label: '已发布' },
  2: { color: 'default', label: '已下线' },
};

export const SCHEDULE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '未开始' },
  1: { color: 'orange', label: '进行中' },
  2: { color: 'green', label: '已完成' },
};

export const ASSET_STATUS: Record<number, { color: string; label: string }> = {
  1: { color: 'green', label: '在库' },
  2: { color: 'blue', label: '使用中' },
  3: { color: 'orange', label: '维修中' },
  4: { color: 'red', label: '已报废' },
};

export const CONTRACT_STATUS: Record<number, { color: string; label: string }> = {
  1: { color: 'green', label: '履行中' },
  2: { color: 'blue', label: '已完成' },
  3: { color: 'default', label: '已终止' },
};

export const CONTRACT_TYPES = [
  { label: '销售合同', value: '销售' },
  { label: '采购合同', value: '采购' },
  { label: '服务合同', value: '服务' },
  { label: '其他合同', value: '其他' },
];

export const EMPLOYEE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '试用期' },
  1: { color: 'green', label: '在职' },
  2: { color: 'default', label: '已离职' },
};

export const LEAVE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待审批' },
  1: { color: 'green', label: '已通过' },
  2: { color: 'red', label: '已驳回' },
  3: { color: 'default', label: '已撤销' },
};

export const LEAVE_TYPES = [
  { label: '事假', value: '事假' },
  { label: '病假', value: '病假' },
  { label: '年假', value: '年假' },
  { label: '调休', value: '调休' },
  { label: '婚假', value: '婚假' },
  { label: '产假', value: '产假' },
];

export const ATTENDANCE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'green', label: '正常' },
  1: { color: 'orange', label: '迟到' },
  2: { color: 'blue', label: '早退' },
  3: { color: 'red', label: '缺卡' },
  4: { color: 'purple', label: '请假' },
};

export function typeLabel(
  options: { label: string; value: string }[],
  value?: string,
) {
  return options.find((item) => item.value === value)?.label || value || '-';
}

export function fmtDateTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function fmtDate(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD') : '-';
}

export function toDateTime(value: any) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : undefined;
}

export function toDate(value: any) {
  return value ? dayjs(value).format('YYYY-MM-DD') : undefined;
}
