<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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

import type { PmApi } from '#/api/pm';

import {
  changePmStoryStatus,
  createPmStory,
  deletePmStory,
  getPmModuleList,
  getPmPlanList,
  getPmProductList,
  getPmReleaseList,
  getPmStoryPage,
  startPmFlow,
  updatePmStory,
} from '#/api/pm';

import {
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STORY_STATUS_LABELS,
  STORY_STATUS_OPTIONS,
} from '../shared';
import LifecycleDrawer from '../shared/lifecycle-drawer.vue';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmStory' });

// ==================== 需求详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Story>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '需求标题', span: 2, value: record.title },
    { label: '产品', value: record.productName || '-' },
    { label: '模块', value: record.moduleName || '-' },
    { label: '计划', value: record.planTitle || '-' },
    { label: '关联发布', value: record.releaseName || '-' },
    { label: '优先级', value: PRIORITY_LABELS[record.priority ?? 0] || '-' },
    { label: '预计工时', value: record.estimateHours ?? '-' },
    {
      label: '状态',
      value: STORY_STATUS_LABELS[record.status || ''] || record.status || '-',
    },
    { label: '关闭原因', value: record.closedReason || '-' },
    { label: '创建时间', value: record.sys001 || '-' },
    { label: '描述', span: 2, value: record.description || '-' },
  ];
});

function openDetail(record: PmApi.Story) {
  detailRecord.value = record;
  detailVisible.value = true;
}

interface StoryForm {
  description?: string;
  estimateHours?: number;
  id?: number;
  moduleId?: number;
  planId?: number;
  priority?: number;
  productId?: number;
  releaseId?: number;
  status?: string;
  title: string;
}

const dataList = ref<PmApi.Story[]>([]);
const lifecycleVisible = ref(false);
const lifecycleId = ref<number>();
const lifecycleTitle = ref('');

function openLifecycle(record: PmApi.Story) {
  lifecycleId.value = record.id;
  lifecycleTitle.value = record.title;
  lifecycleVisible.value = true;
}
const total = ref(0);
const loading = ref(false);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  status: undefined as string | undefined,
  priority: undefined as number | undefined,
});

const products = ref<PmApi.Product[]>([]);
const moduleOptions = ref<PmApi.Module[]>([]);
const planOptions = ref<PmApi.Plan[]>([]);
const releaseOptions = ref<PmApi.Release[]>([]);

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<StoryForm>({
  id: undefined,
  productId: undefined,
  moduleId: undefined,
  planId: undefined,
  releaseId: undefined,
  title: '',
  description: '',
  priority: 2,
  estimateHours: undefined,
  status: 'draft',
});

const rules: Record<string, any> = {
  productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
  title: [{ required: true, message: '请输入需求标题', trigger: 'blur' }],
};

const closeVisible = ref(false);
const closeLoading = ref(false);
const closeFormRef = ref();
const closingId = ref<number>();
const closeForm = reactive({ closedReason: '' });
const closeRules: Record<string, any> = {
  closedReason: [{ required: true, message: '请输入关闭原因', trigger: 'blur' }],
};

const columns = [
  { title: '标题', dataIndex: 'title', key: 'title' },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 160 },
  { title: '模块', dataIndex: 'moduleName', key: 'moduleName', width: 160 },
  { title: '计划', dataIndex: 'planTitle', key: 'planTitle', width: 180 },
  { title: '优先级', key: 'priority', width: 100 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 110 },
  { title: '状态', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 450, fixed: 'right' as const },
];

async function loadProducts() {
  try {
    products.value = (await getPmProductList()) || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmStoryPage({ ...query });
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    // 失败由全局拦截器提示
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
  query.status = undefined;
  query.priority = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

async function loadOptions(productId?: number) {
  if (!productId) {
    moduleOptions.value = [];
    planOptions.value = [];
    releaseOptions.value = [];
    return;
  }
  try {
    const [modules, plans, releases] = await Promise.all([
      getPmModuleList(productId),
      getPmPlanList(productId),
      getPmReleaseList({ productId }),
    ]);
    moduleOptions.value = modules || [];
    planOptions.value = plans || [];
    releaseOptions.value = releases || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

function resetForm() {
  formState.value = {
    id: undefined,
    productId: query.productId,
    moduleId: undefined,
    planId: undefined,
    releaseId: undefined,
    title: '',
    description: '',
    priority: 2,
    estimateHours: undefined,
    status: 'draft',
  };
}

async function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新增需求';
  resetForm();
  await loadOptions(formState.value.productId);
  modalVisible.value = true;
}

async function handleEdit(record: PmApi.Story) {
  isEdit.value = true;
  modalTitle.value = '编辑需求';
  formState.value = {
    id: record.id,
    productId: record.productId,
    moduleId: record.moduleId,
    planId: record.planId,
    releaseId: record.releaseId,
    title: record.title,
    description: record.description ?? '',
    priority: record.priority ?? 2,
    estimateHours: record.estimateHours,
    status: record.status ?? 'draft',
  };
  await loadOptions(record.productId);
  modalVisible.value = true;
}

function handleFormProductChange(value?: number) {
  formState.value.moduleId = undefined;
  formState.value.planId = undefined;
  formState.value.releaseId = undefined;
  loadOptions(value);
}

async function handleStartFlow(record: PmApi.Story) {
  try {
    await startPmFlow('story', record.id!);
    message.success('流程已发起');
  } catch {
    // 失败由全局拦截器提示
  }
}

async function handleDelete(id: number) {
  await deletePmStory(id);
  message.success('删除成功');
  loadData();
}

async function handleActivate(record: PmApi.Story) {
  try {
    await changePmStoryStatus(record.id!, { status: 'active' });
    message.success('激活成功');
    loadData();
  } catch {
    // 失败由全局拦截器提示
  }
}

function handleClose(record: PmApi.Story) {
  closingId.value = record.id;
  closeForm.closedReason = '';
  closeFormRef.value?.clearValidate?.();
  closeVisible.value = true;
}

async function handleCloseSubmit() {
  try {
    await closeFormRef.value?.validate();
  } catch {
    return;
  }
  closeLoading.value = true;
  try {
    await changePmStoryStatus(closingId.value!, {
      status: 'closed',
      closedReason: closeForm.closedReason,
    });
    message.success('关闭成功');
    closeVisible.value = false;
    loadData();
  } catch {
    // 失败由全局拦截器提示
  } finally {
    closeLoading.value = false;
  }
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitLoading.value = true;
  try {
    const payload = { ...formState.value } as PmApi.Story;
    if (isEdit.value) {
      await updatePmStory(payload);
      message.success('修改成功');
    } else {
      await createPmStory(payload);
      message.success('新增成功');
    }
    modalVisible.value = false;
    loadData();
  } catch {
    // 失败由全局拦截器提示
  } finally {
    submitLoading.value = false;
  }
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
        placeholder="请输入标题关键字"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.productId"
        :options="products.map((item) => ({ label: item.name, value: item.id }))"
        allow-clear
        placeholder="产品"
        style="width: 180px"
      />
      <Select
        v-model:value="query.status"
        :options="STORY_STATUS_OPTIONS"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Select
        v-model:value="query.priority"
        :options="PRIORITY_OPTIONS"
        allow-clear
        placeholder="优先级"
        style="width: 120px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增需求</Button>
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
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :scroll="{ x: 1210 }"
      row-key="id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'priority'">
          <Tag
            :color="
              record.priority === 4
                ? 'red'
                : record.priority === 3
                  ? 'orange'
                  : record.priority === 2
                    ? 'blue'
                    : 'default'
            "
          >
            {{ PRIORITY_LABELS[record.priority as number] || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'estimateHours'">
          {{ record.estimateHours ?? '-' }}
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag
            :color="
              record.status === 'closed'
                ? 'red'
                : record.status === 'active'
                  ? 'green'
                  : 'default'
            "
          >
            {{ STORY_STATUS_LABELS[record.status as string] || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openLifecycle(record)">
              生命周期
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Button type="link" size="small" @click="handleStartFlow(record)">
              发起流程
            </Button>
            <Button
              v-if="record.status !== 'active'"
              type="link"
              size="small"
              @click="handleActivate(record)"
            >
              激活
            </Button>
            <Button
              v-if="record.status !== 'closed'"
              type="link"
              size="small"
              @click="handleClose(record)"
            >
              关闭
            </Button>
            <Popconfirm
              title="确定删除该需求吗？"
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
        <FormItem label="产品" name="productId">
          <Select
            v-model:value="formState.productId"
            :options="
              products.map((item) => ({ label: item.name, value: item.id }))
            "
            placeholder="请选择产品"
            @change="handleFormProductChange"
          />
        </FormItem>
        <FormItem label="模块" name="moduleId">
          <Select
            v-model:value="formState.moduleId"
            :options="
              moduleOptions.map((item) => ({ label: item.name, value: item.id }))
            "
            allow-clear
            placeholder="请选择模块"
          />
        </FormItem>
        <FormItem label="计划" name="planId">
          <Select
            v-model:value="formState.planId"
            :options="
              planOptions.map((item) => ({ label: item.title, value: item.id }))
            "
            allow-clear
            placeholder="请选择计划"
          />
        </FormItem>
        <FormItem label="关联发布" name="releaseId">
          <Select
            v-model:value="formState.releaseId"
            :options="
              releaseOptions.map((item) => ({ label: item.name, value: item.id }))
            "
            allow-clear
            placeholder="请选择关联发布"
          />
        </FormItem>
        <FormItem label="标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入需求标题" />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入描述"
          />
        </FormItem>
        <FormItem label="优先级" name="priority">
          <Select
            v-model:value="formState.priority"
            :options="PRIORITY_OPTIONS"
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
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="STORY_STATUS_OPTIONS"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="closeVisible"
      :confirm-loading="closeLoading"
      title="关闭需求"
      width="480px"
      @ok="handleCloseSubmit"
    >
      <Form
        ref="closeFormRef"
        :label-col="{ span: 5 }"
        :model="closeForm"
        :rules="closeRules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="关闭原因" name="closedReason">
          <Input.TextArea
            v-model:value="closeForm.closedReason"
            :rows="3"
            placeholder="请输入关闭原因"
          />
        </FormItem>
      </Form>
    </Modal>

    <LifecycleDrawer
      v-model:open="lifecycleVisible"
      biz-type="story"
      :biz-id="lifecycleId"
      :title="lifecycleTitle"
    />

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="需求详情"
      width="720px"
    />
  </Page>
</template>
