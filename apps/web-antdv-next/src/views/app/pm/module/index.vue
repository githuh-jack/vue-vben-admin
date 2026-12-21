<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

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
  TreeSelect,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  createPmModule,
  deletePmModule,
  getPmModuleList,
  getPmProductList,
  getPmStoryPage,
  updatePmModule,
} from '#/api/pm';

import { PRIORITY_LABELS, STORY_STATUS_LABELS } from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmModule' });

const productList = ref<PmApi.Product[]>([]);
const productId = ref<number | undefined>();
const moduleList = ref<PmApi.Module[]>([]);
const loading = ref(false);

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.Module>({
  id: undefined,
  productId: undefined,
  parentId: 0,
  name: '',
  sort: 0,
});

const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入模块名称', trigger: 'blur' }],
};

const columns = [
  { title: '模块名称', dataIndex: 'name', key: 'name', width: 260 },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 100 },
  { title: '上级模块', key: 'parentId', width: 200 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const currentProductName = computed(
  () =>
    productList.value.find((item) => item.id === productId.value)?.name ?? '',
);

const parentNameMap = computed(() => {
  const map: Record<number, string> = {};
  moduleList.value.forEach((item) => {
    if (item.id !== undefined) {
      map[item.id] = item.name;
    }
  });
  return map;
});

// ==================== 模块详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Module>();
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
  return [
    { label: '模块名称', span: 2, value: record.name },
    {
      label: '所属产品',
      value: record.productName || currentProductName.value || '-',
    },
    {
      label: '上级模块',
      value: record.parentId ? parentNameMap.value[record.parentId] || '-' : '顶级',
    },
    { label: '排序', value: record.sort ?? 0 },
    { label: '关联需求', value: detailStories.value.length },
  ];
});

async function openDetail(record: PmApi.Module) {
  detailRecord.value = record;
  detailStories.value = [];
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    const res: any = await getPmStoryPage({
      page: 1,
      limit: 200,
      moduleId: record.id!,
    });
    detailStories.value = res.items ?? res.list ?? [];
  } catch {
    message.error('加载模块需求失败');
  } finally {
    detailLoading.value = false;
  }
}

function buildTree(parentIdValue: number): any[] {
  return moduleList.value
    .filter((item) => (item.parentId ?? 0) === parentIdValue)
    .map((item) => ({
      title: item.name,
      value: item.id!,
      children: buildTree(item.id!),
    }));
}

const treeData = computed(() => [
  { title: '顶级', value: 0, children: buildTree(0) },
]);

async function loadProducts() {
  try {
    productList.value = (await getPmProductList()) || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

async function loadData() {
  if (!productId.value) {
    moduleList.value = [];
    return;
  }
  loading.value = true;
  try {
    moduleList.value = (await getPmModuleList(productId.value)) || [];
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
    parentId: 0,
    name: '',
    sort: 0,
  };
}

function handleAdd() {
  if (!productId.value) {
    message.warning('请先选择产品');
    return;
  }
  isEdit.value = false;
  modalTitle.value = '新增模块';
  resetForm();
  modalVisible.value = true;
}

function handleAddChild(record: PmApi.Module) {
  isEdit.value = false;
  modalTitle.value = '新增子模块';
  resetForm();
  formState.value.parentId = record.id!;
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Module) {
  isEdit.value = true;
  modalTitle.value = '编辑模块';
  formState.value = {
    id: record.id,
    productId: record.productId ?? productId.value,
    parentId: record.parentId ?? 0,
    name: record.name,
    sort: record.sort ?? 0,
  };
  modalVisible.value = true;
}

async function handleDelete(id: number) {
  await deletePmModule(id);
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
    formState.value.productId = productId.value;
    if (isEdit.value) {
      await updatePmModule(formState.value);
      message.success('修改成功');
    } else {
      await createPmModule(formState.value);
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
        新增模块
      </Button>
    </div>
    <Table
      :columns="columns"
      :data-source="moduleList"
      :loading="loading"
      :locale="{ emptyText: productId ? '暂无数据' : '请选择产品' }"
      :pagination="false"
      :scroll="{ x: 900 }"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'parentId'">
          {{ record.parentId ? parentNameMap[record.parentId] || '-' : '顶级' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="handleAddChild(record)">
              新增子模块
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该模块吗？"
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
        <FormItem label="所属产品">
          <Input :value="currentProductName" disabled />
        </FormItem>
        <FormItem label="上级模块" name="parentId">
          <TreeSelect
            v-model:value="formState.parentId"
            :tree-data="treeData"
            placeholder="请选择上级模块"
            tree-default-expand-all
          />
        </FormItem>
        <FormItem label="模块名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入模块名称" />
        </FormItem>
        <FormItem label="排序" name="sort">
          <InputNumber
            v-model:value="formState.sort"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
      </Form>
    </Modal>

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="模块详情"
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
