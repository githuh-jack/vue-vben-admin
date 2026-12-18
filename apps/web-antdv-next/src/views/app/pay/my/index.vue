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
} from 'antdv-next';

import type { PayApi } from '#/api/pay';
import {
  cancelMyPayOrder,
  createMyPayOrder,
  getMyPayOrders,
  getMyPaymentInfo,
  markMyPayOrderPaid,
} from '#/api/pay';

defineOptions({ name: 'PayMy' });

const loading = ref(false);
const list = shallowRef<PayApi.Order[]>([]);
const paymentInfo = ref<PayApi.PaymentInfo | null>(null);
const creating = ref(false);
const form = ref<any>({
  title: '',
  amount: undefined,
  payWay: 'user_code',
  payerRemark: '',
});

const activeOrder = computed(
  () => list.value.find((item) => [0, 1].includes(item.payStatus ?? -1)) ?? null,
);

const statusOptions = [
  { label: '待支付', value: 0 },
  { label: '待确认', value: 1 },
  { label: '已支付', value: 2 },
  { label: '已退款', value: 3 },
  { label: '已取消', value: 4 },
  { label: '已过期', value: 5 },
];

function statusText(status?: number) {
  return statusOptions.find((item) => item.value === status)?.label ?? '-';
}
function statusColor(status?: number) {
  return (['red', 'orange', 'green', 'purple', 'default', 'default'] as const)[status ?? 0];
}
function payWayText(way?: string) {
  return way === 'afdian' ? '爱发电' : way === 'user_code' ? '付款码转账' : '线下支付';
}
function money(value?: number) {
  return Number(value ?? 0).toFixed(2);
}

async function load() {
  loading.value = true;
  try {
    list.value = (await getMyPayOrders()) ?? [];
  } finally {
    loading.value = false;
  }
}

async function submit() {
  if (!form.value.title) {
    message.warning('请填写付款用途');
    return;
  }
  if (!form.value.amount) {
    message.warning('请填写付款金额');
    return;
  }
  creating.value = true;
  try {
    await createMyPayOrder({ ...form.value });
    message.success('付款单已创建，请按付款码完成转账');
    form.value = { title: '', amount: undefined, payWay: 'user_code', payerRemark: '' };
    load();
  } finally {
    creating.value = false;
  }
}

async function copyCode() {
  const code = activeOrder.value?.payCode;
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    message.success(`付款码 ${code} 已复制`);
  } catch {
    message.info(`付款码：${code}`);
  }
}

function openAfdian() {
  const url = paymentInfo.value?.afdianPageUrl;
  if (url) {
    window.open(url, '_blank');
  } else {
    message.warning('管理员尚未配置爱发电赞助页');
  }
}

const paidVisible = ref(false);
const paidRemark = ref('');
const paidTarget = ref<PayApi.Order | null>(null);

function openPaid(record: PayApi.Order) {
  paidTarget.value = record;
  paidRemark.value = '';
  paidVisible.value = true;
}

async function submitPaid() {
  await markMyPayOrderPaid(paidTarget.value!.id!, paidRemark.value);
  message.success('已提交，等待管理员核实收款');
  paidVisible.value = false;
  load();
}

function cancelOrder(record: PayApi.Order) {
  Modal.confirm({
    content: `确认取消付款单 ${record.orderNo} ?`,
    onOk: async () => {
      await cancelMyPayOrder(record.id!);
      message.success('已取消');
      load();
    },
  });
}

const columns = [
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '用途', dataIndex: 'title', width: 200 },
  { title: '金额', dataIndex: 'amount', width: 100 },
  { title: '支付方式', dataIndex: 'payWay', width: 110 },
  { title: '付款码', dataIndex: 'payCode', width: 90 },
  { title: '状态', dataIndex: 'payStatus', width: 90 },
  { title: '下单时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 170, fixed: 'right' as const },
];

onMounted(async () => {
  load();
  try {
    paymentInfo.value = await getMyPaymentInfo();
  } catch {
    paymentInfo.value = null;
  }
});
</script>

<template>
  <Page>
    <div class="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
      <div class="rounded-lg border border-gray-100 bg-white p-4 xl:col-span-1">
        <div class="mb-3 font-medium">发起付款</div>
        <div class="space-y-3">
          <div>
            <div class="mb-1 text-sm">付款用途</div>
            <Input v-model:value="form.title" placeholder="如：补缴课时费 / 教材费" />
          </div>
          <div>
            <div class="mb-1 text-sm">付款金额(元)</div>
            <InputNumber v-model:value="form.amount" :min="0.01" :precision="2" style="width: 100%" />
          </div>
          <div>
            <div class="mb-1 text-sm">付款方式</div>
            <Select
              v-model:value="form.payWay"
              :options="paymentInfo?.payWays ?? [{ label: '付款码转账', value: 'user_code' }]"
              style="width: 100%"
            />
          </div>
          <div>
            <div class="mb-1 text-sm">备注(可选)</div>
            <Input v-model:value="form.payerRemark" placeholder="给管理员的说明" />
          </div>
          <Button type="primary" block :loading="creating" @click="submit">生成付款码</Button>
          <div class="text-xs text-gray-400">
            提交后系统分配当天唯一的4位付款码，转账时请务必备注该数字，管理员核实后确认收款。
          </div>
        </div>
      </div>

      <div class="rounded-lg border border-gray-100 bg-white p-4 xl:col-span-2">
        <div class="mb-3 flex items-center justify-between">
          <div class="font-medium">当前待处理付款</div>
          <Button size="small" @click="load">刷新</Button>
        </div>
        <div v-if="activeOrder" class="rounded-lg border border-orange-200 bg-orange-50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm text-gray-500">付款用途：{{ activeOrder.title }}</div>
              <div class="mt-1 text-2xl font-bold text-red-500">
                ￥{{ money(activeOrder.amount) }}
              </div>
              <div class="mt-1 text-xs text-gray-500">
                订单号：{{ activeOrder.orderNo }} · {{ payWayText(activeOrder.payWay) }}
              </div>
            </div>
            <div class="text-center">
              <div class="text-xs text-gray-500">付款备注码</div>
              <div class="font-mono text-4xl font-bold tracking-widest text-orange-600">
                {{ activeOrder.payCode ?? '----' }}
              </div>
              <Button size="small" type="link" @click="copyCode">复制付款码</Button>
            </div>
          </div>
          <div class="mt-3 rounded bg-white/70 p-2 text-xs text-gray-600">
            <template v-if="activeOrder.payWay === 'afdian'">
              请打开爱发电赞助页，选择对应金额并支付，<b>务必在备注中填写4位数字 {{ activeOrder.payCode }}</b>，支付完成后返回本页点击「我已付款」。
            </template>
            <template v-else>
              请通过微信/支付宝转账给管理员，<b>务必在转账备注中填写4位数字 {{ activeOrder.payCode }}</b>，支付完成后点击「我已付款」。
            </template>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <Button v-if="activeOrder.payWay === 'afdian'" @click="openAfdian">去爱发电支付</Button>
            <Button
              v-if="activeOrder.payStatus === 0"
              type="primary"
              @click="openPaid(activeOrder)"
            >
              我已付款
            </Button>
            <Tag v-if="activeOrder.payStatus === 1" color="orange">已提交，等待管理员核实收款</Tag>
            <Button danger ghost @click="cancelOrder(activeOrder)">取消付款</Button>
          </div>
        </div>
        <div v-else class="rounded-lg border border-dashed border-gray-200 p-8 text-center text-sm text-gray-400">
          暂无待处理的付款，请在左侧发起付款。
        </div>
      </div>
    </div>

    <div class="mb-2 font-medium">我的付款记录</div>
    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="{ pageSize: 10 }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1200 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'amount'">
          <span class="text-red-500">￥{{ money(record.amount) }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'payWay'">
          <Tag>{{ payWayText(record.payWay) }}</Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payCode'">
          <span class="font-mono font-bold text-orange-500">{{ record.payCode || '-' }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'payStatus'">
          <Tag :color="statusColor(record.payStatus)">{{ statusText(record.payStatus) }}</Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.payStatus === 0"
            size="small"
            type="link"
            @click="openPaid(record)"
          >
            我已付款
          </Button>
          <Button
            v-if="[0, 1].includes(record.payStatus)"
            size="small"
            type="link"
            danger
            @click="cancelOrder(record)"
          >
            取消
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="paidVisible"
      title="确认已付款"
      @ok="submitPaid"
    >
      <div v-if="paidTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          订单：{{ paidTarget.orderNo }}<br />
          金额：￥{{ money(paidTarget.amount) }}<br />
          付款码：<b class="font-mono text-orange-500">{{ paidTarget.payCode }}</b>
        </div>
        <div>
          <div class="mb-1 text-sm">付款备注(可选)</div>
          <Input v-model:value="paidRemark" placeholder="如：微信支付，尾号1234" />
        </div>
        <div class="text-xs text-gray-400">
          提交后管理员会核对到账记录，确认后订单状态变为已支付。
        </div>
      </div>
    </Modal>
  </Page>
</template>
