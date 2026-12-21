<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, Select, Table, Tag } from 'antdv-next';

import type { MallApi } from '#/api/mall';

import { getMallPointsLogPage } from '#/api/mall';

import { fmtDateTime, signedNum } from '../shared';

defineOptions({ name: 'MallPointsLog' });

const loading = ref(false);
const list = shallowRef<MallApi.PointsLog[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  bizType: undefined as string | undefined,
});

const columns = [
  { title: '会员', dataIndex: 'memberName', width: 120 },
  { title: '变动积分', dataIndex: 'changePoints', width: 110 },
  { title: '变动前', dataIndex: 'beforePoints', width: 100 },
  { title: '变动后', dataIndex: 'afterPoints', width: 100 },
  { title: '业务类型', dataIndex: 'bizType', width: 110 },
  { title: '关联单号', dataIndex: 'bizNo', width: 190 },
  { title: '说明', dataIndex: 'remark', ellipsis: true },
  { title: '操作人', dataIndex: 'operator', width: 110 },
  { title: '时间', dataIndex: 'sys001', width: 160 },
];

const bizTypeColor: Record<string, string> = {
  兑换: 'orange',
  调整: 'blue',
  取消返还: 'green',
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMallPointsLogPage({ ...query });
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
  query.bizType = undefined;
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
        placeholder="会员 / 单号 / 说明"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.bizType"
        :options="[
          { label: '兑换', value: '兑换' },
          { label: '调整', value: '调整' },
          { label: '取消返还', value: '取消返还' },
        ]"
        allow-clear
        placeholder="业务类型"
        style="width: 140px"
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
        <template v-if="column.dataIndex === 'changePoints'">
          <span
            class="font-medium"
            :class="Number(record.changePoints) > 0 ? 'text-green-600' : 'text-red-500'"
          >
            {{ signedNum(record.changePoints) }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'bizType'">
          <Tag :color="bizTypeColor[record.bizType] || 'default'">
            {{ record.bizType }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
      </template>
    </Table>
  </Page>
</template>
