<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { computed } from 'vue';

import { Button } from 'ant-design-vue';
import dayjs from 'dayjs';

const props = defineProps<{
  loading?: boolean;
  month: string;
  occurrences: TodoApi.CalendarItem[];
}>();

const emit = defineEmits<{
  (e: 'toggle', occurrence: TodoApi.CalendarItem): void;
  (e: 'update:month', month: string): void;
}>();

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

const byDate = computed(() => {
  const map = new Map<string, TodoApi.CalendarItem[]>();
  for (const item of props.occurrences) {
    const key = item.occurTime.slice(0, 10);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.occurTime.localeCompare(b.occurTime));
  }
  return map;
});

const cells = computed(() => {
  const first = dayjs(`${props.month}-01`);
  const offset = (first.day() + 6) % 7;
  const start = first.subtract(offset, 'day');
  return Array.from({ length: 42 }, (_, index) => {
    const date = start.add(index, 'day');
    return {
      date,
      key: date.format('YYYY-MM-DD'),
      inMonth: date.format('YYYY-MM') === props.month,
      isToday: date.isSame(dayjs(), 'day'),
    };
  });
});

const monthTitle = computed(() => dayjs(`${props.month}-01`).format('YYYY年M月'));

function shiftMonth(step: number) {
  emit('update:month', dayjs(`${props.month}-01`).add(step, 'month').format('YYYY-MM'));
}

function goToday() {
  emit('update:month', dayjs().format('YYYY-MM'));
}
</script>

<template>
  <div class="todo-calendar">
    <div class="mb-3 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Button size="small" @click="shiftMonth(-1)">上月</Button>
        <Button size="small" @click="goToday">今天</Button>
        <Button size="small" @click="shiftMonth(1)">下月</Button>
      </div>
      <span class="text-sm font-medium">{{ monthTitle }}</span>
      <span class="text-muted-foreground text-xs">
        {{ loading ? '加载中…' : `本月共 ${occurrences.length} 项` }}
      </span>
    </div>

    <div class="grid grid-cols-7 gap-px overflow-hidden rounded border">
      <div
        v-for="label in WEEK_LABELS"
        :key="label"
        class="bg-muted/40 text-muted-foreground py-1.5 text-center text-xs"
      >
        周{{ label }}
      </div>
      <div
        v-for="cell in cells"
        :key="cell.key"
        class="bg-card min-h-24 border-t p-1.5"
        :class="cell.inMonth ? '' : 'opacity-40'"
      >
        <div class="mb-1 flex items-center justify-between">
          <span
            class="text-xs"
            :class="cell.isToday ? 'bg-primary rounded-full px-1.5 py-0.5 text-white' : ''"
          >
            {{ cell.date.date() }}
          </span>
        </div>
        <div class="flex flex-col gap-1">
          <button
            v-for="occurrence in (byDate.get(cell.key) ?? []).slice(0, 3)"
            :key="`${occurrence.itemId}-${occurrence.occurTime}`"
            class="cal-chip"
            :class="{
              'cal-chip-done': occurrence.done,
              'cal-chip-skipped': occurrence.skipped,
            }"
            :style="{ borderColor: occurrence.color || '#1677ff' }"
            :title="`${occurrence.occurTime.slice(11, 16)} ${occurrence.title}`"
            @click="emit('toggle', occurrence)"
          >
            <span class="cal-dot" :style="{ backgroundColor: occurrence.color || '#1677ff' }"></span>
            <span class="truncate">{{ occurrence.title }}</span>
          </button>
          <span
            v-if="(byDate.get(cell.key)?.length ?? 0) > 3"
            class="text-muted-foreground pl-1 text-[11px]"
          >
            还有 {{ (byDate.get(cell.key)?.length ?? 0) - 3 }} 项
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cal-chip {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  padding: 1px 4px;
  font-size: 11px;
  text-align: left;
  background-color: hsl(var(--accent));
  border-left: 2px solid transparent;
  border-radius: 3px;
}

.cal-chip:hover {
  filter: brightness(0.96);
}

.cal-chip-done {
  text-decoration: line-through;
  opacity: 0.55;
}

.cal-chip-skipped {
  opacity: 0.4;
  text-decoration: line-through;
}

.cal-dot {
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  flex-shrink: 0;
}
</style>
