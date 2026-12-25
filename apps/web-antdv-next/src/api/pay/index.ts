import { requestClient } from '#/api/request';

/** 统一收费中心接口 */
export namespace PayApi {
  export interface Order {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    bizType?: string;
    bizId?: number;
    userId?: number;
    userName?: string;
    source?: number;
    payWay?: string;
    payStatus?: number;
    amount?: number;
    paidAmount?: number;
    refundAmount?: number;
    payCode?: string;
    payCodeDate?: string;
    payerRemark?: string;
    tradeNo?: string;
    screenshotFileId?: number;
    expireTime?: string;
    payTime?: string;
    confirmName?: string;
    refundTime?: string;
    title?: string;
    remark?: string;
    deliverStatus?: number;
    itemSummary?: string;
    sys001?: string;
  }

  export interface OrderItem {
    id?: number;
    itemName?: string;
    itemType?: string;
    quantity?: number;
    unitPrice?: number;
    amount?: number;
    remark?: string;
  }

  export interface Payment {
    id?: number;
    orderNo?: string;
    direction?: number;
    amount?: number;
    payWay?: string;
    payAccount?: string;
    tradeNo?: string;
    screenshotFileId?: number;
    operatorName?: string;
    remark?: string;
    payTime?: string;
  }

  export interface OrderDetail {
    order: Order;
    items: OrderItem[];
    payments: Payment[];
    logs: Array<{ action?: string; operatorName?: string; detail?: string; sys001?: string }>;
  }

  export interface Expense {
    [key: string]: any;
    id?: number;
    expenseNo?: string;
    category?: string;
    amount?: number;
    expenseDate?: string;
    payee?: string;
    payWay?: string;
    voucherFileId?: number;
    remark?: string;
    operatorName?: string;
    status?: number;
  }

  export interface AfdianOrder {
    [key: string]: any;
    id?: number;
    afdianNo?: string;
    buyerId?: string;
    planTitle?: string;
    remark?: string;
    amount?: number;
    status?: number;
    paidTime?: string;
    matchStatus?: number;
    orderId?: number;
  }

  export interface Customer {
    id: number;
    realName: string;
    username: string;
    role: string;
  }

  export interface EnrollOption {
    id: number;
    classId: number;
    className: string;
    courseName: string;
    totalLessons: number;
    usedLessons: number;
    remainLessons: number;
  }

  export interface PaymentInfo {
    afdianPageUrl: string;
    afdianEnabled: boolean;
    payWays: Array<{ label: string; value: string }>;
  }

  export interface PermissionUser {
    userId: number;
    username: string;
    realName: string;
    role: string;
    permissions: string[];
  }

  export interface RefundRecord {
    [key: string]: any;
    id?: number;
    refundNo?: string;
    paymentId?: number;
    orderId?: number;
    orderNo?: string;
    userId?: number;
    userName?: string;
    amount?: number;
    payWay?: string;
    channelRefundNo?: string;
    channelTradeNo?: string;
    channelStatus?: number;
    confirmStatus?: number;
    operatorName?: string;
    refundTime?: string;
    remark?: string;
    sys001?: string;
  }

  export interface ReconBatch {
    [key: string]: any;
    id?: number;
    batchNo?: string;
    periodStart?: string;
    periodEnd?: string;
    payWay?: string;
    status?: number;
    internalCount?: number;
    internalAmount?: number;
    channelCount?: number;
    channelAmount?: number;
    matchedCount?: number;
    diffCount?: number;
    pendingDiffCount?: number;
    createName?: string;
    lockName?: string;
    lockTime?: string;
    confirmName?: string;
    confirmTime?: string;
    remark?: string;
    sys001?: string;
  }

  export interface ReconChannel {
    [key: string]: any;
    id?: number;
    batchId?: number;
    channelRefundNo?: string;
    orderNo?: string;
    amount?: number;
    payWay?: string;
    status?: number;
    refundTime?: string;
    remark?: string;
  }

  export interface ReconItem {
    [key: string]: any;
    id?: number;
    batchId?: number;
    diffType?: number;
    refundId?: number;
    paymentId?: number;
    refundNo?: string;
    channelRefundNo?: string;
    orderNo?: string;
    payWay?: string;
    internalAmount?: number;
    channelAmount?: number;
    diffAmount?: number;
    channelStatus?: number;
    handleStatus?: number;
    handleName?: string;
    handleTime?: string;
    handleRemark?: string;
    remark?: string;
  }
}

// ===== 订单 =====
export function getPayOrderPage(params: any) {
  return requestClient.get('/pay/order/page', { params });
}

export function getPayOrderDetail(id: number) {
  return requestClient.get<PayApi.OrderDetail>(`/pay/order/detail/${id}`);
}

export function createPayOrder(data: any) {
  return requestClient.post<PayApi.Order>('/pay/order/create', data);
}

export function confirmPayOrder(data: any) {
  return requestClient.post<PayApi.Order>('/pay/order/confirm', data);
}

export function refundPayOrder(data: any) {
  return requestClient.post<PayApi.Order>('/pay/order/refund', data);
}

export function cancelPayOrder(data: { id: number; reason?: string }) {
  return requestClient.post<PayApi.Order>('/pay/order/cancel', data);
}

export function getPayCustomers(params?: { keyword?: string }) {
  return requestClient.get<PayApi.Customer[]>('/pay/order/customers', { params });
}

export function getPayEnrollOptions(studentId: number) {
  return requestClient.get<PayApi.EnrollOption[]>('/pay/order/enroll-options', {
    params: { studentId },
  });
}

export function exportPayOrders(params: any) {
  return requestClient.get('/pay/order/export', {
    params,
    responseType: 'blob',
  } as any);
}

// ===== 我的付款 =====
export function getMyPayOrders() {
  return requestClient.get<PayApi.Order[]>('/pay/my/orders');
}

export function createMyPayOrder(data: any) {
  return requestClient.post<PayApi.Order>('/pay/my/create', data);
}

export function markMyPayOrderPaid(id: number, payerRemark?: string) {
  return requestClient.post<PayApi.Order>(`/pay/my/paid/${id}`, { payerRemark });
}

export function cancelMyPayOrder(id: number) {
  return requestClient.post<PayApi.Order>(`/pay/my/cancel/${id}`);
}

export function getMyPaymentInfo() {
  return requestClient.get<PayApi.PaymentInfo>('/pay/my/payment-info');
}

// ===== 支出 =====
export function getPayExpensePage(params: any) {
  return requestClient.get('/pay/expense/page', { params });
}

export function savePayExpense(data: any) {
  return requestClient.post<PayApi.Expense>('/pay/expense/save', data);
}

export function updatePayExpense(data: any) {
  return requestClient.post<PayApi.Expense>('/pay/expense/update', data);
}

export function voidPayExpense(id: number) {
  return requestClient.post(`/pay/expense/void/${id}`);
}

export function exportPayExpenses(params: any) {
  return requestClient.get('/pay/expense/export', {
    params,
    responseType: 'blob',
  } as any);
}

// ===== 报表 =====
export function getPayReportSummary(params: any) {
  return requestClient.get<any>('/pay/report/summary', { params });
}

export function exportPayReport(params: any) {
  return requestClient.get('/pay/report/export', {
    params,
    responseType: 'blob',
  } as any);
}

// ===== 爱发电配置 =====
export function getAfdianConfig() {
  return requestClient.get<Record<string, string>>('/pay/config/afdian');
}

export function saveAfdianConfig(data: any) {
  return requestClient.post('/pay/config/afdian', data);
}

export function getAfdianOrders(params: any) {
  return requestClient.get('/pay/config/afdian/orders', { params });
}

export function syncAfdianOrders() {
  return requestClient.post<any>('/pay/config/afdian/sync');
}

export function bindAfdianOrder(data: { afdianId: number; orderId: number }) {
  return requestClient.post('/pay/config/afdian/bind', data);
}

export function ignoreAfdianOrder(id: number) {
  return requestClient.post(`/pay/config/afdian/ignore/${id}`);
}

// ===== 权限 =====
export function getPayPermissionOptions() {
  return requestClient.get<Array<{ label: string; value: string }>>(
    '/pay/permission/options',
  );
}

export function getPayPermissionUsers(params?: { keyword?: string }) {
  return requestClient.get<PayApi.PermissionUser[]>('/pay/permission/users', {
    params,
  });
}

export function grantPayPermission(data: {
  permissions: string[];
  userId: number;
}) {
  return requestClient.post('/pay/permission/grant', data);
}

export function getMyPayPermissions() {
  return requestClient.get<{
    admin: boolean;
    finance: boolean;
    name: string;
    permissions: string[];
    sysUser: boolean;
  }>('/pay/permission/me');
}

// ===== 凭证文件 =====
export function uploadPayFile(data: FormData) {
  return requestClient.post<{ fileName: string; fileSize: number; id: number }>(
    '/pay/file/upload',
    data,
  );
}

/** 凭证需要携带登录token，先取Blob再打开预览 */
export async function viewPayFile(id: number) {
  const res: any = await requestClient.get(`/pay/file/${id}`, {
    responseType: 'blob',
  } as any);
  const blob = res instanceof Blob ? res : new Blob([res]);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** 下载CSV工具(带BOM) */
export async function downloadBlob(
  request: Promise<any>,
  filename: string,
) {
  const res: any = await request;
  const blob = res instanceof Blob ? res : new Blob([res]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// ===== 退款对账 =====
export function getPayReconBatchPage(params: any) {
  return requestClient.get<any>('/pay/recon/batch/page', { params });
}

export function getPayReconBatchDetail(id: number) {
  return requestClient.get<{
    batch: PayApi.ReconBatch;
    byType: Array<{ count: number; diffType: number; label: string }>;
    channels: PayApi.ReconChannel[];
    items: PayApi.ReconItem[];
  }>(`/pay/recon/batch/detail/${id}`);
}

export function createPayReconBatch(data: any) {
  return requestClient.post<PayApi.ReconBatch>('/pay/recon/batch/create', data);
}

/** 导入渠道退款明细：支持 items 数组或 content CSV 文本 */
export function importPayReconChannel(data: any) {
  return requestClient.post<{ imported: number; skipped: number }>(
    '/pay/recon/batch/import',
    data,
  );
}

export function comparePayReconBatch(id: number) {
  return requestClient.post<{
    channelCount: number;
    diffCount: number;
    internalCount: number;
    matchedCount: number;
  }>(`/pay/recon/batch/compare/${id}`);
}

export function lockPayReconBatch(id: number) {
  return requestClient.post<PayApi.ReconBatch>(`/pay/recon/batch/lock/${id}`);
}

export function confirmPayReconBatch(id: number) {
  return requestClient.post<PayApi.ReconBatch>(`/pay/recon/batch/confirm/${id}`);
}

export function exportPayReconBatch(id: number) {
  return requestClient.get(`/pay/recon/batch/export/${id}`, {
    responseType: 'blob',
  } as any);
}

export function getPayReconItemPage(params: any) {
  return requestClient.get<any>('/pay/recon/item/page', { params });
}

/** action: supplement 补记 / ignore 忽略 */
export function handlePayReconItem(data: any) {
  return requestClient.post<PayApi.ReconItem>('/pay/recon/item/handle', data);
}

export function getPayRefundPage(params: any) {
  return requestClient.get<any>('/pay/recon/refund/page', { params });
}

/** 人工登记渠道退款单号/渠道退款状态 */
export function updatePayRefundChannel(data: any) {
  return requestClient.post<PayApi.RefundRecord>(
    '/pay/recon/refund/channel',
    data,
  );
}
