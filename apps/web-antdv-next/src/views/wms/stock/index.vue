<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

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
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { WmsApi } from '#/api/wms';

import {
  adjustWmsStock,
  getWmsOptions,
  getWmsStockLogPage,
  getWmsStockPage,
  transferWmsStock,
} from '#/api/wms';

import { fmtDate, fmtDateTime, money, num } from '../shared';

defineOptions({ name: 'WmsStock' });

const loading = ref(false);
const list = shallowRef<WmsApi.Stock[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  warehouseId: undefined as number | undefined,
  itemId: undefined as number | undefined,
});

const options = ref<WmsApi.Options>({
  warehouses: [],
  zones: [],
  locations: [],
  items: [],
  suppliers: [],
});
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

const columns = [
  { title: '仓库', dataIndex: 'warehouseName', width: 140 },
  { title: '库位', dataIndex: 'locationCode', width: 110 },
  { title: '物料名称', dataIndex: 'itemName', width: 180 },
  { title: 'SKU', dataIndex: 'sku', width: 120 },
  { title: '批次号', dataIndex: 'batchNo', width: 120 },
  { title: '生产日期', dataIndex: 'productionDate', width: 110 },
  { title: '有效期', dataIndex: 'expiryDate', width: 110 },
  { title: '库存', dataIndex: 'qty', width: 90, align: 'right' as const },
  { title: '锁定', dataIndex: 'lockedQty', width: 90, align: 'right' as const },
  { title: '可用', key: 'available', width: 90, align: 'right' as const },
  { title: '成本价', dataIndex: 'costPrice', width: 110, align: 'right' as const },
  { title: '操作', key: 'action', width: 190, fixed: 'right' as const },
];

const adjustVisible = ref(false);
const adjustSaving = ref(false);
const adjustForm = reactive({
  stockId: 0,
  itemName: '',
  currentQty: 0,
  qty: 0,
  remark: '',
});

const transferVisible = ref(false);
const transferSaving = ref(false);
const transferForm = reactive({
  stockId: 0,
  itemName: '',
  currentLocation: '',
  available: 0,
  qty: 0,
  targetWarehouseId: undefined as number | undefined,
  targetLocationId: undefined as number | undefined,
  remark: '',
});
const targetLocationOptions = computed(() =>
  options.value.locations
    .filter(
      (item) =>
        !transferForm.targetWarehouseId ||
        item.warehouseId === transferForm.targetWarehouseId,
    )
    .map((item) => ({
      label: `${item.code || ''} ${item.name || ''}`.trim(),
      value: item.id!,
    })),
);

function openTransfer(record: WmsApi.Stock) {
  transferForm.stockId = record.id!;
  transferForm.itemName = record.itemName || '';
  transferForm.currentLocation = `${record.warehouseName || ''} / ${record.locationCode || ''}`;
  transferForm.available = num(record.qty) - num(record.lockedQty);
  transferForm.qty = 0;
  transferForm.targetWarehouseId = undefined;
  transferForm.targetLocationId = undefined;
  transferForm.remark = '';
  transferVisible.value = true;
}

async function submitTransfer() {
  if (!transferForm.targetLocationId) {
    message.warning('请选择目标库位');
    return;
  }
  if (!(transferForm.qty > 0)) {
    message.warning('调拨数量必须大于0');
    return;
  }
  transferSaving.value = true;
  try {
    await transferWmsStock({
      stockId: transferForm.stockId,
      targetWarehouseId: transferForm.targetWarehouseId,
      targetLocationId: transferForm.targetLocationId,
      qty: transferForm.qty,
      remark: transferForm.remark,
    });
    message.success('调拨成功');
    transferVisible.value = false;
    loadData();
  } finally {
    transferSaving.value = false;
  }
}

const logVisible = ref(false);
const logLoading = ref(false);
const logs = shallowRef<WmsApi.StockLog[]>([]);
const logTotal = ref(0);
const logItemName = ref('');
const logQuery = reactive({
  page: 1,
  limit: 10,
  itemId: undefined as number | undefined,
  warehouseId: undefined as number | undefined,
});
const logColumns = [
  { title: '业务类型', dataIndex: 'bizType', width: 100 },
  { title: '业务单号', dataIndex: 'bizNo', width: 180 },
  { title: '物料', dataIndex: 'itemName', width: 160 },
  { title: '库位', dataIndex: 'locationCode', width: 100 },
  { title: '变动', dataIndex: 'changeQty', width: 100, align: 'right' as const },
  { title: '变动前', dataIndex: 'beforeQty', width: 100, align: 'right' as const },
  { title: '变动后', dataIndex: 'afterQty', width: 100, align: 'right' as const },
  { title: '操作人', dataIndex: 'operator', width: 110 },
  { title: '时间', dataIndex: 'sys001', width: 160 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsStockPage({ ...query });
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
  query.warehouseId = undefined;
  query.itemId = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openAdjust(record: WmsApi.Stock) {
  adjustForm.stockId = record.id!;
  adjustForm.itemName = record.itemName || '';
  adjustForm.currentQty = num(record.qty);
  adjustForm.qty = num(record.qty);
  adjustForm.remark = '';
  adjustVisible.value = true;
}

async function submitAdjust() {
  if (adjustForm.qty < 0) {
    message.warning('调整数量不能小于0');
    return;
  }
  adjustSaving.value = true;
  try {
    await adjustWmsStock({
      stockId: adjustForm.stockId,
      qty: adjustForm.qty,
      remark: adjustForm.remark,
    });
    message.success('库存已调整');
    adjustVisible.value = false;
    loadData();
  } finally {
    adjustSaving.value = false;
  }
}

async function openLogs(record?: WmsApi.Stock) {
  logQuery.page = 1;
  logQuery.itemId = record?.itemId;
  logQuery.warehouseId = record?.warehouseId;
  logItemName.value = record?.itemName || '全部库存';
  logVisible.value = true;
  await loadLogs();
}

async function loadLogs() {
  logLoading.value = true;
  try {
    const res: any = await getWmsStockLogPage({ ...logQuery });
    logs.value = res.items ?? res.list ?? [];
    logTotal.value = res.total ?? 0;
  } finally {
    logLoading.value = false;
  }
}

function logTableChange(pagination: any) {
  logQuery.page = pagination.current;
  logQuery.limit = pagination.pageSize;
  loadLogs();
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
        placeholder="物料 / SKU / 库位 / 批次"
        style="width: 220px"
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
        v-model:value="query.itemId"
        :options="itemOptions"
        allow-clear
        show-search
        placeholder="物料"
        style="width: 180px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button @click="openLogs()">全部流水</Button>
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
      :scroll="{ x: 1500 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'available'">
          {{ num(record.qty) - num(record.lockedQty) }}
        </template>
        <template v-else-if="column.dataIndex === 'productionDate'">
          {{ fmtDate(record.productionDate) }}
        </template>
        <template v-else-if="column.dataIndex === 'expiryDate'">
          {{ fmtDate(record.expiryDate) }}
        </template>
        <template v-else-if="column.dataIndex === 'costPrice'">
          {{ money(record.costPrice) }}
        </template>
        <template v-else-if="column.dataIndex === 'batchNo'">
          <Tag v-if="record.batchNo">{{ record.batchNo }}</Tag>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openLogs(record)">
              流水
            </Button>
            <Button type="link" size="small" @click="openAdjust(record)">
              调整
            </Button>
            <Button type="link" size="small" @click="openTransfer(record)">
              调拨
            </Button>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="adjustVisible"
      :confirm-loading="adjustSaving"
      title="库存调整"
      width="520px"
      @ok="submitAdjust"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 17 }">
        <FormItem label="物料">
          <Input :value="adjustForm.itemName" disabled />
        </FormItem>
        <FormItem label="当前库存">
          <Input :value="adjustForm.currentQty" disabled />
        </FormItem>
        <FormItem label="调整后库存" required>
          <InputNumber
            v-model:value="adjustForm.qty"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="调整原因">
          <Input.TextArea
            v-model:value="adjustForm.remark"
            :rows="3"
            placeholder="请填写调整原因"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="transferVisible"
      :confirm-loading="transferSaving"
      title="库存调拨"
      width="560px"
      @ok="submitTransfer"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 17 }">
        <FormItem label="物料">
          <Input :value="transferForm.itemName" disabled />
        </FormItem>
        <FormItem label="当前库位">
          <Input :value="transferForm.currentLocation" disabled />
        </FormItem>
        <FormItem label="可用库存">
          <Input :value="transferForm.available" disabled />
        </FormItem>
        <FormItem label="目标仓库">
          <Select
            v-model:value="transferForm.targetWarehouseId"
            :options="warehouseOptions"
            allow-clear
            placeholder="选择目标仓库"
            @change="transferForm.targetLocationId = undefined"
          />
        </FormItem>
        <FormItem label="目标库位" required>
          <Select
            v-model:value="transferForm.targetLocationId"
            :options="targetLocationOptions"
            placeholder="选择目标库位"
            show-search
            :filter-option="(input: string, option: any) => option.label.includes(input)"
          />
        </FormItem>
        <FormItem label="调拨数量" required>
          <InputNumber
            v-model:value="transferForm.qty"
            :max="transferForm.available"
            :min="1"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="transferForm.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Drawer
      v-model:open="logVisible"
      :title="`库存流水 - ${logItemName}`"
      width="1000"
    >
      <Table
        :columns="logColumns"
        :data-source="logs"
        :loading="logLoading"
        :pagination="{
          current: logQuery.page,
          pageSize: logQuery.limit,
          total: logTotal,
          showSizeChanger: true,
        }"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 1100 }"
        size="small"
        @change="logTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'changeQty'">
            <span :class="num(record.changeQty) >= 0 ? 'text-green-600' : 'text-red-500'">
              {{ num(record.changeQty) >= 0 ? '+' : '' }}{{ num(record.changeQty) }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'sys001'">
            {{ fmtDateTime(record.sys001) }}
          </template>
        </template>
      </Table>
    </Drawer>
  </Page>
</template>
