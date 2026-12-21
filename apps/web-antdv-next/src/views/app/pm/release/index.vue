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
  createPmRelease,
  deletePmRelease,
  getPmProductList,
  getPmReleaseList,
  updatePmRelease,
} from '#/api/pm';

import {
  RELEASE_STATUS_LABELS,
  RELEASE_STATUS_OPTIONS,
} from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmRelease' });

const productList = ref<PmApi.Product[]>([]);
const productId = ref<number | undefined>();
const releaseList = ref<PmApi.Release[]>([]);
const loading = ref(false);

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.Release>({
  id: undefined,
  productId: undefined,
  name: '',
  status: 0,
  description: '',
  releaseDate: undefined,
});

const releaseDate = ref<any>();

const rules: Record<string, any> = {
  productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
  name: [{ required: true, message: '请输入版本名称', trigger: 'blur' }],
};

const columns = [
  { title: '版本名称', dataIndex: 'name', key: 'name', width: 220 },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 180 },
  { title: '发布日期', dataIndex: 'releaseDate', key: 'releaseDate', width: 120 },
  { title: '需求数', dataIndex: 'storyCount', key: 'storyCount', width: 90 },
  { title: '缺陷数', dataIndex: 'bugCount', key: 'bugCount', width: 90 },
  { title: '状态', key: 'status', width: 100 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

// ==================== 发布详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Release>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '版本名称', span: 2, value: record.name },
    { label: '所属产品', value: record.productName || '-' },
    { label: '发布日期', value: record.releaseDate || '-' },
    { label: '关联需求数', value: record.storyCount ?? 0 },
    { label: '关联缺陷数', value: record.bugCount ?? 0 },
    {
      label: '状态',
      value: RELEASE_STATUS_LABELS[record.status ?? 0] || '-',
    },
    { label: '创建时间', value: record.sys001 || '-' },
    { label: '描述', span: 2, value: record.description || '-' },
  ];
});

function openDetail(record: PmApi.Release) {
  detailRecord.value = record;
  detailVisible.value = true;
}

async function loadProducts() {
  try {
    productList.value = (await getPmProductList()) || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

async function loadData() {
  loading.value = true;
  try {
    releaseList.value =
      (await getPmReleaseList({ productId: productId.value })) || [];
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
    name: '',
    status: 0,
    description: '',
    releaseDate: undefined,
  };
  releaseDate.value = undefined;
}

function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新增发布';
  resetForm();
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Release) {
  isEdit.value = true;
  modalTitle.value = '编辑发布';
  formState.value = {
    id: record.id,
    productId: record.productId,
    name: record.name,
    status: record.status ?? 0,
    description: record.description ?? '',
    releaseDate: record.releaseDate,
  };
  releaseDate.value = record.releaseDate ? dayjs(record.releaseDate) : undefined;
  modalVisible.value = true;
}

async function handleDelete(id: number) {
  await deletePmRelease(id);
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
    formState.value.releaseDate = releaseDate.value
      ? dayjs(releaseDate.value).format('YYYY-MM-DD')
      : undefined;
    if (isEdit.value) {
      await updatePmRelease(formState.value);
      message.success('修改成功');
    } else {
      await createPmRelease(formState.value);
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
      <Select
        v-model:value="productId"
        :options="productList.map((item) => ({ label: item.name, value: item.id }))"
        allow-clear
        placeholder="全部产品"
        style="width: 240px"
        @change="handleProductChange"
      />
      <Button type="primary" @click="handleAdd">新增发布</Button>
    </div>
    <Table
      :columns="columns"
      :data-source="releaseList"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 900 }"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ RELEASE_STATUS_LABELS[record.status as number] || '-' }}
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
              title="确定删除该发布吗？"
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
        <FormItem label="产品" name="productId">
          <Select
            v-model:value="formState.productId"
            :options="
              productList.map((item) => ({ label: item.name, value: item.id }))
            "
            placeholder="请选择产品"
          />
        </FormItem>
        <FormItem label="版本名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入版本名称" />
        </FormItem>
        <FormItem label="发布日期" name="releaseDate">
          <DatePicker v-model:value="releaseDate" style="width: 100%" />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="RELEASE_STATUS_OPTIONS"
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
      title="发布详情"
      width="720px"
    />
  </Page>
</template>
