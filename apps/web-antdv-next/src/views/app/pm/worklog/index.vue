<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Card,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  getProjectList,
  getTaskPage,
  getUserList,
  getWorklogCalendar,
  getWorklogPage,
  removeWorklog,
  saveWorklog,
} from '#/api/pm';

defineOptions({ name: 'PmWorklog' });

const loading = ref(false);
const projectList = shallowRef<PmApi.Project[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const taskList = shallowRef<PmApi.Task[]>([]);
const list = shallowRef<PmApi.Worklog[]>([]);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  projectId: undefined as number | undefined,
  userId: undefined as number | undefined,
  month: '',
});
const calendarHours = ref<Record<string, number>>({});

const visible = ref(false);
const saving = ref(false);
const form = ref<PmApi.Worklog>({});

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const currentMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
const monthValue = ref(currentMonth);
if (!query.month) {
  query.month = currentMonth;
}

const columns = [
  { title: '日期', dataIndex: 'workDate', width: 110 },
  { title: '人员', dataIndex: 'realName', width: 100 },
  { title: '项目', dataIndex: 'projectName', width: 130 },
  { title: '任务', dataIndex: 'taskName', width: 170 },
  { title: '需求', dataIndex: 'storyTitle', width: 150 },
  { title: '工时(h)', dataIndex: 'hours', width: 80 },
  { title: '工作内容', dataIndex: 'content', width: 220 },
  { title: '操作', key: 'action', width: 80 },
];

// 日历网格：周一开头
const calendarWeeks = computed(() => {
  const [y, m] = monthValue.value.split('-').map(Number);
  if (!y || !m) return [];
  const first = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const cells: ({ day: number; date: string } | null)[] = [];
  for (let i = 0; i < offset; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, date: `${y}-${pad(m)}-${pad(d)}` });
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  const weeks: (({ day: number; date: string } | null)[])[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
});

function hoursClass(hours?: number) {
  if (!hours) return 'bg-gray-50';
  if (hours >= 8) return 'bg-green-100 font-medium';
  if (hours >= 4) return 'bg-blue-100';
  return 'bg-orange-100';
}

async function load() {
  loading.value = true;
  try {
    const res: any = await getWorklogPage({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
    const cal = await getWorklogCalendar(
      monthValue.value,
      query.projectId,
      query.userId,
    );
    const map: Record<string, number> = {};
    (cal ?? []).forEach((i) => (map[i.date] = i.hours));
    calendarHours.value = map;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  load();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  load();
}

function openSave(date?: string) {
  form.value = {
    projectId: query.projectId,
    taskId: undefined,
    workDate: date || undefined,
    hours: 8,
    content: '',
  };
  visible.value = true;
}

async function submit() {
  if (!form.value.projectId) {
    message.warning('请选择项目');
    return;
  }
  if (!form.value.workDate) {
    message.warning('请选择日期');
    return;
  }
  if (!form.value.hours || form.value.hours <= 0) {
    message.warning('请填写工时');
    return;
  }
  saving.value = true;
  try {
    await saveWorklog({ ...form.value });
    message.success('登记成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Worklog) {
  Modal.confirm({
    title: `确认删除 ${record.workDate} 的工时记录？`,
    onOk: async () => {
      await removeWorklog(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

function onProjectChange() {
  taskList.value = [];
  if (form.value.projectId) {
    getTaskPage({ page: 1, limit: 100, projectId: form.value.projectId }).then(
      (res: any) => (taskList.value = res?.items ?? []),
    );
  }
}

onMounted(() => {
  load();
  getProjectList().then((res) => (projectList.value = res ?? []));
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="monthValue"
        type="month"
        style="width: 160px"
        @change="search"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="项目"
        style="width: 160px"
        @change="search"
      />
      <Select
        v-model:value="query.userId"
        :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
        allow-clear
        show-search
        option-filter-prop="label"
        placeholder="人员"
        style="width: 130px"
        @change="search"
      />
      <Button type="primary" @click="openSave()">登记工时</Button>
      <Button @click="load">刷新</Button>
    </div>

    <Card class="mb-4" title="工时日历">
      <div class="grid grid-cols-7 gap-1 text-center">
        <div v-for="w in ['一', '二', '三', '四', '五', '六', '日']" :key="w" class="py-1 text-gray-500">
          周{{ w }}
        </div>
        <template v-for="(cell, idx) in calendarWeeks.flat()" :key="idx">
          <div
            v-if="cell"
            :class="['cursor-pointer rounded border border-gray-100 p-2 transition hover:border-blue-300', hoursClass(calendarHours[cell.date])]"
            @click="openSave(cell.date)"
          >
            <div>{{ cell.day }}</div>
            <div class="text-sm text-gray-600">
              {{ calendarHours[cell.date] ? `${calendarHours[cell.date]}h` : '' }}
            </div>
          </div>
          <div v-else class="rounded bg-gray-50/50 p-2"></div>
        </template>
      </div>
    </Card>

    <Card title="工时明细">
      <Table
        :columns="columns"
        :data-source="list"
        :loading="loading"
        :pagination="{
          current: query.page,
          pageSize: query.limit,
          total,
          showSizeChanger: true,
          showTotal: (t: number) => `共 ${t} 条`,
        }"
        :row-key="(record: any) => record.id"
        size="middle"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <Button size="small" type="link" danger @click="remove(record)">
              删除
            </Button>
          </template>
        </template>
      </Table>
    </Card>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      title="登记工时"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <div class="flex gap-3">
          <FormItem class="flex-1" label="所属项目" required>
            <Select
              v-model:value="form.projectId"
              :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
              placeholder="选择项目"
              @change="onProjectChange"
            />
          </FormItem>
          <FormItem class="flex-1" label="关联任务">
            <Select
              v-model:value="form.taskId"
              :options="taskList.map((t) => ({ label: t.name, value: t.id }))"
              allow-clear
              show-search
              option-filter-prop="label"
              placeholder="选择任务(可选)"
            />
          </FormItem>
        </div>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="工作日期" required>
            <Input v-model:value="form.workDate" type="date" />
          </FormItem>
          <FormItem class="flex-1" label="工时(小时)" required>
            <Input v-model:value="form.hours" type="number" :min="0.5" :max="24" />
          </FormItem>
        </div>
        <FormItem label="工作内容">
          <TextArea v-model:value="form.content" :rows="3" placeholder="今日工作内容" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
