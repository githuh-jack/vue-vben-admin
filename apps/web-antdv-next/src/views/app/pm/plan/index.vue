<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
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
import dayjs from 'dayjs';

import type { PmApi } from '#/api/pm';

import {
  createPmPlan,
  deletePmPlan,
  getPmPlanList,
  getPmProductList,
  getPmStoryPage,
  updatePmPlan,
} from '#/api/pm';

import {
  dateString,
  PLAN_STATUS_LABELS,
  PLAN_STATUS_OPTIONS,
  PRIORITY_LABELS,
  STORY_STATUS_LABELS,
} from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmPlan' });

interface PlanForm {
  id?: number;
  description?: string;
  endDate?: any;
  productId?: number;
  startDate?: any;
  status?: number;
  title: string;
}

const productList = ref<PmApi.Product[]>([]);
const productId = ref<number | undefined>();
const planList = ref<PmApi.Plan[]>([]);
const loading = ref(false);

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PlanForm>({
  id: undefined,
  productId: undefined,
  title: '',
  startDate: undefined,
  endDate: undefined,
  status: 0,
  description: '',
});

const rules: Record<string, any> = {
  title: [{ required: true, message: '请输入计划标题', trigger: 'blur' }],
};

const columns = [
  { title: '计划标题', dataIndex: 'title', key: 'title', width: 220 },
  { title: '开始日期', dataIndex: 'startDate', key: 'startDate', width: 130 },
  { title: '结束日期', dataIndex: 'endDate', key: 'endDate', width: 130 },
  { title: '状态', key: 'status', width: 100 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

// ==================== 计划详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Plan>();
const detailStories = ref<PmApi.Story[]>([]);
const detailLoading = ref(false);
const detailStoryColumns = [
  { title: '需求标题', dataIndex: 'title', key: 'title' },
  { title: '优先级', key: 'priority', width: 90 },
  { title: '预计工时', dataIndex: 'estimateHours', key: 'estimateHours', width: 100 },
  { title: '状态', key: 'status', width: 90 },
];
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  const product =
    record.productName ||
    productList.value.find((item) => item.id === productId.value)?.name ||
    '-';
  return [
    { label: '计划标题', span: 2, value: record.title },
    { label: '所属产品', value: product },
    {
      label: '状态',
      value: PLAN_STATUS_LABELS[record.status ?? 0] || '-',
    },
    { label: '开始日期', value: record.startDate || '-' },
    { label: '结束日期', value: record.endDate || '-' },
    { label: '关联需求', value: detailStories.value.length },
    { label: '描述', span: 2, value: record.description || '-' },
  ];
});

async function openDetail(record: PmApi.Plan) {
  detailRecord.value = record;
  detailStories.value = [];
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res: any = await getPmStoryPage({
      page: 1,
      limit: 200,
      planId: record.id!,
    });
    detailStories.value = res.items ?? res.list ?? [];
  } catch {
    message.error('加载计划需求失败');
  } finally {
    detailLoading.value = false;
  }
}

async function loadProducts() {
  try {
    productList.value = (await getPmProductList()) || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

async function loadData() {
  if (!productId.value) {
    planList.value = [];
    return;
  }
  loading.value = true;
  try {
    planList.value = (await getPmPlanList(productId.value)) || [];
  } catch {
    // 失败由全局拦截器提示
  } finally {
    loading.value = false;
  }
}

function handleProductChange() {
  loadData();
}

function resetForm() {
  formState.value = {
    id: undefined,
    productId: productId.value,
    title: '',
    startDate: undefined,
    endDate: undefined,
    status: 0,
    description: '',
  };
}

function handleAdd() {
  if (!productId.value) {
    message.warning('请先选择产品');
    return;
  }
  isEdit.value = false;
  modalTitle.value = '新增计划';
  resetForm();
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Plan) {
  isEdit.value = true;
  modalTitle.value = '编辑计划';
  formState.value = {
    id: record.id,
    productId: record.productId ?? productId.value,
    title: record.title,
    startDate: record.startDate ? dayjs(record.startDate) : undefined,
    endDate: record.endDate ? dayjs(record.endDate) : undefined,
    status: record.status ?? 0,
    description: record.description ?? '',
  };
  modalVisible.value = true;
}

async function handleDelete(id: number) {
  await deletePmPlan(id);
  message.success('删除成功');
  loadData();
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitLoading.value = true;
  try {
    const payload = {
      ...formState.value,
      productId: productId.value,
      startDate: dateString(formState.value.startDate),
      endDate: dateString(formState.value.endDate),
    } as PmApi.Plan;
    if (isEdit.value) {
      await updatePmPlan(payload);
      message.success('修改成功');
    } else {
      await createPmPlan(payload);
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

onMounted(loadProducts);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="productId"
        :options="productList.map((item) => ({ label: item.name, value: item.id }))"
        placeholder="请选择产品"
        style="width: 240px"
        @change="handleProductChange"
      />
      <Button type="primary" :disabled="!productId" @click="handleAdd">
        新增计划
      </Button>
    </div>
    <Table
      :columns="columns"
      :data-source="planList"
      :loading="loading"
      :locale="{ emptyText: productId ? '暂无数据' : '请选择产品' }"
      :pagination="false"
      :scroll="{ x: 900 }"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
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
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该计划吗？"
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
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 6 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 16 }"
      >
        <FormItem label="计划标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入计划标题" />
        </FormItem>
        <FormItem label="开始日期" name="startDate">
          <DatePicker
            v-model:value="formState.startDate"
            placeholder="请选择开始日期"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="结束日期" name="endDate">
          <DatePicker
            v-model:value="formState.endDate"
            placeholder="请选择结束日期"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="PLAN_STATUS_OPTIONS"
          />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入描述"
          />
        </FormItem>
      </Form>
    </Modal>

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="计划详情"
      width="760px"
    >
      <div class="mb-2 mt-4 text-base font-semibold">关联需求</div>
      <Table
        :columns="detailStoryColumns"
        :data-source="detailStories"
        :loading="detailLoading"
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
            <Tag>{{ STORY_STATUS_LABELS[record.status as string] || record.status }}</Tag>
          </template>
        </template>
      </Table>
    </PmDetailDrawer>
  </Page>
</template>
