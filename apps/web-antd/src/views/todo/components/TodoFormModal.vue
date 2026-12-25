<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { computed, reactive, ref, watch } from 'vue';

import {
  Button,
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  message,
  Modal,
  Radio,
  Select,
  Switch,
} from 'ant-design-vue';

import { saveTodoItem } from '#/api/todo';

import { TODO_COLORS, rruleValue } from '../utils';

const props = defineProps<{
  defaultGroupId?: null | number;
  groups: TodoApi.Group[];
  item?: null | TodoApi.Item;
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'saved'): void;
  (e: 'update:open', value: boolean): void;
}>();

type RepeatType =
  | 'custom'
  | 'daily'
  | 'monthly'
  | 'none'
  | 'week'
  | 'weekday'
  | 'yearly';

const OFFSET_PRESETS = [
  { label: '准时', value: 0 },
  { label: '提前5分钟', value: 5 },
  { label: '提前15分钟', value: 15 },
  { label: '提前30分钟', value: 30 },
  { label: '提前1小时', value: 60 },
  { label: '提前1天', value: 1440 },
];

const WEEK_OPTIONS = [
  { label: '周一', value: 'MO' },
  { label: '周二', value: 'TU' },
  { label: '周三', value: 'WE' },
  { label: '周四', value: 'TH' },
  { label: '周五', value: 'FR' },
  { label: '周六', value: 'SA' },
  { label: '周日', value: 'SU' },
];

const form = reactive({
  color: '',
  content: '',
  customOffset: null as null | number,
  dueTime: '',
  /** 0 表示未分组，提交时转换为 null */
  groupId: 0,
  offsets: [] as number[],
  priority: 0,
  remindEnabled: false,
  remindTime: '',
  title: '',
});

const repeatType = ref<RepeatType>('none');
const interval = ref(1);
const weekDays = ref<string[]>([]);
const monthDay = ref(1);
const endType = ref<'count' | 'date' | 'never'>('never');
const endDate = ref('');
const endCount = ref(10);
const customRrule = ref('');
const saving = ref(false);

const isEdit = computed(() => Boolean(props.item?.id));

const intervalUnit = computed(() => {
  if (repeatType.value === 'week' || repeatType.value === 'weekday') {
    return '周';
  }
  if (repeatType.value === 'monthly') {
    return '月';
  }
  if (repeatType.value === 'yearly') {
    return '年';
  }
  return '天';
});

const offsetOptions = computed(() => {
  const options = [...OFFSET_PRESETS];
  for (const value of form.offsets) {
    if (!options.some((option) => option.value === value)) {
      options.push({ label: `提前${value}分钟`, value });
    }
  }
  return options;
});

const monthDayOptions = Array.from({ length: 31 }, (_, index) => ({
  label: `每月${index + 1}日`,
  value: index + 1,
}));

watch(
  () => props.open,
  (open) => {
    if (open) {
      initForm();
    }
  },
);

function resetRepeat() {
  repeatType.value = 'none';
  interval.value = 1;
  weekDays.value = [];
  monthDay.value = 1;
  endType.value = 'never';
  endDate.value = '';
  endCount.value = 10;
  customRrule.value = '';
}

function initForm() {
  const item = props.item;
  resetRepeat();
  form.title = item?.title ?? '';
  form.content = item?.content ?? '';
  form.groupId = item?.groupId ?? props.defaultGroupId ?? 0;
  form.priority = item?.priority ?? 0;
  form.color = item?.color ?? '';
  form.dueTime = item?.dueTime ?? '';
  form.remindEnabled = item?.remindEnabled === 1;
  form.offsets = (item?.remindOffsets || '')
    .split(',')
    .filter(Boolean)
    .map(Number);
  form.remindTime = item?.remindTime ?? '';
  form.customOffset = null;
  parseRrule(item?.rrule);
}

function parseRrule(rrule?: string) {
  if (!rrule) {
    return;
  }
  const freq = rruleValue(rrule, 'FREQ');
  const intervalValue = Number(rruleValue(rrule, 'INTERVAL') || 1);
  const byDay = rruleValue(rrule, 'BYDAY');
  const byMonthDay = rruleValue(rrule, 'BYMONTHDAY');
  const count = rruleValue(rrule, 'COUNT');
  const until = rruleValue(rrule, 'UNTIL');
  interval.value = intervalValue > 0 ? intervalValue : 1;
  if (count) {
    endType.value = 'count';
    endCount.value = Number(count);
  } else if (until) {
    endType.value = 'date';
    endDate.value = formatUntil(until);
  }
  if (freq === 'DAILY') {
    repeatType.value = 'daily';
  } else if (freq === 'WEEKLY' && byDay === 'MO,TU,WE,TH,FR') {
    repeatType.value = 'weekday';
  } else if (freq === 'WEEKLY') {
    repeatType.value = 'week';
    weekDays.value = (byDay || 'MO').split(',');
  } else if (freq === 'MONTHLY' && !byMonthDay) {
    repeatType.value = 'monthly';
  } else if (freq === 'MONTHLY') {
    repeatType.value = 'monthly';
    monthDay.value = Number(byMonthDay);
  } else if (freq === 'YEARLY') {
    repeatType.value = 'yearly';
  } else {
    repeatType.value = 'custom';
    customRrule.value = rrule;
  }
}

function formatUntil(until: string) {
  const text = until.replaceAll('-', '').split('T')[0]!;
  if (text.length >= 8) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }
  return '';
}

/** 系统取色器选择自定义颜色 */
function onColorInput(event: Event) {
  form.color = (event.target as HTMLInputElement).value;
}

function addCustomOffset() {  const value = form.customOffset;
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return;
  }
  const minute = Math.max(0, Math.min(10080, Math.floor(Number(value))));
  if (!form.offsets.includes(minute)) {
    form.offsets = [...form.offsets, minute].sort((a, b) => a - b);
  }
  form.customOffset = null;
}

function buildRrule() {
  if (repeatType.value === 'none') {
    return '';
  }
  if (repeatType.value === 'custom') {
    return customRrule.value.trim().toUpperCase();
  }
  let freq = 'DAILY';
  if (repeatType.value === 'week' || repeatType.value === 'weekday') {
    freq = 'WEEKLY';
  } else if (repeatType.value === 'monthly') {
    freq = 'MONTHLY';
  } else if (repeatType.value === 'yearly') {
    freq = 'YEARLY';
  }
  let rule = `FREQ=${freq}`;
  if (interval.value > 1) {
    rule += `;INTERVAL=${interval.value}`;
  }
  if (repeatType.value === 'weekday') {
    rule += ';BYDAY=MO,TU,WE,TH,FR';
  } else if (repeatType.value === 'week') {
    rule += `;BYDAY=${weekDays.value.length > 0 ? weekDays.value.join(',') : 'MO'}`;
  } else if (repeatType.value === 'monthly') {
    rule += `;BYMONTHDAY=${monthDay.value}`;
  }
  if (endType.value === 'count') {
    rule += `;COUNT=${endCount.value}`;
  } else if (endType.value === 'date' && endDate.value) {
    rule += `;UNTIL=${endDate.value.replaceAll('-', '')}`;
  }
  return rule;
}

async function submit() {
  if (!form.title.trim()) {
    message.warning('请填写待办标题');
    return;
  }
  if (form.color && !/^#[0-9a-fA-F]{6}$/.test(form.color)) {
    message.warning('颜色需为 #RRGGBB 格式');
    return;
  }
  const rrule = buildRrule();
  if (rrule && !form.dueTime) {
    message.warning('循环待办需要设置开始时间');
    return;
  }
  if (form.remindEnabled && !form.dueTime && !form.remindTime) {
    message.warning('请设置到期时间或单独的提醒时间');
    return;
  }
  const payload: TodoApi.Item = {
    color: form.color,
    content: form.content,
    dueTime: form.dueTime || null,
    groupId: form.groupId > 0 ? form.groupId : null,
    id: props.item?.id,
    priority: form.priority,
    remindEnabled: form.remindEnabled ? 1 : 0,
    remindOffsets: form.remindEnabled ? form.offsets.join(',') : '',
    remindTime: form.remindEnabled && !form.dueTime ? form.remindTime || null : null,
    rrule,
    rruleUntil:
      rrule && endType.value === 'date' && endDate.value
        ? `${endDate.value} 23:59:59`
        : null,
    status: props.item?.status ?? 0,
    title: form.title.trim(),
  };
  saving.value = true;
  try {
    await saveTodoItem(payload);
    message.success(isEdit.value ? '待办已更新' : '待办已创建');
    emit('update:open', false);
    emit('saved');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Modal
    :confirm-loading="saving"
    :open="open"
    :title="isEdit ? '编辑待办' : '新建待办'"
    :width="720"
    cancel-text="取消"
    ok-text="保存"
    @cancel="emit('update:open', false)"
    @ok="submit"
  >
    <div class="todo-form">
      <div class="todo-row">
        <label class="todo-label">标题</label>
        <Input v-model:value="form.title" :maxlength="200" placeholder="要做什么？" />
      </div>

      <div class="todo-row">
        <label class="todo-label">分组</label>
        <Select
          v-model:value="form.groupId"
          :options="[
            { label: '未分组', value: 0 },
            ...groups.map((group) => ({
              label: group.name,
              value: group.id ?? 0,
            })),
          ]"
          allow-clear
          placeholder="选择分组"
        />
      </div>

      <div class="todo-row">
        <label class="todo-label">优先级</label>
        <Select
          v-model:value="form.priority"
          :options="[
            { label: '普通', value: 0 },
            { label: '重要', value: 1 },
            { label: '紧急', value: 2 },
          ]"
        />
      </div>

      <div class="todo-row">
        <label class="todo-label">颜色</label>
        <div class="flex flex-wrap items-center gap-2">
          <button
            class="color-dot"
            :class="{ 'color-dot-active': !form.color }"
            title="跟随分组"
            @click="form.color = ''"
          >
            继承
          </button>
          <button
            v-for="color in TODO_COLORS"
            :key="color"
            class="color-dot"
            :class="{ 'color-dot-active': form.color === color }"
            :style="{ backgroundColor: color }"
            @click="form.color = color"
          ></button>
          <input
            class="color-input"
            :value="form.color || '#1677ff'"
            title="自定义颜色"
            type="color"
            @input="onColorInput"
          />
          <Input
            v-model:value="form.color"
            :maxlength="7"
            class="w-24"
            placeholder="#1677ff"
            size="small"
          />
        </div>
      </div>

      <div class="todo-row">
        <label class="todo-label">开始/到期</label>
        <DatePicker
          v-model:value="form.dueTime"
          format="YYYY-MM-DD HH:mm"
          placeholder="选择时间"
          show-time
          style="width: 100%"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </div>

      <div class="todo-row">
        <label class="todo-label">重复</label>
        <div class="flex w-full flex-col gap-2">
          <Select
            v-model:value="repeatType"
            :options="[
              { label: '不重复', value: 'none' },
              { label: '每天', value: 'daily' },
              { label: '每个工作日', value: 'weekday' },
              { label: '每周', value: 'week' },
              { label: '每月', value: 'monthly' },
              { label: '每年', value: 'yearly' },
              { label: '自定义 RRULE', value: 'custom' },
            ]"
          />

          <div v-if="repeatType !== 'none' && repeatType !== 'custom'" class="flex flex-wrap items-center gap-2">
            <span class="text-sm">每</span>
            <InputNumber v-model:value="interval" :max="99" :min="1" size="small" style="width: 70px" />
            <span class="text-sm">{{ intervalUnit }}</span>
          </div>

          <Checkbox.Group
            v-if="repeatType === 'week'"
            v-model:value="weekDays"
            :options="WEEK_OPTIONS"
          />

          <Select
            v-if="repeatType === 'monthly'"
            v-model:value="monthDay"
            :options="monthDayOptions"
            style="width: 160px"
          />

          <div v-if="repeatType !== 'none'" class="flex flex-wrap items-center gap-3">
            <Radio.Group v-model:value="endType">
              <Radio value="never">永不结束</Radio>
              <Radio value="date">截止日期</Radio>
              <Radio value="count">限定次数</Radio>
            </Radio.Group>
            <DatePicker
              v-if="endType === 'date'"
              v-model:value="endDate"
              placeholder="截止日期"
              value-format="YYYY-MM-DD"
            />
            <InputNumber
              v-if="endType === 'count'"
              v-model:value="endCount"
              :max="999"
              :min="1"
              addon-after="次"
              style="width: 130px"
            />
          </div>

          <Input
            v-if="repeatType === 'custom'"
            v-model:value="customRrule"
            placeholder="FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10"
          />
        </div>
      </div>

      <div class="todo-row">
        <label class="todo-label">提醒</label>
        <div class="flex w-full flex-col gap-2">
          <div class="flex items-center gap-2">
            <Switch v-model:checked="form.remindEnabled" />
            <span class="text-muted-foreground text-xs">
              通过站内信与桌面通知提醒
            </span>
          </div>
          <template v-if="form.remindEnabled">
            <Checkbox.Group v-model:value="form.offsets" :options="offsetOptions" />
            <div class="flex items-center gap-2">
              <InputNumber
                v-model:value="form.customOffset"
                :max="10080"
                :min="0"
                addon-after="分钟前"
                placeholder="自定义"
                style="width: 170px"
              />
              <Button size="small" @click="addCustomOffset">添加</Button>
            </div>
            <DatePicker
              v-if="!form.dueTime"
              v-model:value="form.remindTime"
              format="YYYY-MM-DD HH:mm"
              placeholder="单独提醒时间"
              show-time
              style="width: 260px"
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </template>
        </div>
      </div>

      <div class="todo-row">
        <label class="todo-label">备注</label>
        <Input.TextArea v-model:value="form.content" :rows="3" placeholder="补充说明" />
      </div>
    </div>
  </Modal>
</template>

<style scoped>
.todo-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 8px;
}

.todo-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.todo-label {
  width: 74px;
  flex-shrink: 0;
  padding-top: 6px;
  font-size: 13px;
  color: hsl(var(--muted-foreground));
}

.color-dot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  font-size: 11px;
  color: hsl(var(--muted-foreground));
  border: 1px solid hsl(var(--border));
  border-radius: 6px;
}

.color-dot-active {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 1px;
}

.color-input {
  width: 26px;
  height: 26px;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 1px solid hsl(var(--border));
  border-radius: 6px;
}
</style>
