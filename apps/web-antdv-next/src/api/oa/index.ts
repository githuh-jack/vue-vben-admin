import { requestClient } from '#/api/request';

/** 企业管理系统接口 */
export namespace OaApi {
  export interface PageResult<T> {
    [key: string]: any;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
    list: T[];
  }

  export interface Approval {
    [key: string]: any;
    id?: number;
    approvalNo?: string;
    type?: string;
    title?: string;
    applicantId?: number;
    applicantName?: string;
    deptName?: string;
    amount?: number;
    startTime?: string;
    endTime?: string;
    content?: string;
    status?: number;
    currentApproverName?: string;
    finishTime?: string;
    remark?: string;
  }

  export interface ApprovalLog {
    [key: string]: any;
    id?: number;
    approvalId?: number;
    action?: string;
    operatorName?: string;
    remark?: string;
    actionTime?: string;
  }

  export interface Announcement {
    [key: string]: any;
    id?: number;
    title?: string;
    type?: string;
    content?: string;
    publisherName?: string;
    status?: number;
    topFlag?: number;
    viewCount?: number;
    publishTime?: string;
  }

  export interface Schedule {
    [key: string]: any;
    id?: number;
    title?: string;
    content?: string;
    startTime?: string;
    endTime?: string;
    location?: string;
    userName?: string;
    status?: number;
  }

  export interface Document {
    [key: string]: any;
    id?: number;
    name?: string;
    category?: string;
    version?: string;
    content?: string;
    fileUrl?: string;
    uploaderName?: string;
    downloadCount?: number;
    status?: number;
  }

  export interface Asset {
    [key: string]: any;
    id?: number;
    assetNo?: string;
    name?: string;
    category?: string;
    spec?: string;
    brand?: string;
    purchaseDate?: string;
    price?: number;
    /** 预计使用月数(直线折旧) */
    usefulLife?: number;
    /** 残值率(%) */
    residualRate?: number;
    /** 当前净值(后端按直线法计算) */
    netValue?: number;
    /** 月折旧额 */
    monthlyDepreciation?: number;
    deptName?: string;
    keeperName?: string;
    location?: string;
    status?: number;
    remark?: string;
  }

  export interface AssetRecord {
    [key: string]: any;
    id?: number;
    assetId?: number;
    action?: string;
    operatorName?: string;
    receiver?: string;
    remark?: string;
    actionTime?: string;
  }

  export interface Contract {
    [key: string]: any;
    id?: number;
    contractNo?: string;
    name?: string;
    contractType?: string;
    counterparty?: string;
    amount?: number;
    signDate?: string;
    startDate?: string;
    endDate?: string;
    ownerName?: string;
    status?: number;
    fileUrl?: string;
    remark?: string;
  }

  export interface Employee {
    [key: string]: any;
    id?: number;
    employeeNo?: string;
    name?: string;
    gender?: string;
    phone?: string;
    idCard?: string;
    deptName?: string;
    position?: string;
    entryDate?: string;
    status?: number;
    leaveDate?: string;
    education?: string;
    email?: string;
    remark?: string;
  }

  export interface Leave {
    [key: string]: any;
    id?: number;
    leaveNo?: string;
    employeeId?: number;
    employeeName?: string;
    deptName?: string;
    leaveType?: string;
    startTime?: string;
    endTime?: string;
    days?: number;
    reason?: string;
    status?: number;
    approver?: string;
    approveTime?: string;
    approveRemark?: string;
    sys001?: string;
  }

  export interface Attendance {
    [key: string]: any;
    id?: number;
    employeeId?: number;
    employeeName?: string;
    deptName?: string;
    checkDate?: string;
    checkInTime?: string;
    checkOutTime?: string;
    status?: number;
    workHours?: number;
    source?: string;
    remark?: string;
  }
}

// ==================== 审批中心 ====================

export function getOaApprovalPage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Approval>>('/oa/approval/page', { params });
}

export function getOaApprovalDetail(id: number) {
  return requestClient.get<{ logs: OaApi.ApprovalLog[]; record: OaApi.Approval }>(`/oa/approval/${id}`);
}

export function submitOaApproval(data: OaApi.Approval) {
  return requestClient.post('/oa/approval', data);
}

export function approveOaApproval(id: number, remark: string) {
  return requestClient.post(`/oa/approval/${id}/approve`, { remark });
}

export function rejectOaApproval(id: number, remark: string) {
  return requestClient.post(`/oa/approval/${id}/reject`, { remark });
}

export function cancelOaApproval(id: number) {
  return requestClient.post(`/oa/approval/${id}/cancel`);
}

// ==================== 公告通知 ====================

export function getOaAnnouncementPage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Announcement>>('/oa/announcement/page', { params });
}

export function getOaAnnouncement(id: number) {
  return requestClient.get<OaApi.Announcement>(`/oa/announcement/${id}`);
}

export function createOaAnnouncement(data: OaApi.Announcement) {
  return requestClient.post('/oa/announcement', data);
}

export function updateOaAnnouncement(data: OaApi.Announcement) {
  return requestClient.post('/oa/announcement/edit', data);
}

export function publishOaAnnouncement(id: number) {
  return requestClient.post(`/oa/announcement/publish/${id}`);
}

export function offlineOaAnnouncement(id: number) {
  return requestClient.post(`/oa/announcement/offline/${id}`);
}

export function deleteOaAnnouncement(id: number) {
  return requestClient.post(`/oa/announcement/remove/${id}`);
}

// ==================== 日程 ====================

export function getOaSchedulePage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Schedule>>('/oa/schedule/page', { params });
}

export function createOaSchedule(data: OaApi.Schedule) {
  return requestClient.post('/oa/schedule', data);
}

export function updateOaSchedule(data: OaApi.Schedule) {
  return requestClient.post('/oa/schedule/edit', data);
}

export function completeOaSchedule(id: number) {
  return requestClient.post(`/oa/schedule/complete/${id}`);
}

export function deleteOaSchedule(id: number) {
  return requestClient.post(`/oa/schedule/remove/${id}`);
}

// ==================== 文档 ====================

export function getOaDocumentPage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Document>>('/oa/document/page', { params });
}

export function getOaDocument(id: number) {
  return requestClient.get<OaApi.Document>(`/oa/document/${id}`);
}

export function createOaDocument(data: OaApi.Document) {
  return requestClient.post('/oa/document', data);
}

export function updateOaDocument(data: OaApi.Document) {
  return requestClient.post('/oa/document/edit', data);
}

export function deleteOaDocument(id: number) {
  return requestClient.post(`/oa/document/remove/${id}`);
}

// ==================== 资产 ====================

export function getOaAssetPage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Asset>>('/oa/asset/page', { params });
}

export function getOaAssetDetail(id: number) {
  return requestClient.get<{ record: OaApi.Asset; records: OaApi.AssetRecord[] }>(`/oa/asset/${id}`);
}

/** 资产统计：数量、原值、净值、月折旧 */
export function getOaAssetStat() {
  return requestClient.get<Record<string, number>>('/oa/asset/stat');
}

export function createOaAsset(data: OaApi.Asset) {
  return requestClient.post('/oa/asset', data);
}

export function updateOaAsset(data: OaApi.Asset) {
  return requestClient.post('/oa/asset/edit', data);
}

export function oaAssetAction(data: {
  action: string;
  assetId: number;
  receiver?: string;
  remark?: string;
}) {
  return requestClient.post('/oa/asset/action', data);
}

export function deleteOaAsset(id: number) {
  return requestClient.post(`/oa/asset/remove/${id}`);
}

// ==================== 合同 ====================

export function getOaContractPage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Contract>>('/oa/contract/page', { params });
}

export function getOaContractStat() {
  return requestClient.get<Record<string, number>>('/oa/contract/stat');
}

export function createOaContract(data: OaApi.Contract) {
  return requestClient.post('/oa/contract', data);
}

export function updateOaContract(data: OaApi.Contract) {
  return requestClient.post('/oa/contract/edit', data);
}

export function deleteOaContract(id: number) {
  return requestClient.post(`/oa/contract/remove/${id}`);
}

/** 合同续签：原合同置为已完成并生成新合同 */
export function renewOaContract(
  id: number,
  data: { endDate: string; amount?: number },
) {
  return requestClient.post(`/oa/contract/${id}/renew`, data);
}

/** 合同终止 */
export function terminateOaContract(id: number, remark?: string) {
  return requestClient.post(`/oa/contract/${id}/terminate`, { remark });
}

// ==================== 附件上传 ====================

/** 上传文档/合同附件，返回 { fileName, originalName, url } */
export function uploadOaAttachment(file: File) {
  return requestClient.upload<{
    fileName: string;
    originalName: string;
    url: string;
  }>('/upload', { file });
}

// ==================== 员工入职 ====================

export function getOaEmployeePage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Employee>>('/oa/employee/page', { params });
}

export function getOaEmployeeList() {
  return requestClient.get<OaApi.Employee[]>('/oa/employee/list');
}

export function createOaEmployee(data: OaApi.Employee) {
  return requestClient.post('/oa/employee', data);
}

export function updateOaEmployee(data: OaApi.Employee) {
  return requestClient.post('/oa/employee/edit', data);
}

export function departOaEmployee(id: number) {
  return requestClient.post(`/oa/employee/${id}/depart`);
}

export function reinstateOaEmployee(id: number) {
  return requestClient.post(`/oa/employee/${id}/reinstate`);
}

export function deleteOaEmployee(id: number) {
  return requestClient.post(`/oa/employee/remove/${id}`);
}

// ==================== 请假管理 ====================

export function getOaLeavePage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Leave>>('/oa/leave/page', { params });
}

export function createOaLeave(data: OaApi.Leave) {
  return requestClient.post('/oa/leave', data);
}

export function approveOaLeave(id: number, approveRemark?: string) {
  return requestClient.post(`/oa/leave/${id}/approve`, { approveRemark });
}

export function rejectOaLeave(id: number, approveRemark: string) {
  return requestClient.post(`/oa/leave/${id}/reject`, { approveRemark });
}

export function cancelOaLeave(id: number) {
  return requestClient.post(`/oa/leave/${id}/cancel`);
}

export function deleteOaLeave(id: number) {
  return requestClient.post(`/oa/leave/remove/${id}`);
}

// ==================== 签到管理 ====================

export function getOaAttendancePage(params?: any) {
  return requestClient.get<OaApi.PageResult<OaApi.Attendance>>('/oa/attendance/page', {
    params,
  });
}

export function checkInOaAttendance(employeeId: number) {
  return requestClient.post('/oa/attendance/check-in', { employeeId });
}

export function checkOutOaAttendance(id: number) {
  return requestClient.post(`/oa/attendance/${id}/check-out`);
}

export function createOaAttendance(data: OaApi.Attendance) {
  return requestClient.post('/oa/attendance', data);
}

export function updateOaAttendance(data: OaApi.Attendance) {
  return requestClient.post('/oa/attendance/edit', data);
}

export function deleteOaAttendance(id: number) {
  return requestClient.post(`/oa/attendance/remove/${id}`);
}
