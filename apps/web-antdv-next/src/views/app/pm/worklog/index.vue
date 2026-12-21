<script setup lang="ts">
import type { Dayjs } from 'dayjs';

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
  Select,
  Table,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { PmApi } from '#/api/pm';

import {
  createPmWorklog,
  deletePmWorklog,
  getPmProjectList,
  getPmStoryList,
  getPmTaskPage,
  getPmUserList,
  getPmWorklogCalendar,
  getPmWorklogPage,
} from '#/api/pm';

import { dateString } from '../shared';

defineOptions({ name: 'PmWorklog' });

const month = ref<Dayjs>(dayjs());
const projectId = ref<number | undefined>();
const userId = ref<number | undefined>();

const projects = shallowRef<PmApi.Project[]>([]);
const users = shallowRef<PmApi.User[]>([]);
const tasks = shallowRef<PmApi.Task[]>([]);
const stories = shallowRef<PmApi.Story[]>([]);

const dataList = shallowRef<PmApi.Worklog[]>([]);
const calendarItems = shallowRef<PmApi.WorklogCalendarItem[]>([]);
const total = ref(0);
const loading = ref(false);

const query = reactive({
  page: 1,
  limit: 10,
});

const modalVisible = ref(false);
const submitting = ref(false);
const formRef = ref();

const form = reactive<{
  content: string;
  hours: number;
  projectId?: number;
  storyId?: number;
  taskId?: number;
  userId?: number;
  workDate?: Dayjs;
}>({
  content: '',
  hours: 1,
});

const rules: Record<string, any> = {
  projectId: [{ required: true, message: '请选择项目', trigger: 'change' }],
  workDate: [{ required: true, message: '请选择日期', trigger: 'change' }],
  hours: [{ required: true, message: '请输入工时', trigger: 'blur' }],
  content: [{ required: true, message: '请输入工作内容', trigger: 'blur' }],
};

const monthValue = computed(() => month.value.format('YYYY-MM'));

const projectOptions = computed(() =>
  projects.value.map((item) => ({ label: item.name, value: item.id! })),
);

const userOptions = computed(() =>
  users.value.map((item) => ({
    label: item.realName || item.username,
    value: item.id!,
  })),
);

const taskOptions = computed(() =>
  tasks.value.map((item) => ({
    label: item.projectName ? `${item.name}（${item.projectName}）` : item.name,
    value: item.id!,
  })),
);

const storyOptions = computed(() =>
  stories.value.map((item) => ({ label: item.title, value: item.id! })),
);

const hoursMap = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {};
  for (const item of calendarItems.value) {
    map[item.date] = item.hours;
  }
  return map;
});

const calendarCells = computed(() => {
  const first = dayjs(`${monthValue.value}-01`);
  const days = first.daysInMonth();
  const leading = first.day();
  const today = dayjs().format('YYYY-MM-DD');
  const cells: Array<null | {
    date: string;
    day: number;
    hours?: number;
    today: boolean;
  }> = [];
  for (let i = 0; i < leading; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= days; day += 1) {
    const date = first.date(day).format('YYYY-MM-DD');
    cells.push({
      date,
      day,
      hours: hoursMap.value[date],
      today: date === today,
    });
  }
  return cells;
});

const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

const columns = [
  { title: '日期', dataIndex: 'workDate', key: 'workDate', width: 120 },
  { title: '人员', dataIndex: 'realName', key: 'realName', width: 110 },
  { title: '项目', dataIndex: 'projectName', key: 'projectName', width: 160 },
  { title: '任务', dataIndex: 'taskName', key: 'taskName', width: 160 },
  { title: '需求', dataIndex: 'storyTitle', key: 'storyTitle', width: 160 },
  { title: '工时', dataIndex: 'hours', key: 'hours', width: 90 },
  { title: '工作内容', dataIndex: 'content', key: 'content', ellipsis: true },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

async function loadBase() {
  try {
    const [projectRes, userRes] = await Promise.all([
      getPmProjectList(),
      getPmUserList(),
    ]);
    projects.value = projectRes || [];
    users.value = userRes || [];
  } catch {
    message.error('加载基础数据失败');
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res = await getPmWorklogPage({
      page: query.page,
      limit: query.limit,
      month: monthValue.value,
      projectId: projectId.value,
      userId: userId.value,
    });
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    message.error('加载工时记录失败');
  } finally {
    loading.value = false;
  }
}

async function loadCalendar() {
  try {
    calendarItems.value =
      (await getPmWorklogCalendar({
        month: monthValue.value,
        projectId: projectId.value,
        userId: userId.value,
      })) || [];
  } catch {
    message.error('加载工时日历失败');
  }
}

function loadAll() {
  loadData();
  loadCalendar();
}

function handleSearch() {
  query.page = 1;
  loadAll();
}

function handleMonthChange(value: any) {
  month.value = value || dayjs();
  handleSearch();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  Object.assign(form, {
    content: '',
    hours: 1,
    projectId: projectId.value,
    storyId: undefined,
    taskId: undefined,
    userId: userId.value,
    workDate: dayjs(),
  });
}

async function loadFormOptions() {
  try {
    const [taskRes, storyRes, userRes] = await Promise.all([
      getPmTaskPage({ page: 1, limit: 200 }),
      getPmStoryList(),
      getPmUserList(),
    ]);
    tasks.value = taskRes.items ?? taskRes.list ?? [];
    stories.value = storyRes || [];
    users.value = userRes || [];
  } catch {
    message.error('加载下拉数据失败');
  }
}

function handleAdd() {
  resetForm();
  modalVisible.value = true;
  loadFormOptions();
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitting.value = true;
    await createPmWorklog({
      content: form.content,
      hours: form.hours,
      projectId: form.projectId,
      storyId: form.storyId,
      taskId: form.taskId,
      userId: form.userId,
      workDate: dateString(form.workDate),
    });
    message.success('新增成功');
    modalVisible.value = false;
    loadAll();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmWorklog(id);
    message.success('删除成功');
    loadData();
    loadCalendar();
  } catch {
    message.error('删除失败');
  }
}

onMounted(() => {
  loadBase();
  loadAll();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <DatePicker
        :value="month"
        allow-clear
        picker="month"
        placeholder="选择月份"
        style="width: 160px"
        @change="handleMonthChange"
      />
      <Select
        v-model:value="projectId"
        :options="projectOptions"
        allow-clear
        placeholder="全部项目"
        style="width: 200px"
        @change="handleSearch"
      />
      <Select
        v-model:value="userId"
        :options="userOptions"
        allow-clear
        placeholder="全部人员"
        style="width: 180px"
        @change="handleSearch"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button type="primary" @click="handleAdd">新增工时</Button>
    </div>

    <div class="mb-4 rounded-lg border border-gray-200 p-4">
      <div class="mb-3 text-base font-semibold">
        {{ monthValue }} 工时日历
      </div>
      <div class="grid grid-cols-7 gap-1">
        <div
          v-for="item in weekdays"
          :key="item"
          class="py-1 text-center text-sm text-gray-500"
        >
          {{ item }}
        </div>
        <div
          v-for="(cell, index) in calendarCells"
          :key="index"
          class="min-h-16 rounded border p-1 text-xs"
          :class="
            cell?.today
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-100'
          "
        >
          <template v-if="cell">
            <div class="font-semibold">{{ cell.day }}</div>
            <div class="mt-1 text-gray-500">
              {{ cell.hours === undefined ? '-' : `${cell.hours}h` }}
            </div>
          </template>
        </div>
      </div>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
      }"
      :scroll="{ x: 1100 }"
      row-key="id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <Popconfirm
            title="确定删除该工时记录吗？"
            @confirm="handleDelete(record.id!)"
          >
            <Button danger type="link" size="small">删除</Button>
          </Popconfirm>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitting"
      title="新增工时"
      width="600px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="form"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="项目" name="projectId">
          <Select
            v-model:value="form.projectId"
            :options="projectOptions"
            placeholder="请选择项目"
          />
        </FormItem>
        <FormItem label="任务" name="taskId">
          <Select
            v-model:value="form.taskId"
            :options="taskOptions"
            allow-clear
            placeholder="请选择任务"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="需求" name="storyId">
          <Select
            v-model:value="form.storyId"
            :options="storyOptions"
            allow-clear
            placeholder="请选择需求"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="人员" name="userId">
          <Select
            v-model:value="form.userId"
            :options="userOptions"
            allow-clear
            placeholder="默认本人，管理者可代登"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="日期" name="workDate">
          <DatePicker
            :value="form.workDate"
            placeholder="请选择日期"
            style="width: 100%"
            @change="(value: any) => (form.workDate = value)"
          />
        </FormItem>
        <FormItem label="工时" name="hours">
          <InputNumber
            v-model:value="form.hours"
            :min="0.5"
            :step="0.5"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="工作内容" name="content">
          <Input.TextArea
            v-model:value="form.content"
            :rows="4"
            placeholder="请输入工作内容"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
