<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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

import type { TradeApi } from '#/api/trade';

import {
  createTradeGoods,
  deleteTradeGoods,
  getTradeCategoryList,
  getTradeGoodsPage,
  getTradeStockLogs,
  replenishTradeGoods,
  toggleTradeGoods,
  updateTradeGoods,
} from '#/api/trade';

import { money } from '../shared';

defineOptions({ name: 'TradeGoods' });

const loading = ref(false);
const list = shallowRef<TradeApi.Goods[]>([]);
const categories = shallowRef<TradeApi.Category[]>([]);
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
  { title: '售价', dataIndex: 'price', width: 120 },
  { title: '库存', dataIndex: 'stock', width: 100 },
  { title: '销量', dataIndex: 'sales', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 280, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<TradeApi.Goods>({
  name: '',
  categoryId: undefined,
  price: 0,
  stock: 0,
  status: 1,
  cover: '',
  description: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getTradeGoodsPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadCategories() {
  categories.value = (await getTradeCategoryList()) || [];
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

function openForm(record?: TradeApi.Goods) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    categoryId: record?.categoryId,
    price: record?.price ?? 0,
    stock: record?.stock ?? 0,
    status: record?.status ?? 1,
    cover: record?.cover || '',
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
  if (!(Number(formState.price) > 0)) {
    message.warning('商品售价必须大于0');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateTradeGoods(formState);
    } else {
      await createTradeGoods(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function toggle(record: TradeApi.Goods) {
  await toggleTradeGoods(record.id!);
  message.success(record.status === 1 ? '已下架' : '已上架');
  loadData();
}

const replenishVisible = ref(false);
const replenishing = ref(false);
const replenishForm = reactive({
  id: 0,
  goodsName: '',
  quantity: 0,
  remark: '',
});

function openReplenish(record: TradeApi.Goods) {
  replenishForm.id = record.id!;
  replenishForm.goodsName = record.name || '';
  replenishForm.quantity = 0;
  replenishForm.remark = '';
  replenishVisible.value = true;
}

async function submitReplenish() {
  if (!(replenishForm.quantity > 0)) {
    message.warning('补货数量必须大于0');
    return;
  }
  replenishing.value = true;
  try {
    await replenishTradeGoods(replenishForm.id, {
      quantity: replenishForm.quantity,
      remark: replenishForm.remark,
    });
    message.success('补货成功');
    replenishVisible.value = false;
    loadData();
  } finally {
    replenishing.value = false;
  }
}

const logsVisible = ref(false);
const logsLoading = ref(false);
const logsTotal = ref(0);
const logs = shallowRef<any[]>([]);
const logsQuery = reactive({ page: 1, limit: 10, goodsId: 0, goodsName: '' });
const logColumns = [
  { title: '变动类型', dataIndex: 'changeType', width: 110 },
  { title: '变动数量', dataIndex: 'changeQty', width: 100 },
  { title: '变动前', dataIndex: 'beforeStock', width: 90 },
  { title: '变动后', dataIndex: 'afterStock', width: 90 },
  { title: '关联单号', dataIndex: 'bizNo', width: 180, ellipsis: true },
  { title: '操作人', dataIndex: 'operator', width: 100 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '时间', dataIndex: 'sys001', width: 170 },
];

async function openLogs(record: TradeApi.Goods) {
  logsQuery.goodsId = record.id!;
  logsQuery.goodsName = record.name || '';
  logsQuery.page = 1;
  logsVisible.value = true;
  await loadLogs();
}

async function loadLogs() {
  logsLoading.value = true;
  try {
    const res: any = await getTradeStockLogs(logsQuery.goodsId, {
      page: logsQuery.page,
      limit: logsQuery.limit,
    });
    logs.value = res.items ?? res.list ?? [];
    logsTotal.value = res.total ?? 0;
  } finally {
    logsLoading.value = false;
  }
}

function logsTableChange(pagination: any) {
  logsQuery.page = pagination.current;
  logsQuery.limit = pagination.pageSize;
  loadLogs();
}

async function remove(record: TradeApi.Goods) {
  try {
    await deleteTradeGoods(record.id!);
    message.success('删除成功');
    loadData();
  } catch {
    // 接口错误已由请求层统一提示
  }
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
      :scroll="{ x: 1050 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'price'">
          <span class="font-medium text-orange-500">{{ money(record.price) }}</span>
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
            <Button type="link" size="small" @click="openReplenish(record)">
              补货
            </Button>
            <Button type="link" size="small" @click="openLogs(record)">
              流水
            </Button>
            <Button type="link" size="small" @click="toggle(record)">
              {{ record.status === 1 ? '下架' : '上架' }}
            </Button>
            <Popconfirm title="确定删除该商品吗？" @confirm="remove(record)">
              <Button danger type="link" size="small">删除</Button>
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
        <FormItem label="售价" required>
          <InputNumber
            v-model:value="formState.price"
            :min="0.01"
            :precision="2"
            addon-before="¥"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="库存">
          <InputNumber v-model:value="formState.stock" :min="0" style="width: 100%" />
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

    <Modal
      v-model:open="replenishVisible"
      :confirm-loading="replenishing"
      title="商品补货"
      width="480px"
      @ok="submitReplenish"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <FormItem label="商品">
          <span>{{ replenishForm.goodsName }}</span>
        </FormItem>
        <FormItem label="补货数量" required>
          <InputNumber v-model:value="replenishForm.quantity" :min="1" style="width: 100%" />
        </FormItem>
        <FormItem label="备注">
          <Input v-model:value="replenishForm.remark" placeholder="选填" />
        </FormItem>
      </Form>
    </Modal>

    <Drawer
      v-model:open="logsVisible"
      :title="`库存流水 - ${logsQuery.goodsName}`"
      width="880"
    >
      <Table
        :columns="logColumns"
        :data-source="logs"
        :loading="logsLoading"
        :pagination="{
          current: logsQuery.page,
          pageSize: logsQuery.limit,
          total: logsTotal,
          showSizeChanger: true,
        }"
        :row-key="(record: any) => record.id"
        size="small"
        @change="logsTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'changeQty'">
            <span :class="record.changeQty > 0 ? 'text-green-600' : 'text-red-500'">
              {{ record.changeQty > 0 ? `+${record.changeQty}` : record.changeQty }}
            </span>
          </template>
        </template>
      </Table>
    </Drawer>
  </Page>
</template>
