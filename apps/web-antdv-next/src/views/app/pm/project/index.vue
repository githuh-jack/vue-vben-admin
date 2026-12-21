<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Drawer,
  Empty,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Progress,
  Select,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { PmApi } from '#/api/pm';

import {
  createPmProject,
  createPmTeam,
  deletePmProject,
  deletePmTeam,
  getPmProductList,
  getPmProgramList,
  getPmProjectPage,
  getPmProjectStoryList,
  getPmProjectWorkbench,
  getPmStoryList,
  getPmTeamList,
  getPmUserList,
  linkPmProjectStory,
  unlinkPmProjectStory,
  updatePmProject,
} from '#/api/pm';

import {
  BUG_SEVERITY_LABELS,
  BUG_STATUS_LABELS,
  CASE_RESULT_LABELS,
  dateString,
  PLAN_STATUS_LABELS,
  PM_ROLE_LABELS,
  PRIORITY_LABELS,
  PROJECT_PHASE_LABELS,
  PROJECT_PHASE_OPTIONS,
  STORY_STATUS_LABELS,
  TASK_STATUS_LABELS,
} from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmProject' });

interface ProjectForm {
  id?: number;
  name: string;
  programId?: number;
  managerId?: number;
  phase?: string;
  startDate?: any;
  endDate?: any;
  budget?: number;
  estimateHours?: number;
  description?: string;
  productIds?: number[];
}

const dataList = ref<PmApi.Project[]>([]);
const loading = ref(false);
const total = ref(0);

const programList = ref<PmApi.Program[]>([]);
const userList = ref<PmApi.User[]>([]);
const productList = ref<PmApi.Product[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  programId: undefined as number | undefined,
});

const programOptions = computed(() =>
  programList.value.map((item) => ({ label: item.name, value: item.id! })),
);
const userOptions = computed(() =>
  userList.value.map((item) => ({
    label: item.realName || item.username,
    value: item.id!,
  })),
);
const productOptions = computed(() =>
  productList.value.map((item) => ({ label: item.name, value: item.id! })),
);

const columns = [
  { title: '项目名称', dataIndex: 'name', key: 'name', width: 200 },
  {
    title: '项目集',
    dataIndex: 'programName',
    key: 'programName',
    width: 140,
  },
  { title: '经理', dataIndex: 'managerName', key: 'managerName', width: 120 },
  { title: '阶段', dataIndex: 'phase', key: 'phase', width: 110 },
  { title: '起止日期', key: 'dateRange', width: 220 },
  { title: '预算', dataIndex: 'budget', key: 'budget', width: 120 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 110 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 280, fixed: 'right' as const },
];

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();
const formState = ref<ProjectForm>({
  id: undefined,
  name: '',
  programId: undefined,
  managerId: undefined,
  phase: 'research',
  startDate: undefined,
  endDate: undefined,
  budget: undefined,
  estimateHours: undefined,
  description: '',
  productIds: [],
});

function resetForm() {
  formState.value = {
    id: undefined,
    name: '',
    programId: undefined,
    managerId: undefined,
    phase: 'research',
    startDate: undefined,
    endDate: undefined,
    budget: undefined,
    estimateHours: undefined,
    description: '',
    productIds: [],
  };
}

const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  programId: [
    { required: true, message: '请选择项目集', trigger: 'change' },
  ],
};

// 团队
const teamVisible = ref(false);
const teamLoading = ref(false);
const teamProjectId = ref<number>();
const teamList = ref<PmApi.Team[]>([]);
const teamSubmitting = ref(false);
const teamForm = reactive<{ userId?: number; role: string }>({
  userId: undefined,
  role: 'dev',
});
const teamColumns = [
  { title: '姓名', dataIndex: 'realName', key: 'realName' },
  { title: '角色', dataIndex: 'role', key: 'role', width: 140 },
  { title: '操作', key: 'action', width: 100 },
];

// 需求
const storyVisible = ref(false);
const storyLoading = ref(false);
const storyProjectId = ref<number>();
const storyList = ref<PmApi.Story[]>([]);
const allStoryList = ref<PmApi.Story[]>([]);
const selectedStoryIds = ref<number[]>([]);
const linkLoading = ref(false);
const storyOptions = computed(() =>
  allStoryList.value.map((item) => ({ label: item.title, value: item.id! })),
);
const storyColumns = [
  { title: '需求标题', dataIndex: 'title', key: 'title' },
  { title: '状态', dataIndex: 'status', key: 'status', width: 120 },
  { title: '操作', key: 'action', width: 100 },
];

// ==================== 项目详情 ====================
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<PmApi.ProjectWorkbench>();
const detailTab = ref('overview');
const detailTabs = [
  { key: 'overview', label: '汇总' },
  { key: 'product', label: '产品' },
  { key: 'story', label: '需求' },
  { key: 'task', label: '任务' },
  { key: 'bug', label: '缺陷' },
  { key: 'case', label: '用例' },
  { key: 'worklog', label: '工时' },
  { key: 'member', label: '成员' },
];

const detailFields = computed(() => {
  const project = detailData.value?.project;
  if (!project) {
    return [];
  }
  return [
    { label: '项目名称', span: 2, value: project.name },
    { label: '状态', value: project.status === 1 ? '进行中' : '已结束' },
    { label: '项目集', value: project.programName || '-' },
    { label: '项目经理', value: project.managerName || '-' },
    {
      label: '阶段',
      value: PROJECT_PHASE_LABELS[project.phase || ''] || project.phase || '-',
    },
    { label: '开始日期', value: project.startDate },
    { label: '结束日期', value: project.endDate },
    { label: '预算', value: project.budget },
    { label: '预计工时', value: project.estimateHours },
    {
      label: '实际工时',
      value: detailData.value?.stats.actualHours ?? 0,
    },
    { label: '关联产品', value: detailData.value?.products.length ?? 0 },
    { label: '描述', span: 2, value: project.description },
  ];
});

const detailStats = computed(() => detailData.value?.stats ?? {});

const detailProductColumns = [
  { title: '产品名称', dataIndex: 'name', key: 'name' },
  { title: '项目集', dataIndex: 'programName', key: 'programName' },
  { title: '负责人', dataIndex: 'ownerName', key: 'ownerName', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 80 },
];
const detailModuleColumns = [
  { title: '模块名称', dataIndex: 'name', key: 'name' },
  { title: '所属产品', dataIndex: 'productName', key: 'productName' },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 80 },
];
const detailPlanColumns = [
  { title: '计划标题', dataIndex: 'title', key: 'title' },
  { title: '所属产品', dataIndex: 'productName', key: 'productName' },
  { title: '起止日期', key: 'dateRange', width: 200 },
  { title: '状态', key: 'status', width: 90 },
];
const detailStoryColumns = [
  { title: '需求标题', dataIndex: 'title', key: 'title' },
  { title: '优先级', key: 'priority', width: 80 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 90 },
  { title: '状态', key: 'status', width: 90 },
];
const detailTaskColumns = [
  { title: '任务名称', dataIndex: 'name', key: 'name' },
  { title: '负责人', dataIndex: 'assignedToName', key: 'assignedToName', width: 100 },
  { title: '状态', key: 'status', width: 90 },
  { title: '实际工时', dataIndex: 'actualHours', key: 'actualHours', width: 90 },
];
const detailBugColumns = [
  { title: '缺陷标题', dataIndex: 'title', key: 'title' },
  { title: '严重程度', key: 'severity', width: 90 },
  { title: '状态', key: 'status', width: 90 },
];
const detailCaseColumns = [
  { title: '用例标题', dataIndex: 'title', key: 'title' },
  { title: '最近结果', key: 'lastResult', width: 100 },
];
const detailWorklogColumns = [
  { title: '日期', dataIndex: 'workDate', key: 'workDate', width: 110 },
  { title: '成员', key: 'realName', width: 100 },
  { title: '工时', dataIndex: 'hours', key: 'hours', width: 70 },
  { title: '工作内容', dataIndex: 'content', key: 'content' },
];
const detailMemberColumns = [
  { title: '姓名', key: 'realName' },
  { title: '账号', dataIndex: 'userName', key: 'userName', width: 130 },
  { title: '团队角色', dataIndex: 'role', key: 'role', width: 130 },
];

function detailTaskStatusColor(status?: string) {
  if (status === 'doing') return 'blue';
  if (status === 'done') return 'green';
  if (status === 'closed') return 'red';
  return 'default';
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmProjectPage({ ...query });
    dataList.value = res?.items ?? res?.list ?? [];
    total.value = res?.total ?? 0;
  } catch {
    message.error('加载项目列表失败');
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  try {
    const [programs, users, products] = await Promise.all([
      getPmProgramList(),
      getPmUserList(),
      getPmProductList(),
    ]);
    programList.value = programs || [];
    userList.value = users || [];
    productList.value = products || [];
  } catch {
    message.error('加载下拉数据失败');
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = '';
  query.programId = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新增项目';
  resetForm();
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Project) {
  isEdit.value = true;
  modalTitle.value = '编辑项目';
  formState.value = {
    id: record.id,
    name: record.name,
    programId: record.programId,
    managerId: record.managerId,
    phase: record.phase || 'research',
    startDate: record.startDate ? dayjs(record.startDate) : undefined,
    endDate: record.endDate ? dayjs(record.endDate) : undefined,
    budget: record.budget,
    estimateHours: record.estimateHours,
    description: record.description || '',
    productIds: record.productIds || [],
  };
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    const payload: PmApi.Project = {
      ...formState.value,
      startDate: dateString(formState.value.startDate),
      endDate: dateString(formState.value.endDate),
    };
    if (isEdit.value) {
      await updatePmProject(payload);
      message.success('修改成功');
    } else {
      await createPmProject(payload);
      message.success('新增成功');
    }
    modalVisible.value = false;
    loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmProject(id);
    message.success('删除成功');
    loadData();
  } catch {
    message.error('删除失败');
  }
}

async function openTeam(record: PmApi.Project) {
  teamProjectId.value = record.id;
  teamForm.userId = undefined;
  teamForm.role = 'dev';
  teamVisible.value = true;
  await loadTeam();
}

async function loadTeam() {
  if (!teamProjectId.value) return;
  teamLoading.value = true;
  try {
    teamList.value = (await getPmTeamList(teamProjectId.value)) || [];
  } catch {
    message.error('加载团队成员失败');
  } finally {
    teamLoading.value = false;
  }
}

async function handleAddTeam() {
  if (!teamForm.userId) {
    message.warning('请选择成员');
    return;
  }
  try {
    teamSubmitting.value = true;
    await createPmTeam({
      projectId: teamProjectId.value!,
      userId: teamForm.userId,
      role: teamForm.role,
    });
    message.success('添加成功');
    teamForm.userId = undefined;
    loadTeam();
  } catch {
    message.error('添加失败');
  } finally {
    teamSubmitting.value = false;
  }
}

async function handleDeleteTeam(id: number) {
  try {
    await deletePmTeam(id);
    message.success('删除成功');
    loadTeam();
  } catch {
    message.error('删除失败');
  }
}

async function openStory(record: PmApi.Project) {
  storyProjectId.value = record.id;
  selectedStoryIds.value = [];
  storyVisible.value = true;
  await Promise.all([loadProjectStory(), loadAllStory()]);
}

async function loadProjectStory() {
  if (!storyProjectId.value) return;
  storyLoading.value = true;
  try {
    storyList.value = (await getPmProjectStoryList(storyProjectId.value)) || [];
  } catch {
    message.error('加载关联需求失败');
  } finally {
    storyLoading.value = false;
  }
}

async function loadAllStory() {
  try {
    allStoryList.value = (await getPmStoryList()) || [];
  } catch {
    message.error('加载需求列表失败');
  }
}

async function handleLinkStory() {
  if (selectedStoryIds.value.length === 0) {
    message.warning('请选择需求');
    return;
  }
  try {
    linkLoading.value = true;
    await linkPmProjectStory(storyProjectId.value!, selectedStoryIds.value);
    message.success('关联成功');
    selectedStoryIds.value = [];
    loadProjectStory();
  } catch {
    message.error('关联失败');
  } finally {
    linkLoading.value = false;
  }
}

async function handleUnlinkStory(story: PmApi.Story) {
  try {
    await unlinkPmProjectStory(story.id!);
    message.success('解绑成功');
    loadProjectStory();
  } catch {
    message.error('解绑失败');
  }
}

async function openDetail(record: PmApi.Project) {
  detailTab.value = 'overview';
  detailData.value = undefined;
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    detailData.value = await getPmProjectWorkbench(record.id!);
  } catch {
    message.error('加载项目详情失败');
  } finally {
    detailLoading.value = false;
  }
}

onMounted(() => {
  loadOptions();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入项目名称"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.programId"
        :options="programOptions"
        allow-clear
        placeholder="项目集"
        style="width: 180px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增项目</Button>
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
      :scroll="{ x: 1300 }"
      row-key="id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'phase'">
          <Tag v-if="record.phase" color="blue">
            {{ PROJECT_PHASE_LABELS[record.phase] || record.phase }}
          </Tag>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'dateRange'">
          {{ record.startDate || '-' }} ~ {{ record.endDate || '-' }}
        </template>
        <template v-else-if="column.key === 'budget'">
          {{ record.budget ?? '-' }}
        </template>
        <template v-else-if="column.key === 'estimateHours'">
          {{ record.estimateHours ?? '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'red'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Button type="link" size="small" @click="openTeam(record)">
              团队
            </Button>
            <Button type="link" size="small" @click="openStory(record)">
              需求
            </Button>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Popconfirm
              title="确定删除该项目吗？"
              @confirm="handleDelete(record.id!)"
            >
              <Button danger type="link" size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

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
        <FormItem label="项目名称" name="name">
          <Input
            v-model:value="formState.name"
            placeholder="请输入项目名称"
          />
        </FormItem>
        <FormItem label="项目集" name="programId">
          <Select
            v-model:value="formState.programId"
            :options="programOptions"
            placeholder="请选择项目集"
          />
        </FormItem>
        <FormItem label="项目经理" name="managerId">
          <Select
            v-model:value="formState.managerId"
            :options="userOptions"
            allow-clear
            placeholder="请选择项目经理"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="阶段" name="phase">
          <Select
            v-model:value="formState.phase"
            :options="PROJECT_PHASE_OPTIONS"
            placeholder="请选择阶段"
          />
        </FormItem>
        <FormItem label="开始日期" name="startDate">
          <DatePicker v-model:value="formState.startDate" class="w-full" />
        </FormItem>
        <FormItem label="结束日期" name="endDate">
          <DatePicker v-model:value="formState.endDate" class="w-full" />
        </FormItem>
        <FormItem label="预算" name="budget">
          <InputNumber
            v-model:value="formState.budget"
            :min="0"
            class="w-full"
          />
        </FormItem>
        <FormItem label="预计工时" name="estimateHours">
          <InputNumber
            v-model:value="formState.estimateHours"
            :min="0"
            addon-after="小时"
            class="w-full"
          />
        </FormItem>
        <FormItem label="关联产品" name="productIds">
          <Select
            v-model:value="formState.productIds"
            :options="productOptions"
            mode="multiple"
            placeholder="请选择关联产品"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入项目描述"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer
      v-model:open="teamVisible"
      title="团队成员"
      width="640px"
    >
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Select
          v-model:value="teamForm.userId"
          :options="userOptions"
          placeholder="选择成员"
          show-search
          option-filter-prop="label"
          style="width: 220px"
        />
        <Input
          v-model:value="teamForm.role"
          placeholder="角色"
          style="width: 160px"
        />
        <Button
          type="primary"
          :loading="teamSubmitting"
          @click="handleAddTeam"
        >
          添加成员
        </Button>
      </div>
      <Table
        :columns="teamColumns"
        :data-source="teamList"
        :loading="teamLoading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'realName'">
            {{ record.realName || record.userName || '-' }}
          </template>
          <template v-else-if="column.key === 'role'">
            {{ PM_ROLE_LABELS[record.role as string] || record.role || '-' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Popconfirm
              title="确定移除该成员吗？"
              @confirm="handleDeleteTeam(record.id!)"
            >
              <Button danger type="link" size="small">移除</Button>
            </Popconfirm>
          </template>
        </template>
      </Table>
    </Drawer>

    <Drawer
      v-model:open="storyVisible"
      title="关联需求"
      width="720px"
    >
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Select
          v-model:value="selectedStoryIds"
          :options="storyOptions"
          mode="multiple"
          placeholder="选择要关联的需求"
          show-search
          option-filter-prop="label"
          style="min-width: 320px; flex: 1"
        />
        <Button type="primary" :loading="linkLoading" @click="handleLinkStory">
          关联
        </Button>
      </div>
      <Table
        :columns="storyColumns"
        :data-source="storyList"
        :loading="storyLoading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <Tag>{{ STORY_STATUS_LABELS[record.status as string] || record.status }}</Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Popconfirm
              title="确定解绑该需求吗？"
              @confirm="handleUnlinkStory(record)"
            >
              <Button danger type="link" size="small">解绑</Button>
            </Popconfirm>
          </template>
        </template>
      </Table>
    </Drawer>

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="项目详情"
      width="920px"
    >
      <Spin :spinning="detailLoading">
        <template v-if="detailData">
          <Tabs v-model:active-key="detailTab" class="mt-4" :items="detailTabs" />

          <div v-show="detailTab === 'overview'">
            <div class="grid grid-cols-4 gap-3">
              <div class="rounded-lg border border-gray-200 p-3">
                <div class="text-xs text-gray-500">需求</div>
                <div class="mt-1 text-xl font-semibold">
                  {{ detailStats.storyTotal ?? 0 }}
                </div>
                <div class="text-xs text-gray-400">
                  激活 {{ detailStats.storyActive ?? 0 }} / 关闭
                  {{ detailStats.storyClosed ?? 0 }}
                </div>
              </div>
              <div class="rounded-lg border border-gray-200 p-3">
                <div class="text-xs text-gray-500">任务</div>
                <div class="mt-1 text-xl font-semibold">
                  {{ detailStats.taskTotal ?? 0 }}
                </div>
                <div class="text-xs text-gray-400">
                  进行中 {{ detailStats.taskDoing ?? 0 }} / 完成
                  {{ detailStats.taskDone ?? 0 }}
                </div>
              </div>
              <div class="rounded-lg border border-gray-200 p-3">
                <div class="text-xs text-gray-500">缺陷</div>
                <div class="mt-1 text-xl font-semibold">
                  {{ detailStats.bugTotal ?? 0 }}
                </div>
                <div class="text-xs text-gray-400">
                  激活 {{ detailStats.bugActive ?? 0 }} / 解决
                  {{ detailStats.bugResolved ?? 0 }}
                </div>
              </div>
              <div class="rounded-lg border border-gray-200 p-3">
                <div class="text-xs text-gray-500">用例</div>
                <div class="mt-1 text-xl font-semibold">
                  {{ detailStats.caseTotal ?? 0 }}
                </div>
                <div class="text-xs text-gray-400">
                  通过 {{ detailStats.casePass ?? 0 }} / 失败
                  {{ detailStats.caseFail ?? 0 }}
                </div>
              </div>
            </div>
            <div class="mt-4">
              <div class="mb-1 text-sm text-gray-500">任务完成率</div>
              <Progress :percent="Number(detailStats.taskRate ?? 0)" />
            </div>
            <div class="mt-3 text-sm text-gray-500">
              预计工时 {{ detailStats.estimateHours ?? 0 }} 小时，实际工时
              {{ detailStats.actualHours ?? 0 }} 小时
            </div>
            <div class="mt-1 text-sm text-gray-500">
              产品 {{ detailStats.productCount ?? 0 }} 个，模块
              {{ detailStats.moduleCount ?? 0 }} 个，计划
              {{ detailStats.planCount ?? 0 }} 个，成员
              {{ detailStats.memberCount ?? 0 }} 人
            </div>
          </div>

          <div v-show="detailTab === 'product'">
            <div class="mb-2 text-base font-semibold">关联产品</div>
            <Table
              :columns="detailProductColumns"
              :data-source="detailData.products"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                  <Tag :color="record.status === 1 ? 'green' : 'red'">
                    {{ record.status === 1 ? '启用' : '停用' }}
                  </Tag>
                </template>
              </template>
            </Table>
            <div class="mb-2 mt-4 text-base font-semibold">模块</div>
            <Table
              :columns="detailModuleColumns"
              :data-source="detailData.modules"
              :pagination="false"
              row-key="id"
              size="small"
            />
            <div class="mb-2 mt-4 text-base font-semibold">计划</div>
            <Table
              :columns="detailPlanColumns"
              :data-source="detailData.plans"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'dateRange'">
                  {{ record.startDate || '-' }} ~ {{ record.endDate || '-' }}
                </template>
                <template v-else-if="column.key === 'status'">
                  <Tag
                    :color="
                      record.status === 2
                        ? 'green'
                        : record.status === 1
                          ? 'blue'
                          : 'default'
                    "
                  >
                    {{ PLAN_STATUS_LABELS[record.status as number] || '-' }}
                  </Tag>
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'story'">
            <Table
              :columns="detailStoryColumns"
              :data-source="detailData.stories"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'priority'">
                  {{ PRIORITY_LABELS[record.priority as number] || '-' }}
                </template>
                <template v-else-if="column.key === 'estimateHours'">
                  {{ record.estimateHours ?? '-' }}
                </template>
                <template v-else-if="column.key === 'status'">
                  <Tag
                    :color="
                      record.status === 'active'
                        ? 'green'
                        : record.status === 'closed'
                          ? 'red'
                          : 'default'
                    "
                  >
                    {{ STORY_STATUS_LABELS[record.status as string] || record.status }}
                  </Tag>
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'task'">
            <Table
              :columns="detailTaskColumns"
              :data-source="detailData.tasks"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'status'">
                  <Tag :color="detailTaskStatusColor(record.status)">
                    {{ TASK_STATUS_LABELS[record.status as string] || record.status }}
                  </Tag>
                </template>
                <template v-else-if="column.key === 'actualHours'">
                  {{ record.actualHours ?? 0 }}
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'bug'">
            <Table
              :columns="detailBugColumns"
              :data-source="detailData.bugs"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'severity'">
                  <Tag>{{ BUG_SEVERITY_LABELS[record.severity as number] || '-' }}</Tag>
                </template>
                <template v-else-if="column.key === 'status'">
                  <Tag
                    :color="
                      record.status === 'active'
                        ? 'red'
                        : record.status === 'resolved'
                          ? 'green'
                          : 'default'
                    "
                  >
                    {{ BUG_STATUS_LABELS[record.status as string] || record.status }}
                  </Tag>
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'case'">
            <Table
              :columns="detailCaseColumns"
              :data-source="detailData.cases"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'lastResult'">
                  <Tag
                    :color="
                      record.lastResult === 'pass'
                        ? 'green'
                        : record.lastResult === 'fail'
                          ? 'red'
                          : record.lastResult === 'blocked'
                            ? 'orange'
                            : 'default'
                    "
                  >
                    {{ CASE_RESULT_LABELS[record.lastResult || 'none'] || '未执行' }}
                  </Tag>
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'worklog'">
            <Table
              :columns="detailWorklogColumns"
              :data-source="detailData.worklogs"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'realName'">
                  {{ record.realName || record.userName || '-' }}
                </template>
                <template v-else-if="column.key === 'content'">
                  {{ record.content || '-' }}
                </template>
              </template>
            </Table>
          </div>

          <div v-show="detailTab === 'member'">
            <Table
              :columns="detailMemberColumns"
              :data-source="detailData.members"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'realName'">
                  {{ record.realName || record.userName || '-' }}
                </template>
              </template>
            </Table>
          </div>
        </template>
        <Empty v-else description="暂无数据" />
      </Spin>
    </PmDetailDrawer>
  </Page>
</template>
