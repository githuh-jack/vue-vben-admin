<script setup lang="ts">
import type { PmApi } from '#/api/pm';

import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  TabPane,
  Table,
  Tabs,
  Tag,
} from 'antdv-next';

import {
  actPmFlow,
  getPmFlowInstance,
  getPmFlowInstancePage,
  getPmFlowTodo,
  getPmUserList,
} from '#/api/pm';

import {
  FLOW_ACTION_LABELS,
  FLOW_BIZ_TYPE_LABELS,
  FLOW_INSTANCE_STATUS_LABELS,
  FLOW_INSTANCE_STATUS_OPTIONS,
} from '../shared';

defineOptions({ name: 'PmFlowTodo' });

const activeTab = ref('todo');

// 我的待办
const todoList = shallowRef<PmApi.FlowInstance[]>([]);
const todoLoading = ref(false);

// 全部实例
const instanceList = shallowRef<PmApi.FlowInstance[]>([]);
const instanceLoading = ref(false);
const instanceTotal = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  status: undefined as string | undefined,
});

const userList = shallowRef<PmApi.User[]>([]);

const handleVisible = ref(false);
const handleLoading = ref(false);
const handleSubmitting = ref(false);
const currentRecord = ref<PmApi.FlowInstance>();
const detail = shallowRef<null | PmApi.FlowInstanceDetail>(null);
const availableActions = ref<string[]>([]);

const handleForm = reactive({
  action: '',
  remark: '',
  forwardTo: undefined as number | undefined,
});

const userOptions = computed(() =>
  userList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({
      label: item.realName || item.username,
      value: item.id!,
    })),
);

const actionOptions = computed(() =>
  availableActions.value.map((action) => ({
    label: FLOW_ACTION_LABELS[action] || action,
    value: action,
  })),
);

const columns = [
  { title: '业务类型', dataIndex: 'bizType', key: 'bizType', width: 100 },
  { title: '业务标题', dataIndex: 'bizTitle', key: 'bizTitle' },
  { title: '流程', dataIndex: 'defName', key: 'defName', width: 160 },
  {
    title: '当前节点',
    dataIndex: 'currentNodeName',
    key: 'currentNodeName',
    width: 130,
  },
  {
    title: '处理人',
    dataIndex: 'assigneeName',
    key: 'assigneeName',
    width: 110,
  },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  {
    title: '创建人',
    dataIndex: 'createdByName',
    key: 'createdByName',
    width: 110,
  },
  { title: '操作', key: 'action', width: 90, fixed: 'right' as const },
];

const logColumns = [
  { title: '操作人', dataIndex: 'operatorName', key: 'operatorName', width: 110 },
  { title: '动作', dataIndex: 'action', key: 'action', width: 90 },
  { title: '流转', key: 'flow', width: 240 },
  { title: '备注', dataIndex: 'remark', key: 'remark' },
];

function statusColor(status?: string) {
  if (status === 'running') return 'blue';
  if (status === 'finished') return 'green';
  if (status === 'terminated') return 'red';
  return 'default';
}

async function loadUsers() {
  try {
    userList.value = (await getPmUserList()) ?? [];
  } catch {
    message.error('加载用户列表失败');
  }
}

async function loadTodo() {
  todoLoading.value = true;
  try {
    todoList.value = (await getPmFlowTodo()) ?? [];
  } catch {
    message.error('加载待办失败');
  } finally {
    todoLoading.value = false;
  }
}

async function loadInstances() {
  instanceLoading.value = true;
  try {
    const res: any =
      (await getPmFlowInstancePage({
        page: query.page,
        limit: query.limit,
        status: query.status,
      })) ?? {};
    instanceList.value = res.items ?? res.list ?? [];
    instanceTotal.value = res.total ?? 0;
  } catch {
    message.error('加载流程实例失败');
  } finally {
    instanceLoading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadInstances();
}

function handleReset() {
  query.status = undefined;
  query.page = 1;
  loadInstances();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadInstances();
}

function refreshCurrent() {
  if (activeTab.value === 'todo') {
    loadTodo();
  } else {
    loadInstances();
  }
}

async function openHandle(record: PmApi.FlowInstance) {
  currentRecord.value = record;
  detail.value = null;
  availableActions.value = [];
  handleForm.action = '';
  handleForm.remark = '';
  handleForm.forwardTo = undefined;
  handleVisible.value = true;

  if (!record.bizType || record.bizId === undefined) {
    message.error('缺少业务信息，无法加载流程详情');
    return;
  }

  handleLoading.value = true;
  try {
    const res = await getPmFlowInstance(record.bizType, record.bizId);
    detail.value = res ?? null;
    const actionsStr =
      res?.currentNode?.actions || record.currentNodeActions || '';
    availableActions.value = actionsStr.split(',').filter(Boolean);
    if (availableActions.value.length === 1) {
      handleForm.action = availableActions.value[0]!;
    }
  } catch {
    message.error('加载流程详情失败');
  } finally {
    handleLoading.value = false;
  }
}

async function handleSubmit() {
  if (!handleForm.action) {
    message.warning('请选择操作');
    return;
  }
  if (handleForm.action === 'forward' && !handleForm.forwardTo) {
    message.warning('请选择转发用户');
    return;
  }
  const instanceId = detail.value?.instance?.id ?? currentRecord.value?.id;
  if (!instanceId) {
    message.error('流程实例不存在');
    return;
  }
  try {
    handleSubmitting.value = true;
    await actPmFlow({
      instanceId,
      action: handleForm.action,
      remark: handleForm.remark || undefined,
      forwardTo:
        handleForm.action === 'forward' ? handleForm.forwardTo : undefined,
    });
    message.success('操作成功');
    handleVisible.value = false;
    refreshCurrent();
  } catch {
    message.error('操作失败');
  } finally {
    handleSubmitting.value = false;
  }
}

onMounted(() => {
  loadUsers();
  loadTodo();
  loadInstances();
});
</script>

<template>
  <Page>
    <Tabs v-model:active-key="activeTab">
      <TabPane key="todo" tab="我的待办">
        <div class="mb-4 flex items-center gap-2">
          <Button @click="loadTodo">刷新</Button>
        </div>
        <Table
          :columns="columns"
          :data-source="todoList"
          :loading="todoLoading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1100 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'bizType'">
              <Tag :color="record.bizType === 'bug' ? 'red' : 'blue'">
                {{ FLOW_BIZ_TYPE_LABELS[record.bizType] || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'bizTitle'">
              {{ record.bizTitle || '-' }}
            </template>
            <template v-else-if="column.key === 'defName'">
              {{ record.defName || '-' }}
            </template>
            <template v-else-if="column.key === 'currentNodeName'">
              {{ record.currentNodeName || '-' }}
            </template>
            <template v-else-if="column.key === 'assigneeName'">
              {{ record.assigneeName || '-' }}
            </template>
            <template v-else-if="column.key === 'status'">
              <Tag :color="statusColor(record.status)">
                {{ FLOW_INSTANCE_STATUS_LABELS[record.status] || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'createdByName'">
              {{ record.createdByName || '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <Button
                v-if="record.status === 'running'"
                type="link"
                size="small"
                @click="openHandle(record)"
              >
                处理
              </Button>
            </template>
          </template>
        </Table>
      </TabPane>

      <TabPane key="all" tab="全部实例">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Select
            v-model:value="query.status"
            :options="FLOW_INSTANCE_STATUS_OPTIONS"
            allow-clear
            placeholder="状态"
            style="width: 140px"
          />
          <Button type="primary" @click="handleSearch">查询</Button>
          <Button @click="handleReset">重置</Button>
          <Button @click="loadInstances">刷新</Button>
        </div>
        <Table
          :columns="columns"
          :data-source="instanceList"
          :loading="instanceLoading"
          :pagination="{
            current: query.page,
            pageSize: query.limit,
            total: instanceTotal,
            showSizeChanger: true,
          }"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1100 }"
          size="middle"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'bizType'">
              <Tag :color="record.bizType === 'bug' ? 'red' : 'blue'">
                {{ FLOW_BIZ_TYPE_LABELS[record.bizType] || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'bizTitle'">
              {{ record.bizTitle || '-' }}
            </template>
            <template v-else-if="column.key === 'defName'">
              {{ record.defName || '-' }}
            </template>
            <template v-else-if="column.key === 'currentNodeName'">
              {{ record.currentNodeName || '-' }}
            </template>
            <template v-else-if="column.key === 'assigneeName'">
              {{ record.assigneeName || '-' }}
            </template>
            <template v-else-if="column.key === 'status'">
              <Tag :color="statusColor(record.status)">
                {{ FLOW_INSTANCE_STATUS_LABELS[record.status] || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'createdByName'">
              {{ record.createdByName || '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <Button
                v-if="record.status === 'running'"
                type="link"
                size="small"
                @click="openHandle(record)"
              >
                处理
              </Button>
            </template>
          </template>
        </Table>
      </TabPane>
    </Tabs>

    <Modal
      v-model:open="handleVisible"
      :confirm-loading="handleSubmitting"
      title="处理流程"
      width="720px"
      @ok="handleSubmit"
    >
      <div v-if="handleLoading" class="py-6 text-center text-gray-400">
        加载中...
      </div>
      <template v-else>
        <div class="mb-4 text-sm text-gray-500">
          当前节点：{{
            detail?.currentNode?.nodeName ||
            currentRecord?.currentNodeName ||
            '-'
          }}
        </div>
        <Form :label-col="{ span: 4 }" :wrapper-col="{ span: 19 }">
          <FormItem label="操作" required>
            <Select
              v-model:value="handleForm.action"
              :options="actionOptions"
              placeholder="请选择操作"
            />
          </FormItem>
          <FormItem
            v-if="handleForm.action === 'forward'"
            label="转发用户"
            required
          >
            <Select
              v-model:value="handleForm.forwardTo"
              :options="userOptions"
              placeholder="请选择转发用户"
              show-search
              option-filter-prop="label"
            />
          </FormItem>
          <FormItem label="备注">
            <Input.TextArea
              v-model:value="handleForm.remark"
              :rows="3"
              placeholder="请输入备注"
            />
          </FormItem>
        </Form>

        <div class="mb-2 text-base font-medium">流程日志</div>
        <Table
          :columns="logColumns"
          :data-source="detail?.logs ?? []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record: log }">
            <template v-if="column.key === 'operatorName'">
              {{ log.operatorName || '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              {{ FLOW_ACTION_LABELS[log.action] || log.action || '-' }}
            </template>
            <template v-else-if="column.key === 'flow'">
              {{ log.fromNodeName || '-' }} → {{ log.toNodeName || '-' }}
            </template>
            <template v-else-if="column.key === 'remark'">
              {{ log.remark || '-' }}
            </template>
          </template>
        </Table>
      </template>
    </Modal>
  </Page>
</template>
