<script setup lang="ts">
import type { PmApi } from '#/api/pm';

import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Dropdown,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import {
  createPmCase,
  deletePmCase,
  executePmCase,
  getPmCasePage,
  getPmModuleList,
  getPmProductList,
  getPmStoryList,
  updatePmCase,
} from '#/api/pm';

import {
  CASE_RESULT_LABELS,
  CASE_RESULT_OPTIONS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
} from '../shared';
import LifecycleDrawer from '../shared/lifecycle-drawer.vue';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmCase' });

const dataList = shallowRef<PmApi.Case[]>([]);
const lifecycleVisible = ref(false);
const lifecycleId = ref<number>();
const lifecycleTitle = ref('');

// ==================== 用例详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Case>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '用例标题', span: 2, value: record.title },
    { label: '所属产品', value: record.productName || '-' },
    { label: '所属模块', value: record.moduleName || '-' },
    { label: '关联需求', value: record.storyTitle || '-' },
    { label: '优先级', value: PRIORITY_LABELS[record.priority ?? 0] || '-' },
    {
      label: '最近结果',
      value: CASE_RESULT_LABELS[record.lastResult || 'none'] || '未执行',
    },
    { label: '执行人', value: record.executedByName || '-' },
    { label: '执行时间', value: record.executedTime || '-' },
    { label: '创建时间', value: record.sys001 || '-' },
    { label: '测试步骤', span: 2, value: record.steps || '-' },
    { label: '预期结果', span: 2, value: record.expected || '-' },
  ];
});

function openDetail(record: PmApi.Case) {
  detailRecord.value = record;
  detailVisible.value = true;
}

function openLifecycle(record: PmApi.Case) {
  lifecycleId.value = record.id;
  lifecycleTitle.value = record.title;
  lifecycleVisible.value = true;
}
const loading = ref(false);
const total = ref(0);

const productList = shallowRef<PmApi.Product[]>([]);
const moduleList = shallowRef<PmApi.Module[]>([]);
const storyList = shallowRef<PmApi.Story[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  lastResult: undefined as string | undefined,
});

const modalVisible = ref(false);
const modalTitle = ref('新增用例');
const submitLoading = ref(false);
const isEdit = ref(false);
const formRef = ref();

const formState = reactive<PmApi.Case>({
  id: undefined,
  productId: undefined,
  moduleId: undefined,
  storyId: undefined,
  title: '',
  priority: 2,
  steps: '',
  expected: '',
});

const rules: Record<string, any> = {
  productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
  title: [{ required: true, message: '请输入用例标题', trigger: 'blur' }],
};

const productOptions = computed(() =>
  productList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({ label: item.name, value: item.id! })),
);

const moduleOptions = computed(() =>
  moduleList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({ label: item.name, value: item.id! })),
);

const storyOptions = computed(() =>
  storyList.value
    .filter((item) => item.id !== undefined)
    .map((item) => ({ label: item.title, value: item.id! })),
);

const columns = [
  { title: '用例标题', dataIndex: 'title', key: 'title', width: 220 },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 140 },
  { title: '模块', dataIndex: 'moduleName', key: 'moduleName', width: 140 },
  { title: '优先级', dataIndex: 'priority', key: 'priority', width: 90 },
  { title: '最近结果', dataIndex: 'lastResult', key: 'lastResult', width: 100 },
  {
    title: '执行人',
    dataIndex: 'executedByName',
    key: 'executedByName',
    width: 110,
  },
  {
    title: '执行时间',
    dataIndex: 'executedTime',
    key: 'executedTime',
    width: 170,
  },
  { title: '操作', key: 'action', width: 300, fixed: 'right' as const },
];

function resultColor(result?: string) {
  if (result === 'pass') return 'green';
  if (result === 'fail') return 'red';
  if (result === 'blocked') return 'orange';
  return 'default';
}

async function loadProducts() {
  try {
    productList.value = (await getPmProductList()) ?? [];
  } catch {
    message.error('加载产品列表失败');
  }
}

async function loadModules(productId?: number) {
  if (!productId) {
    moduleList.value = [];
    storyList.value = [];
    return;
  }
  try {
    const [modules, stories] = await Promise.all([
      getPmModuleList(productId),
      getPmStoryList({ productId }),
    ]);
    moduleList.value = modules ?? [];
    storyList.value = stories ?? [];
  } catch {
    moduleList.value = [];
    storyList.value = [];
    message.error('加载模块列表失败');
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = (await getPmCasePage({ ...query })) ?? {};
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    message.error('加载用例列表失败');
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
  query.productId = undefined;
  query.lastResult = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  Object.assign(formState, {
    id: undefined,
    productId: undefined,
    moduleId: undefined,
    storyId: undefined,
    title: '',
    priority: 2,
    steps: '',
    expected: '',
  });
}

function handleAdd() {
  resetForm();
  moduleList.value = [];
  isEdit.value = false;
  modalTitle.value = '新增用例';
  modalVisible.value = true;
}

async function handleEdit(record: PmApi.Case) {
  resetForm();
  Object.assign(formState, record);
  isEdit.value = true;
  modalTitle.value = '编辑用例';
  modalVisible.value = true;
  await loadModules(record.productId);
}

function handleProductChange() {
  formState.moduleId = undefined;
  formState.storyId = undefined;
  loadModules(formState.productId);
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    if (isEdit.value) {
      await updatePmCase({ ...formState });
      message.success('修改成功');
    } else {
      await createPmCase({ ...formState });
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
    await deletePmCase(id);
    message.success('删除成功');
    await loadData();
  } catch {
    message.error('删除失败');
  }
}

async function handleExecute(record: PmApi.Case, result: string) {
  try {
    await executePmCase(record.id!, result);
    message.success('执行结果已记录');
    await loadData();
  } catch {
    message.error('执行失败');
  }
}

function executeMenu(record: PmApi.Case) {
  return {
    items: CASE_RESULT_OPTIONS.map((item) => ({
      key: item.value,
      label: item.label,
    })),
    onClick: ({ key }: any) => handleExecute(record, key),
  };
}

onMounted(() => {
  loadProducts();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入用例标题"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.productId"
        :options="productOptions"
        allow-clear
        placeholder="产品"
        style="width: 180px"
      />
      <Select
        v-model:value="query.lastResult"
        :options="CASE_RESULT_OPTIONS"
        allow-clear
        placeholder="最近结果"
        style="width: 140px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增用例</Button>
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
      :scroll="{ x: 1200 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'priority'">
          {{ PRIORITY_LABELS[record.priority] || '-' }}
        </template>
        <template v-else-if="column.key === 'lastResult'">
          <Tag :color="resultColor(record.lastResult)">
            {{ CASE_RESULT_LABELS[record.lastResult || 'none'] || '未执行' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'executedByName'">
          {{ record.executedByName || '-' }}
        </template>
        <template v-else-if="column.key === 'executedTime'">
          {{ record.executedTime || '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openLifecycle(record)">
              生命周期
            </Button>
            <Dropdown :menu="executeMenu(record)">
              <Button type="link" size="small">执行</Button>
            </Dropdown>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该用例吗？"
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
        <FormItem label="产品" name="productId">
          <Select
            v-model:value="formState.productId"
            :options="productOptions"
            placeholder="请选择产品"
            @change="handleProductChange"
          />
        </FormItem>
        <FormItem label="模块" name="moduleId">
          <Select
            v-model:value="formState.moduleId"
            :options="moduleOptions"
            allow-clear
            placeholder="请选择模块"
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
        <FormItem label="用例标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入用例标题" />
        </FormItem>
        <FormItem label="优先级" name="priority">
          <Select
            v-model:value="formState.priority"
            :options="PRIORITY_OPTIONS"
            placeholder="请选择优先级"
          />
        </FormItem>
        <FormItem label="测试步骤" name="steps">
          <Input.TextArea
            v-model:value="formState.steps"
            :rows="4"
            placeholder="请输入测试步骤"
          />
        </FormItem>
        <FormItem label="预期结果" name="expected">
          <Input.TextArea
            v-model:value="formState.expected"
            :rows="3"
            placeholder="请输入预期结果"
          />
        </FormItem>
      </Form>
    </Modal>

    <LifecycleDrawer
      v-model:open="lifecycleVisible"
      biz-type="case"
      :biz-id="lifecycleId"
      :title="lifecycleTitle"
    />

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="用例详情"
      width="720px"
    />
  </Page>
</template>
