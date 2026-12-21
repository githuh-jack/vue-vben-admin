import { requestClient } from '#/api/request';

/** 物业管理系统接口 */
export namespace PropertyApi {
  export interface PageResult<T> {
    [key: string]: any;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
    list: T[];
  }

  export interface Project {
    [key: string]: any;
    id?: number;
    code?: string;
    name?: string;
    projectType?: string;
    address?: string;
    manager?: string;
    phone?: string;
    area?: number;
    status?: number;
    remark?: string;
  }

  export interface Building {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    buildingType?: string;
    code?: string;
    name?: string;
    address?: string;
    floors?: number;
    units?: number;
    manager?: string;
    phone?: string;
    status?: number;
    remark?: string;
  }

  export interface Room {
    [key: string]: any;
    id?: number;
    buildingId?: number;
    buildingName?: string;
    projectName?: string;
    roomNo?: string;
    floor?: number;
    area?: number;
    roomType?: string;
    status?: number;
    ownerId?: number;
    ownerName?: string;
    remark?: string;
  }

  export interface Owner {
    [key: string]: any;
    id?: number;
    name?: string;
    phone?: string;
    idCard?: string;
    buildingId?: number;
    buildingName?: string;
    projectName?: string;
    company?: string;
    roomNo?: string;
    ownerType?: string;
    status?: number;
    remark?: string;
  }

  export interface Repair {
    [key: string]: any;
    id?: number;
    repairNo?: string;
    ownerId?: number;
    ownerName?: string;
    phone?: string;
    buildingName?: string;
    roomNo?: string;
    repairType?: string;
    title?: string;
    content?: string;
    status?: number;
    handler?: string;
    handleTime?: string;
    finishTime?: string;
    remark?: string;
    sys001?: string;
  }

  export interface Fee {
    [key: string]: any;
    id?: number;
    billNo?: string;
    ownerId?: number;
    ownerName?: string;
    projectName?: string;
    buildingName?: string;
    roomNo?: string;
    feeType?: string;
    amount?: number;
    period?: string;
    status?: number;
    payTime?: string;
    payMethod?: string;
    /** 滞纳金 */
    lateFee?: number;
    /** 退费金额 */
    refundAmount?: number;
    refundTime?: string;
    refundRemark?: string;
    remark?: string;
    sys001?: string;
  }

  export interface Complaint {
    [key: string]: any;
    id?: number;
    complaintNo?: string;
    ownerId?: number;
    ownerName?: string;
    phone?: string;
    buildingName?: string;
    roomNo?: string;
    type?: string;
    title?: string;
    content?: string;
    status?: number;
    handler?: string;
    reply?: string;
    handleTime?: string;
    sys001?: string;
  }

  export interface Visitor {
    [key: string]: any;
    id?: number;
    visitorName?: string;
    phone?: string;
    reason?: string;
    hostName?: string;
    hostPhone?: string;
    buildingName?: string;
    roomNo?: string;
    status?: number;
    visitTime?: string;
    leaveTime?: string;
    remark?: string;
  }

  export interface ParkingRecord {
    [key: string]: any;
    id?: number;
    plateNo?: string;
    vehicleType?: string;
    ownerName?: string;
    roomNo?: string;
    parkingSpace?: string;
    entryTime?: string;
    exitTime?: string;
    durationMinutes?: number;
    amount?: number;
    status?: number;
    payStatus?: number;
    payTime?: string;
    payMethod?: string;
    remark?: string;
  }

  export interface ParkingFee {
    [key: string]: any;
    id?: number;
    feeNo?: string;
    plateNo?: string;
    ownerName?: string;
    roomNo?: string;
    parkingSpace?: string;
    feeType?: string;
    amount?: number;
    startDate?: string;
    endDate?: string;
    status?: number;
    payTime?: string;
    payMethod?: string;
    remark?: string;
  }

  export interface AccessRecord {
    [key: string]: any;
    id?: number;
    personName?: string;
    personType?: string;
    roomNo?: string;
    deviceName?: string;
    direction?: string;
    accessTime?: string;
    method?: string;
    remark?: string;
  }
}

// ==================== 物业项目 ====================

export function getPropertyProjectPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Project>>(
    '/property/project/page',
    { params },
  );
}

/** 项目档案详情：楼栋、房屋/业主数量 */
export function getPropertyProjectDetail(id: number) {
  return requestClient.get<Record<string, any>>(`/property/project/${id}`);
}

export function getPropertyProjectList() {
  return requestClient.get<PropertyApi.Project[]>('/property/project/list');
}

export function createPropertyProject(data: PropertyApi.Project) {
  return requestClient.post('/property/project', data);
}

export function updatePropertyProject(data: PropertyApi.Project) {
  return requestClient.post('/property/project/edit', data);
}

export function deletePropertyProject(id: number) {
  return requestClient.post(`/property/project/remove/${id}`);
}

// ==================== 楼栋 ====================

export function getPropertyBuildingPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Building>>(
    '/property/building/page',
    { params },
  );
}

export function createPropertyBuilding(data: PropertyApi.Building) {
  return requestClient.post('/property/building', data);
}

export function updatePropertyBuilding(data: PropertyApi.Building) {
  return requestClient.post('/property/building/edit', data);
}

export function deletePropertyBuilding(id: number) {
  return requestClient.post(`/property/building/remove/${id}`);
}

// ==================== 房屋 ====================

export function getPropertyRoomPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Room>>(
    '/property/room/page',
    { params },
  );
}

/** 房屋档案详情：业主、账单、报修 */
export function getPropertyRoomDetail(id: number) {
  return requestClient.get<Record<string, any>>(`/property/room/${id}`);
}

export function createPropertyRoom(data: PropertyApi.Room) {
  return requestClient.post('/property/room', data);
}

export function updatePropertyRoom(data: PropertyApi.Room) {
  return requestClient.post('/property/room/edit', data);
}

export function deletePropertyRoom(id: number) {
  return requestClient.post(`/property/room/remove/${id}`);
}

// ==================== 业主 ====================

export function getPropertyOwnerPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Owner>>(
    '/property/owner/page',
    { params },
  );
}

/** 业主档案详情：房屋、账单、报修 */
export function getPropertyOwnerDetail(id: number) {
  return requestClient.get<Record<string, any>>(`/property/owner/${id}`);
}

export function createPropertyOwner(data: PropertyApi.Owner) {
  return requestClient.post('/property/owner', data);
}

export function updatePropertyOwner(data: PropertyApi.Owner) {
  return requestClient.post('/property/owner/edit', data);
}

export function deletePropertyOwner(id: number) {
  return requestClient.post(`/property/owner/remove/${id}`);
}

// ==================== 下拉选项 ====================

export function getPropertyOptions() {
  return requestClient.get<{
    buildings: PropertyApi.Building[];
    owners: PropertyApi.Owner[];
    rooms: PropertyApi.Room[];
  }>('/property/options');
}

// ==================== 报修工单 ====================

export function getPropertyRepairPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Repair>>(
    '/property/repair/page',
    { params },
  );
}

export function createPropertyRepair(data: PropertyApi.Repair) {
  return requestClient.post('/property/repair', data);
}

export function updatePropertyRepair(data: PropertyApi.Repair) {
  return requestClient.post('/property/repair/edit', data);
}

export function assignPropertyRepair(id: number, handler: string) {
  return requestClient.post(`/property/repair/${id}/assign`, { handler });
}

export function completePropertyRepair(id: number, remark?: string) {
  return requestClient.post(`/property/repair/${id}/complete`, { remark });
}

export function cancelPropertyRepair(id: number) {
  return requestClient.post(`/property/repair/${id}/cancel`);
}

export function deletePropertyRepair(id: number) {
  return requestClient.post(`/property/repair/remove/${id}`);
}

// ==================== 费用账单 ====================

export function getPropertyFeePage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Fee>>('/property/fee/page', {
    params,
  });
}

export function createPropertyFee(data: PropertyApi.Fee) {
  return requestClient.post('/property/fee', data);
}

export function updatePropertyFee(data: PropertyApi.Fee) {
  return requestClient.post('/property/fee/edit', data);
}

export function generatePropertyFee(data: {
  period: string;
  unitPrice: number;
  projectName?: string;
}) {
  return requestClient.post<{ generated: number; skipped: number }>(
    '/property/fee/generate',
    data,
  );
}

export function payPropertyFee(id: number, payMethod: string) {
  return requestClient.post(`/property/fee/${id}/pay`, { payMethod });
}

/** 已缴费账单退费 */
export function refundPropertyFee(
  id: number,
  data: { refundAmount?: number; refundRemark?: string },
) {
  return requestClient.post(`/property/fee/${id}/refund`, data);
}

export function overduePropertyFee(id: number) {
  return requestClient.post(`/property/fee/${id}/overdue`);
}

export function deletePropertyFee(id: number) {
  return requestClient.post(`/property/fee/remove/${id}`);
}

// ==================== 投诉建议 ====================

export function getPropertyComplaintPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Complaint>>(
    '/property/complaint/page',
    { params },
  );
}

export function createPropertyComplaint(data: PropertyApi.Complaint) {
  return requestClient.post('/property/complaint', data);
}

export function updatePropertyComplaint(data: PropertyApi.Complaint) {
  return requestClient.post('/property/complaint/edit', data);
}

export function acceptPropertyComplaint(id: number, handler?: string) {
  return requestClient.post(`/property/complaint/${id}/accept`, { handler });
}

export function handlePropertyComplaint(
  id: number,
  data: { handler?: string; reply: string },
) {
  return requestClient.post(`/property/complaint/${id}/handle`, data);
}

export function deletePropertyComplaint(id: number) {
  return requestClient.post(`/property/complaint/remove/${id}`);
}

// ==================== 访客登记 ====================

export function getPropertyVisitorPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.Visitor>>(
    '/property/visitor/page',
    { params },
  );
}

export function createPropertyVisitor(data: PropertyApi.Visitor) {
  return requestClient.post('/property/visitor', data);
}

export function updatePropertyVisitor(data: PropertyApi.Visitor) {
  return requestClient.post('/property/visitor/edit', data);
}

export function leavePropertyVisitor(id: number) {
  return requestClient.post(`/property/visitor/${id}/leave`);
}

export function deletePropertyVisitor(id: number) {
  return requestClient.post(`/property/visitor/remove/${id}`);
}

// ==================== 物业概览 ====================

export function getPropertyStatOverview() {
  return requestClient.get<Record<string, any>>('/property/stat/overview');
}

// ==================== 停车记录 ====================

export function getPropertyParkingPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.ParkingRecord>>(
    '/property/parking/page',
    { params },
  );
}

export function createPropertyParking(data: PropertyApi.ParkingRecord) {
  return requestClient.post('/property/parking', data);
}

export function exitPropertyParking(id: number) {
  return requestClient.post(`/property/parking/${id}/exit`);
}

export function payPropertyParking(id: number, payMethod?: string) {
  return requestClient.post(`/property/parking/${id}/pay`, { payMethod });
}

export function updatePropertyParking(data: PropertyApi.ParkingRecord) {
  return requestClient.post('/property/parking/edit', data);
}

export function deletePropertyParking(id: number) {
  return requestClient.post(`/property/parking/remove/${id}`);
}

// ==================== 停车费用 ====================

export function getPropertyParkingFeePage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.ParkingFee>>(
    '/property/parking-fee/page',
    { params },
  );
}

export function createPropertyParkingFee(data: PropertyApi.ParkingFee) {
  return requestClient.post('/property/parking-fee', data);
}

export function payPropertyParkingFee(id: number, payMethod?: string) {
  return requestClient.post(`/property/parking-fee/${id}/pay`, { payMethod });
}

/** 月租/年租停车费续费，生成下期待缴费记录 */
export function renewPropertyParkingFee(
  id: number,
  data?: { endDate?: string; amount?: number },
) {
  return requestClient.post(`/property/parking-fee/${id}/renew`, data || {});
}

export function updatePropertyParkingFee(data: PropertyApi.ParkingFee) {
  return requestClient.post('/property/parking-fee/edit', data);
}

export function deletePropertyParkingFee(id: number) {
  return requestClient.post(`/property/parking-fee/remove/${id}`);
}

// ==================== 门禁记录 ====================

export function getPropertyAccessPage(params?: any) {
  return requestClient.get<PropertyApi.PageResult<PropertyApi.AccessRecord>>(
    '/property/access/page',
    { params },
  );
}

export function createPropertyAccess(data: PropertyApi.AccessRecord) {
  return requestClient.post('/property/access', data);
}

export function updatePropertyAccess(data: PropertyApi.AccessRecord) {
  return requestClient.post('/property/access/edit', data);
}

export function deletePropertyAccess(id: number) {
  return requestClient.post(`/property/access/remove/${id}`);
}
