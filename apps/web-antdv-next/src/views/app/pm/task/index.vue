<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  changeTaskStatus,
  claimTask,
  editTask,
  getProjectList,
  getProjectStoryList,
  getTaskPage,
  getUserList,
  removeTask,
  saveTask,
} from '#/api/pm';

defineOptions({ name: 'PmTask' });

const typeMap: Record<string, string> = {
  devel: '研发',
  test: '测试',
  design: '设计',
  docs: '文档',
};
const statusMap: Record<string, { color: string; text: string }> = {
  wait: { color: 'default', text: '待领取' },
  doing: { color: 'processing', text: '进行中' },
  done: { color: 'success', text: '已完成' },
  closed: { color: 'default', text: '已关闭' },
};

const loading = ref(false);
const list = shallowRef<PmApi.Task[]>([]);
const projectList = shallowRef<PmApi.Project[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectId: undefined as number | undefined,
  status: undefined as string | undefined,
  type: undefined as string | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Task>({});
const storyList = shallowRef<PmApi.Story[]>([]);

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '任务名称', dataIndex: 'name', width: 220 },
  { title: '所属项目', dataIndex: 'projectName', width: 130 },
  { title: '需求', dataIndex: 'storyTitle', width: 160 },
  { title: '类型', dataIndex: 'type', width: 80 },
  { title: '指派给', dataIndex: 'assignedName', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '预计工时', dataIndex: 'estimateHours', width: 90 },
  { title: '操作', key: 'action', width: 210, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getTaskPage({ ...query });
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

async function onProjectChange(projectId?: number) {
  storyList.value = projectId ? ((await getProjectStoryList(projectId)) ?? []) : [];
}

function openSave(record?: PmApi.Task) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { projectId: query.projectId, storyId: undefined, name: '', type: 'devel', assignedTo: undefined, status: 'wait', estimateHours: undefined, description: '' };
  visible.value = true;
  onProjectChange(form.value.projectId);
}

async function submit() {
  if (!form.value.projectId) {
    message.warning('请选择所属项目');
    return;
  }
  if (!form.value.name?.trim()) {
    message.warning('请填写任务名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editTask({ ...form.value, id: editingId.value });
    } else {
      await saveTask({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function claim(record: PmApi.Task) {
  await claimTask(record.id!);
  message.success('领取成功');
  load();
}

async function setStatus(record: PmApi.Task, status: string) {
  await changeTaskStatus(record.id!, status);
  message.success('状态已更新');
  load();
}

function remove(record: PmApi.Task) {
  Modal.confirm({
    title: `确认删除任务「${record.name}」？`,
    onOk: async () => {
      await removeTask(record.id!);
      message.success('删除成功');
      load();
    },
  });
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
        v-model:value="query.keyword"
        allow-clear
        placeholder="任务名称"
        style="width: 180px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="项目"
        style="width: 170px"
        @change="search"
      />
      <Select
        v-model:value="query.type"
        :options="[
          { label: '研发', value: 'devel' },
          { label: '测试', value: 'test' },
          { label: '设计', value: 'design' },
          { label: '文档', value: 'docs' },
        ]"
        allow-clear
        placeholder="类型"
        style="width: 110px"
        @change="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待领取', value: 'wait' },
          { label: '进行中', value: 'doing' },
          { label: '已完成', value: 'done' },
          { label: '已关闭', value: 'closed' },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 110px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增任务</Button>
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
        <template v-if="column.dataIndex === 'type'">
          {{ typeMap[record.type] || record.type }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'estimateHours'">
          {{ record.estimateHours ?? '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status === 'wait'"
            size="small"
            type="link"
            @click="claim(record)"
          >
            领取
          </Button>
          <Button v-if="record.status === 'wait' || record.status === 'doing'" size="small" type="link" @click="setStatus(record, 'doing')">
            开始
          </Button>
          <Button v-if="record.status === 'doing'" size="small" type="link" @click="setStatus(record, 'done')">
            完成
          </Button>
          <Button v-if="record.status !== 'closed' && record.status !== 'wait'" size="small" type="link" @click="setStatus(record, 'closed')">
            关闭
          </Button>
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑任务' : '新增任务'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="所属项目" required>
          <Select
            v-model:value="form.projectId"
            :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
            placeholder="选择项目"
            @change="onProjectChange"
          />
        </FormItem>
        <FormItem label="关联需求">
          <Select
            v-model:value="form.storyId"
            :options="storyList.map((s) => ({ label: s.title, value: s.id }))"
            allow-clear
            placeholder="选择项目下已关联的需求"
          />
        </FormItem>
        <FormItem label="任务名称" required>
          <Input v-model:value="form.name" :maxlength="200" placeholder="任务名称" />
        </FormItem>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="类型">
            <Select
              v-model:value="form.type"
              :options="[
                { label: '研发', value: 'devel' },
                { label: '测试', value: 'test' },
                { label: '设计', value: 'design' },
                { label: '文档', value: 'docs' },
              ]"
            />
          </FormItem>
          <FormItem class="flex-1" label="预计工时(h)">
            <InputNumber v-model:value="form.estimateHours" :min="0" :precision="1" style="width: 100%" />
          </FormItem>
        </div>
        <FormItem label="指派给">
          <Select
            v-model:value="form.assignedTo"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="可留空由成员自行领取"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[
              { label: '待领取', value: 'wait' },
              { label: '进行中', value: 'doing' },
              { label: '已完成', value: 'done' },
              { label: '已关闭', value: 'closed' },
            ]"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
