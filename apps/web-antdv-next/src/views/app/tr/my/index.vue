<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Empty, Table, Tag } from 'antdv-next';

import type { TrApi } from '#/api/tr';
import {
  getTrMyEnrolls,
  getTrMyLessonLogs,
  getTrMyOrders,
} from '#/api/tr';

defineOptions({ name: 'TrMy' });

const enrolls = shallowRef<TrApi.Enroll[]>([]);
const orders = shallowRef<TrApi.Order[]>([]);
const logs = shallowRef<TrApi.LessonLog[]>([]);
const loading = ref(false);
const errorText = ref('');

const enrollColumns = [
  { title: '班级', dataIndex: 'className', width: 170 },
  { title: '课程', dataIndex: 'courseName', width: 170 },
  { title: '总课时', dataIndex: 'totalLessons', width: 90 },
  { title: '已消课', dataIndex: 'usedLessons', width: 90 },
  { title: '剩余课时', dataIndex: 'remainLessons', width: 110 },
  { title: '状态', dataIndex: 'status', width: 90 },
];

const orderColumns = [
  { title: '订单号', dataIndex: 'orderNo', width: 200 },
  { title: '课程', dataIndex: 'courseName', width: 170 },
  { title: '金额(元)', dataIndex: 'amount', width: 110 },
  { title: '状态', dataIndex: 'payStatus', width: 100 },
  { title: '缴费时间', dataIndex: 'payTime', width: 180 },
];

const logColumns = [
  { title: '班级', dataIndex: 'className', width: 160 },
  { title: '类型', dataIndex: 'changeType', width: 110 },
  { title: '变动', dataIndex: 'delta', width: 90 },
  { title: '剩余课时', dataIndex: 'balanceAfter', width: 100 },
  { title: '时间', dataIndex: 'sys001', width: 180 },
];

const changeTypeText = (type?: number) => {
  if (type === 1) return '报名发放';
  if (type === 2) return '消课';
  if (type === 3) return '退费扣减';
  if (type === 4) return '赠送';
  return '人工调整';
};

async function load() {
  loading.value = true;
  errorText.value = '';
  try {
    const [enrollRes, orderRes, logRes] = await Promise.all([
      getTrMyEnrolls(),
      getTrMyOrders(),
      getTrMyLessonLogs(),
    ]);
    enrolls.value = enrollRes ?? [];
    orders.value = orderRes ?? [];
    logs.value = logRes ?? [];
  } catch {
    errorText.value = '仅学员账号可查看我的课时';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page>
    <div v-if="errorText" class="mb-3 text-sm text-gray-500">{{ errorText }}</div>
    <div v-if="loading" class="text-sm text-gray-500">加载中...</div>
    <template v-else>
      <div class="mb-6">
        <div class="mb-2 text-base font-medium">我的课程与课时</div>
        <Table
          v-if="enrolls.length > 0"
          :columns="enrollColumns"
          :data-source="enrolls"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 0 ? 'red' : record.status === 1 ? 'green' : record.status === 2 ? 'orange' : 'default'">
                {{ record.status === 0 ? '待缴费' : record.status === 1 ? '在读' : record.status === 2 ? '停课' : '已结课' }}
              </Tag>
            </template>
            <template v-else-if="column.dataIndex === 'remainLessons'">
              <span class="font-medium">{{ record.remainLessons ?? 0 }}</span>
            </template>
          </template>
        </Table>
        <Empty v-else description="暂无报名记录" />
      </div>

      <div class="mb-6">
        <div class="mb-2 text-base font-medium">我的订单</div>
        <Table
          v-if="orders.length > 0"
          :columns="orderColumns"
          :data-source="orders"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'amount'">
              {{ Number(record.amount ?? 0).toFixed(2) }}
            </template>
            <template v-else-if="column.dataIndex === 'payStatus'">
              <Tag
                :color="record.payStatus === 1 ? 'green' : record.payStatus === 2 ? 'orange' : 'red'"
              >
                {{ record.payStatus === 1 ? '已支付' : record.payStatus === 2 ? '已退款' : '待支付' }}
              </Tag>
            </template>
          </template>
        </Table>
        <Empty v-else description="暂无订单" />
      </div>

      <div>
        <div class="mb-2 text-base font-medium">课时流水</div>
        <Table
          v-if="logs.length > 0"
          :columns="logColumns"
          :data-source="logs"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'changeType'">
              {{ changeTypeText(record.changeType) }}
            </template>
            <template v-else-if="column.dataIndex === 'delta'">
              <span :class="record.delta > 0 ? 'text-green-600' : 'text-red-500'">
                {{ record.delta > 0 ? `+${record.delta}` : record.delta }}
              </span>
            </template>
          </template>
        </Table>
        <Empty v-else description="暂无课时流水" />
      </div>
    </template>
  </Page>
</template>
