import dayjs from 'dayjs';

export const ROOM_STATUS: Record<number, { color: string; label: string }> = {
  1: { color: 'blue', label: '空置' },
  2: { color: 'green', label: '已入住' },
  3: { color: 'orange', label: '维修中' },
};

export const REPAIR_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待派单' },
  1: { color: 'blue', label: '处理中' },
  2: { color: 'green', label: '已完成' },
  3: { color: 'default', label: '已取消' },
};

export const FEE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待缴费' },
  1: { color: 'green', label: '已缴费' },
  2: { color: 'red', label: '已逾期' },
  3: { color: 'purple', label: '已退费' },
};

export const COMPLAINT_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待处理' },
  1: { color: 'blue', label: '处理中' },
  2: { color: 'green', label: '已处理' },
};

export const VISITOR_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '在访' },
  1: { color: 'default', label: '已离开' },
};

export const PARKING_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'blue', label: '在场' },
  1: { color: 'default', label: '已离场' },
};

export const PARKING_FEE_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '待缴费' },
  1: { color: 'green', label: '已缴费' },
  2: { color: 'red', label: '已过期' },
};

export const PAY_STATUS: Record<number, { color: string; label: string }> = {
  0: { color: 'orange', label: '未缴费' },
  1: { color: 'green', label: '已缴费' },
};

export const VEHICLE_TYPES = [
  { label: '临时车', value: '临时' },
  { label: '月租车', value: '月租' },
  { label: '年租车', value: '年租' },
];

export const PARKING_FEE_TYPES = [
  { label: '月租', value: '月租' },
  { label: '年租', value: '年租' },
  { label: '临时', value: '临时' },
];

export const ACCESS_DIRECTIONS = [
  { label: '进入', value: '进入' },
  { label: '离开', value: '离开' },
];

export const ACCESS_METHODS = [
  { label: '刷卡', value: '刷卡' },
  { label: '人脸', value: '人脸' },
  { label: '密码', value: '密码' },
  { label: '访客码', value: '访客码' },
];

export const PERSON_TYPES = [
  { label: '业主', value: '业主' },
  { label: '租户', value: '租户' },
  { label: '访客', value: '访客' },
  { label: '员工', value: '员工' },
];

export const REPAIR_TYPES = [
  { label: '水电', value: '水电' },
  { label: '门窗', value: '门窗' },
  { label: '电梯', value: '电梯' },
  { label: '公共设施', value: '公共设施' },
  { label: '其他', value: '其他' },
];

export const FEE_TYPES = [
  { label: '物业费', value: '物业费' },
  { label: '水费', value: '水费' },
  { label: '电费', value: '电费' },
  { label: '停车费', value: '停车费' },
  { label: '其他', value: '其他' },
];

export const COMPLAINT_TYPES = [
  { label: '投诉', value: '投诉' },
  { label: '建议', value: '建议' },
  { label: '咨询', value: '咨询' },
];

export const ROOM_TYPES = [
  { label: '住宅', value: '住宅' },
  { label: '办公室', value: '办公室' },
  { label: '商铺', value: '商铺' },
  { label: '工位', value: '工位' },
  { label: '车位', value: '车位' },
];

export const PROJECT_TYPES = [
  { label: '住宅小区', value: '住宅小区' },
  { label: '写字楼', value: '写字楼' },
  { label: '商业园区', value: '商业园区' },
];

export const BUILDING_TYPES = [
  { label: '住宅楼', value: '住宅' },
  { label: '写字楼', value: '写字楼' },
  { label: '商业', value: '商业' },
];

export const OWNER_TYPES = [
  { label: '业主', value: '业主' },
  { label: '租户', value: '租户' },
  { label: '企业', value: '企业' },
];

export function fmtDateTime(value?: string) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm') : '-';
}

export function toDate(value: any) {
  return value ? dayjs(value).format('YYYY-MM-DD') : undefined;
}

export function toDateTime(value: any) {
  return value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : undefined;
}

export function num(value: any) {
  return Number(value || 0);
}

export function money(value: any) {
  return `¥${num(value).toFixed(2)}`;
}
