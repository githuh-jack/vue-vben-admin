<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';
import dayjs from 'dayjs';

import { getSysMailAdminList, getSysMailRecords, sendSysMail } from '#/api/biz';

defineOptions({ name: 'BizSysMail' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const sendVisible = ref(false);
const sending = ref(false);

const form = reactive({
  title: '',
  content: '',
  arrivalTime: undefined as string | undefined,
});

// 领取记录弹窗
const recordsVisible = ref(false);
const recordsLoading = ref(false);
const recordsTarget = shallowRef<any>({});
const records = shallowRef<any[]>([]);

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '内容', dataIndex: 'content', key: 'content', ellipsis: true },
  { title: '到达时间', dataIndex: 'arrivalTime', key: 'arrivalTime', width: 170 },
  { title: '送达人数', dataIndex: 'recipientCount', key: 'recipientCount', width: 100 },
  { title: '已领取', dataIndex: 'claimedCount', key: 'claimedCount', width: 90 },
  { title: '发送时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 110, fixed: 'right' as const },
];

const recordColumns = [
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '用户', dataIndex: 'nickname', key: 'nickname', width: 140 },
  { title: '领取状态', dataIndex: 'claimed', key: 'claimed', width: 100 },
  { title: '领取时间', dataIndex: 'claimTime', key: 'claimTime', width: 170 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getSysMailAdminList();
    dataList.value = res ?? [];
  } catch {
    message.error('加载系统邮件失败');
  } finally {
    loading.value = false;
  }
}

function openSend() {
  form.title = '';
  form.content = '';
  form.arrivalTime = undefined;
  sendVisible.value = true;
}

function toDayjs(val?: string) {
  return val ? dayjs(val) : undefined;
}

async function handleSend() {
  if (!form.title.trim()) {
    message.warning('请填写邮件标题');
    return;
  }
  if (!form.content.trim()) {
    message.warning('请填写邮件内容');
    return;
  }
  sending.value = true;
  try {
    const res: any = await sendSysMail({
      title: form.title,
      content: form.content,
      arrivalTime: form.arrivalTime,
    });
    message.success(`发送成功，已送达 ${res?.count ?? 0} 位用户`);
    sendVisible.value = false;
    loadData();
  } finally {
    sending.value = false;
  }
}

async function viewRecords(record: any) {
  recordsTarget.value = record;
  recordsVisible.value = true;
  recordsLoading.value = true;
  try {
    const res: any = await getSysMailRecords(record.id);
    records.value = res ?? [];
  } catch {
    message.error('加载领取记录失败');
  } finally {
    recordsLoading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4">
      <Button type="primary" @click="openSend">发送系统邮件</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'arrivalTime'">
          {{ record.arrivalTime || record.sys001 || '—' }}
        </template>
        <template v-else-if="column.dataIndex === 'recipientCount'">
          <Tag color="processing">{{ record.recipientCount ?? '—' }}</Tag>
        </template>
        <template v-else-if="column.dataIndex === 'claimedCount'">
          <Tag
            :color="record.claimedCount === record.recipientCount ? 'success' : 'warning'"
          >
            {{ record.claimedCount ?? 0 }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="viewRecords(record)">
            领取记录
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="sendVisible"
      :confirm-loading="sending"
      title="发送系统邮件(全体用户)"
      width="560px"
      @ok="handleSend"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="标题" required>
          <Input v-model:value="form.title" :maxlength="100" placeholder="邮件标题" />
        </FormItem>
        <FormItem label="内容" required>
          <TextArea v-model:value="form.content" :rows="4" placeholder="邮件内容" />
        </FormItem>
        <FormItem label="到达时间">
          <DatePicker
            :show-time="{ format: 'HH:mm:ss' }"
            :value="toDayjs(form.arrivalTime)"
            format="YYYY-MM-DD HH:mm:ss"
            placeholder="不填则立即送达"
            style="width: 100%"
            @change="(_d: any, s: string) => (form.arrivalTime = s || undefined)"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="recordsVisible"
      :footer="null"
      :title="`送达/领取记录 - ${recordsTarget.title || ''}`"
      width="640px"
    >
      <Table
        :columns="recordColumns"
        :data-source="records"
        :loading="recordsLoading"
        :pagination="{ pageSize: 10, showTotal: (t: number) => `共 ${t} 条` }"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'claimed'">
            <Tag :color="record.claimed === 1 ? 'success' : 'warning'">
              {{ record.claimed === 1 ? '已领取' : '待领取' }}
            </Tag>
          </template>
        </template>
      </Table>
    </Modal>
  </Page>
</template>
