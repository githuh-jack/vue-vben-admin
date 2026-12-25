<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { Badge, Button, Checkbox, Empty, Input, message, Modal, Select, Tag } from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  completeTodoItem,
  getTodoGroups,
  getTodoItems,
  getTodoStats,
  saveTodoItem,
  uncompleteTodoItem,
} from '#/api/todo';

import { desktopBridge } from './desktop-bridge';
import { formatDue, itemColor, remindText, repeatText } from './utils';
import { useTodoNotify } from './use-todo-notify';

defineOptions({ name: 'TodoDesktop' });

const router = useRouter();
const bridge = desktopBridge();

const items = ref<TodoApi.Item[]>([]);
const groups = ref<TodoApi.Group[]>([]);
const stats = ref<null | TodoApi.Stats>(null);
const filter = ref<'all' | 'overdue' | 'today'>('today');
const quickTitle = ref('');
/** 0 表示未分组 */
const quickGroupId = ref(0);
const loading = ref(false);
const notifyOpen = ref(false);
const alwaysOnTop = ref(false);
const autoLaunch = ref(false);

const { notifications, poll, read, unread } = useTodoNotify((notice) => {
  if (notice?.itemId) {
    void router.push({
      path: '/todo/list',
      query: { itemId: String(notice.itemId) },
    });
    return;
  }
  notifyOpen.value = true;
});

const todayText = computed(() => {
  const now = dayjs();
  return `${now.format('M月D日')} 周${'日一二三四五六'.charAt(now.day())}`;
});

const groupOptions = computed(() => [
  { label: '未分组', value: 0 },
  ...groups.value.map((group) => ({ label: group.name, value: group.id ?? 0 })),
]);

const FILTER_OPTIONS: Array<{ label: string; value: 'all' | 'overdue' | 'today' }> = [
  { label: '今日', value: 'today' },
  { label: '逾期', value: 'overdue' },
  { label: '全部', value: 'all' },
];

const unreadList = computed(() =>
  notifications.value.filter((item) => item.readStatus !== 1),
);

async function loadAll() {
  loading.value = true;
  try {
    const query: TodoApi.ItemQuery = {};
    if (filter.value === 'all') {
      query.status = -1;
      query.view = 'all';
    } else {
      query.status = 0;
      query.view = filter.value;
    }
    const [list, groupList, overview] = await Promise.all([
      getTodoItems(query),
      getTodoGroups(),
      getTodoStats(),
    ]);
    items.value = list || [];
    groups.value = groupList || [];
    stats.value = overview;
  } finally {
    loading.value = false;
  }
}

async function toggle(item: TodoApi.Item) {
  if (!item.id) {
    return;
  }
  if (item.occurDone || item.status === 1) {
    await uncompleteTodoItem(item.id, item.nextOccurTime ?? undefined);
  } else {
    await completeTodoItem(item.id, item.nextOccurTime ?? undefined);
  }
  await loadAll();
}

async function quickAdd() {
  const title = quickTitle.value.trim();
  if (!title) {
    return;
  }
  await saveTodoItem({
    dueTime: dayjs().add(1, 'hour').format('YYYY-MM-DD HH:mm:00'),
    groupId: quickGroupId.value > 0 ? quickGroupId.value : null,
    title,
  });
  quickTitle.value = '';
  message.success('已添加');
  await loadAll();
}

async function toggleAlwaysOnTop() {
  const next = !alwaysOnTop.value;
  await bridge?.setAlwaysOnTop?.(next);
  alwaysOnTop.value = next;
}

async function toggleAutoLaunch() {
  const next = !autoLaunch.value;
  await bridge?.setAutoLaunch?.(next);
  autoLaunch.value = next;
}

function goList() {
  void router.push('/todo/list');
}

/** 点击提醒：标记已读并跳转到完整管理页定位该事项 */
async function openNotice(notice: TodoApi.Notification) {
  await read(notice.id);
  if (notice.itemId) {
    notifyOpen.value = false;
    await router.push({
      path: '/todo/list',
      query: { itemId: String(notice.itemId) },
    });
  }
}

function setFilter(value: 'all' | 'overdue' | 'today') {
  filter.value = value;
  void loadAll();
}

onMounted(async () => {
  if (bridge?.getAutoLaunch) {
    autoLaunch.value = Boolean(await bridge.getAutoLaunch());
  }
  await loadAll();
  void poll();
});
</script>

<template>
  <div class="desktop-page">
    <header class="flex items-start justify-between">
      <div>
        <div class="text-lg font-semibold">{{ todayText }}</div>
        <div class="text-muted-foreground mt-1 text-xs">
          今日 {{ stats?.todayTodo ?? 0 }} 项 · 已完成 {{ stats?.todayDone ?? 0 }} 项 ·
          逾期 {{ stats?.overdue ?? 0 }} 项
        </div>
      </div>
      <div class="flex items-center gap-2">
        <Badge :count="unread" size="small">
          <Button size="small" @click="notifyOpen = true">提醒</Button>
        </Badge>
        <Button size="small" type="primary" @click="goList">完整管理</Button>
      </div>
    </header>

    <div class="mt-4 flex items-center gap-2">
      <Input
        v-model:value="quickTitle"
        placeholder="快速添加待办，回车保存"
        @press-enter="quickAdd"
      />
      <Select
        v-model:value="quickGroupId"
        :options="groupOptions"
        class="w-28"
        size="middle"
      />
    </div>

    <div class="mt-3 flex items-center gap-2">
      <Button
        v-for="option in FILTER_OPTIONS"
        :key="option.value"
        :type="filter === option.value ? 'primary' : 'default'"
        size="small"
        @click="setFilter(option.value)"
      >
        {{ option.label }}
      </Button>
      <span class="text-muted-foreground ml-auto text-xs">
        完成率 {{ stats?.completionRate ?? 0 }}%
      </span>
    </div>

    <div class="mt-3 flex-1 overflow-y-auto">
      <div
        v-for="item in items"
        :key="item.id"
        class="todo-line"
        :style="{ borderLeftColor: itemColor(item) }"
      >
        <Checkbox :checked="item.occurDone" @change="toggle(item)" />
        <div class="min-w-0 flex-1">
          <div
            class="truncate text-sm"
            :class="item.occurDone ? 'text-muted-foreground line-through' : 'font-medium'"
          >
            {{ item.title }}
          </div>
          <div class="text-muted-foreground mt-0.5 flex flex-wrap gap-x-2 text-[11px]">
            <span v-if="item.nextOccurTime">{{ formatDue(item.nextOccurTime) }}</span>
            <span v-if="repeatText(item.rrule)">{{ repeatText(item.rrule) }}</span>
            <span v-if="remindText(item)">🔔</span>
            <span v-if="item.groupName">{{ item.groupName }}</span>
          </div>
        </div>
        <Tag v-if="item.overdue" color="error" class="!mr-0">逾期</Tag>
      </div>
      <Empty
        v-if="items.length === 0 && !loading"
        :image-style="{ height: '60px' }"
        description="暂无待办"
      />
    </div>

    <footer class="text-muted-foreground mt-3 flex items-center justify-between text-[11px]">
      <span>Aladdin 个人待办</span>
      <div v-if="bridge" class="flex items-center gap-2">
        <button class="desktop-link" @click="toggleAlwaysOnTop">
          {{ alwaysOnTop ? '取消置顶' : '窗口置顶' }}
        </button>
        <button class="desktop-link" @click="toggleAutoLaunch">
          开机自启 {{ autoLaunch ? '开' : '关' }}
        </button>
      </div>
    </footer>

    <Modal v-model:open="notifyOpen" :footer="null" title="提醒消息" width="420px">
      <div class="max-h-80 overflow-y-auto">
        <div
          v-for="notice in unreadList"
          :key="notice.id"
          class="cursor-pointer border-b py-2 last:border-b-0 hover:opacity-70"
          @click="openNotice(notice)"
        >
          <div class="text-sm font-medium">{{ notice.title || '待办提醒' }}</div>
          <div class="text-muted-foreground mt-1 text-xs">{{ notice.content }}</div>
        </div>
        <Empty
          v-if="unreadList.length === 0"
          :image-style="{ height: '50px' }"
          description="暂无未读提醒"
        />
      </div>
    </Modal>
  </div>
</template>

<style scoped>
.desktop-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 18px;
  background: linear-gradient(160deg, hsl(var(--background)) 0%, hsl(var(--accent)) 100%);
}

.todo-line {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px;
  margin-bottom: 6px;
  background: hsl(var(--card));
  border-left: 3px solid transparent;
  border-radius: 6px;
}

.desktop-link {
  text-decoration: underline;
}

.desktop-link:hover {
  color: hsl(var(--primary));
}
</style>
