<script setup lang="ts">
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { PaperBoatDashboard } from '#/api/system/paperBoat';

import { computed, nextTick, onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, message, Table, Tag } from 'antdv-next';

import { getPaperBoatDashboard } from '#/api/system/paperBoat';

defineOptions({ name: 'PaperBoatDashboard' });

const COIN_TYPE_LABELS: Record<string, string> = {
  admin_adjust: '后台调整',
  invite: '邀请奖励',
  mail: '系统邮件',
  recharge: '充值',
  redeem: '兑换码',
  register: '注册奖励',
  reward: '日常奖励',
  send_letter: '寄信消费',
  shop: '商城消费',
};

const LETTER_STATUS: Record<number, { color: string; text: string }> = {
  0: { color: 'default', text: '草稿' },
  1: { color: 'processing', text: '已发送' },
  2: { color: 'success', text: '已读' },
  3: { color: 'error', text: '已删除' },
};

const loading = ref(false);
const dashboard = shallowRef<PaperBoatDashboard | null>(null);

const stats = computed(() => {
  const data = dashboard.value;
  const invites = data?.invites ?? { rewardCoins: 0, total: 0 };
  return {
    coins: data?.coins ?? { expense: 0, income: 0, todayExpense: 0, todayIncome: 0 },
    inviteText: `邀请 ${invites.total} 人 · 奖励铜钱 ${invites.rewardCoins}`,
    invitesReward: invites.rewardCoins,
    letters: data?.letters ?? {
      abnormal: 0,
      publicCount: 0,
      read: 0,
      sent: 0,
      today: 0,
      total: 0,
    },
    userText: `今日新增 ${data?.users.today ?? 0} · 近7天 ${data?.users.week ?? 0}`,
    users: data?.users ?? { today: 0, total: 0, week: 0 },
  };
});

const recentLetters = computed(() => dashboard.value?.recentLetters ?? []);

const tickerItems = computed(() => {
  const items = dashboard.value?.activities ?? [];
  return items.length ? [...items, ...items] : [];
});

const letterColumns = [
  { title: '发信人', dataIndex: 'sender_name', key: 'sender_name', width: 140 },
  { title: '收信人', key: 'receiver', width: 140 },
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '状态', key: 'status', width: 100 },
  { title: '发送时间', dataIndex: 'send_time', key: 'send_time', width: 170 },
];

function fmtNumber(value?: number) {
  return Number(value || 0).toLocaleString();
}

// ===== 图表 =====
const trendChartRef = ref<EchartsUIType>();
const coinChartRef = ref<EchartsUIType>();

const { renderEcharts: renderTrendChart } = useEcharts(trendChartRef);
const { renderEcharts: renderCoinChart } = useEcharts(coinChartRef);

function renderCharts() {
  const data = dashboard.value;
  if (!data) return;

  const trend = data.trend || { dates: [], letters: [], users: [] };
  renderTrendChart({
    color: ['#1677ff', '#52c41a'],
    grid: { bottom: 32, containLabel: true, left: 8, right: 16, top: 16 },
    legend: { bottom: 0, itemHeight: 10, itemWidth: 12 },
    series: [
      {
        data: trend.users,
        itemStyle: { color: '#1677ff' },
        lineStyle: { width: 2 },
        name: '新增用户',
        showSymbol: false,
        smooth: true,
        type: 'line',
      },
      {
        data: trend.letters,
        itemStyle: { color: '#52c41a' },
        lineStyle: { width: 2 },
        name: '寄出信件',
        showSymbol: false,
        smooth: true,
        type: 'line',
      },
    ],
    tooltip: { trigger: 'axis' },
    xAxis: {
      axisTick: { show: false },
      boundaryGap: false,
      data: (trend.dates || []).map((date) => date.slice(5)),
      type: 'category',
    },
    yAxis: {
      minInterval: 1,
      splitLine: { lineStyle: { type: 'dashed' } },
      type: 'value',
    },
  } as any);

  renderCoinChart({
    legend: { bottom: 0, itemHeight: 10, itemWidth: 10 },
    series: [
      {
        center: ['50%', '44%'],
        data: (data.coinTypes || []).map((item) => ({
          name: COIN_TYPE_LABELS[item.type] || item.type,
          value: item.count,
        })),
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        radius: ['46%', '70%'],
        type: 'pie',
      },
    ],
    tooltip: {
      formatter: '{b}: {c} 笔 ({d}%)',
      trigger: 'item',
    },
  } as any);
}

async function loadData() {
  loading.value = true;
  try {
    dashboard.value = (await getPaperBoatDashboard()) || null;
    await nextTick();
    renderCharts();
  } catch {
    message.error('加载分析数据失败(需先在应用管理执行"初始化相关表")');
  } finally {
    loading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div class="text-lg font-semibold">传纸船分析</div>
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
        <div class="text-sm text-gray-500">用户总数</div>
        <div class="mt-2 text-2xl font-semibold">
          {{ fmtNumber(stats.users.total) }}
        </div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.userText }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">信件总数</div>
        <div class="mt-2 text-2xl font-semibold">
          {{ fmtNumber(stats.letters.total) }}
        </div>
        <div class="mt-1 text-xs text-gray-400">
          今日寄出 {{ stats.letters.today }} · 已读 {{ stats.letters.read }}
        </div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">铜钱收入</div>
        <div class="mt-2 text-2xl font-semibold">
          {{ fmtNumber(stats.coins.income) }}
        </div>
        <div class="mt-1 text-xs text-gray-400">
          支出 {{ fmtNumber(stats.coins.expense) }} · 今日收入
          {{ fmtNumber(stats.coins.todayIncome) }}
        </div>
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="text-sm text-gray-500">邀请奖励</div>
        <div class="mt-2 text-2xl font-semibold">
          {{ fmtNumber(stats.invitesReward) }}
        </div>
        <div class="mt-1 text-xs text-gray-400">{{ stats.inviteText }}</div>
      </div>
    </div>

    <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div class="rounded-lg border border-gray-200 p-4 lg:col-span-2">
        <div class="mb-2 text-sm font-semibold">近 14 天用户与信件</div>
        <EchartsUI ref="trendChartRef" height="250px" />
      </div>
      <div class="rounded-lg border border-gray-200 p-4">
        <div class="mb-2 text-sm font-semibold">铜钱流水构成</div>
        <EchartsUI ref="coinChartRef" height="250px" />
      </div>
    </div>

    <div class="mt-4">
      <div class="mb-2 text-base font-semibold">最近信件</div>
      <Table
        :columns="letterColumns"
        :data-source="recentLetters"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 760 }"
        row-key="id"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'receiver'">
            {{ record.receiver_name || '未指定收件人' }}
          </template>
          <template v-else-if="column.key === 'status'">
            <Tag :color="LETTER_STATUS[record.status as number]?.color">
              {{ LETTER_STATUS[record.status as number]?.text || record.status }}
            </Tag>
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
