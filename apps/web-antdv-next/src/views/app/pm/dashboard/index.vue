<script setup lang="ts">
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { PmApi } from '#/api/pm';

import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, message, Progress, Table } from 'antdv-next';

import { getPmDashboard } from '#/api/pm';

import { PROJECT_PHASE_LABELS } from '../shared';

defineOptions({ name: 'PmDashboard' });

const loading = ref(false);
const dashboard = shallowRef<PmApi.Dashboard | null>(null);

const stats = computed(() => {
  const data = dashboard.value;
  return {
    bugs: data?.bugs ?? {
      active: 0,
      closed: 0,
      resolved: 0,
      severities: [],
      total: 0,
    },
    projectText: `项目集 ${data?.programs ?? 0} · 产品 ${data?.products ?? 0}`,
    projects: data?.projects ?? 0,
    taskText: `共 ${data?.tasks.total ?? 0} 个 · 进行中 ${data?.tasks.doing ?? 0}`,
    taskRate: data?.tasks.doneRate ?? 0,
    worklogSub: `累计 ${data?.worklog.totalHours ?? 0} 小时`,
    worklogMonth: data?.worklog.monthHours ?? 0,
    bugText: `缺陷总数 ${data?.bugs.total ?? 0} · 已关闭 ${data?.bugs.closed ?? 0}`,
  };
});

const projectProgress = computed(() => dashboard.value?.projectProgress ?? []);

const tickerItems = computed(() => {
  const items = dashboard.value?.activities ?? [];
  return items.length ? [...items, ...items] : [];
});

const projectColumns = [
  { title: '项目名称', dataIndex: 'name', key: 'name', ellipsis: true },
  { title: '阶段', key: 'phase', width: 110 },
  { title: '任务进度', key: 'progress', width: 220 },
  { title: '任务数', dataIndex: 'taskTotal', key: 'taskTotal', width: 90 },
  { title: '已完成', dataIndex: 'taskDone', key: 'taskDone', width: 90 },
  { title: '激活缺陷', dataIndex: 'bugActive', key: 'bugActive', width: 100 },
];

// ===== 图表 =====
const taskChartRef = ref<EchartsUIType>();
const bugChartRef = ref<EchartsUIType>();
const severityChartRef = ref<EchartsUIType>();
const worklogChartRef = ref<EchartsUIType>();

const { renderEcharts: renderTaskChart } = useEcharts(taskChartRef);
const { renderEcharts: renderBugChart } = useEcharts(bugChartRef);
const { renderEcharts: renderSeverityChart } = useEcharts(severityChartRef);
const { renderEcharts: renderWorklogChart } = useEcharts(worklogChartRef);

function renderCharts() {
  const data = dashboard.value;
  if (!data) return;

  renderTaskChart({
    color: ['#8c8c8c', '#1677ff', '#52c41a', '#d9d9d9'],
    legend: { bottom: 0, itemHeight: 10, itemWidth: 10 },
    series: [
      {
        avoidLabelOverlap: true,
        center: ['50%', '44%'],
        data: [
          { name: '未开始', value: data.tasks.wait },
          { name: '进行中', value: data.tasks.doing },
          { name: '已完成', value: data.tasks.done },
          { name: '已关闭', value: data.tasks.closed },
        ],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        radius: ['46%', '70%'],
        type: 'pie',
      },
    ],
    tooltip: { trigger: 'item' },
  } as any);

  renderBugChart({
    color: ['#cf1322', '#1677ff', '#52c41a'],
    legend: { bottom: 0, itemHeight: 10, itemWidth: 10 },
    series: [
      {
        avoidLabelOverlap: true,
        center: ['50%', '44%'],
        data: [
          { name: '激活', value: data.bugs.active },
          { name: '已解决', value: data.bugs.resolved },
          { name: '已关闭', value: data.bugs.closed },
        ],
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        radius: ['46%', '70%'],
        type: 'pie',
      },
    ],
    tooltip: { trigger: 'item' },
  } as any);

  const severityLabels: Record<number, string> = {
    1: '轻微',
    2: '一般',
    3: '严重',
    4: '致命',
  };
  renderSeverityChart({
    grid: { bottom: 24, containLabel: true, left: 8, right: 12, top: 12 },
    series: [
      {
        barWidth: 26,
        data: (data.bugs.severities || []).map((item) => item.count),
        itemStyle: { borderRadius: [4, 4, 0, 0], color: '#fa8c16' },
        type: 'bar',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisTick: { show: false },
      data: (data.bugs.severities || []).map(
        (item) => severityLabels[item.severity] || item.severity,
      ),
      type: 'category',
    },
    yAxis: {
      minInterval: 1,
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'value',
    },
  } as any);

  const trend = data.worklogTrend || [];
  renderWorklogChart({
    grid: { bottom: 24, containLabel: true, left: 8, right: 16, top: 16 },
    series: [
      {
        areaStyle: { color: 'rgba(22, 119, 255, 0.12)' },
        data: trend.map((item) => Number(item.hours || 0)),
        itemStyle: { color: '#1677ff' },
        lineStyle: { width: 2 },
        showSymbol: false,
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisTick: { show: false },
      boundaryGap: false,
      data: trend.map((item) => item.date?.slice(5)),
      type: 'category',
    },
    yAxis: {
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'value',
    },
  } as any);
}

async function loadData() {
  loading.value = true;
  try {
    dashboard.value = (await getPmDashboard()) || null;
    await nextTick();
    renderCharts();
  } catch {
    message.error('加载分析数据失败');
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div class="text-lg font-semibold">项目管理分析</div>
      <Button :loading="loading" @click="loadData">刷新</Button>
    </div>

    <div class="dynamic-ticker">
      <span class="dynamic-ticker-label">动态</span>
      <div v-if="tickerItems.length" class="dynamic-ticker-viewport">
        <div
          class="dynamic-ticker-track"
          :style="{ animationDuration: `${Math.min(60, Math.max(20, tickerItems.length * 2))}s` }"
        >
          <span
            v-for="(item, index) in tickerItems"
            :key="index"
            class="dynamic-ticker-item"
          >
            <span class="dynamic-ticker-time">{{ item.time }}</span>
            {{ item.content }}
          </span>
        </div>
      </div>
      <span v-else class="text-sm text-gray-400">暂无动态</span>
    </div>

    <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">项目总数</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.projects }}</div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.projectText }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">任务完成率</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.taskRate }}%</div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.taskText }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">激活缺陷</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.bugs.active }}</div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.bugText }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">本月工时</div>
        <div class="mt-2 text-2xl font-semibold">{{ stats.worklogMonth }}</div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.worklogSub }}</div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="mb-2 text-sm font-semibold">任务状态</div>
        <EchartsUI ref="taskChartRef" height="240px" />
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="mb-2 text-sm font-semibold">缺陷状态</div>
        <EchartsUI ref="bugChartRef" height="240px" />
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="mb-2 text-sm font-semibold">缺陷严重程度</div>
        <EchartsUI ref="severityChartRef" height="240px" />
      </div>
    </div>

    <div class="mt-4 rounded-lg border border-gray-200 p-4">
      <div class="mb-2 text-sm font-semibold">近 14 天工时投入</div>
      <EchartsUI ref="worklogChartRef" height="220px" />
    </div>

    <div class="mt-4">
      <div class="mb-2 text-base font-semibold">项目进度</div>
      <Table
        :columns="projectColumns"
        :data-source="projectProgress"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 800 }"
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'phase'">
            {{ PROJECT_PHASE_LABELS[record.phase as string] || '-' }}
          </template>
          <template v-else-if="column.key === 'progress'">
            <Progress
              :percent="record.progress"
              :stroke-color="record.bugActive > 0 ? '#fa8c16' : '#1677ff'"
              size="small"
            />
          </template>
        </template>
      </Table>
    </div>
  </Page>
</template>

<style scoped>
.dynamic-ticker {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
  padding: 0 12px;
  margin-bottom: 12px;
  overflow: hidden;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.dynamic-ticker-label {
  flex: none;
  font-size: 12px;
  color: #1677ff;
}

.dynamic-ticker-viewport {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
}

.dynamic-ticker-track {
  display: inline-block;
  animation: dynamic-ticker-scroll linear infinite;
}

.dynamic-ticker-track:hover {
  animation-play-state: paused;
}

.dynamic-ticker-item {
  display: inline-block;
  padding-right: 48px;
  font-size: 13px;
  color: #595959;
}

.dynamic-ticker-time {
  margin-right: 6px;
  color: #8c8c8c;
}

@keyframes dynamic-ticker-scroll {
  from {
    transform: translateX(0);
  }

  to {
    transform: translateX(-50%);
  }
}
</style>
