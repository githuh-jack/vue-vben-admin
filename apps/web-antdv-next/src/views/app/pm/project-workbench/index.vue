<script setup lang="ts">
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { PmApi } from '#/api/pm';

import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Empty,
  message,
  Progress,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
  Timeline,
  TimelineItem,
} from 'antdv-next';

import { getPmProjectList, getPmProjectWorkbench } from '#/api/pm';

import {
  BUG_SEVERITY_LABELS,
  BUG_STATUS_LABELS,
  CASE_RESULT_LABELS,
  PLAN_STATUS_LABELS,
  PRIORITY_LABELS,
  PROJECT_PHASE_LABELS,
  STORY_STATUS_LABELS,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
} from '../shared';

defineOptions({ name: 'PmProjectWorkbenchPage' });

const projects = shallowRef<PmApi.Project[]>([]);
const projectId = ref<number>();
const loading = ref(false);
const data = ref<PmApi.ProjectWorkbench>();
const activeTab = ref('overview');

const tabs = [
  { key: 'overview', label: '概览' },
  { key: 'product', label: '产品与模块' },
  { key: 'story', label: '需求' },
  { key: 'task', label: '任务' },
  { key: 'bug', label: '缺陷' },
  { key: 'case', label: '用例' },
  { key: 'worklog', label: '工时' },
  { key: 'member', label: '成员' },
];

const projectOptions = computed(() =>
  projects.value.map((item) => ({ label: item.name, value: item.id! })),
);
const stats = computed<Record<string, number>>(() => data.value?.stats ?? {});
const project = computed(() => data.value?.project);

const productColumns = [
  { title: '产品名称', dataIndex: 'name', key: 'name' },
  { title: '所属项目集', dataIndex: 'programName', key: 'programName' },
  { title: '负责人', dataIndex: 'ownerName', key: 'ownerName', width: 120 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '描述', dataIndex: 'description', key: 'description' },
];
const moduleColumns = [
  { title: '模块名称', dataIndex: 'name', key: 'name' },
  { title: '所属产品', dataIndex: 'productName', key: 'productName' },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 90 },
];
const planColumns = [
  { title: '计划标题', dataIndex: 'title', key: 'title' },
  { title: '所属产品', dataIndex: 'productName', key: 'productName' },
  { title: '起止日期', key: 'dateRange', width: 220 },
  { title: '状态', key: 'status', width: 100 },
];
const storyColumns = [
  { title: '需求标题', dataIndex: 'title', key: 'title' },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 140 },
  { title: '模块', dataIndex: 'moduleName', key: 'moduleName', width: 140 },
  { title: '优先级', key: 'priority', width: 90 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 100 },
  { title: '状态', key: 'status', width: 90 },
];
const taskColumns = [
  { title: '任务名称', dataIndex: 'name', key: 'name' },
  { title: '关联需求', dataIndex: 'storyTitle', key: 'storyTitle', width: 180 },
  { title: '负责人', dataIndex: 'assignedToName', key: 'assignedToName', width: 110 },
  { title: '类型', key: 'type', width: 90 },
  { title: '状态', key: 'status', width: 90 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 100 },
  { title: '实际工时', dataIndex: 'actualHours', key: 'actualHours', width: 100 },
];
const bugColumns = [
  { title: '缺陷标题', dataIndex: 'title', key: 'title' },
  { title: '严重程度', key: 'severity', width: 100 },
  { title: '状态', key: 'status', width: 90 },
  { title: '提出人', dataIndex: 'openedByName', key: 'openedByName', width: 110 },
  { title: '指派给', dataIndex: 'assignedToName', key: 'assignedToName', width: 110 },
];
const caseColumns = [
  { title: '用例标题', dataIndex: 'title', key: 'title' },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 140 },
  { title: '模块', dataIndex: 'moduleName', key: 'moduleName', width: 140 },
  { title: '优先级', key: 'priority', width: 90 },
  { title: '最近结果', key: 'lastResult', width: 100 },
];
const worklogColumns = [
  { title: '日期', dataIndex: 'workDate', key: 'workDate', width: 120 },
  { title: '成员', dataIndex: 'realName', key: 'realName', width: 110 },
  { title: '任务', dataIndex: 'taskName', key: 'taskName', width: 180 },
  { title: '工时', dataIndex: 'hours', key: 'hours', width: 80 },
  { title: '工作内容', dataIndex: 'content', key: 'content' },
];
const memberColumns = [
  { title: '姓名', dataIndex: 'realName', key: 'realName' },
  { title: '账号', dataIndex: 'userName', key: 'userName', width: 140 },
  { title: '团队角色', dataIndex: 'role', key: 'role', width: 140 },
];

function storyStatusColor(status?: string) {
  if (status === 'active') return 'green';
  if (status === 'closed') return 'red';
  return 'default';
}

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

function caseResultColor(result?: string) {
  if (result === 'pass') return 'green';
  if (result === 'fail') return 'red';
  if (result === 'blocked') return 'orange';
  return 'default';
}

function activityColor(type?: string) {
  if (type === 'bug') return 'red';
  if (type === 'task') return 'blue';
  if (type === 'worklog') return 'green';
  return 'gray';
}

// ==================== 图表 ====================
const taskChartRef = ref<EchartsUIType>();
const hoursChartRef = ref<EchartsUIType>();
const memberChartRef = ref<EchartsUIType>();
const ganttChartRef = ref<EchartsUIType>();

const { renderEcharts: renderTaskChart } = useEcharts(taskChartRef);
const { renderEcharts: renderHoursChart } = useEcharts(hoursChartRef);
const { renderEcharts: renderMemberChart } = useEcharts(memberChartRef);
const { renderEcharts: renderGanttChart } = useEcharts(ganttChartRef);

const ganttItems = computed(() => (data.value?.taskSchedules ?? []).slice(-30));
const ganttHeight = computed(
  () =>
    `${Math.max(240, Math.min(680, ganttItems.value.length * 26 + 80))}px`,
);

function taskStatusColorHex(status?: string) {
  if (status === 'doing') return '#1677ff';
  if (status === 'done') return '#52c41a';
  if (status === 'closed') return '#d9d9d9';
  return '#8c8c8c';
}

function ganttDateLabel(value: number) {
  const date = new Date(value);
  return `${date.getMonth() + 1}-${date.getDate()}`;
}

function renderGanttItem(params: any, api: any) {
  const categoryIndex = api.value(0);
  const start = api.coord([api.value(1), categoryIndex]);
  const end = api.coord([api.value(2), categoryIndex]);
  const rowHeight = Number((api.size([0, 1]) as number[])[1] ?? 16);
  const barHeight = Math.min(18, rowHeight * 0.55) || 10;
  const coord = params.coordSys;
  const x = Math.max(start[0], coord.x);
  const endX = Math.min(Math.max(end[0], start[0] + 3), coord.x + coord.width);
  return {
    type: 'rect',
    shape: {
      x,
      y: start[1] - barHeight / 2,
      width: Math.max(endX - x, 1),
      height: barHeight,
      r: 3,
    },
    style: api.style(),
  };
}

function renderCharts() {
  const workbench = data.value;
  if (!workbench) {
    return;
  }
  const currentStats = workbench.stats ?? {};

  renderTaskChart({
    color: ['#8c8c8c', '#1677ff', '#52c41a', '#d9d9d9'],
    legend: { bottom: 0, itemHeight: 10, itemWidth: 10 },
    series: [
      {
        avoidLabelOverlap: true,
        center: ['50%', '44%'],
        data: [
          { name: '未开始', value: currentStats.taskWait ?? 0 },
          { name: '进行中', value: currentStats.taskDoing ?? 0 },
          { name: '已完成', value: currentStats.taskDone ?? 0 },
          { name: '已关闭', value: currentStats.taskClosed ?? 0 },
        ],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        radius: ['46%', '70%'],
        type: 'pie',
      },
    ],
    tooltip: { trigger: 'item' },
  } as any);

  renderHoursChart({
    grid: { bottom: 8, containLabel: true, left: 8, right: 16, top: 24 },
    series: [
      {
        barWidth: 36,
        data: [
          {
            itemStyle: { borderRadius: [4, 4, 0, 0], color: '#91caff' },
            value: Number(currentStats.estimateHours ?? 0),
          },
          {
            itemStyle: { borderRadius: [4, 4, 0, 0], color: '#1677ff' },
            value: Number(currentStats.taskEstimateHours ?? 0),
          },
          {
            itemStyle: { borderRadius: [4, 4, 0, 0], color: '#52c41a' },
            value: Number(currentStats.actualHours ?? 0),
          },
        ],
        label: { position: 'top', show: true },
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisTick: { show: false },
      data: ['项目预计', '任务预计', '实际工时'],
      type: 'category',
    },
    yAxis: {
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'value',
    },
  } as any);

  const memberItems = workbench.memberHours ?? [];
  renderMemberChart({
    grid: { bottom: 8, containLabel: true, left: 12, right: 30, top: 12 },
    series: [
      {
        barWidth: 14,
        data: memberItems.map((item) => Number(item.hours ?? 0)).reverse(),
        itemStyle: { borderRadius: [0, 7, 7, 0], color: '#1677ff' },
        label: { position: 'right', show: true },
        type: 'bar',
      },
    ],
    tooltip: { axisPointer: { type: 'shadow' }, trigger: 'axis' },
    xAxis: {
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'value',
    },
    yAxis: {
      axisTick: { show: false },
      data: memberItems.map((item) => item.name || '未知').reverse(),
      type: 'category',
    },
  } as any);

  const schedules = ganttItems.value;
  renderGanttChart({
    grid: { bottom: 30, left: 150, right: 30, top: 20 },
    series: [
      {
        data: schedules.map((item, index) => ({
          itemStyle: { color: taskStatusColorHex(item.status) },
          value: [
            index,
            new Date(item.startDate).getTime(),
            new Date(item.endDate).getTime(),
            item.actualHours ?? 0,
          ],
        })),
        encode: { x: [1, 2], y: 0 },
        renderItem: renderGanttItem,
        type: 'custom',
      },
    ],
    tooltip: {
      formatter: (params: any) => {
        const item = schedules[params.dataIndex];
        if (!item) {
          return '';
        }
        const status =
          TASK_STATUS_LABELS[item.status || ''] || item.status || '-';
        return [
          `<b>${item.name}</b>`,
          `状态：${status}`,
          `负责人：${item.assignee || '-'}`,
          `周期：${item.startDate} ~ ${item.endDate}`,
          `工时：实际 ${item.actualHours ?? 0} / 预计 ${item.estimateHours ?? '-'} 小时`,
        ].join('<br/>');
      },
    },
    xAxis: {
      axisLabel: { formatter: ganttDateLabel },
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'time',
    },
    yAxis: {
      axisLabel: { overflow: 'truncate', width: 130 },
      axisTick: { show: false },
      data: schedules.map((item) => item.name),
      inverse: true,
      type: 'category',
    },
  } as any);
}

async function loadProjects() {
  try {
    projects.value = (await getPmProjectList()) || [];
    if (!projectId.value && projects.value.length > 0) {
      projectId.value = projects.value[0]!.id;
      await loadData();
    }
  } catch {
    message.error('加载项目列表失败');
  }
}

async function loadData() {
  if (!projectId.value) {
    data.value = undefined;
    return;
  }
  loading.value = true;
  activeTab.value = 'overview';
  try {
    data.value = await getPmProjectWorkbench(projectId.value);
    await nextTick();
    renderCharts();
  } catch {
    message.error('加载项目工作台失败');
  } finally {
    loading.value = false;
  }
}

onMounted(loadProjects);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <span class="text-sm text-gray-500">当前项目</span>
      <Select
        v-model:value="projectId"
        :options="projectOptions"
        placeholder="请选择项目"
        show-search
        option-filter-prop="label"
        style="width: 260px"
        @change="loadData"
      />
      <Button :loading="loading" @click="loadData">刷新</Button>
    </div>

    <Empty v-if="!projectId" description="请选择项目查看工作台" />

    <Spin v-else :spinning="loading">
      <template v-if="data && project">
        <div class="mb-4 grid grid-cols-4 gap-4">
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">产品 / 模块</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.productCount ?? 0 }} / {{ stats.moduleCount ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              计划 {{ stats.planCount ?? 0 }} 个
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">需求</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.storyTotal ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              激活 {{ stats.storyActive ?? 0 }} / 关闭 {{ stats.storyClosed ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">任务</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.taskTotal ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              进行中 {{ stats.taskDoing ?? 0 }} / 已完成 {{ stats.taskDone ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">缺陷</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.bugTotal ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              激活 {{ stats.bugActive ?? 0 }} / 已解决 {{ stats.bugResolved ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">用例</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.caseTotal ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              通过 {{ stats.casePass ?? 0 }} / 失败 {{ stats.caseFail ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">预计工时</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.estimateHours ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">
              任务预计 {{ stats.taskEstimateHours ?? 0 }} 小时
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">实际工时</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.actualHours ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">累计登记工时</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-4">
            <div class="text-sm text-gray-500">团队成员</div>
            <div class="mt-2 text-2xl font-semibold">
              {{ stats.memberCount ?? 0 }}
            </div>
            <div class="mt-1 text-xs text-gray-400">项目全部成员</div>
          </div>
        </div>

        <Tabs v-model:active-key="activeTab" :items="tabs" />

        <div v-show="activeTab === 'overview'">
          <div class="mb-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div class="rounded-lg border border-gray-200 p-4">
              <div class="mb-2 text-sm font-semibold">任务完成情况</div>
              <EchartsUI ref="taskChartRef" height="220px" />
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <div class="mb-2 text-sm font-semibold">总工时对比</div>
              <EchartsUI ref="hoursChartRef" height="220px" />
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <div class="mb-2 text-sm font-semibold">各人消耗工时</div>
              <EchartsUI ref="memberChartRef" height="220px" />
            </div>
          </div>
          <div class="mb-4 rounded-lg border border-gray-200 p-4">
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span class="text-sm font-semibold">项目甘特图</span>
              <span class="text-xs text-gray-400">
                按任务创建/完成时间与工时登记起止展示，最近 30 个任务
              </span>
            </div>
            <EchartsUI ref="ganttChartRef" :height="ganttHeight" />
          </div>

          <Descriptions bordered :column="3" size="small" class="mb-4">
            <DescriptionsItem label="项目名称" :span="2">
              {{ project.name }}
            </DescriptionsItem>
            <DescriptionsItem label="状态">
              <Tag :color="project.status === 1 ? 'green' : 'red'">
                {{ project.status === 1 ? '进行中' : '已结束' }}
              </Tag>
            </DescriptionsItem>
            <DescriptionsItem label="项目集">
              {{ project.programName || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="项目经理">
              {{ project.managerName || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="项目阶段">
              {{ PROJECT_PHASE_LABELS[project.phase || ''] || project.phase || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="开始日期">
              {{ project.startDate || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="结束日期">
              {{ project.endDate || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="预算">
              {{ project.budget ?? '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="预计工时">
              {{ project.estimateHours ?? '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="任务完成率">
              <Progress
                :percent="Number(stats.taskRate ?? 0)"
                size="small"
                style="max-width: 220px"
              />
            </DescriptionsItem>
            <DescriptionsItem label="项目描述" :span="3">
              {{ project.description || '-' }}
            </DescriptionsItem>
          </Descriptions>

          <div class="grid grid-cols-2 gap-4">
            <div class="rounded-lg border border-gray-200 p-4">
              <div class="mb-3 text-base font-semibold">需求 / 任务 / 缺陷分布</div>
              <Descriptions :column="1" size="small">
                <DescriptionsItem label="需求">
                  草稿 {{ stats.storyDraft ?? 0 }}，激活
                  {{ stats.storyActive ?? 0 }}，关闭
                  {{ stats.storyClosed ?? 0 }}
                </DescriptionsItem>
                <DescriptionsItem label="任务">
                  未开始 {{ stats.taskWait ?? 0 }}，进行中
                  {{ stats.taskDoing ?? 0 }}，已完成
                  {{ stats.taskDone ?? 0 }}，关闭
                  {{ stats.taskClosed ?? 0 }}
                </DescriptionsItem>
                <DescriptionsItem label="缺陷">
                  激活 {{ stats.bugActive ?? 0 }}，已解决
                  {{ stats.bugResolved ?? 0 }}，关闭
                  {{ stats.bugClosed ?? 0 }}
                </DescriptionsItem>
                <DescriptionsItem label="用例">
                  通过 {{ stats.casePass ?? 0 }}，失败
                  {{ stats.caseFail ?? 0 }}，阻塞
                  {{ stats.caseBlocked ?? 0 }}，未执行
                  {{ stats.caseNone ?? 0 }}
                </DescriptionsItem>
              </Descriptions>
            </div>
            <div class="rounded-lg border border-gray-200 p-4">
              <div class="mb-3 text-base font-semibold">近期动态</div>
              <Timeline v-if="data.activities.length">
                <TimelineItem
                  v-for="(item, index) in data.activities"
                  :key="index"
                  :color="activityColor(item.type)"
                >
                  <div class="text-xs text-gray-400">{{ item.time }}</div>
                  <div class="mt-1 text-sm">{{ item.content }}</div>
                </TimelineItem>
              </Timeline>
              <Empty v-else description="暂无动态" />
            </div>
          </div>
        </div>

        <div v-show="activeTab === 'product'">
          <div class="mb-2 text-base font-semibold">关联产品</div>
          <Table
            :columns="productColumns"
            :data-source="data.products"
            :pagination="false"
            :scroll="{ x: 900 }"
            class="mb-6"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <Tag :color="record.status === 1 ? 'green' : 'red'">
                  {{ record.status === 1 ? '启用' : '停用' }}
                </Tag>
              </template>
              <template v-else-if="column.key === 'description'">
                {{ record.description || '-' }}
              </template>
            </template>
          </Table>

          <div class="mb-2 text-base font-semibold">模块</div>
          <Table
            :columns="moduleColumns"
            :data-source="data.modules"
            :pagination="false"
            class="mb-6"
            row-key="id"
            size="small"
          />

          <div class="mb-2 text-base font-semibold">计划</div>
          <Table
            :columns="planColumns"
            :data-source="data.plans"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'dateRange'">
                {{ record.startDate || '-' }} ~ {{ record.endDate || '-' }}
              </template>
              <template v-else-if="column.key === 'status'">
                <Tag
                  :color="
                    record.status === 2
                      ? 'green'
                      : record.status === 1
                        ? 'blue'
                        : 'default'
                  "
                >
                  {{ PLAN_STATUS_LABELS[record.status as number] || '-' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'story'">
          <Table
            :columns="storyColumns"
            :data-source="data.stories"
            :pagination="false"
            :scroll="{ x: 900 }"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'priority'">
                {{ PRIORITY_LABELS[record.priority as number] || '-' }}
              </template>
              <template v-else-if="column.key === 'estimateHours'">
                {{ record.estimateHours ?? '-' }}
              </template>
              <template v-else-if="column.key === 'status'">
                <Tag :color="storyStatusColor(record.status)">
                  {{ STORY_STATUS_LABELS[record.status as string] || record.status || '-' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'task'">
          <Table
            :columns="taskColumns"
            :data-source="data.tasks"
            :pagination="false"
            :scroll="{ x: 1100 }"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'type'">
                {{ TASK_TYPE_LABELS[record.type as string] || '-' }}
              </template>
              <template v-else-if="column.key === 'status'">
                <Tag :color="taskStatusColor(record.status)">
                  {{ TASK_STATUS_LABELS[record.status as string] || record.status || '-' }}
                </Tag>
              </template>
              <template v-else-if="column.key === 'estimateHours'">
                {{ record.estimateHours ?? '-' }}
              </template>
              <template v-else-if="column.key === 'actualHours'">
                {{ record.actualHours ?? 0 }}
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'bug'">
          <Table
            :columns="bugColumns"
            :data-source="data.bugs"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'severity'">
                <Tag>{{ BUG_SEVERITY_LABELS[record.severity as number] || '-' }}</Tag>
              </template>
              <template v-else-if="column.key === 'status'">
                <Tag :color="bugStatusColor(record.status)">
                  {{ BUG_STATUS_LABELS[record.status as string] || record.status || '-' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'case'">
          <Table
            :columns="caseColumns"
            :data-source="data.cases"
            :pagination="false"
            :scroll="{ x: 900 }"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'priority'">
                {{ PRIORITY_LABELS[record.priority as number] || '-' }}
              </template>
              <template v-else-if="column.key === 'lastResult'">
                <Tag :color="caseResultColor(record.lastResult)">
                  {{ CASE_RESULT_LABELS[record.lastResult || 'none'] || '未执行' }}
                </Tag>
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'worklog'">
          <Table
            :columns="worklogColumns"
            :data-source="data.worklogs"
            :pagination="false"
            :scroll="{ x: 900 }"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'realName'">
                {{ record.realName || record.userName || '-' }}
              </template>
              <template v-else-if="column.key === 'taskName'">
                {{ record.taskName || '-' }}
              </template>
              <template v-else-if="column.key === 'content'">
                {{ record.content || '-' }}
              </template>
            </template>
          </Table>
        </div>

        <div v-show="activeTab === 'member'">
          <Table
            :columns="memberColumns"
            :data-source="data.members"
            :pagination="false"
            row-key="id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'realName'">
                {{ record.realName || record.userName || '-' }}
              </template>
              <template v-else-if="column.key === 'role'">
                {{ record.role || '-' }}
              </template>
            </template>
          </Table>
        </div>
      </template>
      <Empty v-else description="暂无项目数据" />
    </Spin>
  </Page>
</template>
