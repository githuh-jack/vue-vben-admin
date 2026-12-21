<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, Select, Table, Tag } from 'antdv-next';

import type { TradeApi } from '#/api/trade';

import { getTradeFlowPage } from '#/api/trade';

import { fmtDateTime, money, num } from '../shared';

defineOptions({ name: 'TradeFlow' });

const loading = ref(false);
const list = shallowRef<TradeApi.Flow[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  flowType: undefined as string | undefined,
});

const columns = [
  { title: '流水号', dataIndex: 'id', width: 90 },
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '买家', dataIndex: 'customerName', width: 110 },
  { title: '类型', dataIndex: 'flowType', width: 100 },
  { align: 'right' as const, title: '金额', dataIndex: 'amount', width: 130 },
  { title: '支付方式', dataIndex: 'payMethod', width: 120 },
  { title: '操作人', dataIndex: 'operator', width: 110 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '时间', dataIndex: 'sys001', width: 160 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getTradeFlowPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.flowType = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="订单号 / 买家"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.flowType"
        :options="[
          { label: '支付', value: '支付' },
          { label: '退款', value: '退款' },
        ]"
        allow-clear
        placeholder="流水类型"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1150 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'flowType'">
          <Tag :color="record.flowType === '退款' ? 'red' : 'green'">
            {{ record.flowType }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          <b :class="num(record.amount) < 0 ? 'text-red-500' : 'text-green-500'">
            {{ money(record.amount) }}
          </b>
        </template>
        <template v-else-if="column.dataIndex === 'remark'">
          {{ record.remark || '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
      </template>
    </Table>
  </Page>
</template>
