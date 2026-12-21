<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { BizAdminApi } from '#/api/biz';
import type { EchartsUIType } from '@vben/plugins/echarts';

import {
  computed,
  nextTick,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, DatePicker, message, Modal, Space, Table } from 'antdv-next';
import dayjs from 'dayjs';

import {
  getGoldLatest,
  getGoldPrices,
  replayGold,
  syncGoldPrices,
} from '#/api/biz';

import {
  disabledFutureDate,
  fmtPrice,
  goldPagination,
  signedPct,
  tone,
} from './shared';

defineOptions({ name: 'BizGoldPrices' });

const { RangePicker } = DatePicker;

const loading = ref(false);
const syncing = ref(false);
const replaying = ref(false);
const prices = shallowRef<BizAdminApi.GoldPrice[]>([]);
const liveQuote = ref<BizAdminApi.GoldLatest>();
const pagination = goldPagination(12);
const range = ref<[Dayjs, Dayjs]>([
  dayjs().subtract(29, 'day'),
  dayjs(),
]);

/** 快捷日期范围 */
const presets = [
  { days: 30, key: '1m', label: '近30天' },
  { days: 90, key: '3m', label: '近三月' },
  { days: 365, key: '1y', label: '近一年' },
] as const;

function pickPreset(days: number) {
  range.value = [dayjs().subtract(days - 1, 'day'), dayjs()];
}

/** 当前区间是否与某个快捷范围一致 */
const activePreset = computed(() => {
  if (!range.value?.[0] || !range.value?.[1]) return '';
  const today = dayjs().format('YYYY-MM-DD');
  if (range.value[1].format('YYYY-MM-DD') !== today) return '';
  const days = range.value[1].diff(range.value[0], 'day') + 1;
  return presets.find((p) => p.days === days)?.key || '';
});

const columns = [
  { dataIndex: 'tradeDate', title: '交易日', width: 120 },
  { align: 'right' as const, dataIndex: 'openPrice', title: '开盘', width: 100 },
  { align: 'right' as const, dataIndex: 'highPrice', title: '最高', width: 100 },
  { align: 'right' as const, dataIndex: 'lowPrice', title: '最低', width: 100 },
  {
    align: 'right' as const,
    dataIndex: 'closePrice',
    title: '收盘',
    width: 110,
  },
  { key: 'change', title: '较前日', width: 110 },
  { dataIndex: 'source', title: '来源', width: 100 },
];

const livePrice = computed(() => Number(liveQuote.value?.price ?? 0));
const quoteTimeText = computed(() => liveQuote.value?.quoteTime || '—');

const priceRows = computed(() => {
  const list = prices.value || [];
  return list
    .map((p, index) => {
      const prev = index > 0 ? Number(list[index - 1]?.closePrice) : null;
      const close = Number(p.closePrice);
      const change = prev ? (close - prev) / prev : null;
      return { ...p, change };
    })
    .reverse();
});

const priceRangeText = computed(() =>
  prices.value.length
    ? `${prices.value[0]?.tradeDate} ~ ${prices.value[prices.value.length - 1]?.tradeDate}`
    : '—',
);
const lastPriceRow = computed(
  () => prices.value[prices.value.length - 1] || null,
);

const chartData = computed(() => {
  const dates: string[] = [];
  const closes: number[] = [];
  if (!range.value?.[0] || !range.value?.[1]) return { closes, dates };
  const start = range.value[0].format('YYYY-MM-DD');
  const end = range.value[1].format('YYYY-MM-DD');
  for (const p of prices.value) {
    const date = p.tradeDate || '';
    if (date < start || date > end) continue;
    dates.push(date);
    closes.push(Number(p.closePrice || 0));
  }
  return { closes, dates };
});

const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

/** 走势图主色（不使用红色） */
const TREND_COLOR = '#389e0d';

function renderChart() {
  const data = chartData.value;
  if (!data.dates.length) return;
  renderEcharts({
    grid: { bottom: 0, containLabel: true, left: '1%', right: '2%', top: 20 },
    series: [
      {
        areaStyle: {
          color: {
            colorStops: [
              { color: `${TREND_COLOR}47`, offset: 0 },
              { color: `${TREND_COLOR}05`, offset: 1 },
            ],
            type: 'linear',
            x: 0,
            x2: 0,
            y: 0,
            y2: 1,
          },
        },
        data: data.closes,
        itemStyle: { color: TREND_COLOR },
        lineStyle: { color: TREND_COLOR, width: 2 },
        name: '收盘价',
        showSymbol: false,
        type: 'line',
      },
    ],
    tooltip: {
      axisPointer: { lineStyle: { color: TREND_COLOR, width: 1 } },
      formatter: (params: any[]) => {
        const index = params?.[0]?.dataIndex ?? 0;
        const date = params?.[0]?.axisValue ?? '';
        const close = params?.[0]?.value;
        const prev = index > 0 ? data.closes[index - 1] : undefined;
        let changeText = '—';
        if (
          prev !== undefined &&
          prev !== null &&
          Number(prev) > 0 &&
          close !== undefined &&
          close !== null
        ) {
          const ratio = (Number(close) - Number(prev)) / Number(prev);
          const color =
            ratio > 0 ? '#389e0d' : ratio < 0 ? '#cf1322' : '#8c8c8c';
          changeText = `<span style="color:${color};font-weight:600">${
            ratio > 0 ? '+' : ''
          }${(ratio * 100).toFixed(2)}%</span>`;
        }
        return `${date}<br/>收盘 ${
          close === undefined || close === null
            ? '—'
            : Number(close).toFixed(2)
        } 元/克<br/>较前日 ${changeText}`;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: { formatter: (value: string) => value.slice(5) },
      axisTick: { show: false },
      boundaryGap: false,
      data: data.dates,
      splitLine: { show: true, lineStyle: { type: 'dashed' } },
      type: 'category',
    },
    yAxis: {
      axisLabel: { formatter: (value: number) => value.toFixed(0) },
      axisTick: { show: false },
      scale: true,
      splitNumber: 4,
      type: 'value',
    },
  } as any);
}

watch(chartData, async () => {
  await nextTick();
  renderChart();
});

async function loadPrices() {
  loading.value = true;
  try {
    const [pricesRes, latestRes] = await Promise.all([
      getGoldPrices(),
      getGoldLatest(),
    ]);
    prices.value = pricesRes || [];
    liveQuote.value = latestRes;
  } catch {
    message.error('加载行情数据失败');
  } finally {
    loading.value = false;
  }
}

function confirmAction(title: string, content: string): Promise<boolean> {
  return new Promise((resolve) => {
    Modal.confirm({
      cancelText: '取消',
      content,
      okText: '继续',
      onCancel: () => resolve(false),
      onOk: () => resolve(true),
      title,
    });
  });
}

async function doSync() {
  if (
    !(await confirmAction(
      '同步行情',
      '将从上海黄金交易所拉取 Au99.99 日行情（保留 2026-11 起），并重新回放收益，是否继续？',
    ))
  ) {
    return;
  }
  syncing.value = true;
  try {
    const res: any = await syncGoldPrices();
    const replay = res?.replay || {};
    message.success(
      `同步完成：拉取 ${res?.fetched ?? 0} 条，新增 ${res?.inserted ?? 0} 条，更新 ${
        res?.updated ?? 0
      } 条${replay.days ? `，回放 ${replay.days} 个交易日` : ''}`,
    );
    await loadPrices();
  } catch {
    message.error('同步行情失败');
  } finally {
    syncing.value = false;
  }
}

async function doReplay() {
  if (
    !(await confirmAction(
      '全量重算',
      '将按当前参数与历史行情重算全部定投模拟流水和每日快照，是否继续？',
    ))
  ) {
    return;
  }
  replaying.value = true;
  try {
    const res: any = await replayGold();
    message.success(
      res?.days
        ? `重算完成：${res.days} 个交易日，${res.trades ?? 0} 笔买入`
        : (res?.message ?? '重算完成'),
    );
  } catch {
    message.error('重算失败');
  } finally {
    replaying.value = false;
  }
}

onMounted(async () => {
  await loadPrices();
  await nextTick();
  renderChart();
});
</script>

<template>
  <Page>
    <div class="gold-page">
      <div class="mini-grid">
        <div class="metric-card">
          <span class="metric-label">最新价</span>
          <div class="metric-value">
            {{ fmtPrice(livePrice) }} <em>元/克</em>
          </div>
          <span class="metric-sub">{{ quoteTimeText }}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">行情条数</span>
          <div class="metric-value">{{ prices.length }} <em>条</em></div>
          <span class="metric-sub">2026-11 起保留</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">数据区间</span>
          <div class="metric-value range-text">{{ priceRangeText }}</div>
          <span class="metric-sub">上金所 Au99.99</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">最近交易日收盘</span>
          <div class="metric-value">
            {{ fmtPrice(lastPriceRow?.closePrice) }} <em>元/克</em>
          </div>
          <span class="metric-sub">
            {{ lastPriceRow?.tradeDate || '—' }}
          </span>
        </div>
      </div>

      <div class="gold-card mb-3">
        <div class="section-head">
          <div>
            <div class="section-title">行情走势</div>
            <div class="section-sub">
              Au99.99 日收盘价 · 当前范围
              {{ chartData.dates.length }} 个交易日
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button
              v-for="p in presets"
              :key="p.key"
              :type="activePreset === p.key ? 'primary' : 'default'"
              size="small"
              @click="pickPreset(p.days)"
            >
              {{ p.label }}
            </Button>
            <RangePicker
              v-model:value="range"
              :allow-clear="false"
              :disabled-date="disabledFutureDate"
            />
          </div>
        </div>
        <div v-if="!chartData.dates.length" class="chart-empty">
          所选日期范围内暂无行情数据
        </div>
        <div v-else class="h-[320px]">
          <EchartsUI ref="chartRef" height="100%" />
        </div>
      </div>

      <div class="gold-card">
        <div class="section-head">
          <div>
            <div class="section-title">Au99.99 日行情</div>
            <div class="section-sub">
              来源上金所 Dailyhq，重复同步按交易日覆盖更新
            </div>
          </div>
          <Space>
            <Button :loading="replaying" @click="doReplay">全量重算</Button>
            <Button type="primary" :loading="syncing" @click="doSync">
              手动同步
            </Button>
          </Space>
        </div>
        <div v-if="!loading && !prices.length" class="gold-alert">
          暂无行情数据，请先点击「手动同步」从上金所拉取 Au99.99 日行情。
        </div>
        <Table
          :columns="columns"
          :data-source="priceRows"
          :loading="loading"
          :pagination="pagination"
          :row-key="(record: any) => record.tradeDate"
          :scroll="{ x: 820 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'openPrice'">
              {{ fmtPrice(record.openPrice) }}
            </template>
            <template v-else-if="column.dataIndex === 'highPrice'">
              {{ fmtPrice(record.highPrice) }}
            </template>
            <template v-else-if="column.dataIndex === 'lowPrice'">
              {{ fmtPrice(record.lowPrice) }}
            </template>
            <template v-else-if="column.dataIndex === 'closePrice'">
              <b>{{ fmtPrice(record.closePrice) }}</b>
            </template>
            <template v-else-if="column.key === 'change'">
              <span :class="tone(record.change)">
                {{ signedPct(record.change) }}
              </span>
            </template>
          </template>
        </Table>
      </div>
    </div>
  </Page>
</template>
