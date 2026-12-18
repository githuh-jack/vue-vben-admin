<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Table, Tag } from 'antdv-next';

import { exportTrOrders, getTrReportSummary } from '#/api/tr';

defineOptions({ name: 'TrReport' });

const loading = ref(false);
const startDate = ref('');
const endDate = ref('');
const data = shallowRef<any>(null);

const dayColumns = [
  { title: '日期', dataIndex: 'day', width: 130 },
  { title: '订单数', dataIndex: 'order_count', width: 100 },
  { title: '收款(元)', dataIndex: 'amount', width: 130 },
  { title: '退费(元)', dataIndex: 'refund_amount', width: 130 },
];

const courseColumns = [
  { title: '课程', dataIndex: 'course_name', width: 200 },
  { title: '订单数', dataIndex: 'order_count', width: 100 },
  { title: '收款(元)', dataIndex: 'amount', width: 130 },
  { title: '退费(元)', dataIndex: 'refund_amount', width: 130 },
];

const payTypeColumns = [
  { title: '支付方式', dataIndex: 'pay_type', width: 140 },
  { title: '订单数', dataIndex: 'order_count', width: 100 },
  { title: '收款(元)', dataIndex: 'amount', width: 130 },
];

const teacherColumns = [
  { title: '老师', dataIndex: 'teacher_name', width: 140 },
  { title: '消课次数', dataIndex: 'lesson_count', width: 110 },
  { title: '课时数', dataIndex: 'hours', width: 110 },
];

const payTypeText = (value: string) => {
  if (value === 'cash') return '现金';
  if (value === 'wechat') return '微信';
  if (value === 'alipay') return '支付宝';
  if (value === 'transfer') return '转账';
  return value || '未填写';
};

async function load() {
  loading.value = true;
  try {
    data.value = await getTrReportSummary({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
  } finally {
    loading.value = false;
  }
}

async function exportCsv() {
  const res: any = await exportTrOrders({
    startDate: startDate.value || undefined,
    endDate: endDate.value || undefined,
  });
  const blob = res instanceof Blob ? res : new Blob([res]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `订单明细_${startDate.value || '本月'}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  message.success('已导出');
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input v-model:value="startDate" placeholder="开始日期 yyyy-MM-dd" style="width: 180px" />
      <Input v-model:value="endDate" placeholder="结束日期 yyyy-MM-dd" style="width: 180px" />
      <Button type="primary" :loading="loading" @click="load">统计</Button>
      <Button @click="exportCsv">导出订单明细</Button>
    </div>

    <div class="mb-6 grid gap-3 md:grid-cols-4">
      <div class="rounded-xl border border-gray-200 p-4">
        <div class="text-xs text-gray-500">收款金额(元)</div>
        <div class="mt-1 text-xl font-semibold text-green-600">
          {{ Number(data?.paidAmount ?? 0).toFixed(2) }}
        </div>
      </div>
      <div class="rounded-xl border border-gray-200 p-4">
        <div class="text-xs text-gray-500">退费金额(元)</div>
        <div class="mt-1 text-xl font-semibold text-red-500">
          {{ Number(data?.refundAmount ?? 0).toFixed(2) }}
        </div>
      </div>
      <div class="rounded-xl border border-gray-200 p-4">
        <div class="text-xs text-gray-500">应收未收(元)</div>
        <div class="mt-1 text-xl font-semibold text-orange-500">
          {{ Number(data?.receivable ?? 0).toFixed(2) }}
        </div>
      </div>
      <div class="rounded-xl border border-gray-200 p-4">
        <div class="text-xs text-gray-500">已收费订单数</div>
        <div class="mt-1 text-xl font-semibold">{{ data?.orderCount ?? 0 }}</div>
      </div>
    </div>

    <div class="mb-6">
      <div class="mb-2 text-base font-medium">
        按日收款 <Tag color="blue">{{ data?.startDate }} ~ {{ data?.endDate }}</Tag>
      </div>
      <Table
        :columns="dayColumns"
        :data-source="data?.byDay ?? []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.day"
        size="small"
      />
    </div>

    <div class="mb-6">
      <div class="mb-2 text-base font-medium">按课程汇总</div>
      <Table
        :columns="courseColumns"
        :data-source="data?.byCourse ?? []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.course_name"
        size="small"
      />
    </div>

    <div class="mb-6">
      <div class="mb-2 text-base font-medium">老师课时统计</div>
      <Table
        :columns="teacherColumns"
        :data-source="data?.byTeacher ?? []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.teacher_name"
        size="small"
      />
    </div>

    <div>
      <div class="mb-2 text-base font-medium">按支付方式汇总</div>
      <Table
        :columns="payTypeColumns"
        :data-source="data?.byPayType ?? []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.pay_type"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'pay_type'">
            {{ payTypeText(record.pay_type) }}
          </template>
        </template>
      </Table>
    </div>
  </Page>
</template>
