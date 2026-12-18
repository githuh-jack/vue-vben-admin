<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import { getFeedbackAdminList, handleFeedback } from '#/api/biz';

defineOptions({ name: 'BizFeedback' });

const loading = ref(false);
const list = shallowRef<BizAdminApi.Feedback[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});
const total = ref(0);

// 处理弹窗
const handleVisible = ref(false);
const saving = ref(false);
const current = ref<BizAdminApi.Feedback | null>(null);
const form = ref({ reply: '', coinAmount: 0 });

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '用户', dataIndex: 'userName', key: 'userName', width: 120 },
  { title: '反馈内容', dataIndex: 'content', key: 'content', width: 260 },
  { title: '联系方式', dataIndex: 'contact', key: 'contact', width: 130 },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 90,
  },
  { title: '赠送铜钱', key: 'gift', width: 100 },
  { title: '回复', dataIndex: 'reply', key: 'reply', width: 220 },
  { title: '反馈时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '处理时间', dataIndex: 'handleTime', key: 'handleTime', width: 170 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

const statusOptions = [
  { label: '待处理', value: 0 },
  { label: '已处理', value: 1 },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getFeedbackAdminList({ ...query });
    list.value = res?.list ?? res?.items ?? res ?? [];
    total.value = res?.total ?? list.value.length;
  } catch {
    message.error('加载反馈列表失败');
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  load();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  load();
}

function openHandle(record: BizAdminApi.Feedback) {
  current.value = record;
  form.value = { reply: '', coinAmount: 0 };
  handleVisible.value = true;
}

async function submitHandle() {
  if (!current.value?.id) return;
  saving.value = true;
  try {
    const res: any = await handleFeedback(current.value.id, {
      reply: form.value.reply.trim(),
      coinAmount: form.value.coinAmount || 0,
    });
    message.success(res ?? '处理成功');
    handleVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="编号/笔名/内容"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="statusOptions"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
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
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1400 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'content'">
          <span :title="record.content">
            {{ record.content?.length > 40 ? record.content.slice(0, 40) + '…' : record.content }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'warning'">
            {{ record.status === 1 ? '已处理' : '待处理' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'gift'">
          <span v-if="record.coinAmount > 0" class="text-amber-600">
            铜钱×{{ record.coinAmount }}
          </span>
          <span v-else>—</span>
        </template>
        <template v-else-if="column.key === 'reply'">
          <span :title="record.reply">
            {{ record.reply ? (record.reply.length > 30 ? record.reply.slice(0, 30) + '…' : record.reply) : '—' }}
          </span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status === 0"
            size="small"
            type="link"
            @click="openHandle(record)"
          >
            处理
          </Button>
          <span v-else class="text-gray-400">已处理</span>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="handleVisible"
      :confirm-loading="saving"
      ok-text="确认处理"
      title="处理反馈"
      @ok="submitHandle"
    >
      <div v-if="current" class="mb-3 rounded bg-gray-50 p-3 text-sm">
        <div class="mb-1 text-gray-500">
          {{ current.userName || '未知用户' }}（编号 {{ current.userNo ?? '—' }}）
          <span v-if="current.contact" class="ml-2">联系方式：{{ current.contact }}</span>
        </div>
        <div>{{ current.content }}</div>
      </div>
      <Form layout="vertical" class="pt-2">
        <FormItem label="处理回复(将随系统邮件发送)">
          <TextArea
            v-model:value="form.reply"
            :maxlength="1000"
            :rows="4"
            placeholder="填写给反馈人的回复内容"
            show-count
          />
        </FormItem>
        <FormItem help="大于0时以系统邮件发送给反馈人，在信箱领取">
          <InputNumber
            v-model:value="form.coinAmount"
            :min="0"
            :precision="0"
            placeholder="赠送铜钱数(0=不赠送)"
            style="width: 100%"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
