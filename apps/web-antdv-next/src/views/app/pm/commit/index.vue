<script setup lang="ts">
import type { PmApi } from '#/api/pm';

import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
} from 'antdv-next';

import {
  createPmCommit,
  deletePmCommit,
  getPmCommitPage,
  getPmTaskPage,
  getPmUserList,
} from '#/api/pm';

import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmCommit' });

const dataList = shallowRef<PmApi.Commit[]>([]);
const loading = ref(false);
const total = ref(0);

// ==================== 提交详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Commit>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '关联任务', span: 2, value: record.taskName || '-' },
    { label: '提交人', value: record.userName || '-' },
    { label: '提交时间', value: record.commitTime || '-' },
    { label: '代码地址', span: 2, value: record.codeUrl || '-' },
    { label: '备注', span: 2, value: record.remark || '-' },
    { label: '创建时间', span: 2, value: record.sys001 || '-' },
  ];
});

function openDetail(record: PmApi.Commit) {
  detailRecord.value = record;
  detailVisible.value = true;
}

const userList = shallowRef<PmApi.User[]>([]);
const taskList = shallowRef<PmApi.Task[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  userId: undefined as number | undefined,
  taskId: undefined as number | undefined,
});

const modalVisible = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = reactive<PmApi.Commit>({
  taskId: undefined,
  codeUrl: '',
  remark: '',
});

const rules: Record<string, any> = {
  taskId: [{ required: true, message: '请选择关联任务', trigger: 'change' }],
  codeUrl: [{ required: true, message: '请输入代码地址', trigger: 'blur' }],
};

const userOptions = computed(() =>
  userList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({
      label: item.realName || item.username,
      value: item.id!,
    })),
);

const taskOptions = computed(() =>
  taskList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({ label: item.name, value: item.id! })),
);

const columns = [
  { title: '关联任务', dataIndex: 'taskName', key: 'taskName', width: 200 },
  { title: '提交人', dataIndex: 'userName', key: 'userName', width: 120 },
  { title: '代码地址', dataIndex: 'codeUrl', key: 'codeUrl', width: 260 },
  { title: '备注', dataIndex: 'remark', key: 'remark', width: 220 },
  {
    title: '提交时间',
    dataIndex: 'commitTime',
    key: 'commitTime',
    width: 170,
  },
  { title: '操作', key: 'action', width: 150, fixed: 'right' as const },
];

async function loadUsers() {
  try {
    userList.value = (await getPmUserList()) ?? [];
  } catch {
    message.error('加载用户列表失败');
  }
}

async function loadTasks() {
  try {
    const res: any = (await getPmTaskPage({ page: 1, limit: 200 })) ?? {};
    taskList.value = res.items ?? res.list ?? [];
  } catch {
    message.error('加载任务列表失败');
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any =
      (await getPmCommitPage({
        page: query.page,
        limit: query.limit,
        userId: query.userId,
        taskId: query.taskId,
      })) ?? {};
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    message.error('加载提交记录失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.userId = undefined;
  query.taskId = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function handleAdd() {
  Object.assign(formState, {
    taskId: undefined,
    codeUrl: '',
    remark: '',
  });
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    await createPmCommit({ ...formState });
    message.success('新增成功');
    modalVisible.value = false;
    await loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmCommit(id);
    message.success('删除成功');
    await loadData();
  } catch {
    message.error('删除失败');
  }
}

onMounted(() => {
  loadUsers();
  loadTasks();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="query.userId"
        :options="userOptions"
        allow-clear
        placeholder="提交人"
        style="width: 180px"
      />
      <Select
        v-model:value="query.taskId"
        :options="taskOptions"
        allow-clear
        placeholder="关联任务"
        show-search
        option-filter-prop="label"
        style="width: 220px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增提交</Button>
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
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1000 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'taskName'">
          {{ record.taskName || '-' }}
        </template>
        <template v-else-if="column.key === 'userName'">
          {{ record.userName || '-' }}
        </template>
        <template v-else-if="column.key === 'codeUrl'">
          <a
            v-if="record.codeUrl"
            :href="record.codeUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ record.codeUrl }}
          </a>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'remark'">
          {{ record.remark || '-' }}
        </template>
        <template v-else-if="column.key === 'commitTime'">
          {{ record.commitTime || '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Popconfirm
              title="确定删除该提交记录吗？"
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
      title="新增提交"
      width="600px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="关联任务" name="taskId">
          <Select
            v-model:value="formState.taskId"
            :options="taskOptions"
            placeholder="请选择关联任务"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="代码地址" name="codeUrl">
          <Input
            v-model:value="formState.codeUrl"
            placeholder="请输入代码地址"
          />
        </FormItem>
        <FormItem label="备注" name="remark">
          <Input.TextArea
            v-model:value="formState.remark"
            :rows="3"
            placeholder="请输入备注"
          />
        </FormItem>
      </Form>
    </Modal>

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="提交详情"
      width="720px"
    />
  </Page>
</template>
