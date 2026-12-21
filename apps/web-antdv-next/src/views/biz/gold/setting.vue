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
  InputNumber,
  message,
  Space,
  Switch,
} from 'antdv-next';
import dayjs from 'dayjs';

import { getGoldOverview, getGoldPrices, saveGoldSetting } from '#/api/biz';

import { disabledStartDate } from './shared';

defineOptions({ name: 'BizGoldSetting' });

type SettingForm = {
  autoDeposit: boolean;
  buyMode: string;
  dailyAmount: number;
  expectedAnnualRate: number;
  feeRate: number;
  gramAmount: number;
  horizonDays: number;
  initialCapital: number;
  startDate?: Dayjs;
  unitAmount: number;
};

const loading = ref(false);
const saving = ref(false);
const overview = shallowRef<BizAdminApi.GoldOverview>();
const prices = shallowRef<BizAdminApi.GoldPrice[]>([]);

const setting = computed<BizAdminApi.GoldSetting>(
  () => overview.value?.setting || {},
);
const earliestDate = computed(() => prices.value[0]?.tradeDate || '');

const settingForm = reactive<SettingForm>({
  autoDeposit: true,
  buyMode: 'GRAM',
  dailyAmount: 50,
  expectedAnnualRate: 0.08,
  feeRate: 0,
  gramAmount: 0.05,
  horizonDays: 365,
  initialCapital: 0,
  startDate: dayjs(),
  unitAmount: 50,
});

function syncSettingForm(s?: BizAdminApi.GoldSetting) {
  if (!s) return;
  settingForm.buyMode = s.buyMode || 'GRAM';
  settingForm.unitAmount = Number(s.unitAmount ?? 50);
  settingForm.gramAmount = Number(s.gramAmount ?? 0.05);
  settingForm.dailyAmount = Number(s.dailyAmount ?? 50);
  settingForm.initialCapital = Number(s.initialCapital ?? 0);
  settingForm.feeRate = Number(s.feeRate ?? 0);
  settingForm.expectedAnnualRate = Number(s.expectedAnnualRate ?? 0.08);
  settingForm.horizonDays = Number(s.horizonDays ?? 365);
  settingForm.autoDeposit = Boolean(s.autoDeposit);
  settingForm.startDate = s.startDate ? dayjs(s.startDate) : dayjs();
}

async function loadSetting() {
  loading.value = true;
  try {
    const [overviewRes, pricesRes] = await Promise.all([
      getGoldOverview(),
      getGoldPrices(),
    ]);
    overview.value = overviewRes || {};
    prices.value = pricesRes || [];
    syncSettingForm(overview.value?.setting);
  } catch {
    message.error('加载投资参数失败');
  } finally {
    loading.value = false;
  }
}

function validateSetting(): null | string {
  if (!settingForm.buyMode) return '请选择买入方式';
  if (!settingForm.startDate) return '请选择开始日期';
  if (!(Number(settingForm.unitAmount) > 0)) return '每份金额需大于 0';
  if (!(Number(settingForm.gramAmount) > 0)) return '每次买入克数需大于 0';
  if (!(Number(settingForm.dailyAmount) > 0)) return '每日投入需大于 0';
  if (Number(settingForm.initialCapital) < 0) return '初始本金不能为负数';
  if (
    Number(settingForm.feeRate) < 0 ||
    Number(settingForm.feeRate) > 0.01
  ) {
    return '手续费率需在 0 ~ 0.01 之间';
  }
  if (
    Number(settingForm.expectedAnnualRate) < 0 ||
    Number(settingForm.expectedAnnualRate) > 1
  ) {
    return '预期年化需在 0 ~ 1 之间';
  }
  if (
    Number(settingForm.horizonDays) < 1 ||
    Number(settingForm.horizonDays) > 3650
  ) {
    return '预测天数需在 1 ~ 3650 之间';
  }
  return null;
}

async function handleSave() {
  const error = validateSetting();
  if (error) {
    message.warning(error);
    return;
  }
  saving.value = true;
  try {
    await saveGoldSetting({
      autoDeposit: settingForm.autoDeposit,
      buyMode: settingForm.buyMode,
      dailyAmount: Number(settingForm.dailyAmount),
      expectedAnnualRate: Number(settingForm.expectedAnnualRate),
      feeRate: Number(settingForm.feeRate),
      gramAmount: Number(settingForm.gramAmount),
      horizonDays: Number(settingForm.horizonDays),
      initialCapital: Number(settingForm.initialCapital),
      startDate: settingForm.startDate?.format('YYYY-MM-DD'),
      unitAmount: Number(settingForm.unitAmount),
    });
    message.success('参数已保存，收益已重算');
    await loadSetting();
  } catch {
    message.error('保存参数失败');
  } finally {
    saving.value = false;
  }
}

function resetSetting() {
  syncSettingForm(setting.value);
}

onMounted(loadSetting);
</script>

<template>
  <Page>
    <div class="gold-page">
      <div class="gold-card setting-card">
        <div class="section-head">
          <div>
            <div class="section-title">投资参数</div>
            <div class="section-sub">
              保存后立即按历史行情重新回放，收益指标同步更新
            </div>
          </div>
        </div>

        <Form layout="vertical">
          <div class="setting-grid">
            <FormItem label="买入方式">
              <div class="mode-options">
                <Button
                  :type="settingForm.buyMode === 'GRAM' ? 'primary' : 'default'"
                  @click="settingForm.buyMode = 'GRAM'"
                >
                  按克数买入
                </Button>
                <Button
                  :type="settingForm.buyMode === 'UNIT' ? 'primary' : 'default'"
                  @click="settingForm.buyMode = 'UNIT'"
                >
                  按份数买入
                </Button>
              </div>
            </FormItem>
            <FormItem label="每份金额">
              <InputNumber
                v-model:value="settingForm.unitAmount"
                :min="0.01"
                :precision="2"
                :step="10"
                class="w-full"
              />
              <div class="field-hint">按份数买入时每份金额（元）</div>
            </FormItem>
            <FormItem label="买入克数">
              <InputNumber
                v-model:value="settingForm.gramAmount"
                :min="0.0001"
                :precision="4"
                :step="0.01"
                class="w-full"
              />
              <div class="field-hint">按克数买入时每次克数</div>
            </FormItem>
            <FormItem label="每日投入">
              <InputNumber
                v-model:value="settingForm.dailyAmount"
                :min="0.01"
                :precision="2"
                :step="10"
                class="w-full"
              />
              <div class="field-hint">每个交易日自动投入的金额（元）</div>
            </FormItem>
            <FormItem label="初始本金">
              <InputNumber
                v-model:value="settingForm.initialCapital"
                :min="0"
                :precision="2"
                :step="1000"
                class="w-full"
              />
              <div class="field-hint">开始日期一次性入金（元）</div>
            </FormItem>
            <FormItem label="手续费率">
              <InputNumber
                v-model:value="settingForm.feeRate"
                :max="0.01"
                :min="0"
                :precision="4"
                :step="0.0002"
                class="w-full"
              />
              <div class="field-hint">0.0002 = 0.02%，填 0 表示免手续费</div>
            </FormItem>
            <FormItem label="预期年化">
              <InputNumber
                v-model:value="settingForm.expectedAnnualRate"
                :max="1"
                :min="0"
                :precision="4"
                :step="0.01"
                class="w-full"
              />
              <div class="field-hint">0.08 = 8%，用于预期目标价推算</div>
            </FormItem>
            <FormItem label="预测天数">
              <InputNumber
                v-model:value="settingForm.horizonDays"
                :max="3650"
                :min="1"
                :precision="0"
                :step="30"
                class="w-full"
              />
              <div class="field-hint">预期目标价按该天数折算</div>
            </FormItem>
            <FormItem label="开始日期">
              <DatePicker
                v-model:value="settingForm.startDate"
                :disabled-date="(current: any) => disabledStartDate(current, earliestDate)"
                class="w-full"
              />
              <div class="field-hint">
                最早可选 {{ earliestDate || '同步行情后确定' }}
              </div>
            </FormItem>
            <FormItem label="自动投入">
              <Switch v-model:checked="settingForm.autoDeposit" />
              <div class="field-hint">
                关闭后不再自动补记每日投入
              </div>
            </FormItem>
          </div>

          <div v-if="!prices.length" class="gold-alert">
            行情尚未同步，保存参数后无法完成回放，请先同步行情。
          </div>

          <Space>
            <Button type="primary" :loading="saving" @click="handleSave">
              保存并重算
            </Button>
            <Button @click="resetSetting">重置</Button>
          </Space>
        </Form>
      </div>
    </div>
  </Page>
</template>
