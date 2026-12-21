<script setup lang="ts">
import { ref, watch } from 'vue';

import {
  Drawer,
  Empty,
  message,
  Spin,
  Tag,
  Timeline,
  TimelineItem,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import { getPmLifecycleLogs } from '#/api/pm';

defineOptions({ name: 'PmLifecycleDrawer' });

const props = defineProps<{
  bizId?: number;
  bizType: 'bug' | 'case' | 'story' | 'task';
  title?: string;
}>();

const visible = defineModel<boolean>('open', { default: false });
const loading = ref(false);
const logs = ref<PmApi.LifecycleLog[]>([]);

const ACTION_LABELS: Record<string, string> = {
  create: '创建',
  edit: '编辑',
  activate: '激活',
  claim: '领取',
  start: '开始',
  done: '完成',
  close: '关闭',
  reopen: '重新打开',
  forward: '转交',
  resolve: '解决',
  verify: '验证',
  execute: '执行',
  flow: '流程流转',
  worklog: '登记工时',
};

const ACTION_COLORS: Record<string, string> = {
  create: 'blue',
  edit: 'gray',
  activate: 'green',
  claim: 'blue',
  start: 'blue',
  done: 'green',
  close: 'gray',
  reopen: 'orange',
  forward: 'purple',
  resolve: 'green',
  verify: 'green',
  execute: 'blue',
  flow: 'purple',
  worklog: 'blue',
};

function actionLabel(action?: string) {
  return ACTION_LABELS[action || ''] || action || '-';
}

function actionColor(action?: string) {
  return ACTION_COLORS[action || ''] || 'blue';
}

function logContent(log: PmApi.LifecycleLog) {
  if (log.action === 'forward') {
    return `${log.fromUserName || '—'} → ${log.toUserName || '—'}：${log.remark || ''}`;
  }
  if (log.action === 'worklog') {
    return `${log.toUserName || '—'} 登记 ${log.hours ?? 0} 小时：${log.remark || ''}`;
  }
  if (log.action === 'claim') {
    return `领取人：${log.toUserName || '—'}`;
  }
  if (log.remark) {
    return log.remark;
  }
  return log.fromUserName ? `操作人：${log.fromUserName}` : '';
}

async function loadLogs() {
  if (!props.bizId) {
    logs.value = [];
    return;
  }
  loading.value = true;
  try {
    const res: any = await getPmLifecycleLogs(props.bizType, props.bizId);
    logs.value = res || [];
  } catch {
    message.error('加载生命周期失败');
  } finally {
    loading.value = false;
  }
}

watch(
  () => [visible.value, props.bizId, props.bizType],
  () => {
    if (visible.value) {
      loadLogs();
    }
  },
  { immediate: true },
);
</script>

<template>
  <Drawer v-model:open="visible" :width="640" title="生命周期">
    <template #extra>
      <span class="text-sm text-gray-500">{{ props.title }}</span>
    </template>
    <Spin :spinning="loading">
      <Timeline v-if="logs.length">
        <TimelineItem
          v-for="log in logs"
          :key="log.id"
          :color="actionColor(log.action)"
        >
          <div class="text-xs text-gray-400">{{ log.sys001 || '-' }}</div>
          <div class="mt-1">
            <Tag :color="actionColor(log.action)">
              {{ actionLabel(log.action) }}
            </Tag>
            <span class="text-sm">{{ logContent(log) }}</span>
          </div>
        </TimelineItem>
      </Timeline>
      <Empty v-else description="暂无操作记录" />
    </Spin>
  </Drawer>
</template>
