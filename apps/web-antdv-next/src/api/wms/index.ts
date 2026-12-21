import { requestClient } from '#/api/request';

/** 仓储管理系统接口 */
export namespace WmsApi {
  export interface PageResult<T> {
    [key: string]: any;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
    list: T[];
  }

  export interface Warehouse {
    [key: string]: any;
    id?: number;
    code?: string;
    name?: string;
    address?: string;
    manager?: string;
    phone?: string;
    status?: number;
    remark?: string;
  }

  export interface Zone {
    [key: string]: any;
    id?: number;
    warehouseId?: number;
    code?: string;
    name?: string;
    zoneType?: string;
    status?: number;
    remark?: string;
  }

  export interface Location {
    [key: string]: any;
    id?: number;
    warehouseId?: number;
    zoneId?: number;
    code?: string;
    name?: string;
    locationType?: string;
    capacity?: number;
    status?: number;
    remark?: string;
  }

  export interface Item {
    [key: string]: any;
    id?: number;
    sku?: string;
    name?: string;
    category?: string;
    spec?: string;
    unit?: string;
    barcode?: string;
    batchFlag?: number;
    expiryFlag?: number;
    safetyStock?: number;
    maxStock?: number;
    costPrice?: number;
    status?: number;
    remark?: string;
  }

  export interface Supplier {
    [key: string]: any;
    id?: number;
    code?: string;
    name?: string;
    contact?: string;
    phone?: string;
    address?: string;
    status?: number;
    remark?: string;
  }

  export interface InboundOrder {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    orderType?: string;
    warehouseId?: number;
    warehouseName?: string;
    supplierId?: number;
    supplierName?: string;
    status?: number;
    creatorName?: string;
    receiveTime?: string;
    putawayTime?: string;
    remark?: string;
    itemCount?: number;
    totalQty?: number;
    items?: InboundItem[];
  }

  export interface InboundItem {
    [key: string]: any;
    id?: number;
    orderId?: number;
    itemId?: number;
    itemName?: string;
    sku?: string;
    unit?: string;
    qty?: number;
    receivedQty?: number;
    locationId?: number;
    locationCode?: string;
    batchNo?: string;
    productionDate?: string;
    expiryDate?: string;
  }

  export interface OutboundOrder {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    orderType?: string;
    warehouseId?: number;
    warehouseName?: string;
    customer?: string;
    status?: number;
    creatorName?: string;
    picker?: string;
    shipTime?: string;
    remark?: string;
    itemCount?: number;
    totalQty?: number;
    items?: OutboundItem[];
  }

  export interface OutboundItem {
    [key: string]: any;
    id?: number;
    orderId?: number;
    itemId?: number;
    itemName?: string;
    sku?: string;
    unit?: string;
    qty?: number;
    allocatedQty?: number;
    pickedQty?: number;
    stockId?: number;
    locationId?: number;
    locationCode?: string;
    batchNo?: string;
  }

  export interface Stock {
    [key: string]: any;
    id?: number;
    warehouseId?: number;
    warehouseName?: string;
    locationId?: number;
    locationCode?: string;
    itemId?: number;
    itemName?: string;
    sku?: string;
    unit?: string;
    batchNo?: string;
    productionDate?: string;
    expiryDate?: string;
    qty?: number;
    lockedQty?: number;
    costPrice?: number;
  }

  export interface StockLog {
    [key: string]: any;
    id?: number;
    bizType?: string;
    bizNo?: string;
    locationCode?: string;
    itemName?: string;
    sku?: string;
    batchNo?: string;
    changeQty?: number;
    beforeQty?: number;
    afterQty?: number;
    operator?: string;
    remark?: string;
    sys001?: string;
  }

  export interface Stocktake {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    warehouseId?: number;
    warehouseName?: string;
    status?: number;
    creatorName?: string;
    startTime?: string;
    finishTime?: string;
    remark?: string;
    itemCount?: number;
    diffCount?: number;
  }

  export interface StocktakeItem {
    [key: string]: any;
    id?: number;
    orderId?: number;
    stockId?: number;
    locationId?: number;
    locationCode?: string;
    itemId?: number;
    itemName?: string;
    sku?: string;
    batchNo?: string;
    bookQty?: number;
    actualQty?: number;
    diffQty?: number;
    status?: number;
  }

  export interface Options {
    warehouses: Warehouse[];
    zones: Zone[];
    locations: Location[];
    items: Item[];
    suppliers: Supplier[];
  }
}

// ==================== 仓库/库区/库位 ====================

export function getWmsWarehouseList(params?: any) {
  return requestClient.get<WmsApi.Warehouse[]>('/wms/warehouse/list', { params });
}

export function createWmsWarehouse(data: WmsApi.Warehouse) {
  return requestClient.post('/wms/warehouse', data);
}

export function updateWmsWarehouse(data: WmsApi.Warehouse) {
  return requestClient.post('/wms/warehouse/edit', data);
}

export function deleteWmsWarehouse(id: number) {
  return requestClient.post(`/wms/warehouse/remove/${id}`);
}

export function getWmsZoneList(params?: any) {
  return requestClient.get<WmsApi.Zone[]>('/wms/zone/list', { params });
}

export function createWmsZone(data: WmsApi.Zone) {
  return requestClient.post('/wms/zone', data);
}

export function updateWmsZone(data: WmsApi.Zone) {
  return requestClient.post('/wms/zone/edit', data);
}

export function deleteWmsZone(id: number) {
  return requestClient.post(`/wms/zone/remove/${id}`);
}

export function getWmsLocationList(params?: any) {
  return requestClient.get<WmsApi.Location[]>('/wms/location/list', { params });
}

export function createWmsLocation(data: WmsApi.Location) {
  return requestClient.post('/wms/location', data);
}

export function updateWmsLocation(data: WmsApi.Location) {
  return requestClient.post('/wms/location/edit', data);
}

export function deleteWmsLocation(id: number) {
  return requestClient.post(`/wms/location/remove/${id}`);
}

export function getWmsOptions() {
  return requestClient.get<WmsApi.Options>('/wms/options');
}

// ==================== 物料/供应商 ====================

export function getWmsItemPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.Item>>('/wms/item/page', { params });
}

export function getWmsItemList() {
  return requestClient.get<WmsApi.Item[]>('/wms/item/list');
}

export function createWmsItem(data: WmsApi.Item) {
  return requestClient.post('/wms/item', data);
}

export function updateWmsItem(data: WmsApi.Item) {
  return requestClient.post('/wms/item/edit', data);
}

export function deleteWmsItem(id: number) {
  return requestClient.post(`/wms/item/remove/${id}`);
}

export function getWmsSupplierPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.Supplier>>('/wms/supplier/page', { params });
}

export function getWmsSupplierList() {
  return requestClient.get<WmsApi.Supplier[]>('/wms/supplier/list');
}

export function createWmsSupplier(data: WmsApi.Supplier) {
  return requestClient.post('/wms/supplier', data);
}

export function updateWmsSupplier(data: WmsApi.Supplier) {
  return requestClient.post('/wms/supplier/edit', data);
}

export function deleteWmsSupplier(id: number) {
  return requestClient.post(`/wms/supplier/remove/${id}`);
}

// ==================== 入库 ====================

export function getWmsInboundPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.InboundOrder>>('/wms/inbound/page', { params });
}

export function getWmsInboundDetail(id: number) {
  return requestClient.get<{ items: WmsApi.InboundItem[]; record: WmsApi.InboundOrder }>(`/wms/inbound/${id}`);
}

export function createWmsInbound(data: WmsApi.InboundOrder) {
  return requestClient.post('/wms/inbound', data);
}

export function updateWmsInbound(data: WmsApi.InboundOrder) {
  return requestClient.post('/wms/inbound/edit', data);
}

export function receiveWmsInbound(id: number) {
  return requestClient.post(`/wms/inbound/receive/${id}`);
}

export function putawayWmsInbound(id: number) {
  return requestClient.post(`/wms/inbound/putaway/${id}`);
}

export function cancelWmsInbound(id: number) {
  return requestClient.post(`/wms/inbound/cancel/${id}`);
}

export function deleteWmsInbound(id: number) {
  return requestClient.post(`/wms/inbound/remove/${id}`);
}

// ==================== 出库 ====================

export function getWmsOutboundPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.OutboundOrder>>('/wms/outbound/page', { params });
}

export function getWmsOutboundDetail(id: number) {
  return requestClient.get<{ items: WmsApi.OutboundItem[]; record: WmsApi.OutboundOrder }>(`/wms/outbound/${id}`);
}

export function createWmsOutbound(data: WmsApi.OutboundOrder) {
  return requestClient.post('/wms/outbound', data);
}

export function updateWmsOutbound(data: WmsApi.OutboundOrder) {
  return requestClient.post('/wms/outbound/edit', data);
}

export function allocateWmsOutbound(id: number) {
  return requestClient.post(`/wms/outbound/allocate/${id}`);
}

export function pickWmsOutbound(id: number) {
  return requestClient.post(`/wms/outbound/pick/${id}`);
}

export function shipWmsOutbound(id: number) {
  return requestClient.post(`/wms/outbound/ship/${id}`);
}

export function cancelWmsOutbound(id: number) {
  return requestClient.post(`/wms/outbound/cancel/${id}`);
}

export function deleteWmsOutbound(id: number) {
  return requestClient.post(`/wms/outbound/remove/${id}`);
}

// ==================== 库存 ====================

export function getWmsStockPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.Stock>>('/wms/stock/page', { params });
}

export function getWmsStockLogPage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.StockLog>>('/wms/stock/log/page', { params });
}

export function adjustWmsStock(data: { qty: number; remark?: string; stockId: number }) {
  return requestClient.post('/wms/stock/adjust', data);
}

/** 库存调拨：源库位扣减，目标库位增加 */
export function transferWmsStock(data: {
  qty: number;
  remark?: string;
  stockId: number;
  targetLocationId: number;
  targetWarehouseId?: number;
}) {
  return requestClient.post('/wms/stock/transfer', data);
}

// ==================== 盘点 ====================

export function getWmsStocktakePage(params?: any) {
  return requestClient.get<WmsApi.PageResult<WmsApi.Stocktake>>('/wms/stocktake/page', { params });
}

export function getWmsStocktakeDetail(id: number) {
  return requestClient.get<{ items: WmsApi.StocktakeItem[]; record: WmsApi.Stocktake }>(`/wms/stocktake/${id}`);
}

export function createWmsStocktake(data: { remark?: string; warehouseId: number }) {
  return requestClient.post('/wms/stocktake', data);
}

export function startWmsStocktake(id: number) {
  return requestClient.post(`/wms/stocktake/start/${id}`);
}

export function recordWmsStocktake(data: {
  items: { actualQty: number; id: number }[];
  orderId: number;
}) {
  return requestClient.post('/wms/stocktake/record', data);
}

export function finishWmsStocktake(id: number) {
  return requestClient.post(`/wms/stocktake/finish/${id}`);
}

export function cancelWmsStocktake(id: number) {
  return requestClient.post(`/wms/stocktake/cancel/${id}`);
}

export function deleteWmsStocktake(id: number) {
  return requestClient.post(`/wms/stocktake/remove/${id}`);
}

// ==================== 报表 ====================

export function getWmsReportSummary() {
  return requestClient.get<Record<string, number>>('/wms/report/summary');
}

export function getWmsReportTrend(days = 7) {
  return requestClient.get<any[]>('/wms/report/trend', { params: { days } });
}

export function getWmsReportByWarehouse() {
  return requestClient.get<any[]>('/wms/report/by-warehouse');
}

export function getWmsReportLowStock() {
  return requestClient.get<any[]>('/wms/report/low-stock');
}

export function getWmsReportExpiring() {
  return requestClient.get<any[]>('/wms/report/expiring');
}
