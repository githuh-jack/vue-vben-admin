import { requestClient } from '#/api/request';

/** 教学域公共消息接口(成绩/培训共用) */
export namespace EduApi {
  export interface Message {
    [key: string]: any;
    id?: number;
    domain?: string;
    senderId?: number;
    senderName?: string;
    receiverId?: number;
    receiverRole?: string;
    classId?: number;
    msgType?: string;
    title?: string;
    content?: string;
    bizType?: string;
    bizId?: number;
    readFlag?: boolean;
  }
}

/** domain 仅平台系统管理员需要显式传递，业务账号由登录态推导 */
export function getEduMyMessages(params: any) {
  return requestClient.get('/msg/my', { params });
}

export function getEduMessagePage(params: any) {
  return requestClient.get('/msg/page', { params });
}

export function getEduUnreadCount(domain?: string) {
  return requestClient.get<{ count: number }>('/msg/unread-count', {
    params: domain ? { domain } : {},
  });
}

export function getEduMessageDetail(id: number, domain?: string) {
  return requestClient.get<EduApi.Message>(`/msg/${id}`, {
    params: domain ? { domain } : {},
  });
}

export function sendEduMessage(data: EduApi.Message, domain?: string) {
  return requestClient.post('/msg/send', data, {
    params: domain ? { domain } : {},
  });
}

export function readEduMessage(id: number, domain?: string) {
  return requestClient.post(`/msg/read/${id}`, null, {
    params: domain ? { domain } : {},
  });
}

export function readAllEduMessages(domain?: string) {
  return requestClient.post('/msg/read-all', null, {
    params: domain ? { domain } : {},
  });
}

export function getEduContacts(params?: { domain?: string; role?: string }) {
  return requestClient.get<any[]>('/msg/contacts', { params });
}

export function removeEduMessage(id: number, domain?: string) {
  return requestClient.post(`/msg/remove/${id}`, null, {
    params: domain ? { domain } : {},
  });
}

export function getEduAuditPage(params: any) {
  return requestClient.get('/edu/audit/page', { params });
}
