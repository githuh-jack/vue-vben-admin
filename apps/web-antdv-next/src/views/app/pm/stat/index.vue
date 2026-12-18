<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Card, Select, Table } from 'antdv-next';

import type { PmApi } from '#/api/pm';
import { getBugStat, getProjectList, getWorkloadStat } from '#/api/pm';

defineOptions({ name: 'PmStat' });

const roleMap: Record<string, string> = {
  admin: '管理员',
  owner: '项目集负责人',
  product: '产品经理',
  manager: '项目经理',
  dev: '研发',
  tester: '测试',
};

const loading = ref(false);
const projectList = shallowRef<PmApi.Project[]>([]);
const projectId = ref<number | undefined>(undefined);
const workload = shallowRef<PmApi.WorkloadRow[]>([]);
const bugStat = shallowRef<PmApi.BugStat | null>(null);

const workloadColumns = [
  { title: '人员', dataIndex: 'realName', width: 110 },
  { title: '角色', dataIndex: 'role', width: 90 },
  { title: '任务总数', dataIndex: 'taskTotal', width: 90 },
  { title: '已完成', dataIndex: 'taskDone', width: 80 },
  { title: '预计工时(h)', dataIndex: 'estimateHours', width: 110 },
  { title: '实际工时(h)', dataIndex: 'actualHours', width: 110 },
  { title: '缺陷总数', dataIndex: 'bugTotal', width: 90 },
  { title: '已解决', dataIndex: 'bugResolved', width: 80 },
  { title: '已关闭', dataIndex: 'bugClosed', width: 80 },
  { title: '未解决', dataIndex: 'bugActive', width: 80 },
];
const bugUserColumns = [
  { title: '人员', dataIndex: 'realName', width: 130 },
  { title: '缺陷总数', dataIndex: 'total', width: 100 },
  { title: '已解决', dataIndex: 'resolved', width: 100 },
  { title: '已关闭', dataIndex: 'closed', width: 100 },
  { title: '激活中', dataIndex: 'active', width: 100 },
];

async function load() {
  loading.value = true;
  try {
    const [w, b] = await Promise.all([
      getWorkloadStat(projectId.value),
      getBugStat(projectId.value),
    ]);
    workload.value = w ?? [];
    bugStat.value = b ?? null;
  } finally {
    loading.value = false;
  }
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
        placeholder="全部项目"
        style="width: 200px"
        @change="load"
      />
      <Button @click="load">刷新</Button>
    </div>

    <Card class="mb-4" title="缺陷概况">
      <div class="flex flex-wrap gap-6 text-center">
        <div>
          <div class="text-2xl font-semibold">{{ bugStat?.total ?? 0 }}</div>
          <div class="text-gray-500">缺陷总数</div>
        </div>
        <div>
          <div class="text-2xl font-semibold text-red-500">
            {{ bugStat?.active ?? 0 }}
          </div>
          <div class="text-gray-500">激活中</div>
        </div>
        <div>
          <div class="text-2xl font-semibold text-blue-500">
            {{ bugStat?.resolved ?? 0 }}
          </div>
          <div class="text-gray-500">已解决</div>
        </div>
        <div>
          <div class="text-2xl font-semibold text-green-600">
            {{ bugStat?.closed ?? 0 }}
          </div>
          <div class="text-gray-500">已关闭</div>
        </div>
        <div>
          <div class="text-2xl font-semibold">
            {{ bugStat?.fixed ?? 0 }} / {{ bugStat?.bydesign ?? 0 }} /
            {{ bugStat?.notrepro ?? 0 }} / {{ bugStat?.duplicate ?? 0 }}
          </div>
          <div class="text-gray-500">修复/设计如此/无法重现/重复</div>
        </div>
      </div>
    </Card>

    <Card class="mb-4" title="人员工时与任务统计">
      <Table
        :columns="workloadColumns"
        :data-source="workload"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.userId"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'role'">
            {{ roleMap[record.role] || record.role }}
          </template>
        </template>
      </Table>
    </Card>

    <Card title="缺陷完成情况(按人)">
      <Table
        :columns="bugUserColumns"
        :data-source="bugStat?.users ?? []"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.userId"
        size="middle"
      />
    </Card>
  </Page>
</template>
