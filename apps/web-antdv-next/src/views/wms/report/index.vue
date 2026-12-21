<script lang="ts" setup>
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Select, Table, Tag } from 'antdv-next';

import {
  getWmsReportByWarehouse,
  getWmsReportExpiring,
  getWmsReportLowStock,
  getWmsReportSummary,
  getWmsReportTrend,
} from '#/api/wms';

import { fmtDate, money, num } from '../shared';

defineOptions({ name: 'WmsReport' });

const summary = ref<Record<string, number>>({});
const trend = shallowRef<any[]>([]);
const byWarehouse = shallowRef<any[]>([]);
const lowStock = shallowRef<any[]>([]);
const expiring = shallowRef<any[]>([]);
const loading = ref(false);
const trendDays = ref(7);

const trendColumns = [
  { title: '日期', dataIndex: 'statDate', width: 140 },
  { title: '入库数量', dataIndex: 'inbound', width: 140, align: 'right' as const },
  { title: '出库数量', dataIndex: 'outbound', width: 140, align: 'right' as const },
];

const warehouseColumns = [
  { title: '仓库', dataIndex: 'name', width: 180 },
  { title: '编码', dataIndex: 'code', width: 120 },
  { title: '库存数量', dataIndex: 'qty', width: 120, align: 'right' as const },
  { title: '库存金额', dataIndex: 'value', width: 140, align: 'right' as const },
  { title: '物料数', dataIndex: 'itemCount', width: 100 },
  { title: '库位数', dataIndex: 'locationCount', width: 100 },
];

const lowStockColumns = [
  { title: '物料', dataIndex: 'name', width: 160 },
  { title: 'SKU', dataIndex: 'sku', width: 120 },
  { title: '安全库存', dataIndex: 'safetyStock', width: 110, align: 'right' as const },
  { title: '可用库存', dataIndex: 'available', width: 110, align: 'right' as const },
];

const expiringColumns = [
  { title: '物料', dataIndex: 'itemName', width: 160 },
  { title: '库位', dataIndex: 'locationCode', width: 100 },
  { title: '批次', dataIndex: 'batchNo', width: 110 },
  { title: '数量', dataIndex: 'qty', width: 90 },
  { title: '有效期', dataIndex: 'expiryDate', width: 120 },
];

async function loadSummary() {
  summary.value = (await getWmsReportSummary()) || {};
}

async function loadTrend() {
  trend.value = (await getWmsReportTrend(trendDays.value)) || [];
}

async function loadOthers() {
  const [warehouses, low, expire] = await Promise.all([
    getWmsReportByWarehouse(),
    getWmsReportLowStock(),
    getWmsReportExpiring(),
  ]);
  byWarehouse.value = warehouses || [];
  lowStock.value = low || [];
  expiring.value = expire || [];
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.all([loadSummary(), loadTrend(), loadOthers()]);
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
      <div class="text-lg font-medium">仓储经营概览</div>
      <Button @click="loadAll">刷新数据</Button>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">启用仓库</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ summary.warehouseCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">物料种类</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ summary.itemCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">库存总量</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ num(summary.stockQty) }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">库存金额</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ money(summary.stockValue) }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">今日入库</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ num(summary.todayInboundQty) }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-success bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">今日出库</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ num(summary.todayOutboundQty) }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-warning bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">低于安全库存</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ summary.lowStockCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-destructive bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">90天内到期批次</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ summary.expiringCount ?? 0 }}
        </div>
      </div>
    </div>

    <div class="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div class="mb-3 flex items-center justify-between">
        <div class="font-medium">出入库趋势</div>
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

    <div class="mb-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div class="mb-3 font-medium">仓库库存分布</div>
      <Table
        :columns="warehouseColumns"
        :data-source="byWarehouse"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'qty'">
            {{ num(record.qty) }}
          </template>
          <template v-else-if="column.dataIndex === 'value'">
            {{ money(record.value) }}
          </template>
        </template>
      </Table>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 flex items-center gap-2 font-medium">
          库存预警
          <Tag color="orange">低于安全库存</Tag>
        </div>
        <Table
          :columns="lowStockColumns"
          :data-source="lowStock"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'available'">
              <span class="text-warning">{{ num(record.available) }}</span>
            </template>
          </template>
        </Table>
      </div>

      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 flex items-center gap-2 font-medium">
          效期预警
          <Tag color="red">90天内到期</Tag>
        </div>
        <Table
          :columns="expiringColumns"
          :data-source="expiring"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'expiryDate'">
              {{ fmtDate(record.expiryDate) }}
            </template>
          </template>
        </Table>
      </div>
    </div>
  </Page>
</template>
