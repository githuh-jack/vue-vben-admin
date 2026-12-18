<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import type { PayApi } from '#/api/pay';
import {
  bindAfdianOrder,
  getAfdianConfig,
  getAfdianOrders,
  getPayOrderPage,
  ignoreAfdianOrder,
  saveAfdianConfig,
  syncAfdianOrders,
} from '#/api/pay';

defineOptions({ name: 'PayConfig' });

const configForm = ref<any>({
  afdian_user_id: '',
  afdian_token: '',
  afdian_page_url: '',
  afdian_notify_token: '',
});
const saving = ref(false);
const syncing = ref(false);

const loading = ref(false);
const orders = shallowRef<PayAfdianOrder[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(10);
const matchStatus = ref<number | undefined>();

type PayAfdianOrder = PayApi.AfdianOrder;

const notifyUrl = computed(() => {
  const token = configForm.value.afdian_notify_token
    ? `?token=${configForm.value.afdian_notify_token}`
    : '';
  return `https://你的后端域名/pay/afdian/notify${token}`;
});

function matchText(status?: number) {
  if (status === 1) return '已匹配';
  if (status === 2) return '已忽略';
  return '待匹配';
}

const columns = [
  { title: '爱发电订单号', dataIndex: 'afdianNo', width: 210 },
  { title: '方案', dataIndex: 'planTitle', width: 160 },
  { title: '金额(元)', dataIndex: 'amount', width: 100 },
  { title: '付款备注', dataIndex: 'remark', width: 160 },
  { title: '支付状态', dataIndex: 'status', width: 100 },
  { title: '付款时间', dataIndex: 'paidTime', width: 170 },
  { title: '匹配状态', dataIndex: 'matchStatus', width: 100 },
  { title: '收费订单ID', dataIndex: 'orderId', width: 110 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' as const },
];

async function loadConfig() {
  const res: any = await getAfdianConfig();
  configForm.value = { ...configForm.value, ...(res ?? {}) };
}

async function save() {
  saving.value = true;
  try {
    await saveAfdianConfig({ ...configForm.value });
    message.success('配置已保存');
  } finally {
    saving.value = false;
  }
}

async function sync() {
  syncing.value = true;
  try {
    const res: any = await syncAfdianOrders();
    message.success(`同步完成：拉取 ${res?.fetched ?? 0} 笔，自动匹配 ${res?.matched ?? 0} 笔`);
    loadOrders();
  } finally {
    syncing.value = false;
  }
}

async function loadOrders() {
  loading.value = true;
  try {
    const res: any = await getAfdianOrders({
      page: page.value,
      limit: limit.value,
      matchStatus: matchStatus.value,
    });
    orders.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function searchOrders() {
  page.value = 1;
  loadOrders();
}

function handleTableChange(pagination: any) {
  page.value = pagination.current ?? 1;
  limit.value = pagination.pageSize ?? 10;
  loadOrders();
}

const bindVisible = ref(false);
const bindTarget = ref<PayAfdianOrder | null>(null);
const bindOrderId = ref<number | undefined>();
const pendingOrders = shallowRef<PayApi.Order[]>([]);
const binding = ref(false);

async function openBind(record: PayAfdianOrder) {
  bindTarget.value = record;
  bindOrderId.value = undefined;
  const res: any = await getPayOrderPage({
    page: 1,
    limit: 100,
    payWay: 'afdian',
    payStatus: 0,
  });
  const res2: any = await getPayOrderPage({
    page: 1,
    limit: 100,
    payWay: 'afdian',
    payStatus: 1,
  });
  pendingOrders.value = [...(res?.items ?? []), ...(res2?.items ?? [])];
  bindVisible.value = true;
}

async function submitBind() {
  if (!bindOrderId.value) {
    message.warning('请选择要匹配的收费订单');
    return;
  }
  binding.value = true;
  try {
    await bindAfdianOrder({
      afdianId: bindTarget.value!.id!,
      orderId: bindOrderId.value,
    });
    message.success('匹配成功，已确认收款');
    bindVisible.value = false;
    loadOrders();
  } finally {
    binding.value = false;
  }
}

function ignore(record: PayAfdianOrder) {
  Modal.confirm({
    content: `忽略爱发电订单 ${record.afdianNo} ?`,
    onOk: async () => {
      await ignoreAfdianOrder(record.id!);
      message.success('已忽略');
      loadOrders();
    },
  });
}

onMounted(() => {
  loadConfig();
  loadOrders();
});
</script>

<template>
  <Page>
    <div class="mb-4 rounded-lg border border-gray-100 bg-white p-4">
      <div class="mb-3 font-medium">爱发电对接配置</div>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <div class="mb-1 text-sm">爱发电 user_id</div>
          <Input v-model:value="configForm.afdian_user_id" placeholder="爱发电开发者后台的 user_id" />
        </div>
        <div>
          <div class="mb-1 text-sm">爱发电 token</div>
          <Input v-model:value="configForm.afdian_token" placeholder="爱发电开发者 token" />
        </div>
        <div>
          <div class="mb-1 text-sm">赞助页链接</div>
          <Input v-model:value="configForm.afdian_page_url" placeholder="https://afdian.com/a/你的账号" />
        </div>
        <div>
          <div class="mb-1 text-sm">回调校验 token</div>
          <Input v-model:value="configForm.afdian_notify_token" placeholder="自定义串，回调时校验来源" />
        </div>
        <div class="md:col-span-2">
          <div class="mb-1 text-sm">回调地址(填入爱发电开发者后台)</div>
          <Input :value="notifyUrl" readonly />
        </div>
      </div>
      <div class="mt-3 flex items-center gap-2">
        <Button type="primary" :loading="saving" @click="save">保存配置</Button>
        <Button :loading="syncing" @click="sync">立即同步爱发电订单</Button>
        <span class="text-xs text-gray-400">
          用户付款时需在爱发电备注4位付款码，系统回调/同步后按"付款码+金额"自动匹配并确认收款。
        </span>
      </div>
    </div>

    <div class="mb-3 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="matchStatus"
        :options="[
          { label: '全部匹配状态', value: undefined },
          { label: '待匹配', value: 0 },
          { label: '已匹配', value: 1 },
          { label: '已忽略', value: 2 },
        ]"
        style="width: 160px"
        @change="searchOrders"
      />
      <Button @click="searchOrders">刷新</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="orders"
      :loading="loading"
      :pagination="{ current: page, pageSize: limit, total, showSizeChanger: true }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1300 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'amount'">
          ￥{{ Number(record.amount ?? 0).toFixed(2) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 2 ? 'green' : 'default'">
            {{ record.status === 2 ? '已支付' : `状态${record.status ?? '-'}` }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'matchStatus'">
          <Tag :color="record.matchStatus === 1 ? 'green' : record.matchStatus === 2 ? 'default' : 'orange'">
            {{ matchText(record.matchStatus) }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status === 2 && record.matchStatus !== 1"
            size="small"
            type="link"
            @click="openBind(record)"
          >
            匹配订单
          </Button>
          <Button
            v-if="record.matchStatus !== 1 && record.matchStatus !== 2"
            size="small"
            type="link"
            danger
            @click="ignore(record)"
          >
            忽略
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="bindVisible"
      title="匹配收费订单"
      :confirm-loading="binding"
      @ok="submitBind"
    >
      <div v-if="bindTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          爱发电订单：{{ bindTarget.afdianNo }}<br />
          金额：￥{{ Number(bindTarget.amount ?? 0).toFixed(2) }}<br />
          备注：{{ bindTarget.remark || '-' }}
        </div>
        <div>
          <div class="mb-1 text-sm">待匹配的收费订单</div>
          <Select
            v-model:value="bindOrderId"
            :options="pendingOrders.map((o) => ({
              label: `${o.orderNo} ${o.userName} ￥${Number(o.amount ?? 0).toFixed(2)} 付款码:${o.payCode ?? '-'}`,
              value: o.id,
            }))"
            placeholder="选择收费订单"
            style="width: 100%"
          />
          <div v-if="pendingOrders.length === 0" class="mt-1 text-xs text-gray-400">
            暂无待支付的爱发电收费订单
          </div>
        </div>
      </div>
    </Modal>
  </Page>
</template>
