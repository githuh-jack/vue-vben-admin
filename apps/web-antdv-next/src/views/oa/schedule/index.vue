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

import type { OaApi } from '#/api/oa';

import {
  completeOaSchedule,
  createOaSchedule,
  deleteOaSchedule,
  getOaSchedulePage,
  updateOaSchedule,
} from '#/api/oa';

import { fmtDateTime, SCHEDULE_STATUS, toDateTime } from '../shared';

defineOptions({ name: 'OaSchedule' });

const loading = ref(false);
const list = shallowRef<OaApi.Schedule[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  mine: 0,
});

const columns = [
  { title: '日程标题', dataIndex: 'title', width: 240, ellipsis: true },
  { title: '地点', dataIndex: 'location', width: 180 },
  { title: '开始时间', dataIndex: 'startTime', width: 160 },
  { title: '结束时间', dataIndex: 'endTime', width: 160 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '创建人', dataIndex: 'userName', width: 110 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const isEdit = ref(false);
const formState = reactive<OaApi.Schedule>({
  title: '',
  content: '',
  location: '',
});
const startTime = ref<any>();
const endTime = ref<any>();
const rules: Record<string, any> = {
  title: [{ required: true, message: '请输入日程标题', trigger: 'blur' }],
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaSchedulePage({
      ...query,
      mine: query.mine === 1,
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
  query.status = undefined;
  query.mine = 0;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openCreate() {
  isEdit.value = false;
  Object.assign(formState, {
    id: undefined,
    title: '',
    content: '',
    location: '',
  });
  startTime.value = undefined;
  endTime.value = undefined;
  modalVisible.value = true;
}

function openEdit(record: OaApi.Schedule) {
  isEdit.value = true;
  Object.assign(formState, record);
  startTime.value = record.startTime ? dayjs(record.startTime) : undefined;
  endTime.value = record.endTime ? dayjs(record.endTime) : undefined;
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  saving.value = true;
  try {
    const payload = {
      ...formState,
      startTime: toDateTime(startTime.value),
      endTime: toDateTime(endTime.value),
    };
    if (isEdit.value) {
      await updateOaSchedule(payload);
    } else {
      await createOaSchedule(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function complete(record: OaApi.Schedule) {
  await completeOaSchedule(record.id!);
  message.success('日程已完成');
  loadData();
}

async function remove(record: OaApi.Schedule) {
  await deleteOaSchedule(record.id!);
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
        placeholder="标题 / 内容"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '未开始', value: 0 },
          { label: '进行中', value: 1 },
          { label: '已完成', value: 2 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Select
        v-model:value="query.mine"
        :options="[
          { label: '全部日程', value: 0 },
          { label: '我的日程', value: 1 },
        ]"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增日程</Button>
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
      :scroll="{ x: 1100 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="SCHEDULE_STATUS[record.status]?.color">
            {{ SCHEDULE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'startTime'">
          {{ fmtDateTime(record.startTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'endTime'">
          {{ fmtDateTime(record.endTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openEdit(record)">
              编辑
            </Button>
            <Button
              v-if="record.status !== 2"
              type="link"
              size="small"
              @click="complete(record)"
            >
              完成
            </Button>
            <Popconfirm title="确定删除该日程吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑日程' : '新增日程'"
      width="640px"
      @ok="submit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 4 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 20 }"
      >
        <FormItem label="标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入日程标题" />
        </FormItem>
        <FormItem label="地点">
          <Input v-model:value="formState.location" placeholder="请输入地点" />
        </FormItem>
        <FormItem label="开始时间">
          <DatePicker
            v-model:value="startTime"
            show-time
            style="width: 100%"
            placeholder="请选择开始时间"
          />
        </FormItem>
        <FormItem label="结束时间">
          <DatePicker
            v-model:value="endTime"
            show-time
            style="width: 100%"
            placeholder="请选择结束时间"
          />
        </FormItem>
        <FormItem label="内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="4"
            placeholder="请输入日程内容"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
