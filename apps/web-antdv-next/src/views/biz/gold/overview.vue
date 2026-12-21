<script lang="ts" setup>
import type { BizAdminApi } from '#/api/biz';
import type { EchartsUIType } from '@vben/plugins/echarts';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue';

import { Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';

import { Button, message, Modal, Space } from 'antdv-next';
import dayjs from 'dayjs';

import { getGoldLatest, getGoldOverview, syncGoldPrices } from '#/api/biz';

import {
  fmtGrams,
  fmtMoney,
  fmtPrice,
  goldRanges,
  pct,
  signedMoney,
  signedPct,
  tone,
} from './shared';

defineOptions({ name: 'BizGoldOverview' });

const loading = ref(false);
const syncing = ref(false);

const overview = shallowRef<BizAdminApi.GoldOverview>();
const liveQuote = ref<BizAdminApi.GoldLatest>();
const rangeKey = ref('1y');

const summary = computed<BizAdminApi.GoldSummary>(
  () => overview.value?.summary || {},
);
const trend = computed<BizAdminApi.GoldTrend>(
  () => overview.value?.trend || {},
);

const livePrice = computed(() =>
  Number(liveQuote.value?.price ?? overview.value?.latest?.price ?? 0),
);
const quoteTimeText = computed(
  () =>
    liveQuote.value?.quoteTime || overview.value?.latest?.quoteTime || '—',
);

const chartData = computed(() => {
  const source = trend.value;
  const dates = source.dates || [];
  const closes = source.closes || [];
  const buys = source.buys || [];
  const profits = source.profits || [];
  const range = goldRanges.find((r) => r.key === rangeKey.value) || goldRanges[0]!;
  if (!range.days) return { buys, closes, dates, profits };
  const cutoff = dayjs().subtract(range.days, 'day').format('YYYY-MM-DD');
  const filteredDates: string[] = [];
  const filteredCloses: number[] = [];
  const filteredProfits: number[] = [];
  dates.forEach((date, index) => {
    if (date >= cutoff) {
      filteredDates.push(date);
      filteredCloses.push(Number(closes[index]));
      filteredProfits.push(Number(profits[index] || 0));
    }
  });
  return {
    buys: buys.filter((b) => b.date && b.date >= cutoff),
    closes: filteredCloses,
    dates: filteredDates,
    profits: filteredProfits,
  };
});

const dailyReturns = computed(() =>
  chartData.value.dates
    .map((date, index) => ({
      date,
      profit: Number(chartData.value.profits?.[index] || 0),
    }))
    .reverse(),
);

// ===== ECharts =====
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

function renderChart() {
  const data = chartData.value;
  if (!data.dates.length) return;

  const buyMap = new Map<string, { amount: number; grams: number }>();
  (data.buys || []).forEach((b) => {
    if (!b.date) return;
    const prev = buyMap.get(b.date) || { amount: 0, grams: 0 };
    buyMap.set(b.date, {
      amount: prev.amount + Number(b.amount || 0),
      grams: prev.grams + Number(b.grams || 0),
    });
  });

  const buyPoints = data.dates
    .map((date, index) =>
      buyMap.has(date) ? [date, Number(data.closes[index])] : null,
    )
    .filter(Boolean);

  renderEcharts({
    grid: { bottom: 0, containLabel: true, left: '1%', right: '2%', top: 20 },
    series: [
      {
        areaStyle: {
          color: {
            colorStops: [
              { color: 'rgba(201, 162, 74, 0.28)', offset: 0 },
              { color: 'rgba(201, 162, 74, 0.02)', offset: 1 },
            ],
            type: 'linear',
            x: 0,
            x2: 0,
            y: 0,
            y2: 1,
          },
        },
        data: data.closes,
        itemStyle: { color: '#c9a24a' },
        lineStyle: { width: 2 },
        name: '收盘价',
        showSymbol: false,
        type: 'line',
      },
      {
        data: buyPoints,
        itemStyle: { borderColor: '#fff', borderWidth: 1, color: '#cf1322' },
        name: '实际买入',
        symbol: 'circle',
        symbolSize: 8,
        type: 'scatter',
      },
    ],
    tooltip: {
      axisPointer: { lineStyle: { color: '#c9a24a', width: 1 } },
      formatter: (params: any[]) => {
        const date = params?.[0]?.axisValue ?? '';
        const closeParam = params.find((p) => p.seriesName === '收盘价');
        const close =
          closeParam?.value === undefined ? null : Number(closeParam.value);
        const buy = buyMap.get(date);
        let html = `${date}<br/>收盘 ${
          close === null ? '—' : close.toFixed(2)
        } 元/克`;
        if (buy) {
          html += `<br/>买入 ${buy.amount.toFixed(2)} 元 · ${buy.grams.toFixed(
            4,
          )} 克`;
        }
        return html;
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

// ===== 数据加载 =====
async function loadOverview(silent = false) {
  if (!silent) loading.value = true;
  try {
    const res = await getGoldOverview();
    overview.value = res || {};
    liveQuote.value = overview.value?.latest;
  } catch {
    message.error('加载黄金投资数据失败');
  } finally {
    if (!silent) loading.value = false;
  }
}

async function refreshQuote() {
  try {
    const res = await getGoldLatest();
    if (res) liveQuote.value = res;
  } catch {
    // 静默刷新最新价
  }
}

// ===== 操作 =====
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
      '将从上海黄金交易所拉取 Au99.99 全量日行情，并重新回放收益，是否继续？',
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
    await loadOverview(true);
  } catch {
    message.error('同步行情失败');
  } finally {
    syncing.value = false;
  }
}

let quoteTimer: null | ReturnType<typeof setInterval> = null;
function onVisible() {
  if (!document.hidden) refreshQuote();
}

onMounted(async () => {
  await loadOverview();
  await nextTick();
  renderChart();
  quoteTimer = setInterval(refreshQuote, 15_000);
  document.addEventListener('visibilitychange', onVisible);
});

onBeforeUnmount(() => {
  if (quoteTimer) clearInterval(quoteTimer);
  document.removeEventListener('visibilitychange', onVisible);
});
</script>

<template>
  <Page auto-content-height content-class="gold-scroll">
    <div class="gold-page gold-overview">
      <div class="gold-hero">
        <div>
          <div class="hero-title">黄金投资</div>
          <div class="hero-sub">Au99.99 · 元/克 · 每日定投按历史行情回放</div>
          <div class="hero-grams">
            <span class="hero-grams-label">实际克数</span>
            <span class="hero-grams-value">
              {{ fmtGrams(summary.actualGrams) }}
            </span>
            <em>克</em>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="quote-card">
            <div class="flex items-baseline gap-1">
              <span class="quote-label">最新价</span>
              <span class="quote-price">{{ fmtPrice(livePrice) }}</span>
              <span class="quote-unit">元/克</span>
            </div>
            <div class="quote-time">{{ quoteTimeText }}</div>
          </div>
          <Button :loading="loading" @click="loadOverview()">刷新</Button>
          <Button type="primary" :loading="syncing" @click="doSync">
            同步行情
          </Button>
        </div>
      </div>

      <div class="metric-section mt-3">
        <div class="metric-section-head">
          <span class="metric-section-title">定投预期</span>
          <span class="metric-section-sub">
            按每日定投参数与历史行情模拟
          </span>
        </div>
        <div class="metric-grid">
          <div class="metric-card">
            <span class="metric-label">预期投入</span>
            <div class="metric-value">
              {{ fmtMoney(summary.expectedInvested) }}
            </div>
            <span class="metric-sub">已投 {{ summary.investDays || 0 }} 天</span>
          </div>
          <div class="metric-card emphasis">
            <span class="metric-label">预期价值</span>
            <div class="metric-value">
              {{ fmtMoney(summary.expectedValue) }}
            </div>
            <span class="metric-sub">
              持仓 {{ fmtGrams(summary.expectedGrams) }} 克 · 现金
              {{ fmtMoney(summary.expectedCash) }}
            </span>
          </div>
          <div class="metric-card">
            <span class="metric-label">预期收益</span>
            <div class="metric-value" :class="tone(summary.expectedProfit)">
              {{ signedMoney(summary.expectedProfit) }}
            </div>
            <span class="metric-sub" :class="tone(summary.expectedProfit)">
              {{ signedPct(summary.expectedReturn) }}
            </span>
          </div>
          <div class="metric-card">
            <span class="metric-label">当前均价</span>
            <div class="metric-value">
              {{ fmtPrice(summary.expectedAvgCost) }} <em>元/克</em>
            </div>
            <span class="metric-sub">现价 {{ fmtPrice(livePrice) }} 元/克</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">预期目标价</span>
            <div class="metric-value">
              {{ fmtPrice(summary.projectedPrice) }} <em>元/克</em>
            </div>
            <span class="metric-sub">
              按年化 {{ pct(summary.expectedAnnualRate) }} ·
              {{ summary.horizonDays || 0 }} 天
            </span>
          </div>
        </div>
      </div>

      <div class="metric-section">
        <div class="metric-section-head">
          <span class="metric-section-title">实际买入</span>
          <span class="metric-section-sub">
            按「买入流水」中手动记录的实际买入计算
          </span>
        </div>
        <div class="metric-grid">
          <div class="metric-card">
            <span class="metric-label">实际投入</span>
            <div class="metric-value">
              {{ fmtMoney(summary.actualInvested) }}
            </div>
            <span class="metric-sub">买入金额 + 手续费</span>
          </div>
          <div class="metric-card emphasis">
            <span class="metric-label">实际价值</span>
            <div class="metric-value">
              {{ fmtMoney(summary.actualValue) }}
            </div>
            <span class="metric-sub">
              持仓 {{ fmtGrams(summary.actualGrams) }} 克
            </span>
          </div>
          <div class="metric-card">
            <span class="metric-label">实际收益</span>
            <div class="metric-value" :class="tone(summary.actualProfit)">
              {{ signedMoney(summary.actualProfit) }}
            </div>
            <span class="metric-sub">按最新价估算</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">当前均价</span>
            <div class="metric-value">
              {{ fmtPrice(summary.actualAvgCost) }} <em>元/克</em>
            </div>
            <span class="metric-sub">
              含手续费 · 现价 {{ fmtPrice(livePrice) }} 元/克
            </span>
          </div>
          <div class="metric-card">
            <span class="metric-label">预期目标价</span>
            <div class="metric-value">
              {{ fmtPrice(summary.projectedPrice) }} <em>元/克</em>
            </div>
            <span class="metric-sub">
              按年化 {{ pct(summary.expectedAnnualRate) }} ·
              {{ summary.horizonDays || 0 }} 天
            </span>
          </div>
        </div>
      </div>

      <div class="gold-card">
        <div class="section-head">
          <div>
            <div class="section-title">金价走势与实际买入点</div>
            <div class="section-sub">
              Au99.99 收盘价 · 红点为实际买入日 · 下方为每日收益 ·
              {{ chartData.dates.length }} 个交易日
            </div>
          </div>
          <Space>
            <Button
              v-for="r in goldRanges"
              :key="r.key"
              :type="rangeKey === r.key ? 'primary' : 'default'"
              size="small"
              @click="rangeKey = r.key"
            >
              {{ r.label }}
            </Button>
          </Space>
        </div>
        <div v-if="!chartData.dates.length" class="chart-empty">
          暂无可绘制的行情数据
        </div>
        <div v-else class="gold-chart">
          <EchartsUI ref="chartRef" height="100%" />
        </div>
        <div v-if="chartData.dates.length" class="daily-profit">
          <div class="daily-profit-head">
            <span>每日收益</span>
            <span>红涨绿跌 · 元</span>
          </div>
          <div class="daily-profit-list">
            <div
              v-for="item in dailyReturns"
              :key="item.date"
              class="daily-profit-item"
            >
              <span class="daily-profit-date">{{ item.date.slice(5) }}</span>
              <span class="daily-profit-value" :class="tone(item.profit)">
                {{ signedMoney(item.profit) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Page>
</template>
