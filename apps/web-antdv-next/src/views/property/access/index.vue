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
  createPropertyAccess,
  deletePropertyAccess,
  getPropertyAccessPage,
  updatePropertyAccess,
} from '#/api/property';

import {
  ACCESS_DIRECTIONS,
  ACCESS_METHODS,
  fmtDateTime,
  PERSON_TYPES,
  toDate,
  toDateTime,
} from '../shared';

defineOptions({ name: 'PropertyAccess' });

const loading = ref(false);
const list = shallowRef<PropertyApi.AccessRecord[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  direction: undefined as string | undefined,
  method: undefined as string | undefined,
  date: undefined as any,
});

const columns = [
  { title: '通行人员', dataIndex: 'personName', width: 110 },
  { title: '人员类型', dataIndex: 'personType', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 110 },
  { title: '门禁设备', dataIndex: 'deviceName', width: 150 },
  { title: '方向', dataIndex: 'direction', width: 90 },
  { title: '通行时间', dataIndex: 'accessTime', width: 170 },
  { title: '通行方式', dataIndex: 'method', width: 110 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 180, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const accessTime = ref<any>();
const formState = reactive<PropertyApi.AccessRecord>({
  personName: '',
  personType: '业主',
  roomNo: '',
  deviceName: '',
  direction: '进入',
  method: '人脸',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyAccessPage({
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
  query.direction = undefined;
  query.method = undefined;
  query.date = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.AccessRecord) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    personName: record?.personName || '',
    personType: record?.personType || '业主',
    roomNo: record?.roomNo || '',
    deviceName: record?.deviceName || '',
    direction: record?.direction || '进入',
    method: record?.method || '人脸',
    remark: record?.remark || '',
  });
  accessTime.value = record?.accessTime ? dayjs(record.accessTime) : dayjs();
  modalVisible.value = true;
}

async function submit() {
  if (!formState.personName?.trim()) {
    message.warning('请输入通行人员姓名');
    return;
  }
  saving.value = true;
  try {
    const payload = { ...formState, accessTime: toDateTime(accessTime.value) };
    if (isEdit.value) {
      await updatePropertyAccess(payload);
    } else {
      await createPropertyAccess(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: PropertyApi.AccessRecord) {
  await deletePropertyAccess(record.id!);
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
        placeholder="人员 / 房屋 / 设备"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.direction"
        :options="ACCESS_DIRECTIONS"
        allow-clear
        placeholder="通行方向"
        style="width: 120px"
      />
      <Select
        v-model:value="query.method"
        :options="ACCESS_METHODS"
        allow-clear
        placeholder="通行方式"
        style="width: 120px"
      />
      <DatePicker v-model:value="query.date" placeholder="通行日期" style="width: 150px" />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">登记通行</Button>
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
        <template v-if="column.dataIndex === 'direction'">
          <Tag :color="record.direction === '进入' ? 'green' : 'default'">
            {{ record.direction }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'accessTime'">
          {{ fmtDateTime(record.accessTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该通行记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑通行记录' : '登记门禁通行'"
      width="600px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="通行人员" required>
          <Input v-model:value="formState.personName" placeholder="请输入姓名" />
        </FormItem>
        <FormItem label="人员类型">
          <Select v-model:value="formState.personType" :options="PERSON_TYPES" />
        </FormItem>
        <FormItem label="房屋">
          <Input v-model:value="formState.roomNo" placeholder="如：A栋101" />
        </FormItem>
        <FormItem label="门禁设备">
          <Input v-model:value="formState.deviceName" placeholder="如：小区东门" />
        </FormItem>
        <FormItem label="通行方向">
          <Select v-model:value="formState.direction" :options="ACCESS_DIRECTIONS" />
        </FormItem>
        <FormItem label="通行时间">
          <DatePicker v-model:value="accessTime" show-time style="width: 100%" />
        </FormItem>
        <FormItem label="通行方式">
          <Select v-model:value="formState.method" :options="ACCESS_METHODS" />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
