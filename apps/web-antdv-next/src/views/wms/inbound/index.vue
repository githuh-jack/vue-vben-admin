<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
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
import dayjs from 'dayjs';

import type { WmsApi } from '#/api/wms';

import {
  cancelWmsInbound,
  createWmsInbound,
  deleteWmsInbound,
  getWmsInboundDetail,
  getWmsInboundPage,
  getWmsOptions,
  putawayWmsInbound,
  receiveWmsInbound,
  updateWmsInbound,
} from '#/api/wms';

import {
  fmtDate,
  fmtDateTime,
  INBOUND_STATUS,
  INBOUND_TYPES,
  num,
} from '../shared';

defineOptions({ name: 'WmsInbound' });

const loading = ref(false);
const list = shallowRef<WmsApi.InboundOrder[]>([]);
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
  { title: '入库单号', dataIndex: 'orderNo', width: 190 },
  { title: '入库类型', dataIndex: 'orderType', width: 110 },
  { title: '仓库', dataIndex: 'warehouseName', width: 140 },
  { title: '供应商', dataIndex: 'supplierName', width: 160, ellipsis: true },
  { title: '明细数', dataIndex: 'itemCount', width: 90 },
  { title: '总数量', dataIndex: 'totalQty', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '创建人', dataIndex: 'creatorName', width: 110 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const warehouseOptions = computed(() =>
  options.value.warehouses.map((item) => ({
    label: item.name,
    value: item.id!,
  })),
);
const supplierOptions = computed(() =>
  options.value.suppliers.map((item) => ({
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
const itemMap = computed(() => {
  const map: Record<number, WmsApi.Item> = {};
  options.value.items.forEach((item) => {
    map[item.id!] = item;
  });
  return map;
});
const locationOptions = computed(() =>
  options.value.locations
    .filter((item) =>
      form.warehouseId ? item.warehouseId === form.warehouseId : true,
    )
    .map((item) => ({
      label: `${item.code || ''} ${item.name || ''}`.trim(),
      value: item.id!,
    })),
);

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const form = reactive<WmsApi.InboundOrder>({
  orderType: '采购入库',
  warehouseId: undefined,
  supplierId: undefined,
  remark: '',
  items: [],
});

const detailVisible = ref(false);
const detail = ref<WmsApi.InboundOrder>();
const detailItems = shallowRef<WmsApi.InboundItem[]>([]);

const formColumns = [
  { title: '物料', key: 'itemId', width: 220 },
  { title: '数量', key: 'qty', width: 110 },
  { title: '上架库位', key: 'locationId', width: 200 },
  { title: '批次号', key: 'batchNo', width: 140 },
  { title: '生产日期', key: 'productionDate', width: 150 },
  { title: '有效期', key: 'expiryDate', width: 150 },
  { title: '操作', key: 'action', width: 80 },
];

const detailColumns = [
  { title: '物料', dataIndex: 'itemName', width: 180 },
  { title: 'SKU', dataIndex: 'sku', width: 120 },
  { title: '数量', dataIndex: 'qty', width: 90 },
  { title: '已收', dataIndex: 'receivedQty', width: 90 },
  { title: '库位', dataIndex: 'locationCode', width: 110 },
  { title: '批次', dataIndex: 'batchNo', width: 120 },
  { title: '生产日期', dataIndex: 'productionDate', width: 110 },
  { title: '有效期', dataIndex: 'expiryDate', width: 110 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsInboundPage({ ...query });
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

function newItem(): WmsApi.InboundItem {
  return {
    _rid: Math.random(),
    itemId: undefined,
    qty: 1,
    locationId: undefined,
    batchNo: '',
    productionDate: undefined,
    expiryDate: undefined,
  };
}

function openCreate() {
  isEdit.value = false;
  form.id = undefined;
  form.orderNo = undefined;
  form.orderType = '采购入库';
  form.warehouseId = undefined;
  form.supplierId = undefined;
  form.remark = '';
  form.items = [newItem()];
  modalVisible.value = true;
}

async function openEdit(record: WmsApi.InboundOrder) {
  const res: any = await getWmsInboundDetail(record.id!);
  isEdit.value = true;
  form.id = res.record.id;
  form.orderNo = res.record.orderNo;
  form.orderType = res.record.orderType;
  form.warehouseId = res.record.warehouseId;
  form.supplierId = res.record.supplierId;
  form.remark = res.record.remark;
  form.items = (res.items || []).map((item: WmsApi.InboundItem) => ({
    _rid: Math.random(),
    id: item.id,
    itemId: item.itemId,
    qty: num(item.qty),
    locationId: item.locationId,
    batchNo: item.batchNo || '',
    productionDate: item.productionDate,
    expiryDate: item.expiryDate,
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
    message.warning('请选择入库仓库');
    return;
  }
  if (!form.items?.length) {
    message.warning('请至少添加一条入库明细');
    return;
  }
  for (const item of form.items) {
    if (!item.itemId || !item.qty || Number(item.qty) <= 0) {
      message.warning('请完整填写物料和数量');
      return;
    }
    if (!item.locationId) {
      message.warning('请为每条明细选择上架库位');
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
        locationId: item.locationId,
        batchNo: item.batchNo,
        productionDate: item.productionDate,
        expiryDate: item.expiryDate,
      })),
    };
    if (isEdit.value) {
      await updateWmsInbound(payload);
    } else {
      await createWmsInbound(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function openDetail(record: WmsApi.InboundOrder) {
  const res: any = await getWmsInboundDetail(record.id!);
  detail.value = res.record;
  detailItems.value = res.items || [];
  detailVisible.value = true;
}

async function handleReceive(record: WmsApi.InboundOrder) {
  await receiveWmsInbound(record.id!);
  message.success('收货完成');
  loadData();
}

async function handlePutaway(record: WmsApi.InboundOrder) {
  await putawayWmsInbound(record.id!);
  message.success('上架完成，库存已增加');
  loadData();
}

async function handleCancel(record: WmsApi.InboundOrder) {
  await cancelWmsInbound(record.id!);
  message.success('已取消');
  loadData();
}

async function handleDelete(record: WmsApi.InboundOrder) {
  await deleteWmsInbound(record.id!);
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
        placeholder="入库单号 / 供应商"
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
          { label: '待收货', value: 0 },
          { label: '已收货', value: 1 },
          { label: '已上架', value: 2 },
          { label: '已取消', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新建入库单</Button>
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
      :scroll="{ x: 1400 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="INBOUND_STATUS[record.status]?.color">
            {{ INBOUND_STATUS[record.status]?.label }}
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
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="handleReceive(record)"
            >
              收货
            </Button>
            <Popconfirm
              v-if="record.status === 1"
              title="确认上架并增加库存？"
              @confirm="handlePutaway(record)"
            >
              <Button type="link" size="small">上架</Button>
            </Popconfirm>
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
              v-if="record.status === 0 || record.status === 3"
              title="确定删除该入库单吗？"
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
      :title="isEdit ? '编辑入库单' : '新建入库单'"
      width="1080px"
      @ok="submit"
    >
      <Form :label-col="{ span: 4 }" :wrapper-col="{ span: 20 }">
        <div class="grid grid-cols-2 gap-x-4">
          <FormItem label="入库类型">
            <Select v-model:value="form.orderType" :options="INBOUND_TYPES" />
          </FormItem>
          <FormItem label="入库仓库" required>
            <Select
              v-model:value="form.warehouseId"
              :options="warehouseOptions"
              placeholder="请选择仓库"
              @change="
                () => {
                  form.items = (form.items || []).map((item) => ({
                    ...item,
                    locationId: undefined,
                  }));
                }
              "
            />
          </FormItem>
          <FormItem label="供应商">
            <Select
              v-model:value="form.supplierId"
              :options="supplierOptions"
              allow-clear
              placeholder="采购入库可填写"
            />
          </FormItem>
          <FormItem label="备注">
            <Input v-model:value="form.remark" />
          </FormItem>
        </div>
      </Form>

      <div class="mb-2 flex items-center justify-between">
        <div class="font-medium">入库明细</div>
        <Button size="small" type="primary" @click="addItem">添加明细</Button>
      </div>
      <Table
        :columns="formColumns"
        :data-source="form.items"
        :pagination="false"
        :row-key="(record: any) => record._rid"
        size="small"
        :scroll="{ x: 1050 }"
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
          <template v-else-if="column.key === 'locationId'">
            <Select
              v-model:value="record.locationId"
              :options="locationOptions"
              show-search
              placeholder="选择库位"
              style="width: 100%"
            />
          </template>
          <template v-else-if="column.key === 'batchNo'">
            <Input v-model:value="record.batchNo" placeholder="批次号" />
          </template>
          <template v-else-if="column.key === 'productionDate'">
            <DatePicker
              :value="record.productionDate ? dayjs(record.productionDate) : null"
              style="width: 100%"
              @change="
                (value: any) =>
                  (record.productionDate = value
                    ? value.format('YYYY-MM-DD')
                    : undefined)
              "
            />
          </template>
          <template v-else-if="column.key === 'expiryDate'">
            <DatePicker
              :value="record.expiryDate ? dayjs(record.expiryDate) : null"
              style="width: 100%"
              @change="
                (value: any) =>
                  (record.expiryDate = value
                    ? value.format('YYYY-MM-DD')
                    : undefined)
              "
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
        提示：上架库位为入库上架后的存放位置，提交后需先收货再上架。
      </div>
    </Modal>

    <Drawer v-model:open="detailVisible" title="入库单详情" width="900">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="入库单号">
          {{ detail.orderNo }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="INBOUND_STATUS[detail.status ?? 0]?.color">
            {{ INBOUND_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="入库类型">
          {{ detail.orderType }}
        </DescriptionsItem>
        <DescriptionsItem label="仓库">
          {{ detail.warehouseName }}
        </DescriptionsItem>
        <DescriptionsItem label="供应商">
          {{ detail.supplierName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="创建人">
          {{ detail.creatorName }}
        </DescriptionsItem>
        <DescriptionsItem label="收货时间">
          {{ fmtDateTime(detail.receiveTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="上架时间">
          {{ fmtDateTime(detail.putawayTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="mt-4 mb-2 font-medium">入库明细</div>
      <Table
        :columns="detailColumns"
        :data-source="detailItems"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
        :scroll="{ x: 900 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'qty'">
            {{ num(record.qty) }}
          </template>
          <template v-else-if="column.dataIndex === 'receivedQty'">
            {{ num(record.receivedQty) }}
          </template>
          <template v-else-if="column.dataIndex === 'productionDate'">
            {{ fmtDate(record.productionDate) }}
          </template>
          <template v-else-if="column.dataIndex === 'expiryDate'">
            {{ fmtDate(record.expiryDate) }}
          </template>
        </template>
      </Table>
      <div class="mt-2 text-xs text-gray-400">
        物料信息：{{ detailItems.map((item: any) => itemMap[item.itemId]?.name || item.itemName).join('、') }}
      </div>
    </Drawer>
  </Page>
</template>
