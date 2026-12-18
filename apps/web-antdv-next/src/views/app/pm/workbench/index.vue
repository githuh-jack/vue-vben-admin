<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  message,
  Modal,
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  claimBug,
  changeTaskStatus,
  getProjectList,
  getWorkbench,
  resolveBug,
} from '#/api/pm';

defineOptions({ name: 'PmWorkbench' });

const taskStatusMap: Record<string, { color: string; text: string }> = {
  wait: { color: 'default', text: '未开始' },
  doing: { color: 'processing', text: '进行中' },
  done: { color: 'success', text: '已完成' },
  closed: { color: 'default', text: '已关闭' },
};
const bugStatusMap: Record<string, { color: string; text: string }> = {
  active: { color: 'error', text: '激活' },
  resolved: { color: 'processing', text: '已解决' },
  closed: { color: 'success', text: '已关闭' },
};
const resolutionMap: Record<string, string> = {
  fixed: '已修复',
  bydesign: '设计如此',
  notrepro: '无法重现',
  duplicate: '重复缺陷',
};

const loading = ref(false);
const projectList = shallowRef<PmApi.Project[]>([]);
const projectId = ref<number | undefined>(undefined);
const tasks = shallowRef<PmApi.Task[]>([]);
const bugs = shallowRef<PmApi.Bug[]>([]);

// 解决弹窗
const resolveVisible = ref(false);
const resolveItem = ref<PmApi.Bug | null>(null);
const resolveForm = ref('fixed');
const resolveRemark = ref('');

const taskColumns = [
  { title: '任务', dataIndex: 'name', width: 240 },
  { title: '所属需求', dataIndex: 'storyTitle', width: 160 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '预计工时(h)', dataIndex: 'estimateHours', width: 110 },
  { title: '完成时间', dataIndex: 'finishedTime', width: 160 },
  { title: '操作', key: 'action', width: 150 },
];
const bugColumns = [
  { title: '缺陷', dataIndex: 'title', width: 240 },
  { title: '严重程度', dataIndex: 'severity', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '解决方案', dataIndex: 'resolution', width: 100 },
  { title: '说明', dataIndex: 'remark', width: 160 },
  { title: '操作', key: 'action', width: 130 },
];

const severityMap: Record<number, { color: string; text: string }> = {
  1: { color: 'red', text: '致命' },
  2: { color: 'orange', text: '严重' },
  3: { color: 'blue', text: '一般' },
  4: { color: 'default', text: '轻微' },
};

async function load() {
  loading.value = true;
  try {
    const res = await getWorkbench(projectId.value);
    tasks.value = res?.tasks ?? [];
    bugs.value = res?.bugs ?? [];
  } finally {
    loading.value = false;
  }
}

async function finishTask(record: PmApi.Task) {
  await changeTaskStatus(record.id!, 'done');
  message.success('任务已完成');
  load();
}

function openResolve(record: PmApi.Bug) {
  resolveItem.value = record;
  resolveForm.value = 'fixed';
  resolveRemark.value = '';
  resolveVisible.value = true;
}

async function submitResolve() {
  await resolveBug(resolveItem.value!.id!, resolveForm.value, resolveRemark.value || undefined);
  message.success('已标记解决');
  resolveVisible.value = false;
  load();
}

function claim(record: PmApi.Bug) {
  Modal.confirm({
    title: `确认领取缺陷「${record.title}」？`,
    onOk: async () => {
      await claimBug(record.id!);
      message.success('领取成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProjectList().then((res) => (projectList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="projectId"
        :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="项目"
        style="width: 180px"
        @change="load"
      />
      <Button @click="load">刷新</Button>
    </div>

    <Card class="mb-4" title="我的未完成任务">
      <Table
        :columns="taskColumns"
        :data-source="tasks"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'status'">
            <Tag :color="taskStatusMap[record.status]?.color || 'default'">
              {{ taskStatusMap[record.status]?.text || record.status }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Button
              v-if="record.status === 'doing'"
              size="small"
              type="link"
              @click="finishTask(record)"
            >
              完成
            </Button>
          </template>
          <template v-else-if="column.dataIndex === 'finishedTime'">
            {{ record.finishedTime || '—' }}
          </template>
        </template>
      </Table>
    </Card>

    <Card title="我的未完成缺陷">
      <Table
        :columns="bugColumns"
        :data-source="bugs"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'severity'">
            <Tag :color="severityMap[record.severity]?.color || 'default'">
              {{ severityMap[record.severity]?.text || record.severity }}
            </Tag>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <Tag :color="bugStatusMap[record.status]?.color || 'default'">
              {{ bugStatusMap[record.status]?.text || record.status }}
            </Tag>
          </template>
          <template v-else-if="column.dataIndex === 'resolution'">
            {{ record.resolution ? (resolutionMap[record.resolution] || record.resolution) : '—' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Button
              v-if="record.status === 'active'"
              size="small"
              type="link"
              @click="openResolve(record)"
            >
              解决
            </Button>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="resolveVisible"
      ok-text="确认解决"
      title="解决缺陷"
      @ok="submitResolve"
    >
      <div class="pt-2">
        <div class="mb-1">解决方案</div>
        <Select
          v-model:value="resolveForm"
          :options="[
            { label: '已修复', value: 'fixed' },
            { label: '设计如此', value: 'bydesign' },
            { label: '无法重现', value: 'notrepro' },
            { label: '重复缺陷', value: 'duplicate' },
          ]"
          class="mb-3 w-full"
        />
        <div class="mb-1">解决说明(选填)</div>
        <TextArea v-model:value="resolveRemark" :rows="3" placeholder="说明问题原因与处理方式" />
      </div>
    </Modal>
  </Page>
</template>
