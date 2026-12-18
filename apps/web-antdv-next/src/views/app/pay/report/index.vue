<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Select, Table, Tag } from 'antdv-next';

import {
  downloadBlob,
  exportPayReport,
  getPayReportSummary,
} from '#/api/pay';

defineOptions({ name: 'PayReport' });

const loading = ref(false);
const startDate = ref('');
const endDate = ref('');
const summary = ref<any>({});
const byDay = shallowRef<any[]>([]);
const byWay = shallowRef<any[]>([]);
const byBiz = shallowRef<any[]>([]);
const byCategory = shallowRef<any[]>([]);

function money(value?: number) {
  return Number(value ?? 0).toFixed(2);
}

const payWayLabels: Record<string, string> = {
  offline: '线下支付',
  user_code: '付款码',
  afdian: '爱发电',
  wechat: '微信支付',
  alipay: '支付宝',
  other: '其他',
};
const bizLabels: Record<string, string> = {
  train_package: '培训课时',
  fee: '学杂费',
  other: '其他',
};
const categoryLabels: Record<string, string> = {
  rent: '房租',
  salary: '工资',
  teaching: '教学支出',
  office: '办公费用',
  marketing: '推广费用',
  equipment: '设备采购',
  other: '其他',
};

async function load() {
  loading.value = true;
  try {
    const res: any = await getPayReportSummary({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
    summary.value = res ?? {};
    byDay.value = res?.byDay ?? [];
    byWay.value = res?.byWay ?? [];
    byBiz.value = res?.byBiz ?? [];
    byCategory.value = res?.byCategory ?? [];
  } finally {
    loading.value = false;
  }
}

function setMonth() {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const format = (date: Date) => date.toISOString().slice(0, 10);
  startDate.value = format(first);
  endDate.value = format(now);
  load();
}

function setToday() {
  const today = new Date().toISOString().slice(0, 10);
  startDate.value = today;
  endDate.value = today;
  load();
}

async function exportData(type: string) {
  await downloadBlob(
    exportPayReport({
      type,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    }),
    `${type}.csv`,
  );
  message.success('导出完成');
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input v-model:value="startDate" type="date" style="width: 150px" />
      <span>至</span>
      <Input v-model:value="endDate" type="date" style="width: 150px" />
      <Button type="primary" @click="load">统计</Button>
      <Button @click="setMonth">本月</Button>
      <Button @click="setToday">今日</Button>
      <Select
        :options="[
          { label: '导出订单明细', value: 'orders' },
          { label: '导出收退款流水', value: 'payments' },
          { label: '导出支出明细', value: 'expenses' },
        ]"
        placeholder="导出报表"
        style="width: 160px"
        @change="exportData"
      />
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">实收合计</div>
        <div class="mt-1 text-xl font-bold text-green-600">￥{{ money(summary.paidAmount) }}</div>
        <div class="text-xs text-gray-400">已支付订单 {{ summary.orderCount ?? 0 }} 笔</div>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">退款合计</div>
        <div class="mt-1 text-xl font-bold text-orange-500">￥{{ money(summary.refundAmount) }}</div>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">支出合计</div>
        <div class="mt-1 text-xl font-bold text-red-500">￥{{ money(summary.expenseAmount) }}</div>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">净收入</div>
        <div class="mt-1 text-xl font-bold text-blue-600">￥{{ money(summary.netIncome) }}</div>
        <div class="text-xs text-gray-400">实收-退款</div>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">结余</div>
        <div class="mt-1 text-xl font-bold" :class="Number(summary.profit ?? 0) >= 0 ? 'text-green-600' : 'text-red-500'">
          ￥{{ money(summary.profit) }}
        </div>
        <div class="text-xs text-gray-400">实收-退款-支出</div>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="text-xs text-gray-500">待收款</div>
        <div class="mt-1 text-xl font-bold text-orange-500">￥{{ money(summary.pendingAmount) }}</div>
        <div class="text-xs text-gray-400">待支付/待确认 {{ summary.pendingCount ?? 0 }} 笔</div>
      </div>
    </div>

    <div class="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="mb-2 font-medium">按支付方式</div>
        <Table
          :data-source="byWay"
          :loading="loading"
          :pagination="false"
          size="small"
          :row-key="(r: any) => r.pay_way"
          :columns="[
            { title: '支付方式', dataIndex: 'pay_way' },
            { title: '笔数', dataIndex: 'pay_count' },
            { title: '金额', dataIndex: 'amount' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'pay_way'">
              <Tag>{{ payWayLabels[record.pay_way] ?? record.pay_way }}</Tag>
            </template>
            <template v-else-if="column.dataIndex === 'amount'">
              ￥{{ money(record.amount) }}
            </template>
          </template>
        </Table>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="mb-2 font-medium">按业务类型</div>
        <Table
          :data-source="byBiz"
          :loading="loading"
          :pagination="false"
          size="small"
          :row-key="(r: any) => r.biz_type"
          :columns="[
            { title: '业务类型', dataIndex: 'biz_type' },
            { title: '订单数', dataIndex: 'order_count' },
            { title: '金额', dataIndex: 'amount' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'biz_type'">
              <Tag>{{ bizLabels[record.biz_type] ?? record.biz_type }}</Tag>
            </template>
            <template v-else-if="column.dataIndex === 'amount'">
              ￥{{ money(record.amount) }}
            </template>
          </template>
        </Table>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="mb-2 font-medium">支出分类</div>
        <Table
          :data-source="byCategory"
          :loading="loading"
          :pagination="false"
          size="small"
          :row-key="(r: any) => r.category"
          :columns="[
            { title: '分类', dataIndex: 'category' },
            { title: '笔数', dataIndex: 'item_count' },
            { title: '金额', dataIndex: 'amount' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'category'">
              <Tag>{{ categoryLabels[record.category] ?? record.category }}</Tag>
            </template>
            <template v-else-if="column.dataIndex === 'amount'">
              ￥{{ money(record.amount) }}
            </template>
          </template>
        </Table>
      </div>
      <div class="rounded-lg border border-gray-100 bg-white p-3">
        <div class="mb-2 font-medium">每日收支</div>
        <Table
          :data-source="byDay"
          :loading="loading"
          :pagination="false"
          size="small"
          :row-key="(r: any) => r.day"
          :columns="[
            { title: '日期', dataIndex: 'day' },
            { title: '收款', dataIndex: 'income' },
            { title: '退款', dataIndex: 'refund' },
            { title: '支出', dataIndex: 'expense' },
          ]"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'income'">
              <span class="text-green-600">￥{{ money(record.income) }}</span>
            </template>
            <template v-else-if="column.dataIndex === 'refund'">
              <span class="text-orange-500">￥{{ money(record.refund) }}</span>
            </template>
            <template v-else-if="column.dataIndex === 'expense'">
              <span class="text-red-500">￥{{ money(record.expense) }}</span>
            </template>
          </template>
        </Table>
      </div>
    </div>
  </Page>
</template>
