<script lang="ts" setup>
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
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antdv-next';

import type { WmsApi } from '#/api/wms';

import {
  createWmsItem,
  deleteWmsItem,
  getWmsItemPage,
  updateWmsItem,
} from '#/api/wms';

import { money } from '../shared';

defineOptions({ name: 'WmsItem' });

const loading = ref(false);
const list = shallowRef<WmsApi.Item[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  category: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: 'SKU', dataIndex: 'sku', width: 140 },
  { title: '物料名称', dataIndex: 'name', width: 200, ellipsis: true },
  { title: '分类', dataIndex: 'category', width: 110 },
  { title: '规格', dataIndex: 'spec', width: 160, ellipsis: true },
  { title: '单位', dataIndex: 'unit', width: 80 },
  { title: '安全库存', dataIndex: 'safetyStock', width: 110, align: 'right' as const },
  { title: '成本价', dataIndex: 'costPrice', width: 110, align: 'right' as const },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<WmsApi.Item>({
  sku: '',
  name: '',
  category: '',
  spec: '',
  unit: '',
  barcode: '',
  batchFlag: 0,
  expiryFlag: 0,
  safetyStock: 0,
  maxStock: 0,
  costPrice: 0,
  status: 1,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsItemPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.category = '';
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: WmsApi.Item) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    sku: record?.sku || '',
    name: record?.name || '',
    category: record?.category || '',
    spec: record?.spec || '',
    unit: record?.unit || '',
    barcode: record?.barcode || '',
    batchFlag: record?.batchFlag ?? 0,
    expiryFlag: record?.expiryFlag ?? 0,
    safetyStock: record?.safetyStock ?? 0,
    maxStock: record?.maxStock ?? 0,
    costPrice: record?.costPrice ?? 0,
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入物料名称');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateWmsItem(formState);
    } else {
      await createWmsItem(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: WmsApi.Item) {
  await deleteWmsItem(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="名称 / SKU / 条码"
        style="width: 200px"
        @press-enter="search"
      />
      <Input
        v-model:value="query.category"
        allow-clear
        placeholder="物料分类"
        style="width: 150px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '启用', value: 1 },
          { label: '停用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增物料</Button>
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
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1200 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'costPrice'">
          {{ money(record.costPrice) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">
              编辑
            </Button>
            <Popconfirm title="确定删除该物料吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑物料' : '新增物料'"
      width="680px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="SKU">
          <Input v-model:value="formState.sku" placeholder="请输入SKU编码" />
        </FormItem>
        <FormItem label="物料名称" required>
          <Input v-model:value="formState.name" placeholder="请输入物料名称" />
        </FormItem>
        <FormItem label="分类">
          <Input v-model:value="formState.category" placeholder="如：原材料" />
        </FormItem>
        <FormItem label="规格">
          <Input v-model:value="formState.spec" />
        </FormItem>
        <FormItem label="单位">
          <Input v-model:value="formState.unit" placeholder="如：件 / 箱 / kg" />
        </FormItem>
        <FormItem label="条码">
          <Input v-model:value="formState.barcode" />
        </FormItem>
        <FormItem label="批次管理">
          <Switch
            :checked="formState.batchFlag === 1"
            @change="(checked: boolean) => (formState.batchFlag = checked ? 1 : 0)"
          />
        </FormItem>
        <FormItem label="效期管理">
          <Switch
            :checked="formState.expiryFlag === 1"
            @change="(checked: boolean) => (formState.expiryFlag = checked ? 1 : 0)"
          />
        </FormItem>
        <FormItem label="安全库存">
          <InputNumber
            v-model:value="formState.safetyStock"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="最大库存">
          <InputNumber
            v-model:value="formState.maxStock"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="成本价">
          <InputNumber
            v-model:value="formState.costPrice"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
