<script lang="ts" setup>
import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Table, Tag } from 'antdv-next';

import { getPropertyStatOverview } from '#/api/property';

import { FEE_STATUS, fmtDateTime, money, REPAIR_STATUS } from '../shared';

defineOptions({ name: 'PropertyStat' });

const summary = ref<Record<string, any>>({});
const loading = ref(false);

const repairColumns = [
  { title: '报修单号', dataIndex: 'repairNo', width: 170 },
  { title: '业主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'buildingName', width: 120 },
  { title: '类型', dataIndex: 'repairType', width: 90 },
  { title: '标题', dataIndex: 'title', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '时间', dataIndex: 'sys001', width: 150 },
];

const feeColumns = [
  { title: '账单号', dataIndex: 'billNo', width: 170 },
  { title: '业主', dataIndex: 'ownerName', width: 100 },
  { title: '类型', dataIndex: 'feeType', width: 90 },
  { title: '金额', dataIndex: 'amount', width: 110 },
  { title: '账期', dataIndex: 'period', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
];

const roomTypeColumns = [
  { title: '房屋类型', dataIndex: 'roomType', width: 140 },
  { title: '数量', dataIndex: 'count', width: 100 },
];

async function loadData() {
  loading.value = true;
  try {
    summary.value = (await getPropertyStatOverview()) || {};
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div class="text-lg font-medium">物业管理概览</div>
      <Button @click="loadData">刷新数据</Button>
    </div>

    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">物业项目</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.projectCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          小区 {{ summary.residentialProjectCount ?? 0 }} / 写字楼 {{ summary.officeProjectCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">楼栋数量</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.buildingCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          房屋 {{ summary.roomCount ?? 0 }} 套
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">业主数量</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.ownerCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          已入住 {{ summary.occupiedCount ?? 0 }} / 空置 {{ summary.vacantCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-warning bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">待派单报修</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.pendingRepairCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          处理中 {{ summary.processingRepairCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-destructive bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">逾期账单</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.overdueFeeCount ?? 0 }}</div>
        <div class="mt-1 text-xs text-muted-foreground">
          待缴费 {{ summary.pendingFeeCount ?? 0 }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">本月应收</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ money(summary.monthBillAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">本月实收</div>
        <div class="mt-1 text-2xl font-semibold text-success">
          {{ money(summary.monthPaidAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">累计收缴率</div>
        <div class="mt-1 text-2xl font-semibold text-success">
          {{ summary.collectionRate ?? 0 }}%
        </div>
        <div class="mt-1 text-xs text-muted-foreground">
          本月 {{ summary.monthCollectionRate ?? 0 }}%
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">欠费率</div>
        <div class="mt-1 text-2xl font-semibold text-destructive">
          {{ summary.overdueRate ?? 0 }}%
        </div>
        <div class="mt-1 text-xs text-muted-foreground">
          欠费 {{ money(summary.outstandingAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">累计应收</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ money(summary.receivableAmount) }}
        </div>
        <div class="mt-1 text-xs text-muted-foreground">
          已收 {{ money(summary.receivedAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">累计退费</div>
        <div class="mt-1 text-2xl font-semibold">
          {{ money(summary.refundAmount) }}
        </div>
      </div>
      <div class="rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">今日访客</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.todayVisitorCount ?? 0 }}</div>
      </div>
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="text-sm text-muted-foreground">当前在访</div>
        <div class="mt-1 text-2xl font-semibold">{{ summary.visitingCount ?? 0 }}</div>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 flex items-center gap-2 font-medium">
          待处理报修
          <Tag color="orange">仅显示未完成</Tag>
        </div>
        <Table
          :columns="repairColumns"
          :data-source="summary.recentRepairs || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="REPAIR_STATUS[record.status]?.color">
                {{ REPAIR_STATUS[record.status]?.label }}
              </Tag>
            </template>
            <template v-else-if="column.dataIndex === 'sys001'">
              {{ fmtDateTime(record.sys001) }}
            </template>
          </template>
        </Table>
      </div>

      <div class="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div class="mb-3 flex items-center gap-2 font-medium">
          待缴/逾期账单
          <Tag color="red">需跟进</Tag>
        </div>
        <Table
          :columns="feeColumns"
          :data-source="summary.pendingFees || []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'amount'">
              {{ money(record.amount) }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="FEE_STATUS[record.status]?.color">
                {{ FEE_STATUS[record.status]?.label }}
              </Tag>
            </template>
          </template>
        </Table>
      </div>
    </div>

    <div class="mt-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div class="mb-3 font-medium">房屋类型分布</div>
      <Table
        :columns="roomTypeColumns"
        :data-source="summary.roomTypeStats || []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.roomType"
        size="small"
      />
    </div>
  </Page>
</template>
