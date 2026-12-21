<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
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

import type { PropertyApi } from '#/api/property';

import {
  createPropertyParkingFee,
  deletePropertyParkingFee,
  getPropertyParkingFeePage,
  payPropertyParkingFee,
  renewPropertyParkingFee,
  updatePropertyParkingFee,
} from '#/api/property';

import {
  fmtDateTime,
  money,
  PARKING_FEE_STATUS,
  PARKING_FEE_TYPES,
  toDate,
} from '../shared';

defineOptions({ name: 'PropertyParkingFee' });

const loading = ref(false);
const list = shallowRef<PropertyApi.ParkingFee[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  feeType: undefined as string | undefined,
  status: undefined as number | undefined,
  expiring: 0,
});

const columns = [
  { title: '停车费单号', dataIndex: 'feeNo', width: 190 },
  { title: '车牌号', dataIndex: 'plateNo', width: 120 },
  { title: '车主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 110 },
  { title: '车位', dataIndex: 'parkingSpace', width: 110 },
  { title: '类型', dataIndex: 'feeType', width: 80 },
  { title: '金额', dataIndex: 'amount', width: 100 },
  { title: '有效期', dataIndex: 'period', width: 210 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '缴费时间', dataIndex: 'payTime', width: 160 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const startDate = ref<any>();
const endDate = ref<any>();
const formState = reactive<PropertyApi.ParkingFee>({
  plateNo: '',
  ownerName: '',
  roomNo: '',
  parkingSpace: '',
  feeType: '月租',
  amount: 300,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyParkingFeePage({
      ...query,
      expiring: query.expiring === 1,
    });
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
  query.feeType = undefined;
  query.status = undefined;
  query.expiring = 0;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.ParkingFee) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    plateNo: record?.plateNo || '',
    ownerName: record?.ownerName || '',
    roomNo: record?.roomNo || '',
    parkingSpace: record?.parkingSpace || '',
    feeType: record?.feeType || '月租',
    amount: Number(record?.amount ?? 300),
    remark: record?.remark || '',
  });
  startDate.value = record?.startDate ? dayjs(record.startDate) : dayjs();
  endDate.value = record?.endDate ? dayjs(record.endDate) : undefined;
  modalVisible.value = true;
}

async function submit() {
  if (!formState.plateNo?.trim()) {
    message.warning('请输入车牌号');
    return;
  }
  if (!formState.amount || Number(formState.amount) <= 0) {
    message.warning('请输入停车费金额');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...formState,
      startDate: toDate(startDate.value),
      endDate: toDate(endDate.value),
    };
    if (isEdit.value) {
      await updatePropertyParkingFee(payload);
    } else {
      await createPropertyParkingFee(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function pay(record: PropertyApi.ParkingFee) {
  await payPropertyParkingFee(record.id!, '线下缴费');
  message.success('停车费已收取');
  loadData();
}

async function renew(record: PropertyApi.ParkingFee) {
  await renewPropertyParkingFee(record.id!);
  message.success('续费记录已生成');
  loadData();
}

async function remove(record: PropertyApi.ParkingFee) {
  await deletePropertyParkingFee(record.id!);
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
        placeholder="单号 / 车牌 / 车主 / 车位"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.feeType"
        :options="PARKING_FEE_TYPES"
        allow-clear
        placeholder="停车类型"
        style="width: 120px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待缴费', value: 0 },
          { label: '已缴费', value: 1 },
          { label: '已过期', value: 2 },
        ]"
        allow-clear
        placeholder="缴费状态"
        style="width: 120px"
      />
      <Select
        v-model:value="query.expiring"
        :options="[
          { label: '全部记录', value: 0 },
          { label: '7天内到期', value: 1 },
        ]"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增停车费</Button>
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
        <template v-if="column.dataIndex === 'amount'">
          {{ money(record.amount) }}
        </template>
        <template v-else-if="column.dataIndex === 'period'">
          {{ record.startDate || '-' }} ~ {{ record.endDate || '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="PARKING_FEE_STATUS[record.status]?.color">
            {{ PARKING_FEE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payTime'">
          {{ fmtDateTime(record.payTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Popconfirm
              v-if="record.status !== 1"
              title="确认收取该停车费？"
              @confirm="pay(record)"
            >
              <Button type="link" size="small">收费</Button>
            </Popconfirm>
            <Popconfirm
              v-if="record.feeType === '月租' || record.feeType === '年租'"
              title="按原到期日顺延生成下一期账单？"
              @confirm="renew(record)"
            >
              <Button type="link" size="small">续费</Button>
            </Popconfirm>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该费用记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑停车费' : '新增停车费'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="车牌号" required>
          <Input v-model:value="formState.plateNo" placeholder="如：京A12345" />
        </FormItem>
        <FormItem label="车主">
          <Input v-model:value="formState.ownerName" placeholder="请输入车主姓名" />
        </FormItem>
        <FormItem label="房屋">
          <Input v-model:value="formState.roomNo" placeholder="如：A栋101" />
        </FormItem>
        <FormItem label="车位">
          <Input v-model:value="formState.parkingSpace" placeholder="如：地库-B12" />
        </FormItem>
        <FormItem label="停车类型">
          <Select v-model:value="formState.feeType" :options="PARKING_FEE_TYPES" />
        </FormItem>
        <FormItem label="金额" required>
          <InputNumber
            v-model:value="formState.amount"
            :min="0"
            :precision="2"
            style="width: 100%"
            addon-before="¥"
          />
        </FormItem>
        <FormItem label="开始日期">
          <DatePicker v-model:value="startDate" style="width: 100%" />
        </FormItem>
        <FormItem label="结束日期">
          <DatePicker v-model:value="endDate" placeholder="不填则按类型自动计算" style="width: 100%" />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
