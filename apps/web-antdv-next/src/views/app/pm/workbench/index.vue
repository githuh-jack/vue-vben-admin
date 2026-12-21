<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  changePmTaskStatus,
  closePmBug,
  getPmProjectList,
  getPmWorkbench,
  verifyPmBug,
} from '#/api/pm';

import {
  BUG_SEVERITY_LABELS,
  BUG_STATUS_LABELS,
  TASK_STATUS_LABELS,
} from '../shared';

defineOptions({ name: 'PmWorkbench' });

const projectId = ref<number | undefined>();
const projects = shallowRef<PmApi.Project[]>([]);
const tasks = shallowRef<PmApi.Task[]>([]);
const bugs = shallowRef<PmApi.Bug[]>([]);
const loading = ref(false);

const projectOptions = computed(() =>
  projects.value.map((item) => ({ label: item.name, value: item.id! })),
);

const stats = computed(() => ({
  pendingTasks: tasks.value.filter(
    (item) => item.status !== 'done' && item.status !== 'closed',
  ).length,
  doingTasks: tasks.value.filter((item) => item.status === 'doing').length,
  activeBugs: bugs.value.filter((item) => item.status === 'active').length,
  resolvedBugs: bugs.value.filter((item) => item.status === 'resolved').length,
}));

const taskColumns = [
  { title: '任务名称', dataIndex: 'name', key: 'name', ellipsis: true },
  { title: '项目', dataIndex: 'projectName', key: 'projectName', width: 180 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 110 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

const bugColumns = [
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '所属产品/项目', key: 'owner', width: 180 },
  { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' as const },
];

function taskStatusColor(status?: string) {
  if (status === 'doing') return 'blue';
  if (status === 'done') return 'green';
  if (status === 'closed') return 'red';
  return 'default';
}

function bugStatusColor(status?: string) {
  if (status === 'active') return 'red';
  if (status === 'resolved') return 'green';
  return 'default';
}

async function loadProjects() {
  try {
    projects.value = (await getPmProjectList()) || [];
  } catch {
    message.error('加载项目列表失败');
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res = await getPmWorkbench({ projectId: projectId.value });
    tasks.value = res?.tasks ?? [];
    bugs.value = res?.bugs ?? [];
  } catch {
    message.error('加载工作台数据失败');
  } finally {
    loading.value = false;
  }
}

async function handleTaskStatus(record: PmApi.Task, status: string) {
  try {
    await changePmTaskStatus(record.id!, status);
    message.success('状态更新成功');
    await loadData();
  } catch {
    message.error('状态更新失败');
  }
}

async function handleCloseBug(record: PmApi.Bug) {
  closeBugId.value = record.id;
  closeRemark.value = '';
  closeVisible.value = true;
}

const closeVisible = ref(false);
const closeSubmitting = ref(false);
const closeBugId = ref<number>();
const closeRemark = ref('');

async function submitCloseBug() {
  if (!closeRemark.value.trim()) {
    message.warning('请填写关闭备注');
    return;
  }
  try {
    closeSubmitting.value = true;
    await closePmBug(closeBugId.value!, closeRemark.value.trim());
    message.success('缺陷已关闭');
    closeVisible.value = false;
    await loadData();
  } catch {
    message.error('关闭缺陷失败');
  } finally {
    closeSubmitting.value = false;
  }
}

async function handleVerifyBug(record: PmApi.Bug) {
  verifyBugId.value = record.id;
  verifyRemark.value = '';
  verifyVisible.value = true;
}

const verifyVisible = ref(false);
const verifySubmitting = ref(false);
const verifyBugId = ref<number>();
const verifyRemark = ref('');

async function submitVerifyBug() {
  if (!verifyRemark.value.trim()) {
    message.warning('请填写验证备注');
    return;
  }
  try {
    verifySubmitting.value = true;
    await verifyPmBug(verifyBugId.value!, true, verifyRemark.value.trim());
    message.success('验证通过');
    verifyVisible.value = false;
    await loadData();
  } catch {
    message.error('验证缺陷失败');
  } finally {
    verifySubmitting.value = false;
  }
}

onMounted(() => {
  loadProjects();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="projectId"
        :options="projectOptions"
        allow-clear
        placeholder="全部项目"
        style="width: 220px"
        @change="loadData"
      />
      <Button @click="loadData">刷新</Button>
    </div>

    <div class="mb-4 grid grid-cols-4 gap-4">
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">我的待办任务</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.pendingTasks }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">进行中任务</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.doingTasks }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">待处理缺陷</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.activeBugs }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">已解决缺陷</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.resolvedBugs }}</div>
      </div>
    </div>

    <div class="mb-2 text-base font-semibold">我的任务</div>
    <Table
      :columns="taskColumns"
      :data-source="tasks"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 900 }"
      class="mb-6"
      row-key="id"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <Tag :color="taskStatusColor(record.status)">
            {{ TASK_STATUS_LABELS[record.status as string] || record.status || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'estimateHours'">
          {{ record.estimateHours ?? '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              v-if="record.status !== 'doing' && record.status !== 'done'"
              type="link"
              size="small"
              @click="handleTaskStatus(record, 'doing')"
            >
              开始
            </Button>
            <Button
              v-if="record.status !== 'done'"
              type="link"
              size="small"
              @click="handleTaskStatus(record, 'done')"
            >
              完成
            </Button>
            <span
              v-if="record.status === 'done'"
              class="text-gray-400"
            >
              已处理
            </span>
          </Space>
        </template>
      </template>
    </Table>

    <div class="mb-2 text-base font-semibold">我的缺陷</div>
    <Table
      :columns="bugColumns"
      :data-source="bugs"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 900 }"
      row-key="id"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'owner'">
          {{ record.productName || record.projectName || '-' }}
        </template>
        <template v-else-if="column.key === 'severity'">
          {{ BUG_SEVERITY_LABELS[record.severity as number] || record.severity || '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="bugStatusColor(record.status)">
            {{ BUG_STATUS_LABELS[record.status as string] || record.status || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              v-if="record.status === 'resolved'"
              type="link"
              size="small"
              @click="handleVerifyBug(record)"
            >
              验证通过
            </Button>
            <Button
              v-if="record.status !== 'closed'"
              type="link"
              size="small"
              danger
              @click="handleCloseBug(record)"
            >
              关闭
            </Button>
            <span v-if="record.status === 'closed'" class="text-gray-400">
              已关闭
            </span>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="verifyVisible"
      :confirm-loading="verifySubmitting"
      title="验证通过（关闭缺陷）"
      width="480px"
      @ok="submitVerifyBug"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="验证备注" required>
          <Input.TextArea
            v-model:value="verifyRemark"
            :rows="3"
            placeholder="请填写验证结论（必填）"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="closeVisible"
      :confirm-loading="closeSubmitting"
      title="关闭缺陷"
      width="480px"
      @ok="submitCloseBug"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="关闭备注" required>
          <Input.TextArea
            v-model:value="closeRemark"
            :rows="3"
            placeholder="请填写关闭原因或验证结论"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
