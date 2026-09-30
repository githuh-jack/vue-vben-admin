<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Table } from 'antdv-next';

import { getPaperBoatCoinList } from '#/api/system/paperBoat';

defineOptions({ name: 'PaperBoatCoin' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '编号', dataIndex: 'user_no', width: 100 },
  { title: '用户', dataIndex: 'user_name', width: 120 },
  { title: '变动类型', dataIndex: 'log_type', width: 120 },
  { title: '变动数量', dataIndex: 'change_amount', width: 100 },
  { title: '变动后余额', dataIndex: 'balance_after', width: 110 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '创建时间', dataIndex: 'sys001', width: 170 },
];

const logTypeMap: Record<string, string> = {
  register: '注册奖励',
  reward: '奖励',
  shop: '商店购买',
  mail: '系统邮件',
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPaperBoatCoinList({ ...query });
    dataList.value = res?.list ?? res?.items ?? [];
    total.value = res?.total ?? 0;
  } catch (error) {
    console.error(error);
    message.error('加载失败(需先在应用管理执行"初始化相关表")');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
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
        placeholder="笔名 / 编号"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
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
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1000 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'log_type'">
          {{ logTypeMap[record.log_type] || record.log_type }}
        </template>
        <template v-else-if="column.dataIndex === 'change_amount'">
          <span
            :style="{
              color: record.change_amount >= 0 ? '#52c41a' : '#f5222d',
              fontWeight: 600,
            }"
          >
            {{ record.change_amount >= 0 ? '+' : '' }}{{ record.change_amount }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'user_no'">
          {{ record.user_no ?? '—' }}
        </template>
      </template>
    </Table>
  </Page>
</template>
