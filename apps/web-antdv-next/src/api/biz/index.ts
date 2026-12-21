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

  export interface Feedback {
    [key: string]: any;
    id?: number;
    userId?: number;
    /** 反馈人编号 */
    userNo?: number;
    /** 反馈人笔名 */
    userName?: string;
    content?: string;
    contact?: string;
    reply?: string;
    /** 0待处理 1已处理 */
    status?: number;
    /** 赠送铜钱数(0=未赠送) */
    coinAmount?: number;
    handleTime?: string;
    sys001?: string;
  }

  export interface Report {
    [key: string]: any;
    id?: number;
    /** 举报目标类型 letter=信件 diary=日记 */
    targetType?: string;
    /** 被举报目标ID(信件ID/日记ID) */
    letterId?: number;
    reporterId?: number;
    reportedId?: number;
    /** 举报人笔名/编号 */
    reporterName?: string;
    reporterNo?: number;
    /** 被举报人笔名/编号 */
    reportedName?: string;
    reportedNo?: number;
    /** 举报分类(垃圾广告/辱骂攻击等) */
    category?: string;
    /** 补充说明 */
    description?: string;
    /** 0待处理 1已处理 */
    status?: number;
    /** 举报目标标题/内容(按目标类型透传) */
    targetTitle?: string;
    targetContent?: string;
    /** 奖励举报人铜钱/邮票ID/信用分/勋章ID */
    rewardCoins?: number;
    rewardStampId?: number;
    rewardCredit?: number;
    rewardMedalId?: number;
    /** 被举报人禁闭天数/扣减信用分 */
    confineDays?: number;
    deductCredit?: number;
    /** 发给双方的处理邮件ID */
    reporterMailId?: number;
    reportedMailId?: number;
    /** 处理时间/备注 */
    handleTime?: string;
    handleRemark?: string;
    sys001?: string;
  }

  export interface Medal {
    [key: string]: any;
    id?: number;
    /** 奖章名称(≤50字) */
    name?: string;
    /** 图标(emoji或icon名) */
    icon?: string;
    description?: string;
    /** 0停用 1启用 */
    status?: number;
    sys001?: string;
    sys002?: string;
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

/** 用户详情与基础统计 */
export function getBizUserDetail(id: number) {
  return requestClient.get<Record<string, any>>(`/biz/user/admin/${id}`);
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

/** 订单详情 */
export function getCoinAdminOrderDetail(id: number) {
  return requestClient.get<BizAdminApi.Order>(`/biz/coin/admin/orders/${id}`);
}

/** 订单退款(返还铜钱并回收未使用的邮票/信封) */
export function refundCoinOrder(id: number, remark?: string) {
  return requestClient.post(`/biz/coin/admin/orders/${id}/refund`, null, {
    params: { remark },
  });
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

// ===== 问题反馈 =====
export function getFeedbackAdminList(params: {
  page: number;
  limit: number;
  keyword?: string;
  status?: number;
}) {
  return requestClient.get('/biz/feedback/admin/list', { params });
}

/** 处理反馈(回复+可选铜钱赠送，系统邮件通知反馈人) */
export function handleFeedback(
  id: number,
  data: { reply?: string; coinAmount?: number },
) {
  return requestClient.post(`/biz/feedback/admin/handle/${id}`, data);
}

// ===== 举报处理 =====
export function getPaperBoatReportList(params: {
  page: number;
  limit: number;
  keyword?: string;
  status?: number;
}) {
  return requestClient.get('/biz/report/admin/list', { params });
}

/** 处理举报(分别回复双方+奖励举报者+处罚被举报者，与后端ReportService.handle参数对齐) */
export function handlePaperBoatReport(
  id: number,
  data: {
    replyToReporter?: string;
    replyToReported?: string;
    rewardCoins?: number;
    rewardStampId?: number;
    rewardCredit?: number;
    rewardMedalId?: number;
    confineDays?: number;
    deductCredit?: number;
    handleRemark?: string;
  },
) {
  return requestClient.post(`/biz/report/admin/handle/${id}`, data);
}

// ===== 勋章管理 =====
export function getMedalAdminList() {
  return requestClient.get('/biz/medal/admin/list');
}

/** 新增/编辑勋章(id为空=新增) */
export function saveMedal(data: BizAdminApi.Medal) {
  return requestClient.post('/biz/medal/admin/save', data);
}

// ===== 图片上传 =====
/** 上传图片(邮票/信纸等)，返回 { fileName, url } */
export function uploadBizImage(file: File) {
  return requestClient.upload<{ fileName: string; url: string }>(
    '/biz/upload/image',
    { file },
  );
}

// ===== 问题反馈 =====
export function getFeedbackAdminList(params: {
  keyword?: string;
  limit: number;
  page: number;
  status?: number;
}) {
  return requestClient.get('/biz/feedback/admin/list', { params });
}

/** 处理反馈：回复内容 + 可选赠送铜钱(随系统邮件发放) */
export function handleFeedback(
  id: number,
  data: { coinAmount?: number; reply?: string },
) {
  return requestClient.post(`/biz/feedback/admin/handle/${id}`, data);
}

// ===== 举报处理 =====
export function getReportAdminList(params: {
  keyword?: string;
  limit: number;
  page: number;
  status?: number;
}) {
  return requestClient.get('/biz/report/admin/list', { params });
}

export interface ReportHandlePayload {
  replyToReporter?: string;
  replyToReported?: string;
  rewardCoins?: number;
  rewardStampId?: number;
  rewardCredit?: number;
  rewardMedalId?: number;
  confineDays?: number;
  deductCredit?: number;
  handleRemark?: string;
}

/** 处理举报：分别回复双方 + 奖励举报人 + 处罚被举报人 */
export function handleReport(id: number, data: ReportHandlePayload) {
  return requestClient.post(`/biz/report/admin/handle/${id}`, data);
}

// ===== 勋章管理 =====
export function getMedalAdminList() {
  return requestClient.get('/biz/medal/admin/list');
}

export function saveMedal(data: {
  description?: string;
  icon?: string;
  id?: number;
  name: string;
  status?: number;
}) {
  return requestClient.post('/biz/medal/admin/save', data);
}

// ===== 黄金投资（Au99.99 定投回放） =====
export namespace BizAdminApi {
  export interface GoldLatest {
    [key: string]: any;
    price?: number;
    quoteTime?: string;
    stale?: boolean;
  }

  export interface GoldSetting {
    [key: string]: any;
    userId?: number;
    /** GRAM=按克数买, UNIT=按份数买 */
    buyMode?: string;
    unitAmount?: number;
    gramAmount?: number;
    dailyAmount?: number;
    startDate?: string;
    initialCapital?: number;
    feeRate?: number;
    expectedAnnualRate?: number;
    horizonDays?: number;
    autoDeposit?: boolean;
  }

  export interface GoldFlow {
    [key: string]: any;
    id?: number;
    flowDate?: string;
    amount?: number;
    memo?: string;
  }

  export interface GoldTrade {
    [key: string]: any;
    id?: number;
    tradeDate?: string;
    buyMode?: string;
    /** FUND=基金, BANK=银行 */
    channel?: string;
    price?: number;
    grams?: number;
    amount?: number;
    units?: number;
    fee?: number;
    note?: string;
    source?: string;
    /** BUY/SELL */
    tradeType?: string;
  }

  export interface GoldTradePayload {
    tradeDate: string;
    channel: 'BANK' | 'FUND';
    mode: 'AMOUNT' | 'GRAM';
    amount?: number;
    grams?: number;
    fee?: number;
    note?: string;
  }

  export interface GoldModeStat {
    [key: string]: any;
    buyMode?: string;
    label?: string;
    bought?: boolean;
    grams?: number;
    amount?: number;
    units?: number;
    gramAvgPrice?: number;
    unitAvgPrice?: number;
  }

  export interface GoldSummary {
    [key: string]: any;
    /** 定投预期 */
    expectedInvested?: number;
    expectedValue?: number;
    expectedProfit?: number;
    expectedReturn?: number;
    expectedGrams?: number;
    expectedAvgCost?: number;
    expectedCash?: number;
    /** 已投天数 */
    investDays?: number;
    projectedPrice?: number;
    horizonDays?: number;
    expectedAnnualRate?: number;
    /** 实际买入 */
    actualInvested?: number;
    actualValue?: number;
    actualProfit?: number;
    actualReturn?: number;
    actualGrams?: number;
    actualAvgCost?: number;
    actualBought?: number;
    actualSold?: number;
    buyMode?: string;
  }

  export interface GoldPrice {
    [key: string]: any;
    tradeDate?: string;
    openPrice?: number;
    highPrice?: number;
    lowPrice?: number;
    closePrice?: number;
    source?: string;
  }

  export interface GoldToday {
    [key: string]: any;
    date?: string;
    price?: number;
    activeMode?: string;
    modes?: GoldModeStat[];
  }

  export interface GoldTrend {
    [key: string]: any;
    dates?: string[];
    closes?: number[];
    /** 每日收益（按定投快照的累计收益差额计算） */
    profits?: number[];
    buys?: Array<{
      amount?: number;
      date?: string;
      grams?: number;
      price?: number;
    }>;
  }

  export interface GoldOverview {
    [key: string]: any;
    latest?: GoldLatest;
    setting?: GoldSetting;
    summary?: GoldSummary;
    today?: GoldToday;
    trend?: GoldTrend;
    flows?: GoldFlow[];
    trades?: GoldTrade[];
  }

  export interface GoldSyncResult {
    [key: string]: any;
    fetched?: number;
    inserted?: number;
    updated?: number;
    replay?: {
      days?: number;
      trades?: number;
    };
  }
}

export function getGoldOverview() {
  return requestClient.get('/biz/gold/overview');
}

export function saveGoldSetting(data: BizAdminApi.GoldSetting) {
  return requestClient.post('/biz/gold/setting', data);
}

export function getGoldPrices(params?: {
  endDate?: string;
  startDate?: string;
}) {
  return requestClient.get('/biz/gold/prices', { params });
}

export function getGoldLatest() {
  return requestClient.get('/biz/gold/latest');
}

export function syncGoldPrices() {
  return requestClient.post('/biz/gold/sync');
}

export function replayGold() {
  return requestClient.post('/biz/gold/replay');
}

export function getGoldTrades() {
  return requestClient.get('/biz/gold/trades');
}

export function addGoldTrade(data: BizAdminApi.GoldTradePayload) {
  return requestClient.post('/biz/gold/trades', data);
}

export function updateGoldTrade(id: number, data: BizAdminApi.GoldTradePayload) {
  return requestClient.put(`/biz/gold/trades/${id}`, data);
}

export function deleteGoldTrade(id: number) {
  return requestClient.delete(`/biz/gold/trades/${id}`);
}

/** 卖出黄金 */
export function sellGold(data: {
  tradeDate: string;
  channel: 'BANK' | 'FUND';
  grams: number;
  price?: number;
  fee?: number;
  note?: string;
}) {
  return requestClient.post('/biz/gold/sell', data);
}
