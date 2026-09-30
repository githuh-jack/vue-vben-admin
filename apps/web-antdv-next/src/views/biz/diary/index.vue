<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Modal, Table, Tag } from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import { getDiaryAdminList, markDiaryAbnormal } from '#/api/biz';

defineOptions({ name: 'BizDiary' });

const dataList = shallowRef<BizAdminApi.Diary[]>([]);
const loading = ref(false);
const total = ref(0);
const detailVisible = ref(false);
const detailData = shallowRef<BizAdminApi.Diary>({});

const query = reactive({
  page: 1,
  limit: 10,
  keyWord: '',
});

const columns = [
  { title: '作者', dataIndex: 'userName', key: 'userName', width: 160 },
  { title: '天气', dataIndex: 'weather', key: 'weather', width: 80 },
  { title: '心情', dataIndex: 'mood', key: 'mood', width: 80 },
  { title: '日期', dataIndex: 'writeDate', key: 'writeDate', width: 120 },
  { title: '内容', dataIndex: 'content', key: 'content', ellipsis: true },
  { title: '可见性', dataIndex: 'isPublic', key: 'isPublic', width: 90 },
  { title: '异常', dataIndex: 'abnormal', key: 'abnormal', width: 90 },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 170, fixed: 'right' as const },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getDiaryAdminList({ ...query });
    dataList.value = res?.list ?? res?.items ?? res ?? [];
    total.value = res?.total ?? dataList.value.length;
  } catch {
    message.error('加载日记列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyWord = '';
  handleSearch();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function viewDetail(record: BizAdminApi.Diary) {
  detailData.value = record;
  detailVisible.value = true;
}

async function toggleAbnormal(record: BizAdminApi.Diary) {
  const target = record.abnormal === 1 ? 0 : 1;
  try {
    await markDiaryAbnormal(record.id as number, target);
    message.success(target === 1 ? '已标记异常' : '已取消异常');
    await loadData();
  } catch {
    message.error('操作失败');
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyWord"
        allow-clear
        placeholder="关键字(标题/内容)"
        style="width: 220px"
        @press-enter="handleSearch"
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
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'userName'">
          {{ record.userName }} · {{ record.userNo }}
        </template>
        <template v-else-if="column.dataIndex === 'isPublic'">
          <Tag :color="record.isPublic === 1 ? 'green' : 'default'">
            {{ record.isPublic === 1 ? '公开' : '私密' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'abnormal'">
          <Tag :color="record.abnormal === 1 ? 'red' : 'default'">
            {{ record.abnormal === 1 ? '异常' : '正常' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button type="link" size="small" @click="viewDetail(record)">
            查看
          </Button>
          <Button
            :type="record.abnormal === 1 ? 'link' : 'link'"
            :danger="record.abnormal !== 1"
            size="small"
            @click="toggleAbnormal(record)"
          >
            {{ record.abnormal === 1 ? '取消异常' : '标记异常' }}
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="detailVisible"
      title="日记详情"
      width="640px"
      :footer="null"
    >
      <div class="space-y-2">
        <p>
          <b>作者：</b>{{ detailData.userName }} · {{ detailData.userNo }}
        </p>
        <p>
          <b>可见性：</b>
          <Tag :color="detailData.isPublic === 1 ? 'green' : 'default'">
            {{ detailData.isPublic === 1 ? '公开' : '私密' }}
          </Tag>
          <b class="ml-2">异常：</b>
          <Tag :color="detailData.abnormal === 1 ? 'red' : 'default'">
            {{ detailData.abnormal === 1 ? '异常' : '正常' }}
          </Tag>
        </p>
        <p><b>日期：</b>{{ detailData.writeDate }}</p>
        <p><b>天气：</b>{{ detailData.weather || '—' }}</p>
        <p><b>心情：</b>{{ detailData.mood || '—' }}</p>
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
