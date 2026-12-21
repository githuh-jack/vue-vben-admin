import { requestClient } from '#/api/request';

/** 积分兑换商城接口 */
export namespace MallApi {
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
    points?: number;
    originalPrice?: number;
    stock?: number;
    exchanged?: number;
    status?: number;
    sort?: number;
    description?: string;
    remark?: string;
  }

  export interface Member {
    [key: string]: any;
    id?: number;
    memberNo?: string;
    name?: string;
    phone?: string;
    points?: number;
    totalPoints?: number;
    usedPoints?: number;
    status?: number;
    remark?: string;
  }

  export interface PointsLog {
    [key: string]: any;
    id?: number;
    memberId?: number;
    memberName?: string;
    changePoints?: number;
    beforePoints?: number;
    afterPoints?: number;
    bizType?: string;
    bizNo?: string;
    remark?: string;
    operator?: string;
    sys001?: string;
  }

  export interface MemberAddress {
    [key: string]: any;
    id?: number;
    memberId?: number;
    memberName?: string;
    contactName?: string;
    phone?: string;
    province?: string;
    city?: string;
    district?: string;
    detailAddress?: string;
    postalCode?: string;
    isDefault?: number;
    remark?: string;
  }

  export interface Order {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    memberId?: number;
    memberName?: string;
    phone?: string;
    goodsId?: number;
    goodsName?: string;
    categoryName?: string;
    points?: number;
    quantity?: number;
    totalPoints?: number;
    status?: number;
    receiver?: string;
    address?: string;
    expressCompany?: string;
    expressNo?: string;
    remark?: string;
    shipTime?: string;
    finishTime?: string;
    cancelTime?: string;
    sys001?: string;
  }
}

// ==================== 商品分类 ====================

export function getMallCategoryPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.Category>>('/mall/category/page', { params });
}

export function getMallCategoryList() {
  return requestClient.get<MallApi.Category[]>('/mall/category/list');
}

export function createMallCategory(data: MallApi.Category) {
  return requestClient.post('/mall/category', data);
}

export function updateMallCategory(data: MallApi.Category) {
  return requestClient.post('/mall/category/edit', data);
}

export function deleteMallCategory(id: number) {
  return requestClient.post(`/mall/category/remove/${id}`);
}

// ==================== 商品 ====================

export function getMallGoodsPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.Goods>>('/mall/goods/page', { params });
}

export function getMallGoodsList() {
  return requestClient.get<MallApi.Goods[]>('/mall/goods/list');
}

export function getMallGoods(id: number) {
  return requestClient.get<MallApi.Goods>(`/mall/goods/${id}`);
}

export function createMallGoods(data: MallApi.Goods) {
  return requestClient.post('/mall/goods', data);
}

export function updateMallGoods(data: MallApi.Goods) {
  return requestClient.post('/mall/goods/edit', data);
}

export function toggleMallGoods(id: number) {
  return requestClient.post(`/mall/goods/toggle/${id}`);
}

export function deleteMallGoods(id: number) {
  return requestClient.post(`/mall/goods/remove/${id}`);
}

// ==================== 会员 ====================

export function getMallMemberPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.Member>>('/mall/member/page', { params });
}

export function getMallMemberList() {
  return requestClient.get<MallApi.Member[]>('/mall/member/list');
}

export function getMallMemberDetail(id: number) {
  return requestClient.get<{ logs: MallApi.PointsLog[]; record: MallApi.Member }>(
    `/mall/member/${id}`,
  );
}

export function createMallMember(data: MallApi.Member) {
  return requestClient.post('/mall/member', data);
}

export function updateMallMember(data: MallApi.Member) {
  return requestClient.post('/mall/member/edit', data);
}

export function adjustMallMemberPoints(data: {
  changePoints: number;
  memberId: number;
  remark?: string;
}) {
  return requestClient.post('/mall/member/adjust', data);
}

export function deleteMallMember(id: number) {
  return requestClient.post(`/mall/member/remove/${id}`);
}

// ==================== 兑换订单 ====================

export function getMallOrderPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.Order>>('/mall/order/page', { params });
}

export function getMallOrderDetail(id: number) {
  return requestClient.get<MallApi.Order>(`/mall/order/${id}`);
}

export function createMallOrder(data: {
  address: string;
  goodsId: number;
  memberId: number;
  phone?: string;
  quantity: number;
  receiver?: string;
  remark?: string;
}) {
  return requestClient.post('/mall/order', data);
}

export function shipMallOrder(id: number, data: { expressCompany: string; expressNo: string }) {
  return requestClient.post(`/mall/order/${id}/ship`, data);
}

export function completeMallOrder(id: number) {
  return requestClient.post(`/mall/order/${id}/complete`);
}

export function cancelMallOrder(id: number) {
  return requestClient.post(`/mall/order/${id}/cancel`);
}

/** 售后退款：返还积分并恢复库存 */
export function refundMallOrder(id: number, refundRemark?: string) {
  return requestClient.post(`/mall/order/${id}/refund`, { refundRemark });
}

export function deleteMallOrder(id: number) {
  return requestClient.post(`/mall/order/remove/${id}`);
}

// ==================== 积分流水 ====================

export function getMallPointsLogPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.PointsLog>>('/mall/points-log/page', {
    params,
  });
}

// ==================== 会员地址 ====================

export function getMallAddressPage(params?: any) {
  return requestClient.get<MallApi.PageResult<MallApi.MemberAddress>>(
    '/mall/address/page',
    { params },
  );
}

export function createMallAddress(data: MallApi.MemberAddress) {
  return requestClient.post('/mall/address', data);
}

export function updateMallAddress(data: MallApi.MemberAddress) {
  return requestClient.post('/mall/address/edit', data);
}

export function setDefaultMallAddress(id: number) {
  return requestClient.post(`/mall/address/${id}/default`);
}

export function deleteMallAddress(id: number) {
  return requestClient.post(`/mall/address/remove/${id}`);
}

// ==================== 商城概览 ====================

export function getMallStatOverview() {
  return requestClient.get<Record<string, any>>('/mall/stat/overview');
}

export function getMallStatTrend(days = 7) {
  return requestClient.get<any[]>('/mall/stat/trend', { params: { days } });
}
