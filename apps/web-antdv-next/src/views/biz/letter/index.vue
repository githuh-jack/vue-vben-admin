<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import { getLetterAdminList, markLetterAbnormal, returnLetter } from '#/api/biz';

defineOptions({ name: 'BizLetter' });

const dataList = shallowRef<BizAdminApi.Letter[]>([]);
const loading = ref(false);
const total = ref(0);
const detailVisible = ref(false);
const detailData = shallowRef<BizAdminApi.Letter>({});

const query = reactive({
  page: 1,
  limit: 10,
  keyword: undefined as string | undefined,
});

// 退回弹窗
const returnVisible = ref(false);
const returning = ref(false);
const returnTarget = shallowRef<BizAdminApi.Letter>({});
const returnReason = ref('审核不合格');
const returnReasonOptions = [
  { label: '审核不合格', value: '审核不合格' },
  { label: '未找到指定的用户', value: '未找到指定的用户' },
  { label: '对方拒收', value: '对方拒收' },
];

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  {
    title: '发件人',
    key: 'sender',
    width: 160,
    customRender: ({ record }: any) =>
      `${record.senderName || '匿名'}${record.senderNo ? ` · ${record.senderNo}` : ''}`,
  },
  {
    title: '收件人',
    key: 'receiver',
    width: 160,
    customRender: ({ record }: any) =>
      record.receiverName
        ? `${record.receiverName}${record.receiverNo ? ` · ${record.receiverNo}` : ''}`
        : record.receiverAddress || '未指定收件人',
  },
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '邮票', dataIndex: 'stampName', key: 'stampName', width: 100 },
  { title: '信纸', dataIndex: 'envelopeName', key: 'envelopeName', width: 100 },
  { title: '发送时间', dataIndex: 'sendTime', key: 'sendTime', width: 170 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '退回原因', dataIndex: 'returnReason', key: 'returnReason', width: 130 },
  { title: '异常', dataIndex: 'abnormal', key: 'abnormal', width: 90 },
  { title: '操作', key: 'action', width: 210, fixed: 'right' as const },
];

const statusMap: Record<number, { color: string; text: string }> = {
  0: { color: 'default', text: '草稿' },
  1: { color: 'processing', text: '已发送' },
  2: { color: 'success', text: '已读' },
  3: { color: 'error', text: '已删除' },
  4: { color: 'error', text: '已退回' },
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getLetterAdminList({ ...query });
    dataList.value = res?.list ?? res?.items ?? [];
    total.value = res?.total ?? dataList.value.length;
  } catch {
    message.error('加载信件列表失败');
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
  handleSearch();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function viewDetail(record: BizAdminApi.Letter) {
  detailData.value = record;
  detailVisible.value = true;
}

function openReturn(record: BizAdminApi.Letter) {
  returnTarget.value = record;
  returnReason.value = '审核不合格';
  returnVisible.value = true;
}

async function confirmReturn() {
  if (!returnTarget.value.id) return;
  returning.value = true;
  try {
    await returnLetter(returnTarget.value.id, returnReason.value);
    message.success('已退回，信件将按邮票送达时长退回寄件人');
    returnVisible.value = false;
    loadData();
  } catch {
    message.error('退回失败');
  } finally {
    returning.value = false;
  }
}

async function toggleAbnormal(record: BizAdminApi.Letter) {
  const next = record.abnormal === 1 ? 0 : 1;
  await markLetterAbnormal(record.id!, next);
  message.success(next === 1 ? '已标记异常，不再上广场' : '已恢复正常');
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
        placeholder="笔友笔名 / 编号"
        style="width: 200px"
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
      :scroll="{ x: 1450 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'returnReason'">
          <span v-if="record.returnReason">
            {{ record.returnReason }}
            <div v-if="record.returnTime" style="font-size: 11px; color: #999">
              {{ record.returnTime }}
            </div>
          </span>
          <span v-else>—</span>
        </template>
        <template v-else-if="column.dataIndex === 'abnormal'">
          <Tag :color="record.abnormal === 1 ? 'error' : 'success'">
            {{ record.abnormal === 1 ? '异常' : '正常' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="viewDetail(record)">
            查看
          </Button>
          <Button
            v-if="record.status === 1 || record.status === 2"
            danger
            size="small"
            type="link"
            @click="openReturn(record)"
          >
            退回
          </Button>
          <Button
            :danger="record.abnormal !== 1"
            size="small"
            type="link"
            @click="toggleAbnormal(record)"
          >
            {{ record.abnormal === 1 ? '取消异常' : '标记异常' }}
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
          <b>发件人：</b>{{ detailData.senderName || '匿名' }}
          <span v-if="detailData.senderNo">（编号 {{ detailData.senderNo }}）</span>
        </p>
        <p>
          <b>收件人：</b>
          <template v-if="detailData.receiverName">
            {{ detailData.receiverName }}
            <span v-if="detailData.receiverNo">（编号 {{ detailData.receiverNo }}）</span>
          </template>
          <template v-else>{{ detailData.receiverAddress || '未指定收件人' }}</template>
        </p>
        <p>
          <b>可见性：</b>
          <Tag :color="detailData.isPublic === 1 ? 'success' : 'default'">
            {{ detailData.isPublic === 1 ? '公开(上广场)' : '私密' }}
          </Tag>
        </p>
        <p>
          <b>异常：</b>
          <Tag :color="detailData.abnormal === 1 ? 'error' : 'success'">
            {{ detailData.abnormal === 1 ? '异常' : '正常' }}
          </Tag>
        </p>
        <p><b>发送时间：</b>{{ detailData.sendTime || '—' }}</p>
        <p><b>阅读时间：</b>{{ detailData.readTime || '—' }}</p>
        <p><b>邮票：</b>{{ detailData.stampName || '—' }}</p>
        <p><b>信纸：</b>{{ detailData.envelopeName || '—' }}</p>
        <p v-if="detailData.arrivalTime">
          <b>到达时间：</b>{{ detailData.arrivalTime }}
        </p>
        <p v-if="detailData.returnReason">
          <b>退回原因：</b>
          <Tag color="error">{{ detailData.returnReason }}</Tag>
          <span v-if="detailData.returnTime">
            退回到达：{{ detailData.returnTime }}
          </span>
        </p>
        <div>
          <b>正文：</b>
          <div class="mt-1 whitespace-pre-wrap rounded bg-gray-50 p-3">
            {{ detailData.content }}
          </div>
        </div>
      </div>
    </Modal>

    <Modal
      v-model:open="returnVisible"
      :confirm-loading="returning"
      title="退回信件"
      width="460px"
      @ok="confirmReturn"
    >
      <div class="space-y-2 pt-2">
        <p>
          将把「{{ returnTarget.title || '(无标题)' }}」退回寄件人
          {{ returnTarget.senderName || '匿名' }}，退回时长按所用邮票送达天数计算。
        </p>
        <div>
          <div style="margin-bottom: 6px">退回原因</div>
          <Select
            v-model:value="returnReason"
            :options="returnReasonOptions"
            style="width: 100%"
          />
        </div>
      </div>
    </Modal>
  </Page>
</template>
