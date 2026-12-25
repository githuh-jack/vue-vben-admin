<script lang="ts" setup>
import type { TodoApi } from '#/api/todo';

import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Badge,
  Button,
  Card,
  Empty,
  Input,
  message,
  Modal,
  Segmented,
  Select,
  Spin,
  Tag,
} from 'ant-design-vue';
import dayjs from 'dayjs';

import {
  completeTodoItem,
  getTodoCalendar,
  getTodoGroups,
  getTodoItems,
  getTodoStats,
  markAllTodoNotificationsRead,
  moveTodoItem,
  removeTodoGroup,
  removeTodoItem,
  reorderTodoGroups,
  saveTodoGroup,
  skipTodoOccurrence,
  uncompleteTodoItem,
} from '#/api/todo';

import TodoCalendar from './components/TodoCalendar.vue';
import TodoFormModal from './components/TodoFormModal.vue';
import TodoGroupPanel from './components/TodoGroupPanel.vue';
import TodoItemCard from './components/TodoItemCard.vue';
import { TODO_COLORS } from './utils';
import { useTodoNotify } from './use-todo-notify';

defineOptions({ name: 'TodoList' });

const route = useRoute();
const router = useRouter();
/** 从提醒跳转过来时需要高亮定位的事项ID */
const highlightId = ref<null | number>(null);
let highlightTimer: null | ReturnType<typeof setTimeout> = null;

const loading = ref(false);
const groups = ref<TodoApi.Group[]>([]);
const items = ref<TodoApi.Item[]>([]);
const stats = ref<null | TodoApi.Stats>(null);
const activeKey = ref('all');
const filter = ref('today');
const keyword = ref('');
const viewMode = ref<'board' | 'calendar' | 'list'>('list');

const formOpen = ref(false);
const editing = ref<null | TodoApi.Item>(null);
const defaultGroupId = ref<null | number>(null);

const calendarMonth = ref(dayjs().format('YYYY-MM'));
const calendarItems = ref<TodoApi.CalendarItem[]>([]);
const calendarLoading = ref(false);

const notifyOpen = ref(false);
const { notifications, read, unread, poll } = useTodoNotify((notice) => {
  if (notice?.itemId) {
    void focusTodo(notice.itemId);
    return;
  }
  notifyOpen.value = true;
});

const groupModalOpen = ref(false);
const groupForm = reactive<{ color: string; id?: number; name: string }>({
  color: TODO_COLORS[0]!,
  name: '',
});

const unreadNotifications = computed(
  () => notifications.value.filter((item) => item.readStatus !== 1).length,
);

const statCards = computed(() => [
  { label: '今日待办', value: stats.value?.todayTodo ?? 0, color: 'text-blue-500' },
  { label: '今日已完成', value: stats.value?.todayDone ?? 0, color: 'text-green-500' },
  { label: '已逾期', value: stats.value?.overdue ?? 0, color: 'text-red-500' },
  {
    label: '今日完成率',
    value: `${stats.value?.completionRate ?? 0}%`,
    color: 'text-purple-500',
  },
]);

const weekTrend = computed(() => stats.value?.weekTrend ?? []);
const weekMax = computed(() =>
  Math.max(1, ...weekTrend.value.map((node) => node.count)),
);
const groupStats = computed(() => stats.value?.groups ?? []);

const boardColumns = computed(() => {
  const columns = [
    { color: '#9ca3af', id: null as null | number, name: '未分组' },
    ...groups.value.map((group) => ({
      color: group.color || '#1677ff',
      id: group.id ?? null,
      name: group.name,
    })),
  ];
  return columns.map((column) => ({
    ...column,
    items: items.value.filter((item) => (item.groupId ?? null) === column.id),
  }));
});

const filterOptions = [
  { label: '今日待办', value: 'today' },
  { label: '本周待办', value: 'week' },
  { label: '已逾期', value: 'overdue' },
  { label: '全部待办', value: 'all' },
  { label: '已完成', value: 'done' },
];

function buildQuery(): TodoApi.ItemQuery {
  const query: TodoApi.ItemQuery = {};
  const text = keyword.value.trim();
  if (text) {
    query.keyword = text;
  }
  if (activeKey.value === 'ungrouped') {
    query.ungrouped = true;
  } else if (activeKey.value !== 'all') {
    query.groupId = Number(activeKey.value);
  }
  if (filter.value === 'done') {
    // 已完成视图同时涵盖单次完成事项与今日已完成的循环实例
    query.status = -1;
    query.view = 'done';
  } else if (filter.value === 'all') {
    query.status = -1;
    query.view = 'all';
  } else {
    query.status = 0;
    query.view = filter.value;
  }
  return query;
}

async function loadGroups() {
  groups.value = (await getTodoGroups()) || [];
}

async function loadItems() {
  loading.value = true;
  try {
    items.value = (await getTodoItems(buildQuery())) || [];
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  stats.value = await getTodoStats();
}

async function loadCalendar() {
  calendarLoading.value = true;
  try {
    const first = dayjs(`${calendarMonth.value}-01`);
    const start = first.subtract(7, 'day').format('YYYY-MM-DD');
    const end = first.endOf('month').add(7, 'day').format('YYYY-MM-DD');
    calendarItems.value = (await getTodoCalendar(start, end)) || [];
  } finally {
    calendarLoading.value = false;
  }
}

async function refreshAll() {
  await Promise.all([loadGroups(), loadItems(), loadStats()]);
}

/** 定位并高亮指定事项；事项不在当前筛选范围时自动切到全部待办 */
async function focusTodo(itemId: number) {
  viewMode.value = 'list';
  filter.value = 'all';
  activeKey.value = 'all';
  await loadItems();
  await nextTick();
  const element = document.querySelector<HTMLElement>(
    `[data-todo-id="${itemId}"]`,
  );
  if (!element) {
    message.info('对应待办已删除');
    return;
  }
  highlightId.value = itemId;
  element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  if (highlightTimer) {
    clearTimeout(highlightTimer);
  }
  highlightTimer = setTimeout(() => {
    highlightId.value = null;
  }, 3000);
}

function openCreate() {
  editing.value = null;
  defaultGroupId.value =
    activeKey.value !== 'all' && activeKey.value !== 'ungrouped'
      ? Number(activeKey.value)
      : null;
  formOpen.value = true;
}

function openEdit(item: TodoApi.Item) {
  editing.value = { ...item };
  defaultGroupId.value = null;
  formOpen.value = true;
}

async function onSaved() {
  await refreshAll();
}

async function toggle(item: TodoApi.Item) {
  if (!item.id) {
    return;
  }
  // 已完成的事项（含已结束的循环系列）勾选后撤销完成，避免对已结束循环再次提交完成
  if (item.occurDone || item.status === 1) {
    await uncompleteTodoItem(item.id, item.nextOccurTime ?? undefined);
  } else {
    await completeTodoItem(item.id, item.nextOccurTime ?? undefined);
  }
  await refreshAll();
}

async function skip(item: TodoApi.Item) {
  if (!item.id) {
    return;
  }
  await skipTodoOccurrence(item.id, item.nextOccurTime ?? undefined);
  message.success('已跳过本次');
  await refreshAll();
}

function remove(item: TodoApi.Item) {
  Modal.confirm({
    content: `确定删除「${item.title}」吗？`,
    okText: '删除',
    okType: 'danger',
    onOk: async () => {
      await removeTodoItem(item.id!);
      message.success('已删除');
      await refreshAll();
    },
    title: '删除待办',
  });
}

const draggingId = ref<null | number>(null);

async function dropToGroup(groupId: null | number) {
  const id = draggingId.value;
  draggingId.value = null;
  if (!id) {
    return;
  }
  const item = items.value.find((entry) => entry.id === id);
  if (!item || (item.groupId ?? null) === groupId) {
    return;
  }
  await moveTodoItem(id, groupId);
  await refreshAll();
}

function openGroupCreate() {
  groupForm.id = undefined;
  groupForm.name = '';
  groupForm.color = TODO_COLORS[0]!;
  groupModalOpen.value = true;
}

function openGroupEdit(group: TodoApi.Group) {
  groupForm.id = group.id;
  groupForm.name = group.name;
  groupForm.color = group.color || TODO_COLORS[0]!;
  groupModalOpen.value = true;
}

async function saveGroupSubmit() {
  if (!groupForm.name.trim()) {
    message.warning('请填写分组名称');
    return;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(groupForm.color)) {
    message.warning('颜色需为 #RRGGBB 格式');
    return;
  }
  await saveTodoGroup({
    color: groupForm.color,
    id: groupForm.id,
    name: groupForm.name.trim(),
  });
  groupModalOpen.value = false;
  message.success('分组已保存');
  await refreshAll();
}

/** 系统取色器选择自定义颜色 */
function onGroupColorInput(event: Event) {
  groupForm.color = (event.target as HTMLInputElement).value;
}

function removeGroup(group: TodoApi.Group) {
  Modal.confirm({
    content: `删除分组「${group.name}」后，组内待办会回到未分组。`,
    okText: '删除',
    okType: 'danger',
    onOk: async () => {
      await removeTodoGroup(group.id!);
      if (activeKey.value === String(group.id)) {
        activeKey.value = 'all';
      }
      message.success('分组已删除');
      await refreshAll();
    },
    title: '删除分组',
  });
}

async function reorderGroups(ids: number[]) {
  await reorderTodoGroups(ids);
  await loadGroups();
}

async function calendarToggle(occurrence: TodoApi.CalendarItem) {
  if (occurrence.done) {
    await uncompleteTodoItem(occurrence.itemId, occurrence.occurTime);
  } else {
    await completeTodoItem(occurrence.itemId, occurrence.occurTime);
  }
  await Promise.all([loadCalendar(), loadItems(), loadStats()]);
}

function openNotifications() {
  notifyOpen.value = true;
  void poll();
}

/** 清空搜索词时立即恢复列表 */
function onKeywordChange() {
  if (!keyword.value) {
    void loadItems();
  }
}

async function readNotification(id: number) {
  await read(id);
}

async function readAllNotifications() {
  await markAllTodoNotificationsRead();
  await poll();
}

watch([activeKey, filter], () => {
  void loadItems();
});

watch(viewMode, (mode) => {
  if (mode === 'calendar') {
    void loadCalendar();
  }
});

watch(calendarMonth, () => {
  if (viewMode.value === 'calendar') {
    void loadCalendar();
  }
});

onMounted(async () => {
  await refreshAll();
  const itemId = Number(route.query.itemId);
  if (itemId) {
    await focusTodo(itemId);
    // 清除 query，便于再次点击同一事项的提醒时重新定位
    await router.replace({ path: route.path });
  }
});

// 已在本页时，从顶栏通知或系统通知再次点击提醒也能定位
watch(
  () => route.query.itemId,
  (value) => {
    const itemId = Number(value);
    if (itemId) {
      void focusTodo(itemId);
    }
  },
);
</script>

<template>
  <Page
    description="分组、颜色标签、定时提醒与循环计划，网页与桌面端同步"
    title="个人待办"
  >
    <template #extra>
      <Badge :count="unread" :offset="[-2, 4]">
        <Button @click="openNotifications">提醒</Button>
      </Badge>
      <Button class="ml-2" type="primary" @click="openCreate">新建待办</Button>
    </template>

    <div class="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
      <Card v-for="card in statCards" :key="card.label" :bordered="false">
        <div class="text-muted-foreground text-xs">{{ card.label }}</div>
        <div class="mt-1 text-2xl font-semibold" :class="card.color">
          {{ card.value }}
        </div>
      </Card>
    </div>

    <div class="mb-4 grid gap-3 lg:grid-cols-2">
      <Card size="small" title="近7日完成">
        <div class="flex h-20 items-end gap-3">
          <div
            v-for="node in weekTrend"
            :key="node.date"
            class="flex flex-1 flex-col items-center gap-1"
          >
            <span class="text-muted-foreground text-xs">{{ node.count }}</span>
            <div
              class="bg-primary/25 w-full rounded-t"
              :style="{ height: `${Math.max(4, (node.count / weekMax) * 44)}px` }"
            ></div>
            <span class="text-muted-foreground text-[10px]">{{ node.date.slice(5) }}</span>
          </div>
        </div>
      </Card>

      <Card size="small" title="分组完成情况">
        <div v-if="groupStats.length > 0" class="flex max-h-24 flex-col gap-2 overflow-y-auto pr-1">
          <div v-for="group in groupStats" :key="group.id">
            <div class="mb-1 flex items-center justify-between text-xs">
              <span class="flex items-center gap-2">
                <span
                  class="inline-block h-2 w-2 rounded-full"
                  :style="{ backgroundColor: group.color || '#1677ff' }"
                ></span>
                {{ group.name }}
              </span>
              <span class="text-muted-foreground">{{ group.done }}/{{ group.total }}</span>
            </div>
            <div class="bg-muted h-1.5 w-full overflow-hidden rounded">
              <div
                class="h-full rounded"
                :style="{
                  backgroundColor: group.color || '#1677ff',
                  width: `${group.total > 0 ? Math.round((group.done / group.total) * 100) : 0}%`,
                }"
              ></div>
            </div>
          </div>
        </div>
        <Empty
          v-else
          :image-style="{ height: '40px' }"
          description="暂无分组数据"
        />
      </Card>
    </div>

    <div class="flex flex-col gap-4 lg:flex-row">
      <Card class="shrink-0 lg:w-64" size="small" title="分组">
        <TodoGroupPanel
          v-model:active-key="activeKey"
          :groups="groups"
          :ungrouped-count="items.filter((item) => !item.groupId).length"
          @create="openGroupCreate"
          @edit="openGroupEdit"
          @remove="removeGroup"
          @reorder="reorderGroups"
        />
      </Card>

      <div class="min-w-0 flex-1">
        <Card size="small">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <Segmented
              v-model:value="viewMode"
              :options="[
                { label: '列表', value: 'list' },
                { label: '看板', value: 'board' },
                { label: '日历', value: 'calendar' },
              ]"
            />
            <Select
              v-model:value="filter"
              :options="filterOptions"
              class="w-32"
              size="small"
            />
            <Input.Search
              v-model:value="keyword"
              allow-clear
              class="w-56"
              placeholder="搜索标题或备注"
              size="small"
              @change="onKeywordChange"
              @search="loadItems"
            />
            <div class="text-muted-foreground ml-auto text-xs">
              共 {{ items.length }} 项
            </div>
          </div>

          <Spin :spinning="loading">
            <template v-if="viewMode === 'list'">
              <TodoItemCard
                v-for="item in items"
                :key="item.id"
                :class="{ 'todo-focus': highlightId === item.id }"
                :data-todo-id="item.id"
                :item="item"
                @edit="openEdit(item)"
                @remove="remove(item)"
                @skip="skip(item)"
                @toggle="toggle(item)"
              />
              <Empty v-if="items.length === 0" description="暂无待办，先添加一条吧" />
            </template>

            <div v-else-if="viewMode === 'board'" class="flex gap-3 overflow-x-auto pb-2">
              <div
                v-for="column in boardColumns"
                :key="String(column.id)"
                class="bg-muted/30 w-64 shrink-0 rounded-lg p-2"
                @dragover.prevent
                @drop="dropToGroup(column.id)"
              >
                <div class="mb-2 flex items-center justify-between px-1">
                  <span class="flex items-center gap-2 text-sm font-medium">
                    <span
                      class="inline-block h-2.5 w-2.5 rounded-full"
                      :style="{ backgroundColor: column.color }"
                    ></span>
                    {{ column.name }}
                  </span>
                  <span class="text-muted-foreground text-xs">
                    {{ column.items.length }}
                  </span>
                </div>
                <div class="min-h-16">
                  <div
                    v-for="item in column.items"
                    :key="item.id"
                    draggable="true"
                    @dragstart="draggingId = item.id ?? null"
                  >
                    <TodoItemCard
                      :item="item"
                      @edit="openEdit(item)"
                      @remove="remove(item)"
                      @skip="skip(item)"
                      @toggle="toggle(item)"
                    />
                  </div>
                  <div
                    v-if="column.items.length === 0"
                    class="text-muted-foreground py-6 text-center text-xs"
                  >
                    拖拽待办到此分组
                  </div>
                </div>
              </div>
            </div>

            <TodoCalendar
              v-else
              v-model:month="calendarMonth"
              :loading="calendarLoading"
              :occurrences="calendarItems"
              @toggle="calendarToggle"
            />
          </Spin>
        </Card>
      </div>
    </div>

    <TodoFormModal
      v-model:open="formOpen"
      :default-group-id="defaultGroupId"
      :groups="groups"
      :item="editing"
      @saved="onSaved"
    />

    <Modal
      v-model:open="groupModalOpen"
      :title="groupForm.id ? '编辑分组' : '新建分组'"
      ok-text="保存"
      @ok="saveGroupSubmit"
    >
      <div class="flex flex-col gap-4 pt-2">
        <Input v-model:value="groupForm.name" placeholder="分组名称" />
        <div class="flex items-center gap-2">
          <span class="text-muted-foreground text-xs">颜色</span>
          <button
            v-for="color in TODO_COLORS"
            :key="color"
            class="h-6 w-6 rounded border-2"
            :class="groupForm.color === color ? 'border-primary' : 'border-transparent'"
            :style="{ backgroundColor: color }"
            @click="groupForm.color = color"
          ></button>
          <input
            class="color-input"
            :value="groupForm.color"
            title="自定义颜色"
            type="color"
            @input="onGroupColorInput"
          />
          <Input
            v-model:value="groupForm.color"
            :maxlength="7"
            class="w-24"
            placeholder="#1677ff"
            size="small"
          />
        </div>
      </div>
    </Modal>

    <Modal
      v-model:open="notifyOpen"
      :footer="null"
      title="提醒消息"
      width="480px"
    >
      <div class="mb-2 flex items-center justify-between">
        <span class="text-muted-foreground text-xs">
          未读 {{ unreadNotifications }} 条，每分钟自动刷新
        </span>
        <Button size="small" @click="readAllNotifications">全部已读</Button>
      </div>
      <div class="max-h-96 overflow-y-auto">
        <div
          v-for="notice in notifications"
          :key="notice.id"
          class="hover:bg-accent cursor-pointer rounded px-2 py-2"
          @click="readNotification(notice.id)"
        >
          <div class="flex items-center gap-2">
            <span
              v-if="notice.readStatus !== 1"
              class="inline-block h-1.5 w-1.5 rounded-full bg-red-500"
            ></span>
            <span class="truncate text-sm font-medium">{{ notice.title || '待办提醒' }}</span>
            <Tag class="ml-auto !mr-0" :bordered="false">
              {{ notice.createTime?.slice(5, 16) }}
            </Tag>
          </div>
          <div class="text-muted-foreground mt-1 text-xs">{{ notice.content }}</div>
        </div>
        <Empty
          v-if="notifications.length === 0"
          :image-style="{ height: '60px' }"
          description="暂无提醒消息"
        />
      </div>
    </Modal>
  </Page>
</template>

<style scoped>
/* 从提醒跳转定位时的高亮提示 */
.todo-focus {
  border-radius: 8px;
  outline: 2px solid hsl(var(--primary));
  outline-offset: 1px;
  animation: todo-focus-pulse 1.1s ease-in-out 2;
}

@keyframes todo-focus-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 hsl(var(--primary) / 30%);
  }

  50% {
    box-shadow: 0 0 0 6px hsl(var(--primary) / 12%);
  }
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
