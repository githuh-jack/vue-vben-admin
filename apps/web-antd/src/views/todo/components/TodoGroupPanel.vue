<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { ref } from 'vue';

import { Button, Empty, Tooltip } from 'ant-design-vue';

const props = defineProps<{
  activeKey: string;
  groups: TodoApi.Group[];
  ungroupedCount: number;
}>();

const emit = defineEmits<{
  (e: 'create'): void;
  (e: 'edit', group: TodoApi.Group): void;
  (e: 'remove', group: TodoApi.Group): void;
  (e: 'reorder', ids: number[]): void;
  (e: 'update:activeKey', key: string): void;
}>();

const dragId = ref<null | number>(null);

function select(key: string) {
  emit('update:activeKey', key);
}

function onDragStart(id?: number) {
  dragId.value = id ?? null;
}

function onDrop(targetId?: number) {
  const from = dragId.value;
  dragId.value = null;
  if (!from || !targetId || from === targetId) {
    return;
  }
  const ids = props.groups.map((group) => group.id!).filter(Boolean);
  const fromIndex = ids.indexOf(from);
  const toIndex = ids.indexOf(targetId);
  if (fromIndex < 0 || toIndex < 0) {
    return;
  }
  const [moved] = ids.splice(fromIndex, 1);
  ids.splice(toIndex, 0, moved!);
  emit('reorder', ids);
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <div
      class="hover:bg-accent flex cursor-pointer items-center justify-between rounded px-3 py-2 text-sm"
      :class="activeKey === 'all' ? 'bg-primary/10 text-primary font-medium' : ''"
      @click="select('all')"
    >
      <span>全部待办</span>
    </div>
    <div
      class="hover:bg-accent flex cursor-pointer items-center justify-between rounded px-3 py-2 text-sm"
      :class="activeKey === 'ungrouped' ? 'bg-primary/10 text-primary font-medium' : ''"
      @click="select('ungrouped')"
    >
      <span>未分组</span>
      <span class="text-muted-foreground text-xs">{{ ungroupedCount }}</span>
    </div>

    <div class="text-muted-foreground mt-2 flex items-center justify-between px-3 text-xs">
      <span>我的分组</span>
      <Tooltip title="新建分组">
        <Button type="link" size="small" @click="emit('create')">+ 新建</Button>
      </Tooltip>
    </div>

    <Empty
      v-if="groups.length === 0"
      :image-style="{ height: '40px' }"
      description="暂无分组"
    />

    <div
      v-for="group in groups"
      :key="group.id"
      class="group hover:bg-accent flex cursor-pointer items-center justify-between rounded px-3 py-2 text-sm"
      :class="activeKey === String(group.id) ? 'bg-primary/10 text-primary font-medium' : ''"
      draggable="true"
      @click="select(String(group.id))"
      @dragstart="onDragStart(group.id)"
      @dragover.prevent
      @drop.prevent="onDrop(group.id)"
    >
      <span class="flex min-w-0 items-center gap-2">
        <span
          class="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
          :style="{ backgroundColor: group.color || '#1677ff' }"
        ></span>
        <span class="truncate">{{ group.name }}</span>
        <span class="text-muted-foreground text-xs">{{ group.todoCount ?? 0 }}</span>
      </span>
      <span class="hidden shrink-0 items-center gap-1 group-hover:flex">
        <Button type="link" size="small" @click.stop="emit('edit', group)">改</Button>
        <Button type="link" size="small" danger @click.stop="emit('remove', group)">
          删
        </Button>
      </span>
    </div>
  </div>
</template>
