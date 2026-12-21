<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { message, Select, Table } from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  getPmBugStat,
  getPmProjectList,
  getPmProjectOverview,
  getPmWorkloadStat,
} from '#/api/pm';

import { PM_ROLE_LABELS } from '../shared';

defineOptions({ name: 'PmStat' });

const projectId = ref<number | undefined>();
const projects = shallowRef<PmApi.Project[]>([]);
const bugStat = ref<PmApi.BugStat | null>(null);
const workload = shallowRef<PmApi.WorkloadRow[]>([]);
const overview = ref<PmApi.ProjectOverview | null>(null);
const loading = ref(false);

const projectOptions = computed(() =>
  projects.value.map((item) => ({ label: item.name, value: item.id! })),
);

const bugStatCards = computed(() => [
  { label: '缺陷总数', value: bugStat.value?.total ?? 0 },
  { label: '激活', value: bugStat.value?.active ?? 0 },
  { label: '已解决', value: bugStat.value?.resolved ?? 0 },
  { label: '已关闭', value: bugStat.value?.closed ?? 0 },
]);

const userBugList = computed(() => bugStat.value?.users ?? []);

const workloadColumns = [
  { title: '姓名', dataIndex: 'realName', key: 'realName', width: 120 },
  { title: '角色', dataIndex: 'role', key: 'role', width: 110 },
  { title: '任务总数', dataIndex: 'taskTotal', key: 'taskTotal', width: 100 },
  { title: '已完成', dataIndex: 'taskDone', key: 'taskDone', width: 100 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 110 },
  { title: '实际工时', dataIndex: 'actualHours', key: 'actualHours', width: 110 },
  { title: '缺陷总数', dataIndex: 'bugTotal', key: 'bugTotal', width: 100 },
  { title: '已解决', dataIndex: 'bugResolved', key: 'bugResolved', width: 100 },
  { title: '已关闭', dataIndex: 'bugClosed', key: 'bugClosed', width: 100 },
  { title: '激活', dataIndex: 'bugActive', key: 'bugActive', width: 100 },
];

const userBugColumns = [
  { title: '姓名', dataIndex: 'realName', key: 'realName', width: 120 },
  { title: '缺陷总数', dataIndex: 'total', key: 'total', width: 110 },
  { title: '已解决', dataIndex: 'resolved', key: 'resolved', width: 110 },
  { title: '已关闭', dataIndex: 'closed', key: 'closed', width: 110 },
  { title: '激活', dataIndex: 'active', key: 'active', width: 110 },
];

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
    const [bugRes, workloadRes] = await Promise.all([
      getPmBugStat({ projectId: projectId.value }),
      getPmWorkloadStat({ projectId: projectId.value }),
    ]);
    bugStat.value = bugRes ?? null;
    workload.value = workloadRes ?? [];
    if (projectId.value) {
      overview.value = await getPmProjectOverview(projectId.value);
    } else {
      overview.value = null;
    }
  } catch {
    message.error('加载统计数据失败');
  } finally {
    loading.value = false;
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
    </div>

    <div class="mb-4 grid grid-cols-4 gap-4">
      <div
        v-for="item in bugStatCards"
        :key="item.label"
        class="rounded-lg border border-gray-200 p-4"
      >
        <div class="text-sm text-gray-500">{{ item.label }}</div>
        <div class="mt-2 text-2xl font-semibold">{{ item.value }}</div>
      </div>
    </div>

    <div
      v-if="overview"
      class="mb-4 rounded-lg border border-gray-200 p-4"
    >
      <div class="mb-3 text-base font-semibold">
        项目概览：{{ overview.project?.name || '-' }}
      </div>
      <div class="grid grid-cols-6 gap-4 text-sm">
        <div>
          <div class="text-gray-500">任务总数</div>
          <div class="mt-1 font-semibold">{{ overview.taskTotal ?? 0 }}</div>
        </div>
        <div>
          <div class="text-gray-500">已完成任务</div>
          <div class="mt-1 font-semibold">{{ overview.taskDone ?? 0 }}</div>
        </div>
        <div>
          <div class="text-gray-500">缺陷总数</div>
          <div class="mt-1 font-semibold">{{ overview.bugTotal ?? 0 }}</div>
        </div>
        <div>
          <div class="text-gray-500">激活缺陷</div>
          <div class="mt-1 font-semibold">{{ overview.bugActive ?? 0 }}</div>
        </div>
        <div>
          <div class="text-gray-500">文件数量</div>
          <div class="mt-1 font-semibold">{{ overview.fileCount ?? 0 }}</div>
        </div>
        <div>
          <div class="text-gray-500">预计/实际工时</div>
          <div class="mt-1 font-semibold">
            {{ overview.estimateHours ?? 0 }} / {{ overview.actualHours ?? 0 }}
          </div>
        </div>
      </div>
    </div>

    <div class="mb-2 text-base font-semibold">人员工作量</div>
    <Table
      :columns="workloadColumns"
      :data-source="workload"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 1200 }"
      class="mb-6"
      row-key="userId"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          {{ PM_ROLE_LABELS[record.role as string] || record.role || '-' }}
        </template>
      </template>
    </Table>

    <div class="mb-2 text-base font-semibold">缺陷按人统计</div>
    <Table
      :columns="userBugColumns"
      :data-source="userBugList"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 700 }"
      row-key="userId"
      size="middle"
    />
  </Page>
</template>
