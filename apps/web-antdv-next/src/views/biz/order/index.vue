<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import {
  getCoinAdminOrderDetail,
  getCoinAdminOrders,
  refundCoinOrder,
} from '#/api/biz';

defineOptions({ name: 'BizOrder' });

const dataList = shallowRef<BizAdminApi.Order[]>([]);
const loading = ref(false);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  userId: undefined as number | undefined,
  itemType: '',
  status: undefined as number | undefined,
});

const detailVisible = ref(false);
const detailLoading = ref(false);
const detail = ref<BizAdminApi.Order | null>(null);

const itemTypeOptions = [
  { label: '邮票', value: 'stamp' },
  { label: '信封', value: 'envelope' },
];

const statusOptions = [
  { label: '待处理', value: 0 },
  { label: '已完成', value: 1 },
  { label: '已退款', value: 2 },
];

const columns: any[] = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '用户', dataIndex: 'userName', key: 'userName', width: 120 },
  { title: '商品类型', dataIndex: 'itemType', key: 'itemType', width: 100 },
  { title: '商品名', dataIndex: 'itemName', key: 'itemName' },
  { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 80 },
  { title: '单价', dataIndex: 'unitPrice', key: 'unitPrice', width: 90 },
  { title: '总价', dataIndex: 'totalPrice', key: 'totalPrice', width: 90 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', dataIndex: 'action', key: 'action', width: 160, fixed: 'right' },
];

const statusMap: Record<number, { color: string; text: string }> = {
  0: { color: 'default', text: '待处理' },
  1: { color: 'success', text: '已完成' },
  2: { color: 'error', text: '已退款' },
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getCoinAdminOrders({ ...query });
    dataList.value = res?.list ?? res?.items ?? res ?? [];
    total.value = res?.total ?? dataList.value.length;
  } catch {
    message.error('加载订单列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.userId = undefined;
  query.itemType = '';
  query.status = undefined;
  handleSearch();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

async function openDetail(record: BizAdminApi.Order) {
  detailVisible.value = true;
  detailLoading.value = true;
  detail.value = record;
  try {
    const res: any = await getCoinAdminOrderDetail(record.id!);
    detail.value = res?.data ?? res ?? record;
  } catch {
    message.error('加载订单详情失败');
  } finally {
    detailLoading.value = false;
  }
}

async function handleRefund(record: BizAdminApi.Order) {
  try {
    await refundCoinOrder(record.id!);
    message.success('退款成功');
    await loadData();
  } catch {
    message.error('退款失败');
  }
}

function itemTypeText(type?: string) {
  if (type === 'stamp') return '邮票';
  if (type === 'envelope') return '信封';
  return type || '—';
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.userId"
        allow-clear
        placeholder="用户ID"
        style="width: 140px"
        type="number"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.itemType"
        :options="itemTypeOptions"
        allow-clear
        placeholder="全部商品类型"
        style="width: 160px"
      />
      <Select
        v-model:value="query.status"
        :options="statusOptions"
        allow-clear
        placeholder="全部状态"
        style="width: 140px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1200 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'itemType'">
          {{ itemTypeText(record.itemType) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status ?? -1]?.color || 'default'">
            {{ statusMap[record.status ?? -1]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'action'">
          <div class="flex items-center gap-2">
            <Button size="small" type="link" @click="openDetail(record)">
              详情
            </Button>
            <Popconfirm
              v-if="record.status !== 2"
              title="确定为该订单退款吗？将返还铜钱并回收未使用的商品"
              @confirm="handleRefund(record)"
            >
              <Button danger size="small" type="link">退款</Button>
            </Popconfirm>
          </div>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="detailVisible"
      :loading="detailLoading"
      :footer="null"
      title="订单详情"
      width="640px"
    >
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="订单ID">{{ detail.id }}</DescriptionsItem>
        <DescriptionsItem label="用户编号">{{ detail.userNo ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="用户">{{ detail.userName ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="statusMap[detail.status ?? -1]?.color || 'default'">
            {{ statusMap[detail.status ?? -1]?.text || detail.status }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="商品类型">
          {{ itemTypeText(detail.itemType) }}
        </DescriptionsItem>
        <DescriptionsItem label="商品名">{{ detail.itemName ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="数量">{{ detail.quantity ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="单价">{{ detail.unitPrice ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="总价">{{ detail.totalPrice ?? '—' }}</DescriptionsItem>
        <DescriptionsItem label="下单时间">{{ detail.sys001 ?? '—' }}</DescriptionsItem>
      </Descriptions>
    </Modal>
  </Page>
</template>
