import { requestClient } from '#/api/request';

/** 业务管理接口(后台) */
export namespace BizAdminApi {
  export interface Letter {
    [key: string]: any;
    id?: number;
    senderId?: number;
    receiverId?: number;
    senderName?: string;
    senderNo?: number;
    receiverName?: string;
    receiverNo?: number;
    title?: string;
    content?: string;
    status?: number;
    isPublic?: number;
    abnormal?: number;
    stampName?: string;
    envelopeName?: string;
    sendTime?: string;
    readTime?: string;
    arrivalTime?: string;
    returnTime?: string;
    returnReason?: string;
    sys001?: string;
  }

  export interface Friend {
    [key: string]: any;
    id?: number;
    userId?: number;
    friendId?: number;
    friendName?: string;
    friendAvatar?: string;
    status?: number;
    applyRemark?: string;
    addTime?: string;
    sys001?: string;
  }

  export interface Diary {
    [key: string]: any;
    id?: number;
    userId?: number;
    userName?: string;
    userNo?: number;
    title?: string;
    content?: string;
    weather?: string;
    mood?: string;
    writeDate?: string;
    isPublic?: number;
    abnormal?: number;
    sys001?: string;
  }

  export interface Thought {
    [key: string]: any;
    id?: number;
    userId?: number;
    userName?: string;
    title?: string;
    content?: string;
    thoughtType?: string;
    isPublic?: number;
    sys001?: string;
  }

  export interface Note {
    [key: string]: any;
    id?: number;
    userId?: number;
    userName?: string;
    title?: string;
    content?: string;
    noteType?: string;
    isPublic?: number;
    sys001?: string;
  }

  export interface Stamp {
    [key: string]: any;
    id?: number;
    name: string;
    description?: string;
    imageUrl?: string;
    price: number;
    stock: number;
    stampType?: string;
    status?: number;
  }

  export interface Envelope {
    [key: string]: any;
    id?: number;
    name: string;
    description?: string;
    imageUrl?: string;
    price: number;
    stock: number;
    envelopeType?: string;
    status?: number;
  }

  export interface CoinLog {
    [key: string]: any;
    id?: number;
    userId?: number;
    userName?: string;
    userNo?: number;
    changeAmount?: number;
    balanceAfter?: number;
    logType?: string;
    refId?: number;
    remark?: string;
    sys001?: string;
  }

  export interface Order {
    [key: string]: any;
    id?: number;
    userId?: number;
    userName?: string;
    userNo?: number;
    itemType?: string;
    itemId?: number;
    itemName?: string;
    quantity?: number;
    unitPrice?: number;
    totalPrice?: number;
    status?: number;
    sys001?: string;
  }

  export interface Announcement {
    [key: string]: any;
    id?: number;
    title?: string;
    content?: string;
    /** 0下架 1发布 */
    status?: number;
    startTime?: string;
    endTime?: string;
    sys001?: string;
  }

  export interface BizUser {
    [key: string]: any;
    id?: number;
    username?: string;
    nickname?: string;
    realName?: string;
    email?: string;
    phone?: string;
    userNo?: number;
    coins?: number;
    creditScore?: number;
    /** 1正常 0禁用 */
    status?: number;
    sys001?: string;
  }

  export interface RedeemCode {
    [key: string]: any;
    id?: number;
    code?: string;
    coinAmount?: number;
    maxCount?: number;
    usedCount?: number;
    /** 赠送邮票ID(空/0=仅铜钱) */
    stampId?: number;
    /** 0停用 1启用 */
    status?: number;
    sys001?: string;
  }

  export interface RedeemLog {
    [key: string]: any;
    id?: number;
    codeId?: number;
    code?: string;
    userId?: number;
    userName?: string;
    userNo?: number;
    coinAmount?: number;
    stampId?: number;
    stampName?: string;
    sys001?: string;
  }
}

// ===== 信件 =====
export function getLetterAdminList(params: {
  page: number;
  limit: number;
  senderId?: number;
  receiverId?: number;
  keyword?: string;
}) {
  return requestClient.get('/biz/letter/admin/list', { params });
}

/** 标记/取消异常信件(异常不上广场) */
export function markLetterAbnormal(id: number, abnormal: number) {
  return requestClient.post(`/biz/letter/admin/markAbnormal/${id}`, null, {
    params: { abnormal },
  });
}

/** 检查不合格退回信件(信件按邮票送达时长退回寄件人) */
export function returnLetter(id: number, reason: string) {
  return requestClient.post(`/biz/letter/admin/return/${id}`, null, {
    params: { reason },
  });
}

// ===== 好友 =====
export function getFriendAdminList() {
  return requestClient.get('/biz/friend/admin/list');
}

// ===== 日记 =====
export function getDiaryAdminList(params: {
  page: number;
  limit: number;
  userId?: number;
  keyWord?: string;
}) {
  return requestClient.get('/biz/diary/admin/list', { params });
}

/** 标记/取消异常日记(异常不上广场) */
export function markDiaryAbnormal(id: number, abnormal: number) {
  return requestClient.post(`/biz/diary/admin/markAbnormal/${id}`, null, {
    params: { abnormal },
  });
}

// ===== 公告 =====
export function getAnnouncementAdminList() {
  return requestClient.get('/biz/announcement/admin/list');
}

export function createAnnouncement(data: BizAdminApi.Announcement) {
  return requestClient.post('/biz/announcement/admin/add', data);
}

export function updateAnnouncement(data: BizAdminApi.Announcement) {
  return requestClient.post('/biz/announcement/admin/edit', data);
}

export function deleteAnnouncement(id: number) {
  return requestClient.post(`/biz/announcement/admin/remove/${id}`);
}

// ===== 头像审核 =====
export function getAvatarReviewList(status?: number) {
  return requestClient.get('/biz/profile/admin/reviews', { params: { status } });
}

/** 审核头像 pass=true 通过 / false 拒绝 */
export function reviewAvatar(data: {
  id: number;
  pass: boolean;
  remark?: string;
}) {
  return requestClient.post('/biz/profile/admin/review', data);
}

// ===== 系统邮件 =====
export function getSysMailAdminList() {
  return requestClient.get('/biz/mail/admin/list');
}

export function sendSysMail(data: {
  title: string;
  content: string;
  /** 到达时间(不填立即送达) */
  arrivalTime?: string;
}) {
  return requestClient.post('/biz/mail/admin/send', data);
}

/** 单封系统邮件的送达/领取记录 */
export function getSysMailRecords(id: number) {
  return requestClient.get(`/biz/mail/admin/records/${id}`);
}

// ===== 用户管理 =====
export function getBizUserList(params: {
  page: number;
  limit: number;
  keyword?: string;
  status?: number;
}) {
  return requestClient.get('/biz/user/admin/list', { params });
}

export function freezeBizUser(id: number) {
  return requestClient.post(`/biz/user/admin/freeze/${id}`);
}

export function unfreezeBizUser(id: number) {
  return requestClient.post(`/biz/user/admin/unfreeze/${id}`);
}

export function removeBizUser(id: number) {
  return requestClient.post(`/biz/user/admin/remove/${id}`);
}

// ===== 感想 =====
export function getThoughtAdminList(params: {
  page: number;
  limit: number;
  userId?: number;
  keyWord?: string;
}) {
  return requestClient.get('/biz/thought/admin/list', { params });
}

// ===== 笔记 =====
export function getNoteAdminList(params: {
  page: number;
  limit: number;
  userId?: number;
  keyWord?: string;
}) {
  return requestClient.get('/biz/note/admin/list', { params });
}

// ===== 邮票 =====
export function getStampAdminList() {
  return requestClient.get('/biz/stamp/admin/list');
}

/** 邮票列表(实例明细：什么邮票、谁买的、是否使用、所用信件) */
export function getStampAdminItems(params: {
  page: number;
  limit: number;
  keyword?: string;
  status?: number;
}) {
  return requestClient.get('/biz/stamp/admin/items', { params });
}

export function createStamp(data: BizAdminApi.Stamp) {
  return requestClient.post('/biz/stamp/admin/add', data);
}

export function updateStamp(data: BizAdminApi.Stamp) {
  return requestClient.post('/biz/stamp/admin/edit', data);
}

export function deleteStamp(id: number) {
  return requestClient.post(`/biz/stamp/admin/remove/${id}`);
}

// ===== 信封 =====
export function getEnvelopeAdminList() {
  return requestClient.get('/biz/envelope/admin/list');
}

export function createEnvelope(data: BizAdminApi.Envelope) {
  return requestClient.post('/biz/envelope/admin/add', data);
}

export function updateEnvelope(data: BizAdminApi.Envelope) {
  return requestClient.post('/biz/envelope/admin/edit', data);
}

export function deleteEnvelope(id: number) {
  return requestClient.post(`/biz/envelope/admin/remove/${id}`);
}

// ===== 铜钱 =====
export function getCoinAdminLogs(params: {
  page: number;
  limit: number;
  userId?: number;
  logType?: string;
}) {
  return requestClient.get('/biz/coin/admin/logs', { params });
}

export function getCoinAdminOrders(params: {
  page: number;
  limit: number;
  userId?: number;
  itemType?: string;
  status?: number;
}) {
  return requestClient.get('/biz/coin/admin/orders', { params });
}

export function adjustUserCoin(data: {
  userId: number;
  delta: number;
  remark?: string;
}) {
  return requestClient.post('/biz/coin/admin/adjust', data);
}

// ===== 兑换码 =====
export function getRedeemCodeList() {
  return requestClient.get('/biz/redeem/admin/list');
}

export function createRedeemCode(data: BizAdminApi.RedeemCode) {
  return requestClient.post('/biz/redeem/admin/add', data);
}

export function updateRedeemCode(data: BizAdminApi.RedeemCode) {
  return requestClient.post('/biz/redeem/admin/edit', data);
}

export function deleteRedeemCode(id: number) {
  return requestClient.post(`/biz/redeem/admin/remove/${id}`);
}

export function getRedeemLogList(params: {
  page: number;
  limit: number;
  userId?: number;
  code?: string;
}) {
  return requestClient.get('/biz/redeem/admin/logs', { params });
}
