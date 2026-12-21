import { requestClient } from '#/api/request';

/** 网上交易接口 */
export namespace TradeApi {
  export interface PageResult<T> {
    [key: string]: any;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
    list: T[];
  }

  export interface Category {
    [key: string]: any;
    id?: number;
    name?: string;
    sort?: number;
    status?: number;
    remark?: string;
  }

  export interface Goods {
    [key: string]: any;
    id?: number;
    name?: string;
    categoryId?: number;
    categoryName?: string;
    cover?: string;
    price?: number;
    stock?: number;
    sales?: number;
    status?: number;
    description?: string;
    remark?: string;
  }

  export interface Customer {
    [key: string]: any;
    id?: number;
    name?: string;
    phone?: string;
    address?: string;
    orderCount?: number;
    totalSpent?: number;
    status?: number;
    remark?: string;
  }

  export interface Order {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    customerId?: number;
    customerName?: string;
    phone?: string;
    address?: string;
    goodsId?: number;
    goodsName?: string;
    categoryName?: string;
    price?: number;
    quantity?: number;
    totalAmount?: number;
    payMethod?: string;
    /** 0待支付 1待发货 2已发货 3已完成 4已取消 5已退款 */
    status?: number;
    expressCompany?: string;
    expressNo?: string;
    remark?: string;
    payTime?: string;
    shipTime?: string;
    finishTime?: string;
    cancelTime?: string;
    refundTime?: string;
    sys001?: string;
  }

  export interface Flow {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    customerName?: string;
    flowType?: string;
    amount?: number;
    payMethod?: string;
    operator?: string;
    remark?: string;
    sys001?: string;
  }

  export interface Overview {
    [key: string]: any;
    metrics?: Record<string, any>;
    recentOrders?: Order[];
    topGoods?: Goods[];
    trend?: Array<{ amount: number; date: string }>;
  }
}

// ===== 商品分类 =====
export function getTradeCategoryPage(params?: Record<string, any>) {
  return requestClient.get('/trade/category/page', { params });
}

export function getTradeCategoryList() {
  return requestClient.get('/trade/category/list');
}

export function createTradeCategory(data: TradeApi.Category) {
  return requestClient.post('/trade/category', data);
}

export function updateTradeCategory(data: TradeApi.Category) {
  return requestClient.post('/trade/category/edit', data);
}

export function deleteTradeCategory(id: number) {
  return requestClient.post(`/trade/category/remove/${id}`);
}

// ===== 商品 =====
export function getTradeGoodsPage(params?: Record<string, any>) {
  return requestClient.get('/trade/goods/page', { params });
}

export function getTradeGoodsList() {
  return requestClient.get('/trade/goods/list');
}

export function createTradeGoods(data: TradeApi.Goods) {
  return requestClient.post('/trade/goods', data);
}

export function updateTradeGoods(data: TradeApi.Goods) {
  return requestClient.post('/trade/goods/edit', data);
}

export function toggleTradeGoods(id: number) {
  return requestClient.post(`/trade/goods/toggle/${id}`);
}

export function deleteTradeGoods(id: number) {
  return requestClient.post(`/trade/goods/remove/${id}`);
}

/** 商品补货 */
export function replenishTradeGoods(
  id: number,
  data: { quantity: number; remark?: string },
) {
  return requestClient.post(`/trade/goods/${id}/replenish`, data);
}

/** 商品库存流水 */
export function getTradeStockLogs(
  id: number,
  params: { page: number; limit: number },
) {
  return requestClient.get(`/trade/goods/${id}/logs`, { params });
}

// ===== 买家 =====
export function getTradeCustomerPage(params?: Record<string, any>) {
  return requestClient.get('/trade/customer/page', { params });
}

export function getTradeCustomerList() {
  return requestClient.get('/trade/customer/list');
}

export function createTradeCustomer(data: TradeApi.Customer) {
  return requestClient.post('/trade/customer', data);
}

export function updateTradeCustomer(data: TradeApi.Customer) {
  return requestClient.post('/trade/customer/edit', data);
}

export function deleteTradeCustomer(id: number) {
  return requestClient.post(`/trade/customer/remove/${id}`);
}

// ===== 交易订单 =====
export function getTradeOrderPage(params?: Record<string, any>) {
  return requestClient.get('/trade/order/page', { params });
}

export function getTradeOrderDetail(id: number) {
  return requestClient.get(`/trade/order/${id}`);
}

export function createTradeOrder(data: Record<string, any>) {
  return requestClient.post('/trade/order', data);
}

export function payTradeOrder(id: number, payMethod: string) {
  return requestClient.post(`/trade/order/${id}/pay`, { payMethod });
}

export function shipTradeOrder(id: number, data: Record<string, any>) {
  return requestClient.post(`/trade/order/${id}/ship`, data);
}

export function completeTradeOrder(id: number) {
  return requestClient.post(`/trade/order/${id}/complete`);
}

export function cancelTradeOrder(id: number) {
  return requestClient.post(`/trade/order/${id}/cancel`);
}

export function refundTradeOrder(id: number, reason: string) {
  return requestClient.post(`/trade/order/${id}/refund`, { reason });
}

export function deleteTradeOrder(id: number) {
  return requestClient.post(`/trade/order/remove/${id}`);
}

// ===== 资金流水 =====
export function getTradeFlowPage(params?: Record<string, any>) {
  return requestClient.get('/trade/flow/page', { params });
}

// ===== 交易概览 =====
export function getTradeOverview() {
  return requestClient.get('/trade/stat/overview');
}
