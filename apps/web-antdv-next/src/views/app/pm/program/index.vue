<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Drawer,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { PmApi } from '#/api/pm';

import {
  createPmProgram,
  createPmStakeholder,
  deletePmProgram,
  deletePmStakeholder,
  getPmProgramPage,
  getPmStakeholderList,
  getPmUserList,
  updatePmProgram,
} from '#/api/pm';

import { dateString } from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmProgram' });

const PROGRAM_STATUS_OPTIONS = [
  { label: '进行中', value: 1 },
  { label: '已关闭', value: 0 },
];

const PROGRAM_STATUS_LABELS: Record<number, string> = {
  0: '已关闭',
  1: '进行中',
};

const dataList = shallowRef<PmApi.Program[]>([]);
const loading = ref(false);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
});

const modalVisible = ref(false);
const modalTitle = ref('新增项目集');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.Program>({
  id: undefined,
  name: '',
  ownerId: undefined,
  budget: 0,
  planDesc: '',
  description: '',
  status: 1,
});
const startDate = ref<any>();
const endDate = ref<any>();

const drawerVisible = ref(false);
const currentProgram = ref<PmApi.Program>();
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Program>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '项目集名称', span: 2, value: record.name },
    { label: '负责人', value: record.ownerName || '-' },
    {
      label: '状态',
      value: PROGRAM_STATUS_LABELS[record.status ?? 0] ?? '未知',
    },
    { label: '预算', value: record.budget ?? '-' },
    { label: '开始日期', value: record.startDate || '-' },
    { label: '结束日期', value: record.endDate || '-' },
    { label: '计划说明', span: 2, value: record.planDesc || '-' },
    { label: '描述', span: 2, value: record.description || '-' },
  ];
});

function openDetail(record: PmApi.Program) {
  detailRecord.value = record;
  detailVisible.value = true;
}
const stakeholderList = shallowRef<PmApi.Stakeholder[]>([]);
const stakeholderLoading = ref(false);
const stakeholderAdding = ref(false);
const stakeholderForm = reactive<PmApi.Stakeholder>({
  name: '',
  stakeholderRole: '',
  contact: '',
  remark: '',
});

const userOptions = shallowRef<{ label: string; value: number }[]>([]);

const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入项目集名称', trigger: 'blur' }],
  ownerId: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
};

const columns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '负责人', dataIndex: 'ownerName', key: 'ownerName', width: 120 },
  { title: '预算', dataIndex: 'budget', key: 'budget', width: 140 },
  {
    title: '开始日期',
    dataIndex: 'startDate',
    key: 'startDate',
    width: 120,
  },
  { title: '结束日期', dataIndex: 'endDate', key: 'endDate', width: 120 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const stakeholderColumns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 140 },
  {
    title: '角色',
    dataIndex: 'stakeholderRole',
    key: 'stakeholderRole',
    width: 120,
  },
  { title: '联系方式', dataIndex: 'contact', key: 'contact', width: 140 },
  { title: '备注', dataIndex: 'remark', key: 'remark' },
  { title: '操作', key: 'action', width: 90, fixed: 'right' as const },
];

async function loadUserList() {
  try {
    const list = (await getPmUserList()) || [];
    userOptions.value = list.map((item) => ({
      label: item.realName || item.username,
      value: item.id!,
    }));
  } catch {
    // 异常由全局拦截器提示
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmProgramPage({ ...query });
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    // 异常由全局拦截器提示
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = '';
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  formState.value = {
    id: undefined,
    name: '',
    ownerId: undefined,
    budget: 0,
    planDesc: '',
    description: '',
    status: 1,
  };
  startDate.value = undefined;
  endDate.value = undefined;
}

function handleAdd() {
  resetForm();
  isEdit.value = false;
  modalTitle.value = '新增项目集';
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Program) {
  resetForm();
  formState.value = {
    id: record.id,
    name: record.name,
    ownerId: record.ownerId,
    budget: record.budget ?? 0,
    planDesc: record.planDesc ?? '',
    description: record.description ?? '',
    status: record.status ?? 1,
  };
  startDate.value = record.startDate ? dayjs(record.startDate) : undefined;
  endDate.value = record.endDate ? dayjs(record.endDate) : undefined;
  isEdit.value = true;
  modalTitle.value = '编辑项目集';
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    const payload: PmApi.Program = {
      ...formState.value,
      startDate: dateString(startDate.value),
      endDate: dateString(endDate.value),
    };
    if (isEdit.value) {
      await updatePmProgram(payload);
      message.success('修改成功');
    } else {
      await createPmProgram(payload);
      message.success('新增成功');
    }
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
    await deletePmProgram(id);
    message.success('删除成功');
    await loadData();
  } catch {
    // 异常由全局拦截器提示
  }
}

async function loadStakeholders() {
  const programId = currentProgram.value?.id;
  if (!programId) {
    return;
  }
  stakeholderLoading.value = true;
  try {
    stakeholderList.value = (await getPmStakeholderList(programId)) || [];
  } catch {
    // 异常由全局拦截器提示
  } finally {
    stakeholderLoading.value = false;
  }
}

function handleStakeholder(record: PmApi.Program) {
  currentProgram.value = record;
  stakeholderForm.name = '';
  stakeholderForm.stakeholderRole = '';
  stakeholderForm.contact = '';
  stakeholderForm.remark = '';
  drawerVisible.value = true;
  loadStakeholders();
}

async function handleAddStakeholder() {
  if (!stakeholderForm.name) {
    message.warning('请输入干系人名称');
    return;
  }
  try {
    stakeholderAdding.value = true;
    await createPmStakeholder({
      ...stakeholderForm,
      programId: currentProgram.value?.id,
    });
    message.success('新增成功');
    stakeholderForm.name = '';
    stakeholderForm.stakeholderRole = '';
    stakeholderForm.contact = '';
    stakeholderForm.remark = '';
    await loadStakeholders();
  } catch {
    // 异常由全局拦截器提示
  } finally {
    stakeholderAdding.value = false;
  }
}

async function handleDeleteStakeholder(id: number) {
  try {
    await deletePmStakeholder(id);
    message.success('删除成功');
    await loadStakeholders();
  } catch {
    // 异常由全局拦截器提示
  }
}

onMounted(() => {
  loadUserList();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入项目集名称"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增项目集</Button>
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
        <template v-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'red'">
            {{ PROGRAM_STATUS_LABELS[record.status] ?? '未知' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="handleStakeholder(record)">
              干系人
            </Button>
            <Popconfirm
              title="确定删除该项目集吗？"
              @confirm="handleDelete(record.id!)"
            >
              <Button type="link" size="small" danger>删除</Button>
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
        <FormItem label="名称" name="name">
          <Input
            v-model:value="formState.name"
            placeholder="请输入项目集名称"
          />
        </FormItem>
        <FormItem label="负责人" name="ownerId">
          <Select
            v-model:value="formState.ownerId"
            :options="userOptions"
            allow-clear
            placeholder="请选择负责人"
            show-search
          />
        </FormItem>
        <FormItem label="预算" name="budget">
          <InputNumber
            v-model:value="formState.budget"
            :min="0"
            placeholder="请输入预算"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="开始日期" name="startDate">
          <DatePicker v-model:value="startDate" style="width: 100%" />
        </FormItem>
        <FormItem label="结束日期" name="endDate">
          <DatePicker v-model:value="endDate" style="width: 100%" />
        </FormItem>
        <FormItem label="计划说明" name="planDesc">
          <Input.TextArea
            v-model:value="formState.planDesc"
            :rows="3"
            placeholder="请输入计划说明"
          />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入描述"
          />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="PROGRAM_STATUS_OPTIONS"
            placeholder="请选择状态"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer
      v-model:open="drawerVisible"
      :title="`干系人 - ${currentProgram?.name ?? ''}`"
      width="760"
    >
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Input
          v-model:value="stakeholderForm.name"
          placeholder="名称"
          style="width: 140px"
        />
        <Input
          v-model:value="stakeholderForm.stakeholderRole"
          placeholder="角色"
          style="width: 120px"
        />
        <Input
          v-model:value="stakeholderForm.contact"
          placeholder="联系方式"
          style="width: 140px"
        />
        <Input
          v-model:value="stakeholderForm.remark"
          placeholder="备注"
          style="width: 160px"
        />
        <Button
          type="primary"
          :loading="stakeholderAdding"
          @click="handleAddStakeholder"
        >
          添加
        </Button>
      </div>
      <Table
        :columns="stakeholderColumns"
        :data-source="stakeholderList"
        :loading="stakeholderLoading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 700 }"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <Popconfirm
              title="确定删除该干系人吗？"
              @confirm="handleDeleteStakeholder(record.id!)"
            >
              <Button type="link" size="small" danger>删除</Button>
            </Popconfirm>
          </template>
        </template>
      </Table>
    </Drawer>
    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="项目集详情"
      width="720px"
    />
  </Page>
</template>
