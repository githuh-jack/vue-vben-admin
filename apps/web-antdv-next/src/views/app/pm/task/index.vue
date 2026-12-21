<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Descriptions,
  DescriptionsItem,
  Drawer,
  Empty,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Timeline,
  TimelineItem,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { PmApi } from '#/api/pm';

import {
  changePmTaskStatus,
  claimPmTask,
  createPmTask,
  createPmWorklog,
  deletePmTask,
  forwardPmTask,
  getPmMe,
  getPmProjectList,
  getPmStoryList,
  getPmTaskLogs,
  getPmTaskPage,
  getPmTaskWorklogs,
  getPmUserList,
  updatePmTask,
} from '#/api/pm';

import { dateString, TASK_STATUS_LABELS, TASK_STATUS_OPTIONS, TASK_TYPE_LABELS, TASK_TYPE_OPTIONS } from '../shared';

defineOptions({ name: 'PmTask' });

interface TaskForm {
  id?: number;
  projectId?: number;
  storyId?: number;
  name: string;
  type?: string;
  assignedTo?: number;
  status?: string;
  estimateHours?: number;
  description?: string;
}

const route = useRoute();
const router = useRouter();
const isMyRoute = (path: string) => path.startsWith('/app/pm/my-task');
const activeTab = ref(isMyRoute(route.path) ? 'mine' : 'square');
const tabItems = [
  { key: 'square', label: '任务广场' },
  { key: 'mine', label: '我的任务' },
];
const me = ref<PmApi.Me>();
const memberId = ref<number | undefined>();

const projectList = ref<PmApi.Project[]>([]);
const userList = ref<PmApi.User[]>([]);
const storyList = ref<PmApi.Story[]>([]);

const projectOptions = computed(() =>
  projectList.value.map((item) => ({ label: item.name, value: item.id! })),
);
const userOptions = computed(() =>
  userList.value.map((item) => ({
    label: item.realName || item.username,
    value: item.id!,
  })),
);
const storyOptions = computed(() =>
  storyList.value.map((item) => ({ label: item.title, value: item.id! })),
);

/** 系统管理员未关联pm用户，可选择一个成员查看其任务 */
const isSysUser = computed(() => me.value?.sysUser === true);
const myAssigneeId = computed(() =>
  isSysUser.value ? memberId.value : me.value?.id,
);

const statusColorMap: Record<string, string> = {
  wait: 'default',
  doing: 'processing',
  done: 'success',
  closed: 'default',
};
const typeColorMap: Record<string, string> = {
  devel: 'blue',
  test: 'green',
  design: 'purple',
  other: 'default',
};

// ==================== 任务广场 ====================
const squareList = ref<PmApi.Task[]>([]);
const squareLoading = ref(false);
const squareTotal = ref(0);
const squareQuery = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectId: undefined as number | undefined,
  status: undefined as string | undefined,
  type: undefined as string | undefined,
});

// ==================== 我的任务 ====================
const myList = ref<PmApi.Task[]>([]);
const myLoading = ref(false);
const myTotal = ref(0);
const myQuery = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectId: undefined as number | undefined,
  status: undefined as string | undefined,
  type: undefined as string | undefined,
});

const squareColumns = [
  { title: '任务名称', dataIndex: 'name', key: 'name', width: 220 },
  { title: '项目', dataIndex: 'projectName', key: 'projectName', width: 160 },
  { title: '关联需求', dataIndex: 'storyTitle', key: 'storyTitle', width: 180 },
  { title: '类型', dataIndex: 'type', key: 'type', width: 100 },
  { title: '负责人', dataIndex: 'assignedToName', key: 'assignedToName', width: 120 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 360, fixed: 'right' as const },
];

const myColumns = [
  { title: '任务名称', dataIndex: 'name', key: 'name', width: 220 },
  { title: '项目', dataIndex: 'projectName', key: 'projectName', width: 160 },
  { title: '关联需求', dataIndex: 'storyTitle', key: 'storyTitle', width: 180 },
  { title: '类型', dataIndex: 'type', key: 'type', width: 100 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 100 },
  { title: '已填工时', dataIndex: 'actualHours', key: 'actualHours', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '完成时间', dataIndex: 'finishedTime', key: 'finishedTime', width: 170 },
  { title: '操作', key: 'action', width: 380, fixed: 'right' as const },
];

// ==================== 新增/编辑 ====================
const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();
const formState = ref<TaskForm>({
  id: undefined,
  projectId: undefined,
  storyId: undefined,
  name: '',
  type: 'devel',
  assignedTo: undefined,
  status: 'wait',
  estimateHours: undefined,
  description: '',
});

const rules: Record<string, any> = {
  projectId: [{ required: true, message: '请选择项目', trigger: 'change' }],
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
};

// ==================== 转交 ====================
const forwardVisible = ref(false);
const forwardSubmitting = ref(false);
const forwardTarget = ref<PmApi.Task>();
const forwardTo = ref<number | undefined>();
const forwardRemark = ref('');

// ==================== 任务详情(工时记录/生命周期) ====================
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailTask = ref<PmApi.Task>();
const detailTab = ref('worklog');
const detailTabItems = [
  { key: 'worklog', label: '工时记录' },
  { key: 'lifecycle', label: '生命周期' },
];
const taskLogs = ref<PmApi.TaskLog[]>([]);
const taskWorklogs = ref<PmApi.Worklog[]>([]);
const worklogTotal = computed(() =>
  taskWorklogs.value.reduce((sum, item) => sum + Number(item.hours || 0), 0),
);

const worklogColumns = [
  { title: '日期', dataIndex: 'workDate', key: 'workDate', width: 110 },
  { title: '成员', dataIndex: 'userName', key: 'userName', width: 100 },
  { title: '工时', dataIndex: 'hours', key: 'hours', width: 80 },
  { title: '工作内容', dataIndex: 'content', key: 'content' },
  { title: '登记时间', dataIndex: 'sys001', key: 'sys001', width: 160 },
];

const ACTION_LABELS: Record<string, string> = {
  create: '创建任务',
  edit: '编辑任务',
  claim: '领取任务',
  start: '开始任务',
  done: '完成任务',
  close: '关闭任务',
  reopen: '重新打开任务',
  forward: '转交任务',
  worklog: '登记工时',
};
const ACTION_COLORS: Record<string, string> = {
  create: 'blue',
  edit: 'gray',
  claim: 'blue',
  start: 'blue',
  done: 'green',
  close: 'gray',
  reopen: 'orange',
  forward: 'purple',
  worklog: 'blue',
};

function actionLabel(action?: string) {
  return ACTION_LABELS[action || ''] || action || '-';
}

function actionColor(action?: string) {
  return ACTION_COLORS[action || ''] || 'blue';
}

function logContent(log: PmApi.TaskLog) {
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

async function openDetail(record: PmApi.Task) {
  detailTask.value = record;
  detailTab.value = 'worklog';
  taskLogs.value = [];
  taskWorklogs.value = [];
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const [logs, worklogs] = await Promise.all([
      getPmTaskLogs(record.id!),
      getPmTaskWorklogs(record.id!),
    ]);
    taskLogs.value = (logs as any)?.length
      ? (logs as any)
      : [
          {
            id: -1,
            action: 'create',
            remark: '创建任务',
            sys001: record.sys001,
          },
        ];
    taskWorklogs.value = (worklogs as any) || [];
  } catch {
    message.error('加载任务详情失败');
  } finally {
    detailLoading.value = false;
  }
}

// ==================== 填写工时 ====================
const worklogVisible = ref(false);
const worklogSubmitting = ref(false);
const worklogTarget = ref<PmApi.Task>();
const worklogForm = reactive({
  workDate: dayjs() as any,
  hours: 1,
  content: '',
});

async function loadMe() {
  try {
    me.value = await getPmMe();
    // 系统管理员按同名pm用户默认选中，实现“我的任务”默认按当前用户查询
    if (me.value?.sysUser && me.value?.id && !memberId.value) {
      memberId.value = me.value.id;
    }
  } catch {
    me.value = undefined;
  }
}

async function loadOptions() {
  try {
    const [projects, users, stories] = await Promise.all([
      getPmProjectList(),
      getPmUserList(),
      getPmStoryList(),
    ]);
    projectList.value = projects || [];
    userList.value = users || [];
    storyList.value = stories || [];
  } catch {
    message.error('加载下拉数据失败');
  }
}

async function loadSquare() {
  squareLoading.value = true;
  try {
    const res: any = await getPmTaskPage({ ...squareQuery });
    squareList.value = res?.items ?? res?.list ?? [];
    squareTotal.value = res?.total ?? 0;
  } catch {
    message.error('加载任务广场失败');
  } finally {
    squareLoading.value = false;
  }
}

async function loadMy() {
  if (!myAssigneeId.value) {
    myList.value = [];
    myTotal.value = 0;
    return;
  }
  myLoading.value = true;
  try {
    const res: any = await getPmTaskPage({
      ...myQuery,
      assignedTo: myAssigneeId.value,
    });
    myList.value = res?.items ?? res?.list ?? [];
    myTotal.value = res?.total ?? 0;
  } catch {
    message.error('加载我的任务失败');
  } finally {
    myLoading.value = false;
  }
}

function handleSquareSearch() {
  squareQuery.page = 1;
  loadSquare();
}

function handleSquareReset() {
  squareQuery.keyword = '';
  squareQuery.projectId = undefined;
  squareQuery.status = undefined;
  squareQuery.type = undefined;
  squareQuery.page = 1;
  loadSquare();
}

function handleMySearch() {
  myQuery.page = 1;
  loadMy();
}

function handleMyReset() {
  myQuery.keyword = '';
  myQuery.projectId = undefined;
  myQuery.status = undefined;
  myQuery.type = undefined;
  myQuery.page = 1;
  loadMy();
}

function handleSquareTableChange(pagination: any) {
  squareQuery.page = pagination.current;
  squareQuery.limit = pagination.pageSize;
  loadSquare();
}

function handleMyTableChange(pagination: any) {
  myQuery.page = pagination.current;
  myQuery.limit = pagination.pageSize;
  loadMy();
}

function resetForm() {
  formState.value = {
    id: undefined,
    projectId: undefined,
    storyId: undefined,
    name: '',
    type: 'devel',
    assignedTo: undefined,
    status: 'wait',
    estimateHours: undefined,
    description: '',
  };
}

function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新增任务';
  resetForm();
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Task) {
  isEdit.value = true;
  modalTitle.value = '编辑任务';
  formState.value = {
    id: record.id,
    projectId: record.projectId,
    storyId: record.storyId,
    name: record.name,
    type: record.type || 'devel',
    assignedTo: record.assignedTo,
    status: record.status || 'wait',
    estimateHours: record.estimateHours,
    description: record.description || '',
  };
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    const payload: PmApi.Task = { ...formState.value };
    if (isEdit.value) {
      await updatePmTask(payload);
      message.success('修改成功');
    } else {
      await createPmTask(payload);
      message.success('新增成功');
    }
    modalVisible.value = false;
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmTask(id);
    message.success('删除成功');
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    message.error('删除失败');
  }
}

async function handleClaim(record: PmApi.Task) {
  try {
    await claimPmTask(record.id!);
    message.success('领取成功');
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    message.error('领取失败');
  }
}

async function handleStatusChange(record: PmApi.Task, status: string) {
  try {
    await changePmTaskStatus(record.id!, status);
    message.success('状态更新成功');
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    message.error('状态更新失败');
  }
}

// ==================== 转交 ====================
function openForward(record: PmApi.Task) {
  forwardTarget.value = record;
  forwardTo.value = undefined;
  forwardRemark.value = '';
  forwardVisible.value = true;
}

async function handleForwardSubmit() {
  if (!forwardTo.value) {
    message.warning('请选择转交成员');
    return;
  }
  if (!forwardRemark.value.trim()) {
    message.warning('请填写转交备注');
    return;
  }
  forwardSubmitting.value = true;
  try {
    await forwardPmTask(
      forwardTarget.value!.id!,
      forwardTo.value,
      forwardRemark.value.trim(),
    );
    message.success('转交成功');
    forwardVisible.value = false;
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    message.error('转交失败');
  } finally {
    forwardSubmitting.value = false;
  }
}

// ==================== 填写工时 ====================
function openWorklog(record: PmApi.Task) {
  worklogTarget.value = record;
  worklogForm.workDate = dayjs();
  worklogForm.hours = 1;
  worklogForm.content = '';
  worklogVisible.value = true;
}

async function handleWorklogSubmit() {
  const record = worklogTarget.value;
  if (!record) {
    return;
  }
  if (!worklogForm.hours || worklogForm.hours <= 0) {
    message.warning('请输入大于0的工时');
    return;
  }
  if (!worklogForm.content.trim()) {
    message.warning('请填写工作内容');
    return;
  }
  if (!record.projectId) {
    message.warning('任务未关联项目，无法登记工时');
    return;
  }
  worklogSubmitting.value = true;
  try {
    await createPmWorklog({
      projectId: record.projectId,
      taskId: record.id,
      storyId: record.storyId,
      userId: myAssigneeId.value,
      workDate: dateString(worklogForm.workDate),
      hours: worklogForm.hours,
      content: worklogForm.content.trim(),
    });
    message.success('工时已登记');
    worklogVisible.value = false;
    await Promise.all([loadSquare(), loadMy()]);
  } catch {
    message.error('工时登记失败');
  } finally {
    worklogSubmitting.value = false;
  }
}

function handleTabChange(key: string | number) {
  const tab = String(key);
  activeTab.value = tab;
  const path = tab === 'mine' ? '/app/pm/my-task' : '/app/pm/task';
  if (route.path !== path) {
    router.push(path);
  }
  if (tab === 'mine') {
    loadMy();
  } else {
    loadSquare();
  }
}

// 侧边栏在「任务广场」「我的任务」两个菜单间切换时同步标签页
watch(
  () => route.path,
  (path) => {
    const tab = isMyRoute(path) ? 'mine' : 'square';
    if (activeTab.value !== tab) {
      activeTab.value = tab;
      if (tab === 'mine') {
        loadMy();
      } else {
        loadSquare();
      }
    }
  },
);

onMounted(async () => {
  await loadMe();
  loadOptions();
  loadSquare();
  loadMy();
});
</script>

<template>
  <Page>
    <Tabs v-model:active-key="activeTab" :items="tabItems" @change="handleTabChange" />

    <div v-show="activeTab === 'square'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
          <Input
            v-model:value="squareQuery.keyword"
            allow-clear
            placeholder="请输入任务名称"
            style="width: 200px"
            @press-enter="handleSquareSearch"
          />
          <Select
            v-model:value="squareQuery.projectId"
            :options="projectOptions"
            allow-clear
            placeholder="项目"
            style="width: 180px"
          />
          <Select
            v-model:value="squareQuery.status"
            :options="TASK_STATUS_OPTIONS"
            allow-clear
            placeholder="状态"
            style="width: 140px"
          />
          <Select
            v-model:value="squareQuery.type"
            :options="TASK_TYPE_OPTIONS"
            allow-clear
            placeholder="类型"
            style="width: 140px"
          />
          <Button type="primary" @click="handleSquareSearch">查询</Button>
          <Button @click="handleSquareReset">重置</Button>
          <Button type="primary" @click="handleAdd">新增任务</Button>
        </div>

        <Table
          :columns="squareColumns"
          :data-source="squareList"
          :loading="squareLoading"
          :pagination="{
            current: squareQuery.page,
            pageSize: squareQuery.limit,
            total: squareTotal,
            showSizeChanger: true,
            showTotal: (t: number) => `共 ${t} 条`,
          }"
          :scroll="{ x: 1460 }"
          row-key="id"
          size="middle"
          @change="handleSquareTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'type'">
              <Tag
                v-if="record.type"
                :color="typeColorMap[record.type as string] || 'default'"
              >
                {{ TASK_TYPE_LABELS[record.type as string] || record.type }}
              </Tag>
              <span v-else>-</span>
            </template>
            <template v-else-if="column.key === 'status'">
              <Tag :color="statusColorMap[record.status as string] || 'default'">
                {{ TASK_STATUS_LABELS[record.status as string] || record.status || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'estimateHours'">
              {{ record.estimateHours ?? '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button
                  type="link"
                  size="small"
                  @click="openDetail(record)"
                >
                  详情
                </Button>
                <Button
                  v-if="record.status === 'wait'"
                  type="link"
                  size="small"
                  @click="handleClaim(record)"
                >
                  领取
                </Button>
                <Button
                  v-if="record.status === 'wait'"
                  type="link"
                  size="small"
                  @click="handleStatusChange(record, 'doing')"
                >
                  开始
                </Button>
                <Button
                  v-if="record.status === 'doing'"
                  type="link"
                  size="small"
                  @click="handleStatusChange(record, 'done')"
                >
                  完成
                </Button>
                <Button
                  v-if="record.status !== 'closed' && record.status !== 'done'"
                  type="link"
                  size="small"
                  @click="handleStatusChange(record, 'closed')"
                >
                  关闭
                </Button>
                <Button type="link" size="small" @click="handleEdit(record)">
                  编辑
                </Button>
                <Popconfirm
                  title="确定删除该任务吗？"
                  @confirm="handleDelete(record.id!)"
                >
                  <Button danger type="link" size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
    </div>

    <div v-show="activeTab === 'mine'">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Select
            v-if="isSysUser"
            v-model:value="memberId"
            :options="userOptions"
            allow-clear
            placeholder="选择成员查看任务"
            show-search
            option-filter-prop="label"
            style="width: 180px"
            @change="() => { myQuery.page = 1; loadMy(); }"
          />
          <Input
            v-model:value="myQuery.keyword"
            allow-clear
            placeholder="请输入任务名称"
            style="width: 200px"
            @press-enter="handleMySearch"
          />
          <Select
            v-model:value="myQuery.projectId"
            :options="projectOptions"
            allow-clear
            placeholder="项目"
            style="width: 180px"
          />
          <Select
            v-model:value="myQuery.status"
            :options="TASK_STATUS_OPTIONS"
            allow-clear
            placeholder="状态"
            style="width: 140px"
          />
          <Select
            v-model:value="myQuery.type"
            :options="TASK_TYPE_OPTIONS"
            allow-clear
            placeholder="类型"
            style="width: 140px"
          />
          <Button type="primary" @click="handleMySearch">查询</Button>
          <Button @click="handleMyReset">重置</Button>
        </div>

        <div
          v-if="!myAssigneeId"
          class="mb-3 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-600"
        >
          当前为系统管理员，未关联项目管理系统用户，请先选择成员查看任务。
        </div>

        <Table
          :columns="myColumns"
          :data-source="myList"
          :loading="myLoading"
          :pagination="{
            current: myQuery.page,
            pageSize: myQuery.limit,
            total: myTotal,
            showSizeChanger: true,
            showTotal: (t: number) => `共 ${t} 条`,
          }"
          :scroll="{ x: 1680 }"
          row-key="id"
          size="middle"
          @change="handleMyTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'type'">
              <Tag
                v-if="record.type"
                :color="typeColorMap[record.type as string] || 'default'"
              >
                {{ TASK_TYPE_LABELS[record.type as string] || record.type }}
              </Tag>
              <span v-else>-</span>
            </template>
            <template v-else-if="column.key === 'status'">
              <Tag :color="statusColorMap[record.status as string] || 'default'">
                {{ TASK_STATUS_LABELS[record.status as string] || record.status || '-' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'estimateHours'">
              {{ record.estimateHours ?? '-' }}
            </template>
            <template v-else-if="column.key === 'actualHours'">
              {{ record.actualHours ?? 0 }}
            </template>
            <template v-else-if="column.key === 'finishedTime'">
              {{ record.finishedTime || '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button
                  type="link"
                  size="small"
                  @click="openDetail(record)"
                >
                  详情
                </Button>
                <Button
                  v-if="record.status === 'wait'"
                  type="link"
                  size="small"
                  @click="handleStatusChange(record, 'doing')"
                >
                  开始
                </Button>
                <Button
                  v-if="record.status === 'doing'"
                  type="link"
                  size="small"
                  @click="handleStatusChange(record, 'done')"
                >
                  完成
                </Button>
                <Button type="link" size="small" @click="openWorklog(record)">
                  填写工时
                </Button>
                <Button
                  v-if="record.status === 'wait' || record.status === 'doing'"
                  type="link"
                  size="small"
                  @click="openForward(record)"
                >
                  转交
                </Button>
                <Popconfirm
                  v-if="record.status !== 'closed' && record.status !== 'done'"
                  title="确定关闭该任务吗？"
                  @confirm="handleStatusChange(record, 'closed')"
                >
                  <Button danger type="link" size="small">关闭</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
    </div>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitLoading"
      :title="modalTitle"
      width="640px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="项目" name="projectId">
          <Select
            v-model:value="formState.projectId"
            :options="projectOptions"
            placeholder="请选择项目"
          />
        </FormItem>
        <FormItem label="关联需求" name="storyId">
          <Select
            v-model:value="formState.storyId"
            :options="storyOptions"
            allow-clear
            placeholder="请选择关联需求"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="任务名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入任务名称" />
        </FormItem>
        <FormItem label="类型" name="type">
          <Select
            v-model:value="formState.type"
            :options="TASK_TYPE_OPTIONS"
            placeholder="请选择类型"
          />
        </FormItem>
        <FormItem label="负责人" name="assignedTo">
          <Select
            v-model:value="formState.assignedTo"
            :options="userOptions"
            allow-clear
            placeholder="请选择负责人"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="TASK_STATUS_OPTIONS"
            placeholder="请选择状态"
          />
        </FormItem>
        <FormItem label="预计工时" name="estimateHours">
          <InputNumber
            v-model:value="formState.estimateHours"
            :min="0"
            class="w-full"
          />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入任务描述"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="forwardVisible"
      :confirm-loading="forwardSubmitting"
      title="转交任务"
      width="480px"
      @ok="handleForwardSubmit"
    >
      <div class="mb-3 text-sm text-gray-600">
        任务：{{ forwardTarget?.name }}
      </div>
      <div class="mb-1">转交给</div>
      <Select
        v-model:value="forwardTo"
        :options="userOptions"
        placeholder="请选择接收成员"
        show-search
        option-filter-prop="label"
        style="width: 100%"
      />
      <div class="mb-1 mt-3">转交备注</div>
      <Input.TextArea
        v-model:value="forwardRemark"
        :maxlength="500"
        :rows="3"
        placeholder="请填写转交原因/当前进展"
        show-count
      />
    </Modal>

    <Modal
      v-model:open="worklogVisible"
      :confirm-loading="worklogSubmitting"
      title="填写工时"
      width="520px"
      @ok="handleWorklogSubmit"
    >
      <div class="mb-3 text-sm text-gray-600">
        任务：{{ worklogTarget?.name }}
      </div>
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="日期" required>
          <DatePicker v-model:value="worklogForm.workDate" class="w-full" />
        </FormItem>
        <FormItem label="工时" required>
          <InputNumber
            v-model:value="worklogForm.hours"
            :max="24"
            :min="0.5"
            :step="0.5"
            addon-after="小时"
            class="w-full"
          />
        </FormItem>
        <FormItem label="工作内容" required>
          <Input.TextArea
            v-model:value="worklogForm.content"
            :maxlength="500"
            :rows="3"
            placeholder="本次完成的工作内容"
          />
        </FormItem>
      </Form>
      <div class="text-xs text-gray-400">
        可多次登记，累计工时自动汇总。
      </div>
    </Modal>

    <Drawer
      v-model:open="detailVisible"
      :width="720"
      title="任务详情"
    >
      <Spin :spinning="detailLoading">
        <template v-if="detailTask">
          <Descriptions :column="2" bordered size="small">
            <DescriptionsItem label="任务名称" :span="2">
              {{ detailTask.name }}
            </DescriptionsItem>
            <DescriptionsItem label="项目">
              {{ detailTask.projectName || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="关联需求">
              {{ detailTask.storyTitle || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="类型">
              {{ TASK_TYPE_LABELS[detailTask.type as string] || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="负责人">
              {{ detailTask.assignedToName || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="状态">
              <Tag :color="statusColorMap[detailTask.status as string] || 'default'">
                {{ TASK_STATUS_LABELS[detailTask.status as string] || detailTask.status || '-' }}
              </Tag>
            </DescriptionsItem>
            <DescriptionsItem label="预计工时">
              {{ detailTask.estimateHours ?? '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="已填工时">
              {{ detailTask.actualHours ?? 0 }}
            </DescriptionsItem>
            <DescriptionsItem label="完成时间">
              {{ detailTask.finishedTime || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="创建时间">
              {{ detailTask.sys001 || '-' }}
            </DescriptionsItem>
            <DescriptionsItem label="描述" :span="2">
              {{ detailTask.description || '-' }}
            </DescriptionsItem>
          </Descriptions>

          <Tabs
            v-model:active-key="detailTab"
            class="mt-4"
            :items="detailTabItems"
          />

          <div v-show="detailTab === 'worklog'">
            <div class="mb-2 text-sm text-gray-500">
              共 {{ taskWorklogs.length }} 条，累计 {{ worklogTotal }} 小时
            </div>
            <Table
              :columns="worklogColumns"
              :data-source="taskWorklogs"
              :pagination="false"
              :row-key="(record: any) => record.id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'workDate'">
                  {{ record.workDate || '-' }}
                </template>
                <template v-else-if="column.key === 'userName'">
                  {{ record.userName || '-' }}
                </template>
                <template v-else-if="column.key === 'hours'">
                  {{ record.hours ?? 0 }}
                </template>
                <template v-else-if="column.key === 'content'">
                  {{ record.content || '-' }}
                </template>
                <template v-else-if="column.key === 'sys001'">
                  {{ record.sys001 || '-' }}
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'lifecycle'">
            <Timeline v-if="taskLogs.length">
              <TimelineItem
                v-for="log in taskLogs"
                :key="log.id"
                :color="actionColor(log.action)"
              >
                <div class="text-xs text-gray-400">
                  {{ log.sys001 || '-' }}
                </div>
                <div class="mt-1">
                  <Tag :color="actionColor(log.action)">
                    {{ actionLabel(log.action) }}
                  </Tag>
                  <span class="text-sm">{{ logContent(log) }}</span>
                </div>
              </TimelineItem>
            </Timeline>
            <Empty v-else description="暂无操作记录" />
          </div>
        </template>
        <Empty v-else description="暂无数据" />
      </Spin>
    </Drawer>
  </Page>
</template>
