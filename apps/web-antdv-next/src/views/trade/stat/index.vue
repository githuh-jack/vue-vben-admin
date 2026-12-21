<script lang="ts" setup>
import { computed, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Table, Tag } from 'antdv-next';

import type { TradeApi } from '#/api/trade';

import { getTradeOverview } from '#/api/trade';

import { fmtDateTime, money, num, ORDER_STATUS } from '../shared';

defineOptions({ name: 'TradeStat' });

const overview = ref<TradeApi.Overview>({});
const loading = ref(false);

const metrics = computed(() => overview.value.metrics || {});

const orderColumns = [
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '买家', dataIndex: 'customerName', width: 100 },
  { title: '商品', dataIndex: 'goodsName', width: 150, ellipsis: true },
  { align: 'right' as const, title: '金额', dataIndex: 'totalAmount', width: 110 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '时间', dataIndex: 'sys001', width: 150 },
];

const goodsColumns = [
  { title: '商品名称', dataIndex: 'name', width: 180, ellipsis: true },
  { align: 'right' as const, title: '售价', dataIndex: 'price', width: 110 },
  { align: 'right' as const, title: '销量', dataIndex: 'sales', width: 90 },
  { align: 'right' as const, title: '库存', dataIndex: 'stock', width: 90 },
];

const maxTrend = computed(() => {
  const values = (overview.value.trend || []).map((item) => num(item.amount));
  return Math.max(...values, 1);
});

async function loadData() {
  loading.value = true;
  try {
    overview.value = ((await getTradeOverview()) as any) || {};
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div class="text-lg font-medium">网上交易概览</div>
      <Button @click="loadData">刷新数据</Button>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div class="rounded-xl border border-border border-l-4 border-l-success bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">累计交易额</div>
        <div class="mt-1 text-2xl font-semibold">{{ money(metrics.totalPayAmount) }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          退款 {{ money(metrics.totalRefundAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-success bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">今日交易额</div>
        <div class="mt-1 text-2xl font-semibold">{{ money(metrics.todayPayAmount) }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          今日订单 {{ metrics.todayOrderCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-warning bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">待支付订单</div>
        <div class="mt-1 text-2xl font-semibold">{{ metrics.pendingPayCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          待发货 {{ metrics.toShipCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">商品总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ metrics.goodsCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          上架 {{ metrics.onSaleGoodsCount ?? 0 }}　低库存 {{ metrics.lowStockCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">买家总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ metrics.customerCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          累计订单 {{ metrics.totalOrderCount ?? 0 }}
        </div>
      </div>
    </div>

    <div class="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div class="mb-3 font-medium">近7日交易额</div>
      <div class="flex items-end gap-3">
        <div
          v-for="item in overview.trend || []"
          :key="item.date"
          class="flex flex-1 flex-col items-center gap-2"
        >
          <div class="text-xs text-muted-foreground">{{ money(item.amount) }}</div>
          <div
            class="w-full rounded-t bg-primary/70"
            :style="{
              height: `${Math.max((num(item.amount) / maxTrend) * 120, 4)}px`,
            }"
          ></div>
          <div class="text-xs text-muted-foreground">{{ item.date.slice(5) }}</div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 font-medium">最新交易订单</div>
        <Table
          :columns="orderColumns"
          :data-source="overview.recentOrders || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'totalAmount'">
              {{ money(record.totalAmount) }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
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
        <div class="mb-3 font-medium">热销商品</div>
        <Table
          :columns="goodsColumns"
          :data-source="overview.topGoods || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'price'">
              {{ money(record.price) }}
            </template>
          </template>
        </Table>
      </div>
    </div>
  </Page>
</template>
