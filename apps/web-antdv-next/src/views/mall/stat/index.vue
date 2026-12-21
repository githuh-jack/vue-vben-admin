<script lang="ts" setup>
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Select, Table, Tag } from 'antdv-next';

import {
  getMallStatOverview,
  getMallStatTrend,
} from '#/api/mall';

import { fmtDateTime, ORDER_STATUS } from '../shared';

defineOptions({ name: 'MallStat' });

const summary = ref<Record<string, any>>({});
const trend = shallowRef<any[]>([]);
const trendDays = ref(7);
const loading = ref(false);

const trendColumns = [
  { title: '日期', dataIndex: 'statDate', width: 160 },
  { title: '兑换订单数', dataIndex: 'orderCount', width: 140 },
  { title: '消耗积分', dataIndex: 'totalPoints', width: 140 },
];

const orderColumns = [
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '会员', dataIndex: 'memberName', width: 110 },
  { title: '商品', dataIndex: 'goodsName', width: 160, ellipsis: true },
  { title: '积分', dataIndex: 'totalPoints', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '时间', dataIndex: 'sys001', width: 160 },
];

const goodsColumns = [
  { title: '商品名称', dataIndex: 'name', width: 180, ellipsis: true },
  { title: '所需积分', dataIndex: 'points', width: 110 },
  { title: '库存', dataIndex: 'stock', width: 90 },
  { title: '已兑换', dataIndex: 'exchanged', width: 100 },
];

async function loadSummary() {
  summary.value = (await getMallStatOverview()) || {};
}

async function loadTrend() {
  trend.value = (await getMallStatTrend(trendDays.value)) || [];
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.all([loadSummary(), loadTrend()]);
  } finally {
    loading.value = false;
  }
}

function changeDays(days: number) {
  trendDays.value = days;
  loadTrend();
}

onMounted(loadAll);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div class="text-lg font-medium">积分商城概览</div>
      <Button @click="loadAll">刷新数据</Button>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">商品总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.goodsCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          上架 {{ summary.onSaleCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">会员总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.memberCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          会员积分 {{ summary.totalMemberPoints ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">兑换订单</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.orderCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          已完成 {{ summary.completedCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-warning bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">待发货订单</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.pendingShipCount ?? 0 }}</div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-success bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">今日兑换</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.todayOrderCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          消耗 {{ summary.todayUsedPoints ?? 0 }} 积分
        </div>
      </div>
    </div>

    <div class="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div class="mb-3 flex items-center justify-between">
        <div class="font-medium">兑换趋势</div>
        <Select
          :value="trendDays"
          :options="[
            { label: '近7天', value: 7 },
            { label: '近30天', value: 30 },
            { label: '近90天', value: 90 },
          ]"
          style="width: 120px"
          @change="changeDays"
        />
      </div>
      <Table
        :columns="trendColumns"
        :data-source="trend"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.statDate"
        size="small"
      />
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 font-medium">最新兑换订单</div>
        <Table
          :columns="orderColumns"
          :data-source="summary.recentOrders || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="ORDER_STATUS[record.status]?.color">
                {{ ORDER_STATUS[record.status]?.label }}
              </Tag>
            </template>
            <template v-else-if="column.dataIndex === 'sys001'">
              {{ fmtDateTime(record.sys001) }}
            </template>
          </template>
        </Table>
      </div>

      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 font-medium">热门兑换商品</div>
        <Table
          :columns="goodsColumns"
          :data-source="summary.topGoods || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        />
      </div>
    </div>
  </Page>
</template>
