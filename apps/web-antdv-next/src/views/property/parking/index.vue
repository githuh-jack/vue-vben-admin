<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Form,
  FormItem,
  Input,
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
  createPropertyParking,
  deletePropertyParking,
  exitPropertyParking,
  getPropertyParkingPage,
  payPropertyParking,
  updatePropertyParking,
} from '#/api/property';

import {
  fmtDateTime,
  money,
  PARKING_STATUS,
  PAY_STATUS,
  toDate,
  toDateTime,
  VEHICLE_TYPES,
} from '../shared';

defineOptions({ name: 'PropertyParking' });

const loading = ref(false);
const list = shallowRef<PropertyApi.ParkingRecord[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  vehicleType: undefined as string | undefined,
  status: undefined as number | undefined,
  date: undefined as any,
});

const columns = [
  { title: '车牌号', dataIndex: 'plateNo', width: 120 },
  { title: '车辆类型', dataIndex: 'vehicleType', width: 100 },
  { title: '车主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 110 },
  { title: '车位', dataIndex: 'parkingSpace', width: 110 },
  { title: '入场时间', dataIndex: 'entryTime', width: 160 },
  { title: '离场时间', dataIndex: 'exitTime', width: 160 },
  { title: '时长(分钟)', dataIndex: 'durationMinutes', width: 100 },
  { title: '停车费', dataIndex: 'amount', width: 100 },
  { title: '在场状态', dataIndex: 'status', width: 100 },
  { title: '缴费状态', dataIndex: 'payStatus', width: 100 },
  { title: '操作', key: 'action', width: 230, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const entryTime = ref<any>();
const formState = reactive<PropertyApi.ParkingRecord>({
  plateNo: '',
  vehicleType: '临时',
  ownerName: '',
  roomNo: '',
  parkingSpace: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyParkingPage({
      ...query,
      date: query.date ? toDate(query.date) : undefined,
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
  query.vehicleType = undefined;
  query.status = undefined;
  query.date = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.ParkingRecord) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    plateNo: record?.plateNo || '',
    vehicleType: record?.vehicleType || '临时',
    ownerName: record?.ownerName || '',
    roomNo: record?.roomNo || '',
    parkingSpace: record?.parkingSpace || '',
    remark: record?.remark || '',
    entryTime: record?.entryTime,
  });
  entryTime.value = record?.entryTime ? dayjs(record.entryTime) : dayjs();
  modalVisible.value = true;
}

async function submit() {
  if (!formState.plateNo?.trim()) {
    message.warning('请输入车牌号');
    return;
  }
  saving.value = true;
  try {
    const payload = { ...formState, entryTime: toDateTime(entryTime.value) };
    if (isEdit.value) {
      await updatePropertyParking(payload);
    } else {
      await createPropertyParking(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function exit(record: PropertyApi.ParkingRecord) {
  await exitPropertyParking(record.id!);
  message.success('车辆已离场');
  loadData();
}

async function pay(record: PropertyApi.ParkingRecord) {
  await payPropertyParking(record.id!, '线下缴费');
  message.success('停车费已收取');
  loadData();
}

async function remove(record: PropertyApi.ParkingRecord) {
  await deletePropertyParking(record.id!);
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
        placeholder="车牌 / 车主 / 房屋 / 车位"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.vehicleType"
        :options="VEHICLE_TYPES"
        allow-clear
        placeholder="车辆类型"
        style="width: 130px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '在场', value: 0 },
          { label: '已离场', value: 1 },
        ]"
        allow-clear
        placeholder="在场状态"
        style="width: 120px"
      />
      <DatePicker v-model:value="query.date" placeholder="入场日期" style="width: 150px" />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">车辆入场</Button>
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
      :scroll="{ x: 1600 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'entryTime'">
          {{ fmtDateTime(record.entryTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'exitTime'">
          {{ fmtDateTime(record.exitTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          {{ money(record.amount) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="PARKING_STATUS[record.status]?.color">
            {{ PARKING_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payStatus'">
          <Tag :color="PAY_STATUS[record.payStatus]?.color">
            {{ PAY_STATUS[record.payStatus]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Popconfirm
              v-if="record.status === 0"
              title="确认车辆离场并结算？"
              @confirm="exit(record)"
            >
              <Button type="link" size="small">离场</Button>
            </Popconfirm>
            <Popconfirm
              v-if="record.payStatus === 0"
              title="确认收取停车费？"
              @confirm="pay(record)"
            >
              <Button type="link" size="small">收费</Button>
            </Popconfirm>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该停车记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑停车记录' : '车辆入场'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="车牌号" required>
          <Input v-model:value="formState.plateNo" placeholder="如：京A12345" />
        </FormItem>
        <FormItem label="车辆类型">
          <Select v-model:value="formState.vehicleType" :options="VEHICLE_TYPES" />
        </FormItem>
        <FormItem label="车主">
          <Input v-model:value="formState.ownerName" placeholder="车主或访客姓名" />
        </FormItem>
        <FormItem label="房屋">
          <Input v-model:value="formState.roomNo" placeholder="如：A栋101" />
        </FormItem>
        <FormItem label="车位">
          <Input v-model:value="formState.parkingSpace" placeholder="如：地库-B12" />
        </FormItem>
        <FormItem label="入场时间">
          <DatePicker v-model:value="entryTime" show-time style="width: 100%" />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
