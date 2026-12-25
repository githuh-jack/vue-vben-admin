<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
  Upload,
} from 'antdv-next';

import type { PayApi } from '#/api/pay';
import {
  cancelPayOrder,
  confirmPayOrder,
  createPayOrder,
  downloadBlob,
  exportPayOrders,
  getMyPayPermissions,
  getPayCustomers,
  getPayEnrollOptions,
  getPayOrderDetail,
  getPayOrderPage,
  refundPayOrder,
  uploadPayFile,
  viewPayFile,
} from '#/api/pay';

defineOptions({ name: 'PayOrder' });

const loading = ref(false);
const list = shallowRef<PayApi.Order[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(20);
const keyword = ref('');
const payStatus = ref<number | undefined>();
const payWay = ref<string | undefined>();
const bizType = ref<string | undefined>();
const startDate = ref('');
const endDate = ref('');

const permissions = ref<string[]>([]);
const can = (permission: string) => permissions.value.includes(permission);

const statusOptions = [
  { label: '待支付', value: 0 },
  { label: '待确认', value: 1 },
  { label: '已支付', value: 2 },
  { label: '已退款', value: 3 },
  { label: '已取消', value: 4 },
  { label: '已过期', value: 5 },
];
const payWayOptions = [
  { label: '线下支付', value: 'offline' },
  { label: '付款码', value: 'user_code' },
  { label: '爱发电', value: 'afdian' },
  { label: '微信支付(预留)', value: 'wechat' },
  { label: '支付宝(预留)', value: 'alipay' },
  { label: '其他(预留)', value: 'other' },
];
const bizTypeOptions = [
  { label: '培训课时', value: 'train_package' },
  { label: '学杂费', value: 'fee' },
  { label: '其他', value: 'other' },
];

function statusText(status?: number) {
  return statusOptions.find((item) => item.value === status)?.label ?? '-';
}
function statusColor(status?: number) {
  return (['red', 'orange', 'green', 'purple', 'default', 'default'] as const)[
    status ?? 0
  ];
}
function payWayText(way?: string) {
  return payWayOptions.find((item) => item.value === way)?.label ?? '-';
}
function money(value?: number) {
  return Number(value ?? 0).toFixed(2);
}

const columns = [
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '付款人', dataIndex: 'userName', width: 100 },
  { title: '订单内容', dataIndex: 'title', width: 200, ellipsis: true },
  { title: '应收', dataIndex: 'amount', width: 100 },
  { title: '实收', dataIndex: 'paidAmount', width: 100 },
  { title: '已退', dataIndex: 'refundAmount', width: 100 },
  { title: '支付方式', dataIndex: 'payWay', width: 110 },
  { title: '状态', dataIndex: 'payStatus', width: 90 },
  { title: '付款码', dataIndex: 'payCode', width: 90 },
  { title: '下单时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getPayOrderPage({
      page: page.value,
      limit: limit.value,
      keyword: keyword.value || undefined,
      payStatus: payStatus.value,
      payWay: payWay.value,
      bizType: bizType.value,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  load();
}

function handleTableChange(pagination: any) {
  page.value = pagination.current ?? 1;
  limit.value = pagination.pageSize ?? 20;
  load();
}

// ===== 新增订单 =====
const createVisible = ref(false);
const customers = shallowRef<PayApi.Customer[]>([]);
const enrolls = shallowRef<PayApi.EnrollOption[]>([]);
const createForm = ref<any>({
  customerId: undefined,
  bizType: 'other',
  enrollId: undefined,
  lessons: undefined,
  amount: undefined,
  payWay: 'offline',
  paid: false,
  screenshotFileId: undefined,
  screenshotName: '',
  title: '',
  remark: '',
});
const creating = ref(false);

async function openCreate() {
  createForm.value = {
    customerId: undefined,
    bizType: 'other',
    enrollId: undefined,
    lessons: undefined,
    amount: undefined,
    payWay: 'offline',
    paid: false,
    screenshotFileId: undefined,
    screenshotName: '',
    title: '',
    remark: '',
  };
  enrolls.value = [];
  if (customers.value.length === 0) {
    customers.value = (await getPayCustomers({})) ?? [];
  }
  createVisible.value = true;
}

async function onCustomerChange(customerId: number) {
  createForm.value.enrollId = undefined;
  enrolls.value = [];
  if (customerId && createForm.value.bizType === 'train_package') {
    enrolls.value = (await getPayEnrollOptions(customerId)) ?? [];
  }
}

async function onBizTypeChange(value: string) {
  createForm.value.enrollId = undefined;
  enrolls.value = [];
  if (value === 'train_package' && createForm.value.customerId) {
    enrolls.value =
      (await getPayEnrollOptions(createForm.value.customerId)) ?? [];
  }
}

const enrollOptions = computed(() =>
  enrolls.value.map((item) => ({
    label: `${item.className}(${item.courseName}) 剩余${item.remainLessons}课时`,
    value: item.id,
  })),
);

async function submitCreate() {
  if (!createForm.value.customerId) {
    message.warning('请选择付款人');
    return;
  }
  if (!createForm.value.amount) {
    message.warning('请填写订单金额');
    return;
  }
  if (createForm.value.bizType === 'train_package' && !createForm.value.enrollId) {
    message.warning('请选择报名记录');
    return;
  }
  creating.value = true;
  try {
    await createPayOrder({ ...createForm.value });
    message.success('订单创建成功');
    createVisible.value = false;
    load();
  } finally {
    creating.value = false;
  }
}

// ===== 确认收款 =====
const confirmVisible = ref(false);
const confirmTarget = ref<PayApi.Order | null>(null);
const confirmForm = ref<any>({
  payWay: 'offline',
  tradeNo: '',
  payAccount: '',
  remark: '',
  screenshotFileId: undefined,
  screenshotName: '',
});
const confirming = ref(false);

function openConfirm(record: PayApi.Order) {
  confirmTarget.value = record;
  confirmForm.value = {
    payWay: record.payWay ?? 'offline',
    tradeNo: '',
    payAccount: '',
    remark: '',
    screenshotFileId: record.screenshotFileId,
    screenshotName: record.screenshotFileId ? '已上传截图' : '',
  };
  confirmVisible.value = true;
}

async function submitConfirm() {
  if (
    confirmForm.value.payWay === 'offline' &&
    !confirmForm.value.screenshotFileId
  ) {
    message.warning('线下收款必须上传支付截图');
    return;
  }
  confirming.value = true;
  try {
    await confirmPayOrder({
      id: confirmTarget.value!.id,
      ...confirmForm.value,
    });
    message.success('收款确认成功');
    confirmVisible.value = false;
    load();
  } finally {
    confirming.value = false;
  }
}

// ===== 退款 =====
const refundVisible = ref(false);
const refundTarget = ref<PayApi.Order | null>(null);
const refundForm = ref<any>({ amount: undefined, remark: '', tradeNo: '' });
const refunding = ref(false);

const refundable = computed(() => {
  const order = refundTarget.value;
  if (!order) return 0;
  return Number(order.amount ?? 0) - Number(order.refundAmount ?? 0);
});

function openRefund(record: PayApi.Order) {
  refundTarget.value = record;
  refundForm.value = {
    amount: Number(record.amount ?? 0) - Number(record.refundAmount ?? 0),
    remark: '',
    tradeNo: '',
    channelRefundNo: '',
  };
  refundVisible.value = true;
}

async function submitRefund() {
  refunding.value = true;
  try {
    await refundPayOrder({ id: refundTarget.value!.id, ...refundForm.value });
    message.success('退款登记成功');
    refundVisible.value = false;
    load();
  } finally {
    refunding.value = false;
  }
}

async function cancelOrder(record: PayApi.Order) {
  Modal.confirm({
    content: `确认取消订单 ${record.orderNo} ?`,
    onOk: async () => {
      await cancelPayOrder({ id: record.id!, reason: '后台取消' });
      message.success('订单已取消');
      load();
    },
  });
}

// ===== 详情 =====
const detailVisible = ref(false);
const detail = ref<PayApi.OrderDetail | null>(null);
const detailLoading = ref(false);

async function openDetail(record: PayApi.Order) {
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    detail.value = (await getPayOrderDetail(record.id!)) ?? null;
  } finally {
    detailLoading.value = false;
  }
}

async function searchCustomers(keywordValue: string) {
  customers.value = (await getPayCustomers({ keyword: keywordValue })) ?? [];
}

async function uploadCreateScreenshot(file: File) {
  return uploadScreenshot(file, 'create');
}

async function uploadConfirmScreenshot(file: File) {
  return uploadScreenshot(file, 'confirm');
}

// ===== 截图上传 =====
async function uploadScreenshot(file: File, target: 'create' | 'confirm') {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res: any = await uploadPayFile(formData);
    if (target === 'create') {
      createForm.value.screenshotFileId = res?.id;
      createForm.value.screenshotName = res?.fileName;
    } else {
      confirmForm.value.screenshotFileId = res?.id;
      confirmForm.value.screenshotName = res?.fileName;
    }
    message.success('截图上传成功');
  } catch {
    message.error('截图上传失败');
  }
  return false;
}

async function exportOrders() {
  await downloadBlob(
    exportPayOrders({
      keyword: keyword.value || undefined,
      payStatus: payStatus.value,
      payWay: payWay.value,
      bizType: bizType.value,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    }),
    '收费订单.csv',
  );
}

onMounted(async () => {
  load();
  try {
    const info: any = await getMyPayPermissions();
    permissions.value = info?.permissions ?? [];
  } catch {
    permissions.value = [];
  }
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="订单号/付款人/标题/付款码"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="payStatus"
        :options="[{ label: '全部状态', value: undefined }, ...statusOptions]"
        style="width: 130px"
        @change="search"
      />
      <Select
        v-model:value="payWay"
        :options="[{ label: '全部方式', value: undefined }, ...payWayOptions]"
        style="width: 150px"
        @change="search"
      />
      <Select
        v-model:value="bizType"
        :options="[{ label: '全部业务', value: undefined }, ...bizTypeOptions]"
        style="width: 130px"
        @change="search"
      />
      <Input v-model:value="startDate" type="date" style="width: 150px" />
      <span>至</span>
      <Input v-model:value="endDate" type="date" style="width: 150px" />
      <Button type="primary" @click="search">查询</Button>
      <Button v-if="can('order:create')" type="primary" ghost @click="openCreate">
        新增订单
      </Button>
      <Button v-if="can('order:view')" @click="exportOrders">导出CSV</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="{
        current: page,
        pageSize: limit,
        total,
        showSizeChanger: true,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1600 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'amount'">
          {{ money(record.amount) }}
        </template>
        <template v-else-if="column.dataIndex === 'paidAmount'">
          {{ money(record.paidAmount) }}
        </template>
        <template v-else-if="column.dataIndex === 'refundAmount'">
          {{ money(record.refundAmount) }}
        </template>
        <template v-else-if="column.dataIndex === 'payWay'">
          <Tag>{{ payWayText(record.payWay) }}</Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payStatus'">
          <Tag :color="statusColor(record.payStatus)">
            {{ statusText(record.payStatus) }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payCode'">
          <span v-if="record.payCode" class="font-mono text-base font-bold text-orange-500">
            {{ record.payCode }}
          </span>
          <span v-else class="text-gray-400">-</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openDetail(record)">详情</Button>
          <Button
            v-if="can('order:confirm') && [0, 1].includes(record.payStatus)"
            size="small"
            type="link"
            @click="openConfirm(record)"
          >
            确认收款
          </Button>
          <Button
            v-if="can('order:refund') && record.payStatus === 2"
            size="small"
            type="link"
            danger
            @click="openRefund(record)"
          >
            退款
          </Button>
          <Button
            v-if="can('order:confirm') && [0, 1].includes(record.payStatus)"
            size="small"
            type="link"
            danger
            @click="cancelOrder(record)"
          >
            取消
          </Button>
          <Button
            v-if="record.screenshotFileId"
            size="small"
            type="link"
            @click="viewPayFile(record.screenshotFileId)"
          >
            截图
          </Button>
        </template>
      </template>
    </Table>

    <!-- 新增订单 -->
    <Modal
      v-model:open="createVisible"
      title="新增收费订单"
      :confirm-loading="creating"
      width="640px"
      @ok="submitCreate"
    >
      <div class="grid grid-cols-2 gap-3">
        <div>
          <div class="mb-1 text-sm">付款人</div>
          <Select
            v-model:value="createForm.customerId"
            show-search
            :filter-option="false"
            :options="customers.map((c) => ({ label: `${c.realName}(${c.username})`, value: c.id }))"
            placeholder="选择培训用户"
            style="width: 100%"
            @change="onCustomerChange"
            @search="searchCustomers"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">业务类型</div>
          <Select
            v-model:value="createForm.bizType"
            :options="bizTypeOptions"
            style="width: 100%"
            @change="onBizTypeChange"
          />
        </div>
        <template v-if="createForm.bizType === 'train_package'">
          <div>
            <div class="mb-1 text-sm">报名记录</div>
            <Select
              v-model:value="createForm.enrollId"
              :options="enrollOptions"
              placeholder="选择报名记录"
              style="width: 100%"
            />
          </div>
          <div>
            <div class="mb-1 text-sm">购买课时</div>
            <InputNumber v-model:value="createForm.lessons" :min="1" :precision="0" style="width: 100%" />
          </div>
        </template>
        <div>
          <div class="mb-1 text-sm">订单金额(元)</div>
          <InputNumber v-model:value="createForm.amount" :min="0.01" :precision="2" style="width: 100%" />
        </div>
        <div>
          <div class="mb-1 text-sm">支付方式</div>
          <Select v-model:value="createForm.payWay" :options="payWayOptions" style="width: 100%" />
        </div>
        <div class="col-span-2">
          <div class="mb-1 text-sm">订单标题</div>
          <Input v-model:value="createForm.title" placeholder="如：秋季班补缴课时费" />
        </div>
        <div class="col-span-2">
          <div class="mb-1 text-sm">备注</div>
          <Input v-model:value="createForm.remark" placeholder="订单说明" />
        </div>
        <div class="col-span-2 flex items-center gap-3">
          <label class="flex items-center gap-2 text-sm">
            <input v-model="createForm.paid" type="checkbox" />
            录入即确认收款
          </label>
          <Upload
            accept="image/*,application/pdf"
            :show-upload-list="false"
            :before-upload="uploadCreateScreenshot"
          >
            <Button>上传支付截图</Button>
          </Upload>
          <span v-if="createForm.screenshotName" class="text-xs text-green-600">
            {{ createForm.screenshotName }}
          </span>
        </div>
        <div class="col-span-2 text-xs text-gray-400">
          线下支付确认收款时必须上传支付截图；后台代录仅限授权账号操作。
        </div>
      </div>
    </Modal>

    <!-- 确认收款 -->
    <Modal
      v-model:open="confirmVisible"
      title="确认收款"
      :confirm-loading="confirming"
      @ok="submitConfirm"
    >
      <div v-if="confirmTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          订单：{{ confirmTarget.orderNo }}<br />
          金额：<b class="text-red-500">￥{{ money(confirmTarget.amount) }}</b><br />
          付款码：<b class="font-mono text-orange-500">{{ confirmTarget.payCode || '-' }}</b>
        </div>
        <div>
          <div class="mb-1 text-sm">收款方式</div>
          <Select v-model:value="confirmForm.payWay" :options="payWayOptions" style="width: 100%" />
        </div>
        <div>
          <div class="mb-1 text-sm">交易号/收款账号</div>
          <Input v-model:value="confirmForm.tradeNo" placeholder="第三方交易号(可选)" />
        </div>
        <div>
          <div class="mb-1 text-sm">支付截图</div>
          <div class="flex items-center gap-3">
            <Upload
              accept="image/*,application/pdf"
              :show-upload-list="false"
              :before-upload="uploadConfirmScreenshot"
            >
              <Button>上传截图</Button>
            </Upload>
            <span v-if="confirmForm.screenshotName" class="text-xs text-green-600">
              {{ confirmForm.screenshotName }}
            </span>
          </div>
        </div>
        <div>
          <div class="mb-1 text-sm">备注</div>
          <Input v-model:value="confirmForm.remark" />
        </div>
        <div class="text-xs text-gray-400">
          线下支付必须上传截图；确认后自动生成收款流水并触发培训课时发放。
        </div>
      </div>
    </Modal>

    <!-- 退款 -->
    <Modal
      v-model:open="refundVisible"
      title="订单退款"
      :confirm-loading="refunding"
      @ok="submitRefund"
    >
      <div v-if="refundTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          订单：{{ refundTarget.orderNo }}<br />
          应收：￥{{ money(refundTarget.amount) }} 已退：￥{{ money(refundTarget.refundAmount) }}<br />
          可退：<b class="text-red-500">￥{{ money(refundable) }}</b>
        </div>
        <div>
          <div class="mb-1 text-sm">退款金额</div>
          <InputNumber
            v-model:value="refundForm.amount"
            :min="0.01"
            :max="refundable"
            :precision="2"
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">退款备注</div>
          <Input v-model:value="refundForm.remark" />
        </div>
        <div>
          <div class="mb-1 text-sm">渠道退款单号(线上渠道建议填写)</div>
          <Input
            v-model:value="refundForm.channelRefundNo"
            placeholder="渠道后台的退款单号，用于退款对账"
          />
        </div>
        <div class="text-xs text-gray-400">
          课时订单将按退款金额比例冲减未使用课时，并生成退款流水与退款单；渠道单号也可在"退款对账-退款单台账"补登记。
        </div>
      </div>
    </Modal>

    <!-- 详情 -->
    <Modal v-model:open="detailVisible" title="订单详情" width="820px" :footer="null">
      <div v-if="detailLoading" class="py-8 text-center text-gray-400">加载中...</div>
      <div v-else-if="detail" class="space-y-4">
        <div class="grid grid-cols-3 gap-2 rounded bg-gray-50 p-3 text-sm">
          <div>订单号：{{ detail.order.orderNo }}</div>
          <div>付款人：{{ detail.order.userName }}</div>
          <div>状态：<Tag :color="statusColor(detail.order.payStatus)">{{ statusText(detail.order.payStatus) }}</Tag></div>
          <div>应收：￥{{ money(detail.order.amount) }}</div>
          <div>实收：￥{{ money(detail.order.paidAmount) }}</div>
          <div>已退：￥{{ money(detail.order.refundAmount) }}</div>
          <div>支付方式：{{ payWayText(detail.order.payWay) }}</div>
          <div>付款码：<span class="font-mono text-orange-500">{{ detail.order.payCode || '-' }}</span></div>
          <div>下单时间：{{ detail.order.sys001 }}</div>
          <div>支付时间：{{ detail.order.payTime || '-' }}</div>
          <div>确认人：{{ detail.order.confirmName || '-' }}</div>
          <div>备注：{{ detail.order.remark || '-' }}</div>
        </div>
        <div>
          <div class="mb-2 font-medium">费用明细</div>
          <Table
            :data-source="detail.items"
            :pagination="false"
            size="small"
            :row-key="(r: any) => r.id"
            :columns="[
              { title: '项目', dataIndex: 'itemName' },
              { title: '数量', dataIndex: 'quantity' },
              { title: '单价', dataIndex: 'unitPrice' },
              { title: '金额', dataIndex: 'amount' },
            ]"
          />
        </div>
        <div>
          <div class="mb-2 font-medium">收退款流水</div>
          <Table
            :data-source="detail.payments"
            :pagination="false"
            size="small"
            :row-key="(r: any) => r.id"
            :columns="[
              { title: '方向', dataIndex: 'direction' },
              { title: '金额', dataIndex: 'amount' },
              { title: '方式', dataIndex: 'payWay' },
              { title: '交易号', dataIndex: 'tradeNo' },
              { title: '经办人', dataIndex: 'operatorName' },
              { title: '时间', dataIndex: 'payTime' },
            ]"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'direction'">
                <Tag :color="record.direction === 1 ? 'green' : 'orange'">
                  {{ record.direction === 1 ? '收款' : '退款' }}
                </Tag>
              </template>
              <template v-else-if="column.dataIndex === 'amount'">
                ￥{{ money(record.amount) }}
              </template>
              <template v-else-if="column.dataIndex === 'payWay'">
                {{ payWayText(record.payWay) }}
              </template>
            </template>
          </Table>
        </div>
        <div>
          <div class="mb-2 font-medium">操作日志</div>
          <div class="max-h-40 space-y-1 overflow-auto text-xs text-gray-600">
            <div v-for="log in detail.logs" :key="`${log.sys001}-${log.action}`">
              {{ log.sys001 }} · {{ log.operatorName }} · {{ log.action }} · {{ log.detail }}
            </div>
            <div v-if="detail.logs.length === 0" class="text-gray-400">暂无日志</div>
          </div>
        </div>
      </div>
    </Modal>
  </Page>
</template>
