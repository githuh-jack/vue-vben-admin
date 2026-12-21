<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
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

import type { WmsApi } from '#/api/wms';

import {
  allocateWmsOutbound,
  cancelWmsOutbound,
  createWmsOutbound,
  deleteWmsOutbound,
  getWmsOptions,
  getWmsOutboundDetail,
  getWmsOutboundPage,
  pickWmsOutbound,
  shipWmsOutbound,
  updateWmsOutbound,
} from '#/api/wms';

import {
  fmtDateTime,
  num,
  OUTBOUND_STATUS,
  OUTBOUND_TYPES,
} from '../shared';

defineOptions({ name: 'WmsOutbound' });

const loading = ref(false);
const list = shallowRef<WmsApi.OutboundOrder[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  warehouseId: undefined as number | undefined,
});

const options = ref<WmsApi.Options>({
  warehouses: [],
  zones: [],
  locations: [],
  items: [],
  suppliers: [],
});

const columns = [
  { title: '出库单号', dataIndex: 'orderNo', width: 190 },
  { title: '出库类型', dataIndex: 'orderType', width: 110 },
  { title: '仓库', dataIndex: 'warehouseName', width: 140 },
  { title: '客户/领用方', dataIndex: 'customer', width: 160, ellipsis: true },
  { title: '明细数', dataIndex: 'itemCount', width: 90 },
  { title: '总数量', dataIndex: 'totalQty', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '创建人', dataIndex: 'creatorName', width: 110 },
  { title: '操作', key: 'action', width: 300, fixed: 'right' as const },
];

const warehouseOptions = computed(() =>
  options.value.warehouses.map((item) => ({
    label: item.name,
    value: item.id!,
  })),
);
const itemOptions = computed(() =>
  options.value.items.map((item) => ({
    label: `${item.sku || ''} ${item.name || ''}`.trim(),
    value: item.id!,
  })),
);

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const form = reactive<WmsApi.OutboundOrder>({
  orderType: '销售出库',
  warehouseId: undefined,
  customer: '',
  remark: '',
  items: [],
});

const detailVisible = ref(false);
const detail = ref<WmsApi.OutboundOrder>();
const detailItems = shallowRef<WmsApi.OutboundItem[]>([]);

const formColumns = [
  { title: '物料', key: 'itemId', width: 280 },
  { title: '出库数量', key: 'qty', width: 140 },
  { title: '操作', key: 'action', width: 90 },
];

const detailColumns = [
  { title: '物料', dataIndex: 'itemName', width: 180 },
  { title: 'SKU', dataIndex: 'sku', width: 120 },
  { title: '需求数量', dataIndex: 'qty', width: 100 },
  { title: '已分配', dataIndex: 'allocatedQty', width: 100 },
  { title: '已拣货', dataIndex: 'pickedQty', width: 100 },
  { title: '库位', dataIndex: 'locationCode', width: 110 },
  { title: '批次', dataIndex: 'batchNo', width: 120 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsOutboundPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  options.value = (await getWmsOptions()) || options.value;
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.status = undefined;
  query.warehouseId = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function newItem(): WmsApi.OutboundItem {
  return { _rid: Math.random(), itemId: undefined, qty: 1 };
}

function openCreate() {
  isEdit.value = false;
  form.id = undefined;
  form.orderNo = undefined;
  form.orderType = '销售出库';
  form.warehouseId = undefined;
  form.customer = '';
  form.remark = '';
  form.items = [newItem()];
  modalVisible.value = true;
}

async function openEdit(record: WmsApi.OutboundOrder) {
  const res: any = await getWmsOutboundDetail(record.id!);
  isEdit.value = true;
  form.id = res.record.id;
  form.orderNo = res.record.orderNo;
  form.orderType = res.record.orderType;
  form.warehouseId = res.record.warehouseId;
  form.customer = res.record.customer;
  form.remark = res.record.remark;
  form.items = (res.items || []).map((item: WmsApi.OutboundItem) => ({
    _rid: Math.random(),
    id: item.id,
    itemId: item.itemId,
    qty: num(item.qty),
  }));
  modalVisible.value = true;
}

function addItem() {
  form.items = [...(form.items || []), newItem()];
}

function removeItem(index: number) {
  form.items = (form.items || []).filter((_, idx) => idx !== index);
}

async function submit() {
  if (!form.warehouseId) {
    message.warning('请选择出库仓库');
    return;
  }
  if (!form.items?.length) {
    message.warning('请至少添加一条出库明细');
    return;
  }
  for (const item of form.items) {
    if (!item.itemId || !item.qty || Number(item.qty) <= 0) {
      message.warning('请完整填写物料和出库数量');
      return;
    }
  }
  saving.value = true;
  try {
    const payload = {
      ...form,
      items: (form.items || []).map((item) => ({
        id: item.id,
        itemId: item.itemId,
        qty: item.qty,
      })),
    };
    if (isEdit.value) {
      await updateWmsOutbound(payload);
    } else {
      await createWmsOutbound(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function openDetail(record: WmsApi.OutboundOrder) {
  const res: any = await getWmsOutboundDetail(record.id!);
  detail.value = res.record;
  detailItems.value = res.items || [];
  detailVisible.value = true;
}

async function handleAllocate(record: WmsApi.OutboundOrder) {
  await allocateWmsOutbound(record.id!);
  message.success('库存分配完成');
  loadData();
}

async function handlePick(record: WmsApi.OutboundOrder) {
  await pickWmsOutbound(record.id!);
  message.success('拣货完成，库存已扣减');
  loadData();
}

async function handleShip(record: WmsApi.OutboundOrder) {
  await shipWmsOutbound(record.id!);
  message.success('已发货');
  loadData();
}

async function handleCancel(record: WmsApi.OutboundOrder) {
  await cancelWmsOutbound(record.id!);
  message.success('已取消');
  loadData();
}

async function handleDelete(record: WmsApi.OutboundOrder) {
  await deleteWmsOutbound(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadOptions();
  await loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="出库单号 / 客户"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.warehouseId"
        :options="warehouseOptions"
        allow-clear
        placeholder="仓库"
        style="width: 160px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待分配', value: 0 },
          { label: '待拣货', value: 1 },
          { label: '已拣货', value: 2 },
          { label: '已发货', value: 3 },
          { label: '已取消', value: 4 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新建出库单</Button>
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
      :scroll="{ x: 1450 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="OUTBOUND_STATUS[record.status]?.color">
            {{ OUTBOUND_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'totalQty'">
          {{ num(record.totalQty) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="openEdit(record)"
            >
              编辑
            </Button>
            <Popconfirm
              v-if="record.status === 0"
              title="按效期优先自动分配库存？"
              @confirm="handleAllocate(record)"
            >
              <Button type="link" size="small">分配库存</Button>
            </Popconfirm>
            <Popconfirm
              v-if="record.status === 1"
              title="确认拣货并扣减库存？"
              @confirm="handlePick(record)"
            >
              <Button type="link" size="small">拣货</Button>
            </Popconfirm>
            <Button
              v-if="record.status === 2"
              type="link"
              size="small"
              @click="handleShip(record)"
            >
              发货
            </Button>
            <Button
              v-if="record.status === 0 || record.status === 1"
              type="link"
              danger
              size="small"
              @click="handleCancel(record)"
            >
              取消
            </Button>
            <Popconfirm
              v-if="record.status === 0 || record.status === 4"
              title="确定删除该出库单吗？"
              @confirm="handleDelete(record)"
            >
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑出库单' : '新建出库单'"
      width="880px"
      @ok="submit"
    >
      <Form :label-col="{ span: 4 }" :wrapper-col="{ span: 20 }">
        <div class="grid grid-cols-2 gap-x-4">
          <FormItem label="出库类型">
            <Select v-model:value="form.orderType" :options="OUTBOUND_TYPES" />
          </FormItem>
          <FormItem label="出库仓库" required>
            <Select
              v-model:value="form.warehouseId"
              :options="warehouseOptions"
              placeholder="请选择仓库"
            />
          </FormItem>
          <FormItem label="客户/领用方">
            <Input v-model:value="form.customer" />
          </FormItem>
          <FormItem label="备注">
            <Input v-model:value="form.remark" />
          </FormItem>
        </div>
      </Form>

      <div class="mb-2 flex items-center justify-between">
        <div class="font-medium">出库明细</div>
        <Button size="small" type="primary" @click="addItem">添加明细</Button>
      </div>
      <Table
        :columns="formColumns"
        :data-source="form.items"
        :pagination="false"
        :row-key="(record: any) => record._rid"
        size="small"
      >
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'itemId'">
            <Select
              v-model:value="record.itemId"
              :options="itemOptions"
              show-search
              placeholder="选择物料"
              style="width: 100%"
            />
          </template>
          <template v-else-if="column.key === 'qty'">
            <InputNumber
              v-model:value="record.qty"
              :min="1"
              style="width: 100%"
            />
          </template>
          <template v-else-if="column.key === 'action'">
            <Button
              type="link"
              danger
              size="small"
              @click="removeItem(index)"
            >
              删除
            </Button>
          </template>
        </template>
      </Table>

      <div class="mt-3 text-sm text-gray-500">
        提示：提交后先点击“分配库存”锁定可用库存，再拣货扣减、发货。
      </div>
    </Modal>

    <Drawer v-model:open="detailVisible" title="出库单详情" width="900">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="出库单号">
          {{ detail.orderNo }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="OUTBOUND_STATUS[detail.status ?? 0]?.color">
            {{ OUTBOUND_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="出库类型">
          {{ detail.orderType }}
        </DescriptionsItem>
        <DescriptionsItem label="仓库">
          {{ detail.warehouseName }}
        </DescriptionsItem>
        <DescriptionsItem label="客户/领用方">
          {{ detail.customer || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="创建人">
          {{ detail.creatorName }}
        </DescriptionsItem>
        <DescriptionsItem label="拣货人">
          {{ detail.picker || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="发货时间">
          {{ fmtDateTime(detail.shipTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="mt-4 mb-2 font-medium">出库明细</div>
      <Table
        :columns="detailColumns"
        :data-source="detailItems"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
        :scroll="{ x: 850 }"
      />
    </Drawer>
  </Page>
</template>
