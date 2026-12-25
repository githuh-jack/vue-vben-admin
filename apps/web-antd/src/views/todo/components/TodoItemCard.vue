<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { Checkbox, Tag, Tooltip } from 'ant-design-vue';

import {
  DEFAULT_PRIORITY_META,
  PRIORITY_META,
  formatDue,
  itemColor,
  remindText,
  repeatText,
} from '../utils';

defineProps<{ item: TodoApi.Item }>();

const emit = defineEmits<{
  (e: 'edit'): void;
  (e: 'remove'): void;
  (e: 'skip'): void;
  (e: 'toggle'): void;
}>();

function priorityMeta(item: TodoApi.Item) {
  return PRIORITY_META[item.priority ?? 0] ?? DEFAULT_PRIORITY_META;
}
</script>

<template>
  <div
    class="bg-card hover:shadow-card mb-2 rounded-lg border border-l-4 px-3 py-2 transition-shadow"
    :style="{ borderLeftColor: itemColor(item) }"
  >
    <div class="flex items-start gap-3">
      <Checkbox
        class="mt-0.5"
        :checked="item.occurDone || item.status === 1"
        @change="emit('toggle')"
      />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <span
            class="truncate text-sm"
            :class="item.occurDone ? 'text-muted-foreground line-through' : 'font-medium'"
          >
            {{ item.title }}
          </span>
          <Tag
            v-if="(item.priority ?? 0) > 0"
            :color="priorityMeta(item).color"
            class="!mr-0"
          >
            {{ priorityMeta(item).label }}
          </Tag>
          <Tag v-if="item.overdue" color="error" class="!mr-0">逾期</Tag>
        </div>

        <div class="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span v-if="item.groupName" class="flex items-center gap-1">
            <span
              class="inline-block h-2 w-2 rounded-full"
              :style="{ backgroundColor: item.groupColor || '#1677ff' }"
            ></span>
            {{ item.groupName }}
          </span>
          <span v-if="item.nextOccurTime">⏰ {{ formatDue(item.nextOccurTime) }}</span>
          <span v-if="repeatText(item.rrule)">🔁 {{ repeatText(item.rrule) }}</span>
          <span v-if="remindText(item)">🔔 {{ remindText(item) }}</span>
          <span v-if="item.doneTimes">近30天完成 {{ item.doneTimes }} 次</span>
        </div>

        <div
          v-if="item.content"
          class="text-muted-foreground mt-1 line-clamp-2 text-xs whitespace-pre-line"
        >
          {{ item.content }}
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-1">
        <Tooltip title="编辑">
          <button class="todo-action" @click="emit('edit')">编辑</button>
        </Tooltip>
        <Tooltip v-if="item.rrule" title="跳过本次">
          <button class="todo-action" @click="emit('skip')">跳过</button>
        </Tooltip>
        <Tooltip title="删除">
          <button class="todo-action text-red-500" @click="emit('remove')">删除</button>
        </Tooltip>
      </div>
    </div>
  </div>
</template>

<style scoped>
.todo-action {
  font-size: 12px;
  color: hsl(var(--muted-foreground));
  padding: 2px 6px;
  border-radius: 4px;
}

.todo-action:hover {
  background-color: hsl(var(--accent));
  color: hsl(var(--foreground));
}
</style>
