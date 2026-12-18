<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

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
  Select,
  Table,
  Tabs,
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editProject,
  getBugPage,
  getFilePage,
  getProgramList,
  getProductList,
  getProjectOverview,
  getProjectPage,
  getProjectStoryList,
  getStoryList,
  getTaskPage,
  getTeamList,
  getUserList,
  getWorklogPage,
  linkStory,
  removeProject,
  removeTeam as removeTeamApi,
  saveProject,
  saveTeam,
  unlinkStory,
} from '#/api/pm';

defineOptions({ name: 'PmProject' });

const phaseMap: Record<string, { color: string; text: string }> = {
  research: { color: 'purple', text: '调研' },
  requirement: { color: 'blue', text: '需求整理' },
  develop: { color: 'geekblue', text: '研发' },
  online: { color: 'green', text: '上线' },
  ops: { color: 'gold', text: '运维' },
  archive: { color: 'default', text: '归档' },
};
const taskStatusMap: Record<string, { color: string; text: string }> = {
  wait: { color: 'default', text: '未开始' },
  doing: { color: 'processing', text: '进行中' },
  done: { color: 'success', text: '已完成' },
  closed: { color: 'default', text: '已关闭' },
};
const bugStatusMap: Record<string, { color: string; text: string }> = {
  active: { color: 'error', text: '激活' },
  resolved: { color: 'processing', text: '已解决' },
  closed: { color: 'success', text: '已关闭' },
};

const loading = ref(false);
const list = shallowRef<PmApi.Project[]>([]);
const programList = shallowRef<PmApi.Program[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  programId: undefined as number | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Project>({});

// 详情弹窗(关联需求/团队)
const detailVisible = ref(false);
const detailProject = ref<PmApi.Project | null>(null);
const linkedStories = shallowRef<PmApi.Story[]>([]);
const teamList = shallowRef<PmApi.Team[]>([]);
const allStoryList = shallowRef<PmApi.Story[]>([]);
const linkStoryIds = ref<number[]>([]);
const teamForm = ref<PmApi.Team>({ userId: undefined, role: 'dev' });

const linkedColumns = [
  { title: '需求ID', dataIndex: 'id', width: 80 },
  { title: '需求标题', dataIndex: 'title' },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 80 },
];
const teamColumns = [
  { title: '用户名', dataIndex: 'userName', width: 120 },
  { title: '姓名', dataIndex: 'realName', width: 120 },
  { title: '项目角色', dataIndex: 'role', width: 120 },
  { title: '操作', key: 'action', width: 80 },
];

// 项目概览(工时/需求/任务/缺陷/文件聚合)
const overview = shallowRef<PmApi.ProjectOverview | null>(null);
const detailTaskList = shallowRef<PmApi.Task[]>([]);
const detailBugList = shallowRef<PmApi.Bug[]>([]);
const detailWorklogList = shallowRef<PmApi.Worklog[]>([]);
const detailFileList = shallowRef<PmApi.PmFile[]>([]);
const detailTab = ref('overview');
const detailTaskColumns = [
  { title: '任务', dataIndex: 'name', width: 200 },
  { title: '负责人', dataIndex: 'assignedToName', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '预计工时(h)', dataIndex: 'estimateHours', width: 110 },
  { title: '完成时间', dataIndex: 'finishedTime', width: 160 },
];
const detailBugColumns = [
  { title: '缺陷', dataIndex: 'title', width: 220 },
  { title: '修复人', dataIndex: 'assignedToName', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '解决方案', dataIndex: 'resolution', width: 100 },
];
const detailWorklogColumns = [
  { title: '日期', dataIndex: 'workDate', width: 110 },
  { title: '人员', dataIndex: 'realName', width: 100 },
  { title: '工时(h)', dataIndex: 'hours', width: 80 },
  { title: '内容', dataIndex: 'content' },
];
const detailFileColumns = [
  { title: '文件名称', dataIndex: 'fileName', width: 220 },
  { title: '分类', dataIndex: 'fileCategory', width: 90 },
  { title: '上传人', dataIndex: 'uploaderName', width: 100 },
  { title: '链接', dataIndex: 'fileUrl' },
];

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '项目名称', dataIndex: 'name', width: 200 },
  { title: '所属项目集', dataIndex: 'programName', width: 150 },
  { title: '项目经理', dataIndex: 'managerName', width: 110 },
  { title: '阶段', dataIndex: 'phase', width: 100 },
  { title: '预算(万)', dataIndex: 'budget', width: 100 },
  { title: '开始日期', dataIndex: 'startDate', width: 110 },
  { title: '结束日期', dataIndex: 'endDate', width: 110 },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
  },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getProjectPage({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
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

function openSave(record?: PmApi.Project) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record, productIds: record.productIds ?? [] }
    : {
        name: '',
        programId: query.programId,
        managerId: undefined,
        productIds: [],
        budget: undefined,
        description: '',
        startDate: '',
        endDate: '',
        status: 1,
      };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim()) {
    message.warning('请填写项目名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editProject({ ...form.value, id: editingId.value });
    } else {
      await saveProject({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Project) {
  Modal.confirm({
    title: `确认删除项目「${record.name}」？将同时删除关联需求与团队`,
    onOk: async () => {
      await removeProject(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

// ===== 详情(关联需求+团队+概览聚合) =====
async function openDetail(record: PmApi.Project) {
  detailProject.value = record;
  detailVisible.value = true;
  detailTab.value = 'overview';
  linkStoryIds.value = [];
  teamForm.value = { userId: undefined, role: 'dev' };
  const pid = record.id!;
  const [stories, team, allStories, ov, tasks, bugs, worklogs, files] =
    await Promise.all([
      getProjectStoryList(pid),
      getTeamList(pid),
      getStoryList(),
      getProjectOverview(pid),
      getTaskPage({ page: 1, limit: 100, projectId: pid }),
      getBugPage({ page: 1, limit: 100, projectId: pid }),
      getWorklogPage({ page: 1, limit: 100, projectId: pid }),
      getFilePage({ page: 1, limit: 100, projectId: pid }),
    ]);
  linkedStories.value = stories ?? [];
  teamList.value = team ?? [];
  allStoryList.value = allStories ?? [];
  overview.value = ov ?? null;
  detailTaskList.value = (tasks as any)?.items ?? [];
  detailBugList.value = (bugs as any)?.items ?? [];
  detailWorklogList.value = (worklogs as any)?.items ?? [];
  detailFileList.value = (files as any)?.items ?? [];
}

async function submitLink() {
  if (!linkStoryIds.value.length) {
    message.warning('请选择需求');
    return;
  }
  await linkStory({ projectId: detailProject.value!.id!, storyIds: linkStoryIds.value });
  message.success('关联成功');
  linkStoryIds.value = [];
  linkedStories.value = (await getProjectStoryList(detailProject.value!.id!)) ?? [];
}

async function unlink(story: any) {
  await unlinkStory(story.id);
  message.success('已移除关联');
  linkedStories.value = (await getProjectStoryList(detailProject.value!.id!)) ?? [];
}

async function submitTeam() {
  if (!teamForm.value.userId) {
    message.warning('请选择成员');
    return;
  }
  await saveTeam({ ...teamForm.value, projectId: detailProject.value!.id });
  message.success('已添加成员');
  teamForm.value = { userId: undefined, role: 'dev' };
  teamList.value = (await getTeamList(detailProject.value!.id!)) ?? [];
}

async function removeTeamMember(record: PmApi.Team) {
  await removeTeamApi(record.id!);
  message.success('已移除成员');
  teamList.value = (await getTeamList(detailProject.value!.id!)) ?? [];
}

onMounted(() => {
  load();
  getProgramList().then((res) => (programList.value = res ?? []));
  getProductList().then((res) => (productList.value = res ?? []));
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="项目名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.programId"
        :options="programList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="所属项目集"
        style="width: 180px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增项目</Button>
    </div>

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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'budget'">
          {{ record.budget ?? '—' }}
        </template>
        <template v-else-if="column.dataIndex === 'phase'">
          <Tag :color="phaseMap[record.phase]?.color || 'default'">
            {{ phaseMap[record.phase]?.text || record.phase || '—' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '进行中' : '已结束' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" @click="openDetail(record)">详情</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑项目' : '新增项目'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="项目名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="项目名称" />
        </FormItem>
        <FormItem label="所属项目集">
          <Select
            v-model:value="form.programId"
            :options="programList.map((p) => ({ label: p.name, value: p.id }))"
            allow-clear
            placeholder="关联项目集"
          />
        </FormItem>
        <FormItem label="项目经理">
          <Select
            v-model:value="form.managerId"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="默认为当前用户"
          />
        </FormItem>
        <FormItem label="关联产品(可多选)">
          <Select
            v-model:value="form.productIds"
            :options="productList.map((p) => ({ label: p.name, value: p.id }))"
            mode="multiple"
            placeholder="选择产品"
          />
        </FormItem>
        <FormItem label="预算(万)">
          <InputNumber v-model:value="form.budget" :min="0" :precision="2" style="width: 100%" />
        </FormItem>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="开始日期">
            <DatePicker v-model:value="form.startDate" style="width: 100%" value-format="YYYY-MM-DD" />
          </FormItem>
          <FormItem class="flex-1" label="结束日期">
            <DatePicker v-model:value="form.endDate" style="width: 100%" value-format="YYYY-MM-DD" />
          </FormItem>
        </div>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '进行中', value: 1 }, { label: '已结束', value: 0 }]"
          />
        </FormItem>
        <FormItem label="项目阶段">
          <Select
            v-model:value="form.phase"
            :options="Object.entries(phaseMap).map(([value, v]) => ({ label: v.text, value }))"
            placeholder="选择阶段"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="detailVisible"
      :footer="null"
      :title="`项目详情 - ${detailProject?.name || ''}`"
      width="960px"
    >
      <Tabs v-model:active-key="detailTab">
        <Tabs.TabPane key="overview" tab="概览">
          <div class="grid grid-cols-4 gap-4 text-center">
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold">{{ overview?.taskTotal ?? 0 }}</div>
              <div class="text-gray-500">任务总数</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold text-green-600">{{ overview?.taskDone ?? 0 }}</div>
              <div class="text-gray-500">任务完成</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold text-red-500">{{ overview?.bugActive ?? 0 }}</div>
              <div class="text-gray-500">未解决缺陷</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold">{{ overview?.fileCount ?? 0 }}</div>
              <div class="text-gray-500">项目文件</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold text-blue-500">{{ overview?.estimateHours ?? 0 }}</div>
              <div class="text-gray-500">预计工时(h)</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold text-blue-500">{{ overview?.actualHours ?? 0 }}</div>
              <div class="text-gray-500">实际工时(h)</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold">{{ linkedStories.length }}</div>
              <div class="text-gray-500">关联需求</div>
            </div>
            <div class="rounded border border-gray-100 p-3">
              <div class="text-xl font-semibold">{{ teamList.length }}</div>
              <div class="text-gray-500">团队成员</div>
            </div>
          </div>
        </Tabs.TabPane>
        <Tabs.TabPane key="story" tab="需求">
          <div class="mb-3 flex items-center gap-2">
            <Select
              v-model:value="linkStoryIds"
              :options="allStoryList.map((s) => ({ label: s.title, value: s.id }))"
              mode="multiple"
              placeholder="选择要关联的需求"
              style="flex: 1"
            />
            <Button type="primary" @click="submitLink">关联</Button>
          </div>
          <Table
            :columns="linkedColumns"
            :data-source="linkedStories"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'status'">
                <Tag :color="record.status === 'active' ? 'processing' : record.status === 'closed' ? 'success' : 'default'">
                  {{ record.status === 'active' ? '激活' : record.status === 'closed' ? '关闭' : '草稿' }}
                </Tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <Button size="small" type="link" danger @click="unlink(record)">移除</Button>
              </template>
            </template>
          </Table>
        </Tabs.TabPane>
        <Tabs.TabPane key="task" tab="任务">
          <Table
            :columns="detailTaskColumns"
            :data-source="detailTaskList"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'status'">
                <Tag :color="taskStatusMap[record.status]?.color || 'default'">
                  {{ taskStatusMap[record.status]?.text || record.status }}
                </Tag>
              </template>
            </template>
          </Table>
        </Tabs.TabPane>
        <Tabs.TabPane key="bug" tab="缺陷">
          <Table
            :columns="detailBugColumns"
            :data-source="detailBugList"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'status'">
                <Tag :color="bugStatusMap[record.status]?.color || 'default'">
                  {{ bugStatusMap[record.status]?.text || record.status }}
                </Tag>
              </template>
            </template>
          </Table>
        </Tabs.TabPane>
        <Tabs.TabPane key="worklog" tab="工时">
          <Table
            :columns="detailWorklogColumns"
            :data-source="detailWorklogList"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          />
        </Tabs.TabPane>
        <Tabs.TabPane key="file" tab="文件">
          <Table
            :columns="detailFileColumns"
            :data-source="detailFileList"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          />
        </Tabs.TabPane>
        <Tabs.TabPane key="team" tab="团队">
          <div class="mb-3 flex items-center gap-2">
            <Select
              v-model:value="teamForm.userId"
              :options="userList.map((u) => ({ label: `${u.realName || u.username}（${u.username}）`, value: u.id }))"
              placeholder="选择成员"
              show-search
              option-filter-prop="label"
              style="flex: 1"
            />
            <Select
              v-model:value="teamForm.role"
              :options="[
                { label: '项目经理', value: 'manager' },
                { label: '研发', value: 'dev' },
                { label: '测试', value: 'tester' },
                { label: '设计', value: 'design' },
                { label: '文档', value: 'docs' },
              ]"
              style="width: 140px"
            />
            <Button type="primary" @click="submitTeam">添加</Button>
          </div>
          <Table
            :columns="teamColumns"
            :data-source="teamList"
            :pagination="false"
            :row-key="(record: any) => record.id"
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'action'">
                <Button size="small" type="link" danger @click="removeTeamMember(record)">移除</Button>
              </template>
            </template>
          </Table>
        </Tabs.TabPane>
      </Tabs>
    </Modal>
  </Page>
</template>
