<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { BizAdminApi } from '#/api/biz';

import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Space,
  Table,
} from 'antdv-next';
import dayjs from 'dayjs';

import {
  addGoldTrade,
  deleteGoldTrade,
  getGoldPrices,
  getGoldTrades,
  sellGold,
  updateGoldTrade,
} from '#/api/biz';

import {
  disabledFutureDate,
  fmtGrams,
  fmtMoney,
  fmtPrice,
  goldPagination,
} from './shared';

defineOptions({ name: 'BizGoldTrades' });

const loading = ref(false);
const saving = ref(false);
const visible = ref(false);
const trades = shallowRef<BizAdminApi.GoldTrade[]>([]);
const prices = shallowRef<BizAdminApi.GoldPrice[]>([]);
const pagination = goldPagination(10);

const columns = [
  { dataIndex: 'tradeDate', title: '交易日期', width: 130 },
  { dataIndex: 'tradeType', title: '类型', width: 90 },
  { dataIndex: 'channel', title: '交易方式', width: 110 },
  { align: 'right' as const, dataIndex: 'price', title: '成交价（元/克）', width: 150 },
  { align: 'right' as const, dataIndex: 'grams', title: '克数', width: 120 },
  { align: 'right' as const, dataIndex: 'amount', title: '金额（元）', width: 130 },
  { align: 'right' as const, dataIndex: 'fee', title: '手续费（元）', width: 130 },
  { dataIndex: 'note', title: '备注', ellipsis: true },
  { align: 'right' as const, key: 'action', title: '操作', width: 150 },
];

const form = reactive<{
  amount?: number;
  channel: 'BANK' | 'FUND';
  fee?: number;
  grams?: number;
  id?: number;
  note: string;
  tradeDate?: Dayjs;
}>({
  channel: 'FUND',
  fee: 0,
  note: '',
});

/** 按所选日期取当日或之前最近交易日的收盘价作为成交价 */
const closePick = computed<BizAdminApi.GoldPrice | null>(() => {
  if (!form.tradeDate) return null;
  const date = form.tradeDate.format('YYYY-MM-DD');
  let found: BizAdminApi.GoldPrice | null = null;
  for (const p of prices.value) {
    if ((p.tradeDate || '') <= date) found = p;
    else break;
  }
  return found;
});
const closePrice = computed(() => Number(closePick.value?.closePrice || 0));
const priceText = computed(() =>
  closePrice.value > 0 ? closePrice.value.toFixed(2) : '暂无行情',
);
/** 银行买入：成交价按金额/克数折算 */
const bankPrice = computed(() => {
  const amount = Number(form.amount || 0);
  const grams = Number(form.grams || 0);
  return amount > 0 && grams > 0 ? amount / grams : 0;
});
const bankPriceText = computed(() =>
  bankPrice.value > 0 ? bankPrice.value.toFixed(2) : '—',
);

const previewGrams = computed(() => {
  if (!(closePrice.value > 0)) return null;
  const amount = Number(form.amount || 0);
  return amount > 0 ? amount / closePrice.value : null;
});

const sellVisible = ref(false);
const sellSaving = ref(false);
const sellForm = reactive<{
  tradeDate?: Dayjs;
  channel: 'BANK' | 'FUND';
  grams?: number;
  price?: number;
  fee?: number;
  note: string;
}>({
  channel: 'FUND',
  fee: 0,
  note: '',
});

const sellClosePrice = computed(() => {
  if (!sellForm.tradeDate) return 0;
  const date = sellForm.tradeDate.format('YYYY-MM-DD');
  let found: BizAdminApi.GoldPrice | null = null;
  for (const p of prices.value) {
    if ((p.tradeDate || '') <= date) found = p;
    else break;
  }
  return Number(found?.closePrice || 0);
});

function openSellForm() {
  sellForm.tradeDate = dayjs();
  sellForm.channel = 'FUND';
  sellForm.grams = undefined;
  sellForm.price = undefined;
  sellForm.fee = 0;
  sellForm.note = '';
  sellVisible.value = true;
}

async function submitSell() {
  if (!sellForm.tradeDate) {
    message.warning('请选择卖出日期');
    return;
  }
  const grams = Number(sellForm.grams);
  if (!(grams > 0)) {
    message.warning('请输入卖出克数');
    return;
  }
  const price = Number(sellForm.price || 0) || sellClosePrice.value;
  sellSaving.value = true;
  try {
    await sellGold({
      tradeDate: sellForm.tradeDate.format('YYYY-MM-DD'),
      channel: sellForm.channel,
      grams,
      price: price > 0 ? price : undefined,
      fee: Number(sellForm.fee || 0),
      note: sellForm.note || '',
    });
    message.success('卖出记录已添加');
    sellVisible.value = false;
    await loadTrades();
  } catch {
    message.error('卖出失败');
  } finally {
    sellSaving.value = false;
  }
}

async function loadTrades() {
  loading.value = true;
  try {
    const res = await getGoldTrades();
    trades.value = res || [];
  } catch {
    message.error('加载买入流水失败');
  } finally {
    loading.value = false;
  }
}

async function loadPrices() {
  try {
    const res = await getGoldPrices();
    prices.value = res || [];
  } catch {
    // 收盘价加载失败时，提交前会提示无行情
  }
}

function openForm(record?: BizAdminApi.GoldTrade) {
  if (record) {
    form.id = record.id;
    form.channel = record.channel === 'BANK' ? 'BANK' : 'FUND';
    form.tradeDate = record.tradeDate ? dayjs(record.tradeDate) : undefined;
    form.amount = Number(record.amount || 0);
    form.grams = Number(record.grams || 0);
    form.fee = Number(record.fee || 0);
    form.note = record.note || '';
  } else {
    form.id = undefined;
    form.channel = 'FUND';
    form.tradeDate = dayjs();
    form.amount = undefined;
    form.grams = undefined;
    form.fee = 0;
    form.note = '';
  }
  visible.value = true;
}

async function submit() {
  if (!form.tradeDate) {
    message.warning('请选择买入日期');
    return;
  }
  const fee = Number(form.fee || 0);
  if (fee < 0) {
    message.warning('手续费不能为负数');
    return;
  }
  const payload: BizAdminApi.GoldTradePayload = {
    tradeDate: form.tradeDate.format('YYYY-MM-DD'),
    channel: form.channel,
    mode: 'AMOUNT',
    fee,
    note: form.note || '',
  };
  if (form.channel === 'BANK') {
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      message.warning('请输入买入金额');
      return;
    }
    const grams = Number(form.grams);
    if (!(grams > 0)) {
      message.warning('请输入买入克数');
      return;
    }
    payload.amount = amount;
    payload.grams = grams;
  } else {
    if (!(closePrice.value > 0)) {
      message.warning('所选日期暂无行情收盘价，无法确定成交价');
      return;
    }
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      message.warning('请输入买入金额');
      return;
    }
    payload.amount = amount;
  }
  saving.value = true;
  try {
    if (form.id) await updateGoldTrade(form.id, payload);
    else await addGoldTrade(payload);
    message.success(form.id ? '买入记录已更新' : '买入记录已添加');
    visible.value = false;
    await loadTrades();
  } catch {
    message.error('保存买入记录失败');
  } finally {
    saving.value = false;
  }
}

async function handleDelete(record: BizAdminApi.GoldTrade) {
  if (!record.id) return;
  try {
    await deleteGoldTrade(record.id);
    message.success('买入记录已删除');
    await loadTrades();
  } catch {
    message.error('删除买入记录失败');
  }
}

function exportTrades() {
  const header = [
    '交易日期',
    '类型',
    '交易方式',
    '成交价(元/克)',
    '克数',
    '金额(元)',
    '手续费(元)',
    '备注',
  ];
  const rows = trades.value.map((t) => [
    t.tradeDate,
    t.tradeType === 'SELL' ? '卖出' : '买入',
    t.channel === 'BANK' ? '银行' : '基金',
    Number(t.price || 0).toFixed(2),
    Number(t.grams || 0).toFixed(4),
    Number(t.amount || 0).toFixed(2),
    Number(t.fee || 0).toFixed(2),
    t.note || '',
  ]);
  const csv =
    '\uFEFF' +
    [header, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`)
          .join(','),
      )
      .join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gold-trades-${dayjs().format('YYYY-MM-DD')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

onMounted(() => {
  void loadPrices();
  void loadTrades();
});
</script>

<template>
  <Page>
    <div class="gold-page">
      <div class="gold-card">
        <div class="section-head">
          <div>
            <div class="section-title">买入流水</div>
            <div class="section-sub">
              实际买入记录，可手动新增与编辑；基金按收盘价成交，银行按金额与克数折算
            </div>
          </div>
          <Space>
            <Button :disabled="!trades.length" @click="exportTrades">
              导出 CSV
            </Button>
            <Button @click="openSellForm">卖出</Button>
            <Button type="primary" @click="openForm()">新增买入</Button>
          </Space>
        </div>
        <div v-if="!loading && !trades.length" class="gold-alert info">
          暂无买入流水，点击右上角「新增买入」记录实际买入。
        </div>
        <Table
          :columns="columns"
          :data-source="trades"
          :loading="loading"
          :pagination="pagination"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1000 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'tradeType'">
              <span :class="record.tradeType === 'SELL' ? 'text-red-500' : 'text-green-600'">
                {{ record.tradeType === 'SELL' ? '卖出' : '买入' }}
              </span>
            </template>
            <template v-else-if="column.dataIndex === 'channel'">
              {{ record.channel === 'BANK' ? '银行' : '基金' }}
            </template>
            <template v-else-if="column.dataIndex === 'price'">
              {{ fmtPrice(record.price) }}
            </template>
            <template v-else-if="column.dataIndex === 'grams'">
              {{ fmtGrams(record.grams) }}
            </template>
            <template v-else-if="column.dataIndex === 'amount'">
              <b>{{ fmtMoney(record.amount) }}</b>
            </template>
            <template v-else-if="column.dataIndex === 'fee'">
              {{ fmtMoney(record.fee) }}
            </template>
            <template v-else-if="column.dataIndex === 'note'">
              {{ record.note || '—' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button
                  v-if="record.tradeType !== 'SELL'"
                  size="small"
                  type="link"
                  @click="openForm(record)"
                >
                  编辑
                </Button>
                <Popconfirm
                  cancel-text="取消"
                  ok-text="删除"
                  title="删除该买入记录？"
                  @confirm="handleDelete(record)"
                >
                  <Button danger size="small" type="link">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
      </div>

      <Modal
        v-model:open="visible"
        :confirm-loading="saving"
        :title="form.id ? '编辑买入' : '新增买入'"
        @ok="submit"
      >
        <Form layout="vertical">
          <FormItem label="买入日期" required>
            <DatePicker
              v-model:value="form.tradeDate"
              :disabled-date="disabledFutureDate"
              class="w-full"
            />
          </FormItem>
          <FormItem label="买入方式">
            <div class="mode-options">
              <Button
                :type="form.channel === 'FUND' ? 'primary' : 'default'"
                @click="form.channel = 'FUND'"
              >
                基金
              </Button>
              <Button
                :type="form.channel === 'BANK' ? 'primary' : 'default'"
                @click="form.channel = 'BANK'"
              >
                银行
              </Button>
            </div>
          </FormItem>
          <template v-if="form.channel === 'FUND'">
            <FormItem label="成交价（元/克）">
              <Input :value="priceText" disabled />
              <div class="field-hint">
                <template v-if="closePick">
                  采用 {{ closePick.tradeDate }} 收盘价，自动确定
                </template>
                <template v-else>暂无可用行情，请先同步行情数据</template>
              </div>
            </FormItem>
            <FormItem label="买入金额（元）" required>
              <InputNumber
                v-model:value="form.amount"
                :min="0.01"
                :precision="2"
                :step="100"
                class="w-full"
              />
            </FormItem>
          </template>
          <template v-else>
            <FormItem label="买入金额（元）" required>
              <InputNumber
                v-model:value="form.amount"
                :min="0.01"
                :precision="2"
                :step="100"
                class="w-full"
              />
            </FormItem>
            <FormItem label="买入克数" required>
              <InputNumber
                v-model:value="form.grams"
                :min="0.0001"
                :precision="4"
                :step="0.01"
                class="w-full"
              />
            </FormItem>
            <FormItem label="成交价（元/克）">
              <Input :value="bankPriceText" disabled />
              <div class="field-hint">按买入金额 / 买入克数自动折算</div>
            </FormItem>
          </template>
          <FormItem label="手续费（元）">
            <InputNumber
              v-model:value="form.fee"
              :min="0"
              :precision="2"
              :step="1"
              class="w-full"
            />
          </FormItem>
          <FormItem label="备注">
            <Input
              v-model:value="form.note"
              :maxlength="64"
              placeholder="如：金店买入 / 银行积存金"
            />
          </FormItem>
          <div v-if="form.channel === 'FUND'" class="trade-amount">
            预计买入
            <b>{{ previewGrams === null ? '—' : previewGrams.toFixed(4) }}</b>
            克
          </div>
        </Form>
      </Modal>

      <Modal
        v-model:open="sellVisible"
        :confirm-loading="sellSaving"
        title="卖出黄金"
        @ok="submitSell"
      >
        <Form layout="vertical">
          <FormItem label="卖出日期" required>
            <DatePicker
              v-model:value="sellForm.tradeDate"
              :disabled-date="disabledFutureDate"
              class="w-full"
            />
          </FormItem>
          <FormItem label="卖出方式">
            <div class="mode-options">
              <Button
                :type="sellForm.channel === 'FUND' ? 'primary' : 'default'"
                @click="sellForm.channel = 'FUND'"
              >
                基金
              </Button>
              <Button
                :type="sellForm.channel === 'BANK' ? 'primary' : 'default'"
                @click="sellForm.channel = 'BANK'"
              >
                银行
              </Button>
            </div>
          </FormItem>
          <FormItem label="卖出克数" required>
            <InputNumber
              v-model:value="sellForm.grams"
              :min="0.0001"
              :precision="4"
              :step="0.01"
              class="w-full"
            />
          </FormItem>
          <FormItem label="成交价（元/克）">
            <InputNumber
              v-model:value="sellForm.price"
              :min="0"
              :precision="2"
              class="w-full"
              :placeholder="
                sellClosePrice > 0
                  ? `默认按收盘价 ${sellClosePrice.toFixed(2)}`
                  : '请手动填写成交价'
              "
            />
            <div class="field-hint">
              留空时按所选日期当日或之前最近交易日收盘价成交
            </div>
          </FormItem>
          <FormItem label="手续费（元）">
            <InputNumber
              v-model:value="sellForm.fee"
              :min="0"
              :precision="2"
              :step="1"
              class="w-full"
            />
          </FormItem>
          <FormItem label="备注">
            <Input
              v-model:value="sellForm.note"
              :maxlength="64"
              placeholder="如：金店回收 / 基金赎回"
            />
          </FormItem>
        </Form>
      </Modal>
    </div>
  </Page>
</template>
