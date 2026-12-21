<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import {
  getFeedbackAdminList,
  handleFeedback,
} from '#/api/biz';

defineOptions({ name: 'BizFeedback' });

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
  { label: '待处理', value: 0 },
  { label: '已处理', value: 1 },
];

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '用户', key: 'user', width: 150 },
  { title: '反馈内容', dataIndex: 'content', key: 'content', ellipsis: true },
  { title: '联系方式', dataIndex: 'contact', key: 'contact', width: 120 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '赠送铜钱', dataIndex: 'coinAmount', key: 'coinAmount', width: 100 },
  { title: '回复', dataIndex: 'reply', key: 'reply', width: 180, ellipsis: true },
  { title: '反馈时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '处理时间', dataIndex: 'handleTime', key: 'handleTime', width: 170 },
  { title: '操作', key: 'action', width: 90, fixed: 'right' as const },
];

const modalVisible = ref(false);
const submitting = ref(false);
const current = ref<any>(null);
const form = reactive({ reply: '', coinAmount: 0 });

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getFeedbackAdminList({ ...query });
    dataList.value = res?.items ?? res?.list ?? [];
    total.value = res?.total ?? 0;
  } catch {
    message.error('加载反馈列表失败');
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

function openHandle(record: any) {
  current.value = record;
  form.reply = '';
  form.coinAmount = 0;
  modalVisible.value = true;
}

async function handleSubmit() {
  if (!current.value) {
    return;
  }
  submitting.value = true;
  try {
    await handleFeedback(current.value.id, {
      reply: form.reply.trim(),
      coinAmount: form.coinAmount || 0,
    });
    message.success('处理成功');
    modalVisible.value = false;
    loadData();
  } catch {
    message.error('处理失败');
  } finally {
    submitting.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="编号 / 笔名 / 反馈内容"
        style="width: 220px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.status"
        allow-clear
        :options="statusOptions"
        placeholder="处理状态"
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
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1300 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'user'">
          {{ record.userName || '匿名' }}
          <span v-if="record.userNo" class="text-gray-400">
            · {{ record.userNo }}
          </span>
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'warning'">
            {{ record.status === 1 ? '已处理' : '待处理' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'coinAmount'">
          {{ record.coinAmount > 0 ? `铜钱×${record.coinAmount}` : '—' }}
        </template>
        <template v-else-if="column.key === 'reply'">
          {{ record.reply || '—' }}
        </template>
        <template v-else-if="column.key === 'handleTime'">
          {{ record.handleTime || '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status !== 1"
            type="link"
            size="small"
            @click="openHandle(record)"
          >
            处理
          </Button>
          <span v-else class="text-gray-400">已处理</span>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitting"
      title="处理反馈"
      width="620px"
      @ok="handleSubmit"
    >
      <div v-if="current" class="mb-4 rounded bg-gray-50 p-3">
        <div class="mb-1 text-sm text-gray-500">
          {{ current.userName || '未知用户' }}
          <span v-if="current.userNo">（编号 {{ current.userNo }}）</span>
          <span v-if="current.contact"> 联系方式：{{ current.contact }}</span>
        </div>
        <div class="whitespace-pre-wrap">{{ current.content }}</div>
      </div>
      <div class="mb-3">
        <div class="mb-1">处理回复</div>
        <Input.TextArea
          v-model:value="form.reply"
          :maxlength="1000"
          :rows="4"
          placeholder="将随系统邮件发送给反馈人"
          show-count
        />
      </div>
      <div>
        <div class="mb-1">赠送铜钱</div>
        <InputNumber
          v-model:value="form.coinAmount"
          :max="99999"
          :min="0"
          :precision="0"
          style="width: 180px"
        />
        <span class="ml-2 text-xs text-gray-400">
          大于0时随系统邮件赠送，反馈人在信箱领取
        </span>
      </div>
    </Modal>
  </Page>
</template>
