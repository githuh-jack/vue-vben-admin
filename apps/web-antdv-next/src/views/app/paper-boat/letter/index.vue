<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Modal, Table, Tag } from 'antdv-next';

import { getPaperBoatLetterList } from '#/api/system/paperBoat';

defineOptions({ name: 'PaperBoatLetter' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
});
const detailVisible = ref(false);
const detailData = shallowRef<any>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  {
    title: '发信人',
    key: 'sender',
    width: 160,
    customRender: ({ record }: any) =>
      `${record.sender_name || '匿名'}${record.sender_no ? ` · ${record.sender_no}` : ''}`,
  },
  {
    title: '收信人',
    key: 'receiver',
    width: 160,
    customRender: ({ record }: any) =>
      record.receiver_name
        ? `${record.receiver_name}${record.receiver_no ? ` · ${record.receiver_no}` : ''}`
        : record.receiver_address || '未指定收件人',
  },
  { title: '标题', dataIndex: 'title', ellipsis: true },
  { title: '内容', dataIndex: 'content', ellipsis: true },
  { title: '类型', dataIndex: 'is_public', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '发送时间', dataIndex: 'send_time', width: 170 },
  { title: '到达时间', dataIndex: 'arrival_time', width: 170 },
  { title: '操作', key: 'action', width: 80, fixed: 'right' as const },
];

const statusMap: Record<number, { color: string; text: string }> = {
  0: { color: 'default', text: '草稿' },
  1: { color: 'processing', text: '已发送' },
  2: { color: 'success', text: '已读' },
  3: { color: 'error', text: '已删除' },
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPaperBoatLetterList({ ...query });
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

function viewDetail(record: any) {
  detailData.value = record;
  detailVisible.value = true;
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="发信人笔名 / 编号"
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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'is_public'">
          <Tag :color="record.is_public === 1 ? 'blue' : 'default'">
            {{ record.is_public === 1 ? '广场信' : '私人信' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="viewDetail(record)">
            查看
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="detailVisible"
      title="信件详情"
      width="640px"
      :footer="null"
    >
      <div class="space-y-2">
        <p><b>标题：</b>{{ detailData.title || '(无标题)' }}</p>
        <p>
          <b>发信人：</b>{{ detailData.sender_name || '匿名' }}
          <span v-if="detailData.sender_no">（编号 {{ detailData.sender_no }}）</span>
        </p>
        <p>
          <b>收信人：</b>
          <template v-if="detailData.receiver_name">
            {{ detailData.receiver_name }}
            <span v-if="detailData.receiver_no">（编号 {{ detailData.receiver_no }}）</span>
          </template>
          <template v-else>{{ detailData.receiver_address || '未指定收件人' }}</template>
        </p>
        <p>
          <b>类型：</b>
          <Tag :color="detailData.is_public === 1 ? 'blue' : 'default'">
            {{ detailData.is_public === 1 ? '广场信' : '私人信' }}
          </Tag>
        </p>
        <p>
          <b>状态：</b>
          <Tag :color="statusMap[detailData.status]?.color || 'default'">
            {{ statusMap[detailData.status]?.text || detailData.status }}
          </Tag>
        </p>
        <p><b>发送时间：</b>{{ detailData.send_time || '—' }}</p>
        <p><b>到达时间：</b>{{ detailData.arrival_time || '—' }}</p>
        <p><b>阅读时间：</b>{{ detailData.read_time || '—' }}</p>
        <div>
          <b>正文：</b>
          <div class="mt-1 whitespace-pre-wrap rounded bg-gray-50 p-3">
            {{ detailData.content }}
          </div>
        </div>
      </div>
    </Modal>
  </Page>
</template>
