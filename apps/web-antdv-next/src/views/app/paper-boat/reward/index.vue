<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Table } from 'antdv-next';

import { getPaperBoatRewardList } from '#/api/system/paperBoat';

defineOptions({ name: 'PaperBoatReward' });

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
  { title: '奖励类型', dataIndex: 'reward_type', width: 120 },
  { title: '奖励说明', dataIndex: 'remark', ellipsis: true },
  { title: '奖励铜钱(文)', dataIndex: 'reward_coins', width: 120 },
  { title: '奖励日期', dataIndex: 'reward_date', width: 170 },
];

const rewardTypeMap: Record<string, string> = {
  register: '注册奖励',
  reward: '每日奖励',
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPaperBoatRewardList({ ...query });
    dataList.value = res?.list ?? res?.items ?? [];
    total.value = res?.total ?? 0;
  } catch (error) {
    console.error(error);
    message.error('加载失败');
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
      :scroll="{ x: 900 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'reward_type'">
          {{ rewardTypeMap[record.reward_type] || record.reward_type }}
        </template>
        <template v-else-if="column.dataIndex === 'reward_coins'">
          <span style="color: #52c41a; font-weight: 600">
            +{{ record.reward_coins }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'user_no'">
          {{ record.user_no ?? '—' }}
        </template>
      </template>
    </Table>
  </Page>
</template>
