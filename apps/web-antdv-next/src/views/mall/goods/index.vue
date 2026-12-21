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
  Table,
  Tag,
} from 'antdv-next';

import type { MallApi } from '#/api/mall';

import {
  createMallGoods,
  deleteMallGoods,
  getMallCategoryList,
  getMallGoodsPage,
  toggleMallGoods,
  updateMallGoods,
} from '#/api/mall';

import { money } from '../shared';

defineOptions({ name: 'MallGoods' });

const loading = ref(false);
const list = shallowRef<MallApi.Goods[]>([]);
const categories = shallowRef<MallApi.Category[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  categoryId: undefined as number | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '商品名称', dataIndex: 'name', width: 220, ellipsis: true },
  { title: '分类', dataIndex: 'categoryName', width: 120 },
  { title: '所需积分', dataIndex: 'points', width: 110 },
  { title: '参考价', dataIndex: 'originalPrice', width: 110 },
  { title: '库存', dataIndex: 'stock', width: 90 },
  { title: '已兑换', dataIndex: 'exchanged', width: 90 },
  { title: '排序', dataIndex: 'sort', width: 80 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 210, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<MallApi.Goods>({
  name: '',
  categoryId: undefined,
  cover: '',
  points: 100,
  originalPrice: 0,
  stock: 0,
  sort: 0,
  status: 1,
  description: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMallGoodsPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadCategories() {
  categories.value = (await getMallCategoryList()) || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.categoryId = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: MallApi.Goods) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    categoryId: record?.categoryId,
    cover: record?.cover || '',
    points: record?.points ?? 100,
    originalPrice: record?.originalPrice ?? 0,
    stock: record?.stock ?? 0,
    sort: record?.sort ?? 0,
    status: record?.status ?? 1,
    description: record?.description || '',
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入商品名称');
    return;
  }
  if (!formState.categoryId) {
    message.warning('请选择商品分类');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateMallGoods(formState);
    } else {
      await createMallGoods(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function toggle(record: MallApi.Goods) {
  await toggleMallGoods(record.id!);
  message.success(record.status === 1 ? '已下架' : '已上架');
  loadData();
}

async function remove(record: MallApi.Goods) {
  await deleteMallGoods(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadCategories();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="商品名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.categoryId"
        :options="categories.map((item) => ({ label: item.name, value: item.id }))"
        allow-clear
        placeholder="商品分类"
        style="width: 150px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '上架', value: 1 },
          { label: '下架', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增商品</Button>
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
      :scroll="{ x: 1150 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'points'">
          <span class="font-medium text-orange-500">{{ record.points }} 积分</span>
        </template>
        <template v-else-if="column.dataIndex === 'originalPrice'">
          {{ money(record.originalPrice) }}
        </template>
        <template v-else-if="column.dataIndex === 'stock'">
          <span :class="record.stock === 0 ? 'text-red-500' : ''">
            {{ record.stock }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '上架' : '下架' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button type="link" size="small" @click="toggle(record)">
              {{ record.status === 1 ? '下架' : '上架' }}
            </Button>
            <Popconfirm title="确定删除该商品吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑商品' : '新增商品'"
      width="680px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="商品名称" required>
          <Input v-model:value="formState.name" placeholder="请输入商品名称" />
        </FormItem>
        <FormItem label="商品分类" required>
          <Select
            v-model:value="formState.categoryId"
            :options="categories.map((item) => ({ label: item.name, value: item.id }))"
            placeholder="请选择商品分类"
          />
        </FormItem>
        <FormItem label="所需积分" required>
          <InputNumber v-model:value="formState.points" :min="1" style="width: 100%" />
        </FormItem>
        <FormItem label="参考价">
          <InputNumber
            v-model:value="formState.originalPrice"
            :min="0"
            :precision="2"
            addon-before="¥"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="库存">
          <InputNumber v-model:value="formState.stock" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="排序">
          <InputNumber v-model:value="formState.sort" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '上架', value: 1 },
              { label: '下架', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="封面图">
          <Input v-model:value="formState.cover" placeholder="图片地址" />
        </FormItem>
        <FormItem label="商品描述">
          <Input.TextArea v-model:value="formState.description" :rows="3" />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
