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
  createPropertyVisitor,
  deletePropertyVisitor,
  getPropertyVisitorPage,
  leavePropertyVisitor,
  updatePropertyVisitor,
} from '#/api/property';

import { fmtDateTime, VISITOR_STATUS } from '../shared';

defineOptions({ name: 'PropertyVisitor' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Visitor[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '访客姓名', dataIndex: 'visitorName', width: 110 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '被访业主', dataIndex: 'hostName', width: 110 },
  { title: '房屋', dataIndex: 'roomNo', width: 140 },
  { title: '来访事由', dataIndex: 'reason', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '来访时间', dataIndex: 'visitTime', width: 160 },
  { title: '离开时间', dataIndex: 'leaveTime', width: 160 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const visitTime = ref<any>();
const formState = reactive<PropertyApi.Visitor>({
  visitorName: '',
  phone: '',
  reason: '',
  hostName: '',
  hostPhone: '',
  buildingName: '',
  roomNo: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyVisitorPage({ ...query });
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
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Visitor) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    visitorName: record?.visitorName || '',
    phone: record?.phone || '',
    reason: record?.reason || '',
    hostName: record?.hostName || '',
    hostPhone: record?.hostPhone || '',
    buildingName: record?.buildingName || '',
    roomNo: record?.roomNo || '',
    remark: record?.remark || '',
  });
  visitTime.value = record?.visitTime ? dayjs(record.visitTime) : dayjs();
  modalVisible.value = true;
}

async function submit() {
  if (!formState.visitorName?.trim()) {
    message.warning('请输入访客姓名');
    return;
  }
  if (!formState.hostName?.trim()) {
    message.warning('请输入被访业主');
    return;
  }
  saving.value = true;
  try {
    const payload = {
      ...formState,
      visitTime: visitTime.value
        ? visitTime.value.format('YYYY-MM-DD HH:mm:ss')
        : undefined,
    };
    if (isEdit.value) {
      await updatePropertyVisitor(payload);
    } else {
      await createPropertyVisitor(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function leave(record: PropertyApi.Visitor) {
  await leavePropertyVisitor(record.id!);
  message.success('已登记离开');
  loadData();
}

async function remove(record: PropertyApi.Visitor) {
  await deletePropertyVisitor(record.id!);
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
        placeholder="访客 / 被访业主 / 电话"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '在访', value: 0 },
          { label: '已离开', value: 1 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">访客登记</Button>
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
        <template v-if="column.dataIndex === 'roomNo'">
          {{ record.buildingName }} {{ record.roomNo }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="VISITOR_STATUS[record.status]?.color">
            {{ VISITOR_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'visitTime'">
          {{ fmtDateTime(record.visitTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'leaveTime'">
          {{ fmtDateTime(record.leaveTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="leave(record)"
            >
              登记离开
            </Button>
            <Popconfirm title="确定删除该访客记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑访客记录' : '访客登记'"
      width="640px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="访客姓名" required>
          <Input v-model:value="formState.visitorName" placeholder="请输入访客姓名" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="被访业主" required>
          <Input v-model:value="formState.hostName" placeholder="请输入被访业主" />
        </FormItem>
        <FormItem label="业主电话">
          <Input v-model:value="formState.hostPhone" placeholder="请输入业主电话" />
        </FormItem>
        <FormItem label="楼栋">
          <Input v-model:value="formState.buildingName" placeholder="如：A栋" />
        </FormItem>
        <FormItem label="房号">
          <Input v-model:value="formState.roomNo" placeholder="如：101" />
        </FormItem>
        <FormItem label="来访事由">
          <Input v-model:value="formState.reason" placeholder="请输入来访事由" />
        </FormItem>
        <FormItem label="来访时间">
          <DatePicker
            v-model:value="visitTime"
            show-time
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
