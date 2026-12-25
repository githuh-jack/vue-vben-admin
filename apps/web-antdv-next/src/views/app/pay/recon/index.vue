<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Drawer,
  Input,
  message,
  Modal,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
} from 'antdv-next';

import type { PayApi } from '#/api/pay';

import {
  comparePayReconBatch,
  confirmPayReconBatch,
  createPayReconBatch,
  downloadBlob,
  exportPayReconBatch,
  getMyPayPermissions,
  getPayReconBatchDetail,
  getPayReconBatchPage,
  getPayReconItemPage,
  getPayRefundPage,
  handlePayReconItem,
  importPayReconChannel,
  lockPayReconBatch,
  updatePayRefundChannel,
} from '#/api/pay';

defineOptions({ name: 'PayRecon' });

const permissions = ref<string[]>([]);
const can = (permission: string) => permissions.value.includes(permission);

const payWayOptions = [
  { label: '线下支付', value: 'offline' },
  { label: '付款码', value: 'user_code' },
  { label: '爱发电', value: 'afdian' },
  { label: '微信支付', value: 'wechat' },
  { label: '支付宝', value: 'alipay' },
  { label: '其他', value: 'other' },
];

const statusOptions = [
  { label: '开放', value: 0 },
  { label: '已锁定', value: 1 },
  { label: '已确认', value: 2 },
];

const diffTypeOptions = [
  { label: '内部有渠道无', value: 1 },
  { label: '渠道有内部无', value: 2 },
  { label: '金额不符', value: 3 },
];

const handleStatusOptions = [
  { label: '未处理', value: 0 },
  { label: '已补记', value: 1 },
  { label: '已忽略', value: 2 },
];

const channelStatusOptions = [
  { label: '待处理', value: 0 },
  { label: '处理中', value: 1 },
  { label: '已退款', value: 2 },
  { label: '退款失败', value: 3 },
];

function today() {
  return new Date().toISOString().slice(0, 10);
}
function monthStart() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
}
function money(value?: number) {
  return Number(value ?? 0).toFixed(2);
}
function payWayText(way?: string) {
  return payWayOptions.find((item) => item.value === way)?.label ?? '-';
}
function statusText(status?: number) {
  return statusOptions.find((item) => item.value === status)?.label ?? '-';
}
function statusColor(status?: number) {
  return (
    (['orange', 'blue', 'green'] as const)[status ?? 0] ?? 'default'
  );
}
function diffTypeText(type?: number) {
  return diffTypeOptions.find((item) => item.value === type)?.label ?? '-';
}
function diffTypeColor(type?: number) {
  return ((['', 'orange', 'red', 'gold'] as const)[type ?? 0] ??
    'default') as string;
}
function handleStatusText(status?: number) {
  return handleStatusOptions.find((item) => item.value === status)?.label ?? '-';
}
function channelStatusText(status?: number) {
  return (
    channelStatusOptions.find((item) => item.value === status)?.label ?? '-'
  );
}
function channelStatusColor(status?: number) {
  return (['default', 'processing', 'success', 'error'] as const)[
    status ?? 0
  ] as any;
}

const mainTab = ref('batch');

// ===== 批次列表 =====
const loading = ref(false);
const list = shallowRef<PayApi.ReconBatch[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(20);
const statusFilter = ref<number | undefined>();
const payWayFilter = ref<string | undefined>();
const startDate = ref('');
const endDate = ref('');

const batchColumns = [
  { title: '批次号', dataIndex: 'batchNo', width: 200 },
  { title: '账期', dataIndex: 'period', width: 210 },
  { title: '渠道', dataIndex: 'payWay', width: 110 },
  { title: '内部退款', dataIndex: 'internal', width: 150 },
  { title: '渠道退款', dataIndex: 'channel', width: 150 },
  { title: '一致', dataIndex: 'matchedCount', width: 80 },
  { title: '差异', dataIndex: 'diffCount', width: 90 },
  { title: '待处理', dataIndex: 'pendingDiffCount', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '创建', dataIndex: 'createName', width: 130 },
  { title: '操作', key: 'action', width: 230, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getPayReconBatchPage({
      page: page.value,
      limit: limit.value,
      status: statusFilter.value,
      payWay: payWayFilter.value,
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

// ===== 新建批次 =====
const createVisible = ref(false);
const createForm = ref<any>({});
const creating = ref(false);

function openCreate() {
  createForm.value = {
    startDate: monthStart(),
    endDate: today(),
    payWay: undefined,
    remark: '',
  };
  createVisible.value = true;
}

async function submitCreate() {
  if (!createForm.value.startDate || !createForm.value.endDate) {
    message.warning('请选择对账账期');
    return;
  }
  creating.value = true;
  try {
    await createPayReconBatch({
      ...createForm.value,
      payWay: createForm.value.payWay ?? '',
    });
    message.success('对账批次已创建，可导入渠道退款明细');
    createVisible.value = false;
    load();
  } finally {
    creating.value = false;
  }
}

// ===== 批次详情 =====
const detailVisible = ref(false);
const detailLoading = ref(false);
const current = ref<PayApi.ReconBatch | null>(null);
const byType = shallowRef<Array<{ count: number; diffType: number; label: string }>>(
  [],
);
const channels = shallowRef<PayApi.ReconChannel[]>([]);
const detailTab = ref('diff');
const detailTabs = [
  { key: 'diff', label: '差异明细' },
  { key: 'channel', label: '渠道明细' },
];
const batchLocked = ref(false);

const itemLoading = ref(false);
const items = shallowRef<PayApi.ReconItem[]>([]);
const itemTotal = ref(0);
const itemPage = ref(1);
const itemLimit = ref(20);
const diffTypeFilter = ref<number | undefined>();
const handleStatusFilter = ref<number | undefined>();

const channelColumns = [
  { title: '渠道退款单号', dataIndex: 'channelRefundNo', width: 200 },
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '金额(元)', dataIndex: 'amount', width: 110 },
  { title: '方式', dataIndex: 'payWay', width: 110 },
  { title: '退款时间', dataIndex: 'refundTime', width: 170 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
];

const itemColumns = [
  { title: '差异类型', dataIndex: 'diffType', width: 130 },
  { title: '订单号', dataIndex: 'orderNo', width: 180 },
  { title: '退款单号', dataIndex: 'refundNo', width: 180 },
  { title: '渠道退款单号', dataIndex: 'channelRefundNo', width: 180 },
  { title: '内部金额', dataIndex: 'internalAmount', width: 110 },
  { title: '渠道金额', dataIndex: 'channelAmount', width: 110 },
  { title: '差异', dataIndex: 'diffAmount', width: 110 },
  { title: '状态', dataIndex: 'handleStatus', width: 110 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

async function openDetail(record: PayApi.ReconBatch) {
  current.value = record;
  detailVisible.value = true;
  detailTab.value = 'diff';
  diffTypeFilter.value = undefined;
  handleStatusFilter.value = undefined;
  itemPage.value = 1;
  await Promise.all([loadDetail(record.id), loadItems()]);
}

async function loadDetail(id?: number) {
  const batchId = id ?? current.value?.id;
  if (!batchId) return;
  detailLoading.value = true;
  try {
    const res: any = await getPayReconBatchDetail(batchId);
    current.value = res?.batch ?? current.value;
    byType.value = res?.byType ?? [];
    channels.value = res?.channels ?? [];
    batchLocked.value = (current.value?.status ?? 0) !== 0;
  } finally {
    detailLoading.value = false;
  }
}

async function loadItems() {
  const batchId = current.value?.id;
  if (!batchId) return;
  itemLoading.value = true;
  try {
    const res: any = await getPayReconItemPage({
      batchId,
      page: itemPage.value,
      limit: itemLimit.value,
      diffType: diffTypeFilter.value,
      handleStatus: handleStatusFilter.value,
    });
    items.value = res?.items ?? [];
    itemTotal.value = res?.total ?? 0;
  } finally {
    itemLoading.value = false;
  }
}

function resetItemSearch() {
  itemPage.value = 1;
  loadItems();
}

function handleItemTableChange(pagination: any) {
  itemPage.value = pagination.current ?? 1;
  itemLimit.value = pagination.pageSize ?? 20;
  loadItems();
}

// ===== 渠道导入 =====
const importVisible = ref(false);
const importForm = ref<any>({ payWay: undefined, content: '' });
const importing = ref(false);

function openImport() {
  importForm.value = {
    payWay: current.value?.payWay || 'afdian',
    content: '',
  };
  importVisible.value = true;
}

async function submitImport() {
  if (!importForm.value.content.trim()) {
    message.warning('请粘贴渠道退款明细(CSV)');
    return;
  }
  importing.value = true;
  try {
    const res: any = await importPayReconChannel({
      batchId: current.value!.id,
      payWay: importForm.value.payWay,
      content: importForm.value.content,
    });
    message.success(
      `导入成功 ${res?.imported ?? 0} 条，跳过重复 ${res?.skipped ?? 0} 条`,
    );
    importVisible.value = false;
    await Promise.all([loadDetail(), load()]);
  } finally {
    importing.value = false;
  }
}

// ===== 比对/锁定/确认/导出 =====
const operating = ref(false);

async function doCompare() {
  const batchId = current.value?.id;
  if (!batchId) return;
  operating.value = true;
  try {
    const res: any = await comparePayReconBatch(batchId);
    message.success(
      `比对完成：一致 ${res?.matchedCount ?? 0} 条，差异 ${res?.diffCount ?? 0} 条`,
    );
    itemPage.value = 1;
    await Promise.all([loadDetail(), loadItems(), load()]);
  } finally {
    operating.value = false;
  }
}

function doLock() {
  Modal.confirm({
    content: '锁定后不能再导入、比对或处理差异，确认锁定？',
    onOk: async () => {
      await lockPayReconBatch(current.value!.id!);
      message.success('批次已锁定');
      await Promise.all([loadDetail(), load()]);
    },
  });
}

function doConfirm() {
  Modal.confirm({
    content: '确认后该账期对账结案，确认？',
    onOk: async () => {
      await confirmPayReconBatch(current.value!.id!);
      message.success('批次已确认');
      await Promise.all([loadDetail(), loadItems(), load()]);
    },
  });
}

async function doExport(record?: PayApi.ReconBatch) {
  const batch = record ?? current.value;
  if (!batch?.id) return;
  await downloadBlob(
    exportPayReconBatch(batch.id),
    `退款对账_${batch.batchNo}.csv`,
  );
}

// ===== 差异处理 =====
const handleVisible = ref(false);
const handleTarget = ref<PayApi.ReconItem | null>(null);
const handleForm = ref<any>({ action: 'ignore', remark: '' });
const handling = ref(false);

function openHandle(record: PayApi.ReconItem) {
  handleTarget.value = record;
  handleForm.value = {
    action: record.diffType === 2 ? 'supplement' : 'ignore',
    remark: '',
  };
  handleVisible.value = true;
}

async function submitHandle() {
  if (handleForm.value.action === 'supplement' && !handleTarget.value?.orderNo) {
    message.warning('渠道未回传订单号，无法补记，请改为忽略');
    return;
  }
  handling.value = true;
  try {
    await handlePayReconItem({
      id: handleTarget.value!.id,
      action: handleForm.value.action,
      handleRemark: handleForm.value.remark,
    });
    message.success('差异已处理');
    handleVisible.value = false;
    await Promise.all([loadDetail(), loadItems(), load()]);
  } finally {
    handling.value = false;
  }
}

// ===== 退款单台账 =====
const refundLoading = ref(false);
const refundList = shallowRef<PayApi.RefundRecord[]>([]);
const refundTotal = ref(0);
const refundPage = ref(1);
const refundLimit = ref(20);
const refundKeyword = ref('');
const refundPayWay = ref<string | undefined>();
const refundChannelStatus = ref<number | undefined>();
const refundStartDate = ref('');
const refundEndDate = ref('');

const refundColumns = [
  { title: '退款单号', dataIndex: 'refundNo', width: 190 },
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '付款人', dataIndex: 'userName', width: 100 },
  { title: '金额(元)', dataIndex: 'amount', width: 110 },
  { title: '退款方式', dataIndex: 'payWay', width: 110 },
  { title: '渠道退款单号', dataIndex: 'channelRefundNo', width: 190 },
  { title: '渠道状态', dataIndex: 'channelStatus', width: 110 },
  { title: '退款时间', dataIndex: 'refundTime', width: 170 },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

async function loadRefunds() {
  refundLoading.value = true;
  try {
    const res: any = await getPayRefundPage({
      page: refundPage.value,
      limit: refundLimit.value,
      keyword: refundKeyword.value || undefined,
      payWay: refundPayWay.value,
      channelStatus: refundChannelStatus.value,
      startDate: refundStartDate.value || undefined,
      endDate: refundEndDate.value || undefined,
    });
    refundList.value = res?.items ?? [];
    refundTotal.value = res?.total ?? 0;
  } finally {
    refundLoading.value = false;
  }
}

function refundSearch() {
  refundPage.value = 1;
  loadRefunds();
}

function handleRefundTableChange(pagination: any) {
  refundPage.value = pagination.current ?? 1;
  refundLimit.value = pagination.pageSize ?? 20;
  loadRefunds();
}

const channelVisible = ref(false);
const channelForm = ref<any>({});
const channelSaving = ref(false);

function openChannel(record: PayApi.RefundRecord) {
  channelForm.value = {
    id: record.id,
    refundNo: record.refundNo,
    channelRefundNo: record.channelRefundNo ?? '',
    channelTradeNo: record.channelTradeNo ?? '',
    channelStatus: record.channelStatus ?? 2,
    remark: '',
  };
  channelVisible.value = true;
}

async function submitChannel() {
  if (!channelForm.value.channelRefundNo) {
    message.warning('请填写渠道退款单号');
    return;
  }
  channelSaving.value = true;
  try {
    await updatePayRefundChannel({ ...channelForm.value });
    message.success('渠道退款信息已保存');
    channelVisible.value = false;
    loadRefunds();
  } finally {
    channelSaving.value = false;
  }
}

onMounted(async () => {
  load();
  loadRefunds();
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
    <Tabs
      v-model:active-key="mainTab"
      :items="[
        { key: 'batch', label: '对账批次' },
        { key: 'refund', label: '退款单台账' },
      ]"
    />

    <!-- 批次 -->
    <div v-show="mainTab === 'batch'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Select
          v-model:value="statusFilter"
          :options="[{ label: '全部状态', value: undefined }, ...statusOptions]"
          style="width: 130px"
          @change="search"
        />
        <Select
          v-model:value="payWayFilter"
          :options="[{ label: '全部渠道', value: undefined }, ...payWayOptions]"
          style="width: 140px"
          @change="search"
        />
        <Input v-model:value="startDate" type="date" style="width: 150px" />
        <span>至</span>
        <Input v-model:value="endDate" type="date" style="width: 150px" />
        <Button type="primary" @click="search">查询</Button>
        <Button v-if="can('recon:manage')" type="primary" ghost @click="openCreate">
          新建对账批次
        </Button>
      </div>

      <Table
        :columns="batchColumns"
        :data-source="list"
        :loading="loading"
        :pagination="{
          current: page,
          pageSize: limit,
          total,
          showSizeChanger: true,
        }"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 1560 }"
        size="middle"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'period'">
            {{ record.periodStart }} ~ {{ record.periodEnd }}
          </template>
          <template v-else-if="column.dataIndex === 'payWay'">
            <Tag>{{ record.payWay ? payWayText(record.payWay) : '全部渠道' }}</Tag>
          </template>
          <template v-else-if="column.dataIndex === 'internal'">
            {{ record.internalCount ?? 0 }} 笔 / ￥{{ money(record.internalAmount) }}
          </template>
          <template v-else-if="column.dataIndex === 'channel'">
            {{ record.channelCount ?? 0 }} 笔 / ￥{{ money(record.channelAmount) }}
          </template>
          <template v-else-if="column.dataIndex === 'matchedCount'">
            <span class="text-green-600">{{ record.matchedCount ?? 0 }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'diffCount'">
            <span :class="Number(record.diffCount ?? 0) > 0 ? 'text-red-500' : ''">
              {{ record.diffCount ?? 0 }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'pendingDiffCount'">
            <span :class="Number(record.pendingDiffCount ?? 0) > 0 ? 'text-orange-500' : ''">
              {{ record.pendingDiffCount ?? 0 }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <Tag :color="statusColor(record.status)">
              {{ statusText(record.status) }}
            </Tag>
          </template>
          <template v-else-if="column.dataIndex === 'createName'">
            {{ record.createName || '-' }}
            <div class="text-xs text-gray-400">{{ record.sys001 || '' }}</div>
          </template>
          <template v-else-if="column.key === 'action'">
            <Button size="small" type="link" @click="openDetail(record)">
              详情
            </Button>
            <Button
              v-if="can('recon:manage') && record.status === 0"
              size="small"
              type="link"
              @click="openDetail(record)"
            >
              导入/比对
            </Button>
            <Button size="small" type="link" @click="doExport(record)">
              导出
            </Button>
          </template>
        </template>
      </Table>
    </div>

    <!-- 退款单台账 -->
    <div v-show="mainTab === 'refund'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Input
          v-model:value="refundKeyword"
          allow-clear
          placeholder="退款单号/订单号/渠道单号"
          style="width: 220px"
          @press-enter="refundSearch"
        />
        <Select
          v-model:value="refundPayWay"
          :options="[{ label: '全部方式', value: undefined }, ...payWayOptions]"
          style="width: 140px"
          @change="refundSearch"
        />
        <Select
          v-model:value="refundChannelStatus"
          :options="[
            { label: '全部渠道状态', value: undefined },
            ...channelStatusOptions,
          ]"
          style="width: 150px"
          @change="refundSearch"
        />
        <Input v-model:value="refundStartDate" type="date" style="width: 150px" />
        <span>至</span>
        <Input v-model:value="refundEndDate" type="date" style="width: 150px" />
        <Button type="primary" @click="refundSearch">查询</Button>
      </div>

      <Table
        :columns="refundColumns"
        :data-source="refundList"
        :loading="refundLoading"
        :pagination="{
          current: refundPage,
          pageSize: refundLimit,
          total: refundTotal,
          showSizeChanger: true,
        }"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 1400 }"
        size="middle"
        @change="handleRefundTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'payWay'">
            {{ payWayText(record.payWay) }}
          </template>
          <template v-else-if="column.dataIndex === 'amount'">
            <span class="text-red-500">￥{{ money(record.amount) }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'channelRefundNo'">
            {{ record.channelRefundNo || '-' }}
          </template>
          <template v-else-if="column.dataIndex === 'channelStatus'">
            <Tag :color="channelStatusColor(record.channelStatus)">
              {{ channelStatusText(record.channelStatus) }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Button
              v-if="can('recon:manage')"
              size="small"
              type="link"
              @click="openChannel(record)"
            >
              登记渠道单号
            </Button>
          </template>
        </template>
      </Table>
    </div>

    <!-- 新建批次 -->
    <Modal
      v-model:open="createVisible"
      title="新建退款对账批次"
      :confirm-loading="creating"
      @ok="submitCreate"
    >
      <div class="space-y-3">
        <div>
          <div class="mb-1 text-sm">对账账期</div>
          <div class="flex items-center gap-2">
            <Input v-model:value="createForm.startDate" type="date" />
            <span>至</span>
            <Input v-model:value="createForm.endDate" type="date" />
          </div>
        </div>
        <div>
          <div class="mb-1 text-sm">渠道(留空=全部渠道)</div>
          <Select
            v-model:value="createForm.payWay"
            allow-clear
            :options="payWayOptions"
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">备注</div>
          <Input v-model:value="createForm.remark" placeholder="如：2026年12月爱发电退款对账" />
        </div>
        <div class="text-xs text-gray-400">
          批次创建后统计该账期的内部退款流水，导入渠道退款明细后再执行比对。
        </div>
      </div>
    </Modal>

    <!-- 批次详情 -->
    <Drawer
      v-model:open="detailVisible"
      :title="`退款对账 ${current?.batchNo ?? ''}`"
      width="1080px"
    >
      <Spin :spinning="detailLoading || operating">
        <div v-if="current" class="space-y-4">
          <div class="grid grid-cols-6 gap-2">
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">账期</div>
              <div class="mt-1 text-sm font-semibold">
                {{ current.periodStart }} ~ {{ current.periodEnd }}
              </div>
            </div>
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">内部退款</div>
              <div class="mt-1 text-sm font-semibold">
                {{ current.internalCount ?? 0 }} 笔
              </div>
              <div class="text-xs text-gray-400">￥{{ money(current.internalAmount) }}</div>
            </div>
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">渠道退款</div>
              <div class="mt-1 text-sm font-semibold">
                {{ current.channelCount ?? 0 }} 笔
              </div>
              <div class="text-xs text-gray-400">￥{{ money(current.channelAmount) }}</div>
            </div>
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">一致</div>
              <div class="mt-1 text-sm font-semibold text-green-600">
                {{ current.matchedCount ?? 0 }}
              </div>
            </div>
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">差异</div>
              <div class="mt-1 text-sm font-semibold text-red-500">
                {{ current.diffCount ?? 0 }}
              </div>
            </div>
            <div class="rounded-lg border border-gray-200 p-3">
              <div class="text-xs text-gray-500">待处理</div>
              <div class="mt-1 text-sm font-semibold text-orange-500">
                {{ current.pendingDiffCount ?? 0 }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Tag :color="statusColor(current.status)">{{ statusText(current.status) }}</Tag>
            <span class="text-xs text-gray-400">
              创建人 {{ current.createName || '-' }} {{ current.sys001 || '' }}
            </span>
            <span v-if="current.lockName" class="text-xs text-gray-400">
              锁定人 {{ current.lockName }} {{ current.lockTime || '' }}
            </span>
            <span v-if="current.confirmName" class="text-xs text-gray-400">
              确认人 {{ current.confirmName }} {{ current.confirmTime || '' }}
            </span>
            <div class="flex-1"></div>
            <Button v-if="!batchLocked" type="primary" ghost @click="openImport">
              导入渠道退款
            </Button>
            <Button v-if="!batchLocked" type="primary" :loading="operating" @click="doCompare">
              重新比对
            </Button>
            <Button v-if="!batchLocked" @click="doLock">锁定批次</Button>
            <Button
              v-if="current.status !== 2"
              type="primary"
              @click="doConfirm"
            >
              确认结案
            </Button>
            <Button @click="doExport()">导出差异</Button>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="item in byType"
              :key="item.diffType"
              class="rounded border border-gray-200 px-3 py-2 text-sm"
            >
              <span class="text-gray-500">{{ item.label }}</span>
              <span class="ml-2 font-semibold" :class="item.count > 0 ? 'text-red-500' : ''">
                {{ item.count }}
              </span>
            </div>
          </div>

          <Tabs v-model:active-key="detailTab" :items="detailTabs" />

          <div v-show="detailTab === 'diff'">
            <div class="mb-2 flex flex-wrap items-center gap-2">
              <Select
                v-model:value="diffTypeFilter"
                :options="[{ label: '全部差异类型', value: undefined }, ...diffTypeOptions]"
                style="width: 160px"
                @change="resetItemSearch"
              />
              <Select
                v-model:value="handleStatusFilter"
                :options="[
                  { label: '全部处理状态', value: undefined },
                  ...handleStatusOptions,
                ]"
                style="width: 160px"
                @change="resetItemSearch"
              />
              <Button @click="loadItems">刷新</Button>
            </div>
            <Table
              :columns="itemColumns"
              :data-source="items"
              :loading="itemLoading"
              :pagination="{
                current: itemPage,
                pageSize: itemLimit,
                total: itemTotal,
                showSizeChanger: true,
              }"
              :row-key="(record: any) => record.id"
              :scroll="{ x: 1300 }"
              size="small"
              @change="handleItemTableChange"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.dataIndex === 'diffType'">
                  <Tag :color="diffTypeColor(record.diffType)">
                    {{ diffTypeText(record.diffType) }}
                  </Tag>
                </template>
                <template v-else-if="column.dataIndex === 'internalAmount'">
                  ￥{{ money(record.internalAmount) }}
                </template>
                <template v-else-if="column.dataIndex === 'channelAmount'">
                  ￥{{ money(record.channelAmount) }}
                </template>
                <template v-else-if="column.dataIndex === 'diffAmount'">
                  <span :class="Number(record.diffAmount ?? 0) === 0 ? '' : 'text-red-500'">
                    ￥{{ money(record.diffAmount) }}
                  </span>
                </template>
                <template v-else-if="column.dataIndex === 'handleStatus'">
                  <Tag :color="record.handleStatus === 0 ? 'orange' : 'green'">
                    {{ handleStatusText(record.handleStatus) }}
                  </Tag>
                  <div v-if="record.handleName" class="text-xs text-gray-400">
                    {{ record.handleName }} {{ record.handleTime || '' }}
                  </div>
                </template>
                <template v-else-if="column.key === 'action'">
                  <Button
                    v-if="can('recon:manage') && record.handleStatus === 0 && !batchLocked"
                    size="small"
                    type="link"
                    @click="openHandle(record)"
                  >
                    处理
                  </Button>
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'channel'">
            <Table
              :columns="channelColumns"
              :data-source="channels"
              :pagination="false"
              :row-key="(record: any) => record.id"
              size="small"
              :scroll="{ y: 380 }"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.dataIndex === 'payWay'">
                  {{ payWayText(record.payWay) }}
                </template>
                <template v-else-if="column.dataIndex === 'amount'">
                  ￥{{ money(record.amount) }}
                </template>
              </template>
            </Table>
          </div>
        </div>
      </Spin>
    </Drawer>

    <!-- 导入渠道退款 -->
    <Modal
      v-model:open="importVisible"
      title="导入渠道退款明细"
      width="700px"
      :confirm-loading="importing"
      @ok="submitImport"
    >
      <div class="space-y-3">
        <div>
          <div class="mb-1 text-sm">默认渠道</div>
          <Select
            v-model:value="importForm.payWay"
            :options="payWayOptions"
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">渠道退款明细(CSV)</div>
          <Input
            v-model:value="importForm.content"
            :rows="10"
            type="textarea"
            placeholder="渠道退款单号,订单号,金额,支付方式,退款时间,状态,备注"
          />
        </div>
        <div class="text-xs text-gray-400">
          首行列名会被自动忽略；状态支持 成功/已退款/处理中/失败 或数字；同一批次内渠道退款单号重复的行会被跳过。
        </div>
      </div>
    </Modal>

    <!-- 差异处理 -->
    <Modal
      v-model:open="handleVisible"
      title="差异处理"
      :confirm-loading="handling"
      @ok="submitHandle"
    >
      <div v-if="handleTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          差异类型：<b>{{ diffTypeText(handleTarget.diffType) }}</b><br />
          订单号：{{ handleTarget.orderNo || '-' }}<br />
          退款单号：{{ handleTarget.refundNo || '-' }}<br />
          渠道退款单号：{{ handleTarget.channelRefundNo || '-' }}<br />
          内部金额：￥{{ money(handleTarget.internalAmount) }} 渠道金额：￥{{
            money(handleTarget.channelAmount)
          }}
        </div>
        <div>
          <div class="mb-1 text-sm">处理方式</div>
          <Select
            v-model:value="handleForm.action"
            :options="
              handleTarget.diffType === 2
                ? [
                    { label: '补记内部退款流水', value: 'supplement' },
                    { label: '忽略(仅留痕)', value: 'ignore' },
                  ]
                : [{ label: '忽略(仅留痕)', value: 'ignore' }]
            "
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">处理备注</div>
          <Input v-model:value="handleForm.remark" placeholder="如：渠道已退回，内部漏登记" />
        </div>
        <div class="text-xs text-gray-400">
          补记仅补资金流水并回写订单已退金额，课时冲减需另行人工处理。
        </div>
      </div>
    </Modal>

    <!-- 登记渠道退款单号 -->
    <Modal
      v-model:open="channelVisible"
      :title="`登记渠道退款单号 ${channelForm.refundNo ?? ''}`"
      :confirm-loading="channelSaving"
      @ok="submitChannel"
    >
      <div class="space-y-3">
        <div>
          <div class="mb-1 text-sm">渠道退款单号 *</div>
          <Input v-model:value="channelForm.channelRefundNo" placeholder="渠道后台的退款单号" />
        </div>
        <div>
          <div class="mb-1 text-sm">渠道原支付交易号</div>
          <Input v-model:value="channelForm.channelTradeNo" />
        </div>
        <div>
          <div class="mb-1 text-sm">渠道退款状态</div>
          <Select
            v-model:value="channelForm.channelStatus"
            :options="channelStatusOptions"
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">备注</div>
          <Input v-model:value="channelForm.remark" />
        </div>
      </div>
    </Modal>
  </Page>
</template>
