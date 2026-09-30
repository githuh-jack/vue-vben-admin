<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Select, Table, Tag } from 'antdv-next';

import { getStampAdminItems } from '#/api/biz';

defineOptions({ name: 'BizStampItems' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: undefined as string | undefined,
  status: undefined as number | undefined,
});

const statusOptions = [
  { label: '未使用', value: 1 },
  { label: '已使用', value: 2 },
];

const statusMap: Record<number, { color: string; text: string }> = {
  1: { color: 'processing', text: '未使用' },
  2: { color: 'default', text: '已使用' },
};

const columns = [
  { title: '邮票编码', dataIndex: 'code', key: 'code', width: 180 },
  { title: '邮票', dataIndex: 'stampName', key: 'stampName', width: 140 },
  {
    title: '归属人',
    key: 'owner',
    width: 180,
    customRender: ({ record }: any) =>
      `${record.userName || '匿名'}${record.userNo ? ` · ${record.userNo}` : ''}`,
  },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '使用时间', dataIndex: 'usedTime', key: 'usedTime', width: 170 },
  { title: '所用信件', dataIndex: 'letterTitle', key: 'letterTitle', ellipsis: true },
  { title: '获得时间', dataIndex: 'createTime', key: 'createTime', width: 170 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getStampAdminItems({ ...query });
    dataList.value = res?.list ?? res?.items ?? [];
    total.value = res?.total ?? dataList.value.length;
  } catch {
    message.error('加载邮票列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = undefined;
  query.status = undefined;
  handleSearch();
}

function handleTableChange(pagination: any) {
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
        placeholder="邮票编码 / 归属人笔名 / 编号"
        style="width: 220px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.status"
        allow-clear
        :options="statusOptions"
        placeholder="使用状态"
        style="width: 140px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="(record: any) => record.code || record.id"
      :scroll="{ x: 1200 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'usedTime'">
          {{ record.usedTime || '—' }}
        </template>
        <template v-else-if="column.dataIndex === 'letterTitle'">
          {{ record.letterTitle || '—' }}
        </template>
      </template>
    </Table>
  </Page>
</template>
