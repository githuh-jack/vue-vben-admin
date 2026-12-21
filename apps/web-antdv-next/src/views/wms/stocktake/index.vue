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
  cancelWmsStocktake,
  createWmsStocktake,
  deleteWmsStocktake,
  finishWmsStocktake,
  getWmsOptions,
  getWmsStocktakeDetail,
  getWmsStocktakePage,
  recordWmsStocktake,
  startWmsStocktake,
} from '#/api/wms';

import { fmtDateTime, num, STOCKTAKE_STATUS } from '../shared';

defineOptions({ name: 'WmsStocktake' });

const loading = ref(false);
const list = shallowRef<WmsApi.Stocktake[]>([]);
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
const warehouseOptions = computed(() =>
  options.value.warehouses.map((item) => ({
    label: item.name,
    value: item.id!,
  })),
);

const columns = [
  { title: '盘点单号', dataIndex: 'orderNo', width: 190 },
  { title: '仓库', dataIndex: 'warehouseName', width: 160 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '盘点条目', dataIndex: 'itemCount', width: 100 },
  { title: '差异条目', dataIndex: 'diffCount', width: 100 },
  { title: '创建人', dataIndex: 'creatorName', width: 110 },
  { title: '开始时间', dataIndex: 'startTime', width: 160 },
  { title: '完成时间', dataIndex: 'finishTime', width: 160 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const createVisible = ref(false);
const creating = ref(false);
const createForm = reactive({
  warehouseId: undefined as number | undefined,
  remark: '',
});

const detailVisible = ref(false);
const detail = ref<WmsApi.Stocktake>();
const detailItems = ref<WmsApi.StocktakeItem[]>([]);
const savingActual = ref(false);
const finishing = ref(false);

const detailColumns = [
  { title: '库位', dataIndex: 'locationCode', width: 110 },
  { title: '物料', dataIndex: 'itemName', width: 180 },
  { title: 'SKU', dataIndex: 'sku', width: 120 },
  { title: '批次', dataIndex: 'batchNo', width: 120 },
  { title: '账面数量', dataIndex: 'bookQty', width: 100, align: 'right' as const },
  { title: '实盘数量', key: 'actualQty', width: 140 },
  { title: '差异', dataIndex: 'diffQty', width: 100, align: 'right' as const },
  { title: '状态', dataIndex: 'status', width: 90 },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsStocktakePage({ ...query });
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

function openCreate() {
  createForm.warehouseId = undefined;
  createForm.remark = '';
  createVisible.value = true;
}

async function submitCreate() {
  if (!createForm.warehouseId) {
    message.warning('请选择盘点仓库');
    return;
  }
  creating.value = true;
  try {
    await createWmsStocktake({
      warehouseId: createForm.warehouseId!,
      remark: createForm.remark,
    });
    message.success('盘点单已创建，请开始盘点');
    createVisible.value = false;
    loadData();
  } finally {
    creating.value = false;
  }
}

async function openDetail(record: WmsApi.Stocktake) {
  const res: any = await getWmsStocktakeDetail(record.id!);
  detail.value = res.record;
  detailItems.value = (res.items || []).map((item: WmsApi.StocktakeItem) => ({
    ...item,
    actualQty:
      item.actualQty === null || item.actualQty === undefined
        ? num(item.bookQty)
        : num(item.actualQty),
  }));
  detailVisible.value = true;
}

async function saveActual() {
  if (!detail.value?.id) return;
  savingActual.value = true;
  try {
    await recordWmsStocktake({
      orderId: detail.value.id,
      items: detailItems.value.map((item) => ({
        id: item.id!,
        actualQty: num(item.actualQty),
      })),
    });
    message.success('实盘数量已保存');
    await openDetail(detail.value);
  } finally {
    savingActual.value = false;
  }
}

async function finish() {
  if (!detail.value?.id) return;
  finishing.value = true;
  try {
    await saveActual();
    await finishWmsStocktake(detail.value.id);
    message.success('盘点完成，差异已调整库存');
    detailVisible.value = false;
    loadData();
  } finally {
    finishing.value = false;
  }
}

async function handleStart(record: WmsApi.Stocktake) {
  await startWmsStocktake(record.id!);
  message.success('盘点已开始');
  loadData();
}

async function handleCancel(record: WmsApi.Stocktake) {
  await cancelWmsStocktake(record.id!);
  message.success('已取消');
  loadData();
}

async function handleDelete(record: WmsApi.Stocktake) {
  await deleteWmsStocktake(record.id!);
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
        placeholder="盘点单号"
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
          { label: '待盘点', value: 0 },
          { label: '盘点中', value: 1 },
          { label: '已完成', value: 2 },
          { label: '已取消', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新建盘点单</Button>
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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="STOCKTAKE_STATUS[record.status]?.color">
            {{ STOCKTAKE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'startTime'">
          {{ fmtDateTime(record.startTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'finishTime'">
          {{ fmtDateTime(record.finishTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="handleStart(record)"
            >
              开始盘点
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              size="small"
              @click="openDetail(record)"
            >
              录入盘点
            </Button>
            <Button
              v-if="record.status === 2"
              type="link"
              size="small"
              @click="openDetail(record)"
            >
              查看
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
              v-if="record.status === 0 || record.status === 3"
              title="确定删除该盘点单吗？"
              @confirm="handleDelete(record)"
            >
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="createVisible"
      :confirm-loading="creating"
      title="新建盘点单"
      width="520px"
      @ok="submitCreate"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="盘点仓库" required>
          <Select
            v-model:value="createForm.warehouseId"
            :options="warehouseOptions"
            placeholder="请选择仓库"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="createForm.remark" :rows="3" />
        </FormItem>
      </Form>
      <div class="text-sm text-gray-500">
        创建后将自动带出该仓库当前全部库存明细作为账面数量。
      </div>
    </Modal>

    <Drawer
      v-model:open="detailVisible"
      :title="`盘点单 ${detail?.orderNo || ''}`"
      width="1100"
    >
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="盘点仓库">
          {{ detail.warehouseName }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="STOCKTAKE_STATUS[detail.status ?? 0]?.color">
            {{ STOCKTAKE_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="创建人">
          {{ detail.creatorName }}
        </DescriptionsItem>
        <DescriptionsItem label="开始时间">
          {{ fmtDateTime(detail.startTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="完成时间">
          {{ fmtDateTime(detail.finishTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="差异条目">
          {{ detail.diffCount }}
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="mt-4 mb-2 flex items-center justify-between">
        <div class="font-medium">盘点明细</div>
        <Space v-if="detail?.status === 1">
          <Button :loading="savingActual" @click="saveActual">
            保存实盘
          </Button>
          <Button type="primary" :loading="finishing" @click="finish">
            完成盘点
          </Button>
        </Space>
      </div>
      <Table
        :columns="detailColumns"
        :data-source="detailItems"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
        :scroll="{ x: 1050 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'bookQty'">
            {{ num(record.bookQty) }}
          </template>
          <template v-else-if="column.key === 'actualQty'">
            <InputNumber
              v-if="detail?.status === 1"
              v-model:value="record.actualQty"
              :min="0"
              style="width: 100%"
            />
            <span v-else>{{ record.actualQty ?? '-' }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'diffQty'">
            <span
              :class="
                num(record.actualQty) - num(record.bookQty) === 0
                  ? ''
                  : 'text-orange-500'
              "
            >
              {{ num(record.actualQty) - num(record.bookQty) }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'status'">
            <Tag :color="record.status === 1 ? 'green' : 'default'">
              {{ record.status === 1 ? '已盘' : '未盘' }}
            </Tag>
          </template>
        </template>
      </Table>
    </Drawer>
  </Page>
</template>
