<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tabs,
  Tag,
} from 'antdv-next';

import { useUserStore } from '@vben/stores';

import type { EduApi } from '#/api/edu';
import {
  getEduAuditPage,
  getEduContacts,
  getEduMessageDetail,
  getEduMessagePage,
  getEduMyMessages,
  getEduUnreadCount,
  readAllEduMessages,
  removeEduMessage,
  sendEduMessage,
} from '#/api/edu';

const props = defineProps<{
  classOptions?: Array<{ label: string; value: number }>;
  domain: 'gs' | 'tr';
  roleOptions?: Array<{ label: string; value: string }>;
}>();

const userStore = useUserStore();
const roles = computed<string[]>(() => (userStore.userInfo?.roles ?? []) as string[]);
const isAdmin = computed(() => roles.value.includes('admin'));
const isStudent = computed(() => roles.value.includes('student'));

const activeTab = ref('my');
const loading = ref(false);
const list = shallowRef<EduApi.Message[]>([]);
const unread = ref(0);
const page = ref(1);
const limit = ref(10);
const total = ref(0);
const msgType = ref<string | undefined>();

const ledger = shallowRef<EduApi.Message[]>([]);
const ledgerKeyword = ref('');
const ledgerTotal = ref(0);
const ledgerPage = ref(1);
const ledgerLoading = ref(false);

const audits = shallowRef<any[]>([]);
const auditTotal = ref(0);
const auditPage = ref(1);
const auditLoading = ref(false);

const detailVisible = ref(false);
const detail = ref<EduApi.Message>({});

const sendVisible = ref(false);
const sending = ref(false);
const contacts = shallowRef<any[]>([]);
const form = ref<EduApi.Message>({
  msgType: 'notice',
  receiverRole: '',
  receiverId: undefined,
});

const columns = [
  { title: '状态', dataIndex: 'readFlag', width: 80 },
  { title: '类型', dataIndex: 'msgType', width: 90 },
  { title: '标题', dataIndex: 'title' },
  { title: '发送人', dataIndex: 'senderName', width: 110 },
  { title: '时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 120 },
];

const ledgerColumns = [
  { title: '类型', dataIndex: 'msgType', width: 90 },
  { title: '标题', dataIndex: 'title' },
  { title: '发送人', dataIndex: 'senderName', width: 110 },
  { title: '接收范围', dataIndex: 'receiverId', width: 140 },
  { title: '时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 100 },
];

const auditColumns = [
  { title: '时间', dataIndex: 'sys001', width: 170 },
  { title: '操作人', dataIndex: 'operatorName', width: 120 },
  { title: '动作', dataIndex: 'action', width: 130 },
  { title: '对象', dataIndex: 'bizType', width: 100 },
  { title: '对象ID', dataIndex: 'bizId', width: 90 },
  { title: '详情', dataIndex: 'detail' },
];

const typeText = (type?: string) =>
  type === 'leave' ? '留言' : type === 'chat' ? '私信' : '通知';

const receiverText = (record: EduApi.Message) => {
  if (record.receiverId && record.receiverId > 0) {
    return `指定用户(${record.receiverId})`;
  }
  const parts = [];
  if (record.receiverRole) parts.push(`${record.receiverRole}角色`);
  if (record.classId) parts.push(`班级${record.classId}`);
  return parts.length > 0 ? parts.join(' / ') : '全体';
};

const pagination = computed(() => ({
  current: page.value,
  pageSize: limit.value,
  total: total.value,
  showSizeChanger: true,
  onChange: (p: number, size: number) => {
    page.value = p;
    limit.value = size;
    load();
  },
}));

const ledgerPagination = computed(() => ({
  current: ledgerPage.value,
  pageSize: limit.value,
  total: ledgerTotal.value,
  onChange: (p: number) => {
    ledgerPage.value = p;
    loadLedger();
  },
}));

const auditPagination = computed(() => ({
  current: auditPage.value,
  pageSize: limit.value,
  total: auditTotal.value,
  onChange: (p: number) => {
    auditPage.value = p;
    loadAudit();
  },
}));

async function load() {
  loading.value = true;
  try {
    const res: any = await getEduMyMessages({
      page: page.value,
      limit: limit.value,
      msgType: msgType.value,
      domain: props.domain,
    });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
    const count = await getEduUnreadCount(props.domain);
    unread.value = count?.count ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadLedger() {
  if (!isAdmin.value) return;
  ledgerLoading.value = true;
  try {
    const res: any = await getEduMessagePage({
      page: ledgerPage.value,
      limit: limit.value,
      keyword: ledgerKeyword.value,
      msgType: msgType.value,
      domain: props.domain,
    });
    ledger.value = res?.items ?? [];
    ledgerTotal.value = res?.total ?? 0;
  } finally {
    ledgerLoading.value = false;
  }
}

async function loadAudit() {
  if (!isAdmin.value) return;
  auditLoading.value = true;
  try {
    const res: any = await getEduAuditPage({
      page: auditPage.value,
      limit: limit.value,
      domain: props.domain,
    });
    audits.value = res?.items ?? [];
    auditTotal.value = res?.total ?? 0;
  } finally {
    auditLoading.value = false;
  }
}

function onTabChange(key: string | number) {
  activeTab.value = String(key);
  if (activeTab.value === 'ledger') loadLedger();
  if (activeTab.value === 'audit') loadAudit();
}

async function openDetail(record: EduApi.Message) {
  const res = await getEduMessageDetail(record.id!, props.domain);
  detail.value = res ?? record;
  detailVisible.value = true;
  load();
}

async function openSend() {
  form.value = {
    msgType: 'notice',
    receiverRole: isAdmin.value ? '' : isStudent.value ? 'teacher' : 'student',
    receiverId: undefined,
    classId: undefined,
    title: '',
    content: '',
  };
  sendVisible.value = true;
  await loadContacts();
}

async function loadContacts() {
  const role = form.value.receiverRole || undefined;
  contacts.value = (await getEduContacts({ domain: props.domain, role })) ?? [];
}

async function onRoleChange() {
  form.value.receiverId = undefined;
  await loadContacts();
}

async function submitSend() {
  if (!form.value.title?.trim()) {
    message.warning('请填写标题');
    return;
  }
  sending.value = true;
  try {
    await sendEduMessage({ ...form.value }, props.domain);
    message.success('已发送');
    sendVisible.value = false;
    load();
    if (isAdmin.value) loadLedger();
  } finally {
    sending.value = false;
  }
}

async function readAll() {
  await readAllEduMessages(props.domain);
  message.success('已全部标记为已读');
  load();
}

async function removeMessage(record: EduApi.Message) {
  Modal.confirm({
    title: `确认删除消息「${record.title}」？`,
    onOk: async () => {
      await removeEduMessage(record.id!, props.domain);
      message.success('已删除');
      load();
      if (isAdmin.value) loadLedger();
    },
  });
}

onMounted(() => {
  load();
  if (isAdmin.value) {
    activeTab.value = 'ledger';
    loadLedger();
  }
});
</script>

<template>
  <div>
    <Tabs
      v-if="isAdmin"
      v-model:active-key="activeTab"
      :items="[
        { key: 'ledger', label: '消息台账' },
        { key: 'audit', label: '操作审计' },
        { key: 'my', label: '我的消息' },
      ]"
      @change="onTabChange"
    />

    <template v-if="activeTab === 'my'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <span class="text-sm text-gray-500">未读 {{ unread }} 条</span>
        <Select
          v-model:value="msgType"
          :options="[
            { label: '全部类型', value: undefined },
            { label: '通知', value: 'notice' },
            { label: '留言', value: 'leave' },
            { label: '私信', value: 'chat' },
          ]"
          style="width: 130px"
          @change="() => { page = 1; load(); }"
        />
        <Button type="primary" @click="openSend">发送通知 / 留言</Button>
        <Button @click="readAll">全部已读</Button>
        <Button @click="load">刷新</Button>
      </div>

      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="pagination"
        :row-key="(record: any) => record.id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'readFlag'">
            <Tag :color="record.readFlag ? 'default' : 'red'">
              {{ record.readFlag ? '已读' : '未读' }}
            </Tag>
          </template>
          <template v-else-if="column.dataIndex === 'msgType'">
            {{ typeText(record.msgType) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Button size="small" type="link" @click="openDetail(record)">查看</Button>
            <Button
              v-if="record.senderId && record.senderId === userStore.userInfo?.userId"
              size="small"
              type="link"
              danger
              @click="removeMessage(record)"
            >
              删除
            </Button>
          </template>
        </template>
      </Table>
    </template>

    <template v-else-if="activeTab === 'ledger'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Input
          v-model:value="ledgerKeyword"
          allow-clear
          placeholder="标题 / 内容"
          style="width: 220px"
          @press-enter="() => { ledgerPage = 1; loadLedger(); }"
        />
        <Button type="primary" @click="() => { ledgerPage = 1; loadLedger(); }">查询</Button>
        <Button @click="loadLedger">刷新</Button>
      </div>
      <Table
        :columns="ledgerColumns"
        :data-source="ledger"
        :loading="ledgerLoading"
        :pagination="ledgerPagination"
        :row-key="(record: any) => record.id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'msgType'">
            {{ typeText(record.msgType) }}
          </template>
          <template v-else-if="column.dataIndex === 'receiverId'">
            {{ receiverText(record) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Button size="small" type="link" @click="openDetail(record)">查看</Button>
            <Button size="small" type="link" danger @click="removeMessage(record)">删除</Button>
          </template>
        </template>
      </Table>
    </template>

    <template v-else>
      <div class="mb-4 flex items-center gap-2">
        <Button type="primary" @click="loadAudit">刷新</Button>
      </div>
      <Table
        :columns="auditColumns"
        :data-source="audits"
        :loading="auditLoading"
        :pagination="auditPagination"
        :row-key="(record: any) => record.id"
        size="small"
      />
    </template>

    <Modal v-model:open="detailVisible" :footer="null" :title="detail.title">
      <div class="mb-2 text-xs text-gray-500">
        {{ detail.senderName || '系统' }} · {{ detail.sys001 || '' }} · {{ typeText(detail.msgType) }}
      </div>
      <div class="whitespace-pre-wrap text-sm">{{ detail.content }}</div>
    </Modal>

    <Modal
      v-model:open="sendVisible"
      :confirm-loading="sending"
      title="发送通知 / 留言"
      @ok="submitSend"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="类型">
          <Select
            v-model:value="form.msgType"
            :options="[
              { label: '通知', value: 'notice' },
              { label: '留言', value: 'leave' },
              { label: '私信', value: 'chat' },
            ]"
          />
        </FormItem>
        <FormItem label="接收角色">
          <Select
            v-model:value="form.receiverRole"
            :options="[
              ...(isAdmin ? [{ label: '全体', value: '' }] : []),
              ...(roleOptions ?? [
                { label: '学生', value: 'student' },
                { label: '老师', value: 'teacher' },
              ]),
            ]"
            @change="onRoleChange"
          />
        </FormItem>
        <FormItem label="指定接收人(可选)">
          <Select
            v-model:value="form.receiverId"
            :options="contacts.map((c) => ({ label: `${c.realName}(${c.role})`, value: c.id }))"
            allow-clear
            placeholder="不选则按角色/班级发送"
          />
        </FormItem>
        <FormItem v-if="!isStudent && classOptions && classOptions.length > 0" label="限定班级(可选)">
          <Select
            v-model:value="form.classId"
            :options="classOptions"
            allow-clear
            placeholder="不限定"
          />
        </FormItem>
        <FormItem label="标题" required>
          <Input v-model:value="form.title" :maxlength="100" />
        </FormItem>
        <FormItem label="内容">
          <Input.TextArea v-model:value="form.content" :maxlength="1000" :rows="4" />
        </FormItem>
      </Form>
    </Modal>
  </div>
</template>
