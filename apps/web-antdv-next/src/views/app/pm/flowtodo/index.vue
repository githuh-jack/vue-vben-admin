<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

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
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import { flowAct, getFlowInstances, getFlowTodo, getUserList } from '#/api/pm';

defineOptions({ name: 'PmFlowTodo' });

const bizTypeMap: Record<string, string> = { story: '需求', bug: '缺陷' };
const statusMap: Record<string, { color: string; text: string }> = {
  running: { color: 'processing', text: '进行中' },
  finished: { color: 'success', text: '已完成' },
  terminated: { color: 'error', text: '已终止' },
};
const actionTextMap: Record<string, string> = {
  start: '发起',
  approve: '同意',
  reject: '拒绝',
  forward: '转发',
  complete: '完成',
};

const todoLoading = ref(false);
const todoList = shallowRef<PmApi.FlowInstance[]>([]);

const loading = ref(false);
const list = shallowRef<PmApi.FlowInstance[]>([]);
const query = reactive({ page: 1, limit: 10, bizType: undefined as string | undefined, status: undefined as string | undefined });
const total = ref(0);

// 操作弹窗
const actVisible = ref(false);
const actSaving = ref(false);
const current = ref<PmApi.FlowInstance | null>(null);
const actAction = ref<string>('approve');
const actRemark = ref('');
const actForwardTo = ref<number | undefined>(undefined);
const userList = shallowRef<PmApi.User[]>([]);

const todoColumns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '业务', dataIndex: 'bizType', width: 80 },
  { title: '标题', dataIndex: 'bizTitle', width: 220 },
  { title: '流程', dataIndex: 'defName', width: 140 },
  { title: '当前节点', dataIndex: 'currentNodeName', width: 110 },
  { title: '当前处理人', dataIndex: 'assigneeName', width: 100 },
  { title: '发起人', dataIndex: 'createdByName', width: 100 },
  { title: '发起时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '业务', dataIndex: 'bizType', width: 80 },
  { title: '标题', dataIndex: 'bizTitle', width: 200 },
  { title: '流程', dataIndex: 'defName', width: 130 },
  { title: '当前节点', dataIndex: 'currentNodeName', width: 100 },
  { title: '当前处理人', dataIndex: 'assigneeName', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '发起人', dataIndex: 'createdByName', width: 90 },
  { title: '发起时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

async function loadTodo() {
  todoLoading.value = true;
  try {
    todoList.value = (await getFlowTodo()) ?? [];
  } finally {
    todoLoading.value = false;
  }
}

async function load() {
  loading.value = true;
  try {
    const res: any = await getFlowInstances({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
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

function openAct(record: PmApi.FlowInstance, action?: string) {
  current.value = record;
  actAction.value = action ?? 'approve';
  actRemark.value = '';
  actForwardTo.value = undefined;
  actVisible.value = true;
}

async function submitAct() {
  if (!current.value?.id) return;
  if (actAction.value === 'forward' && !actForwardTo.value) {
    message.warning('请选择转发处理人');
    return;
  }
  actSaving.value = true;
  try {
    await flowAct({
      instanceId: current.value.id,
      action: actAction.value,
      remark: actRemark.value || undefined,
      forwardTo: actForwardTo.value,
    });
    message.success('操作成功');
    actVisible.value = false;
    loadTodo();
    load();
  } finally {
    actSaving.value = false;
  }
}

onMounted(() => {
  loadTodo();
  load();
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <Tabs default-active-key="todo">
      <Tabs.TabPane key="todo" tab="我的待办">
        <Table
          :columns="todoColumns"
          :data-source="todoList"
          :loading="todoLoading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1000 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'bizType'">
              <Tag>{{ bizTypeMap[record.bizType] || record.bizType }}</Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Button size="small" type="link" @click="openAct(record)">处理</Button>
            </template>
          </template>
        </Table>
      </Tabs.TabPane>
      <Tabs.TabPane key="all" tab="全部实例">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Select
            v-model:value="query.bizType"
            :options="[
              { label: '需求', value: 'story' },
              { label: '缺陷', value: 'bug' },
            ]"
            allow-clear
            placeholder="业务类型"
            style="width: 140px"
            @change="search"
          />
          <Select
            v-model:value="query.status"
            :options="[
              { label: '进行中', value: 'running' },
              { label: '已完成', value: 'finished' },
              { label: '已终止', value: 'terminated' },
            ]"
            allow-clear
            placeholder="状态"
            style="width: 120px"
            @change="search"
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
          :scroll="{ x: 1100 }"
          size="middle"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'bizType'">
              <Tag>{{ bizTypeMap[record.bizType] || record.bizType }}</Tag>
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="statusMap[record.status]?.color || 'default'">
                {{ statusMap[record.status]?.text || record.status }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Button
                v-if="record.status === 'running'"
                size="small"
                type="link"
                @click="openAct(record)"
              >
                处理
              </Button>
            </template>
          </template>
        </Table>
      </Tabs.TabPane>
    </Tabs>

    <Modal
      v-model:open="actVisible"
      :confirm-loading="actSaving"
      :title="`流程处理 - ${current?.bizTitle ?? ''}`"
      @ok="submitAct"
    >
      <div class="mb-2 rounded bg-gray-50 p-2 text-xs">
        <div>流程：{{ current?.defName }}　当前节点：{{ current?.currentNodeName }}</div>
        <div v-if="current?.currentNodeActions" class="mt-1">
          可用操作：{{ (current.currentNodeActions || '').split(',').map((a: string) => actionTextMap[a] || a).join(' / ') }}
        </div>
      </div>
      <Form layout="vertical" class="pt-2">
        <FormItem label="操作" required>
          <Select
            v-model:value="actAction"
            :options="
              (current?.currentNodeActions || 'approve')
                .split(',')
                .filter((a: string) => a)
                .map((a: string) => ({
                  label: actionTextMap[a] || a,
                  value: a,
                }))
            "
          />
        </FormItem>
        <FormItem v-if="actAction === 'forward'" label="转发处理人" required>
          <Select
            v-model:value="actForwardTo"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            placeholder="选择处理人"
            show-search
            :filter-option="(input: string, option: any) => option.label?.includes(input)"
          />
        </FormItem>
        <FormItem label="备注">
          <TextArea v-model:value="actRemark" :maxlength="200" :rows="2" placeholder="处理意见" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
