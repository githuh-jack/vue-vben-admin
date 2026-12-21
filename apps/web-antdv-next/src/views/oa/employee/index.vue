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
  createOaEmployee,
  deleteOaEmployee,
  departOaEmployee,
  getOaEmployeePage,
  reinstateOaEmployee,
  updateOaEmployee,
} from '#/api/oa';

import { EMPLOYEE_STATUS, fmtDate, toDate } from '../shared';

defineOptions({ name: 'OaEmployee' });

const loading = ref(false);
const list = shallowRef<OaApi.Employee[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  deptName: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '员工编号', dataIndex: 'employeeNo', width: 160 },
  { title: '姓名', dataIndex: 'name', width: 100 },
  { title: '性别', dataIndex: 'gender', width: 70 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '部门', dataIndex: 'deptName', width: 120 },
  { title: '岗位', dataIndex: 'position', width: 140 },
  { title: '入职日期', dataIndex: 'entryDate', width: 120 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const entryDate = ref<any>();
const formState = reactive<OaApi.Employee>({
  name: '',
  gender: '男',
  phone: '',
  idCard: '',
  deptName: '',
  position: '',
  status: 0,
  education: '',
  email: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaEmployeePage({ ...query });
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
  query.deptName = '';
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: OaApi.Employee) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    gender: record?.gender || '男',
    phone: record?.phone || '',
    idCard: record?.idCard || '',
    deptName: record?.deptName || '',
    position: record?.position || '',
    status: record?.status ?? 0,
    education: record?.education || '',
    email: record?.email || '',
    remark: record?.remark || '',
  });
  entryDate.value = record?.entryDate ? dayjs(record.entryDate) : dayjs();
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入员工姓名');
    return;
  }
  saving.value = true;
  try {
    const payload = { ...formState, entryDate: toDate(entryDate.value) };
    if (isEdit.value) {
      await updateOaEmployee(payload);
    } else {
      await createOaEmployee(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function depart(record: OaApi.Employee) {
  await departOaEmployee(record.id!);
  message.success('已办理离职');
  loadData();
}

async function reinstate(record: OaApi.Employee) {
  await reinstateOaEmployee(record.id!);
  message.success('已重新入职');
  loadData();
}

async function remove(record: OaApi.Employee) {
  await deleteOaEmployee(record.id!);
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
        placeholder="姓名 / 编号 / 电话 / 岗位"
        style="width: 220px"
        @press-enter="search"
      />
      <Input
        v-model:value="query.deptName"
        allow-clear
        placeholder="部门"
        style="width: 140px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '试用期', value: 0 },
          { label: '在职', value: 1 },
          { label: '已离职', value: 2 },
        ]"
        allow-clear
        placeholder="员工状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">员工入职</Button>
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
        <template v-if="column.dataIndex === 'entryDate'">
          {{ fmtDate(record.entryDate) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="EMPLOYEE_STATUS[record.status]?.color">
            {{ EMPLOYEE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm
              v-if="record.status !== 2"
              title="确认办理离职吗？"
              @confirm="depart(record)"
            >
              <Button type="link" size="small">离职</Button>
            </Popconfirm>
            <Button
              v-if="record.status === 2"
              type="link"
              size="small"
              @click="reinstate(record)"
            >
              重新入职
            </Button>
            <Popconfirm title="确定删除该员工吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑员工档案' : '员工入职登记'"
      width="680px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="员工姓名" required>
          <Input v-model:value="formState.name" placeholder="请输入员工姓名" />
        </FormItem>
        <FormItem label="性别">
          <Select
            v-model:value="formState.gender"
            :options="[
              { label: '男', value: '男' },
              { label: '女', value: '女' },
            ]"
          />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="证件号码">
          <Input v-model:value="formState.idCard" placeholder="请输入证件号码" />
        </FormItem>
        <FormItem label="所属部门">
          <Input v-model:value="formState.deptName" placeholder="如：行政部" />
        </FormItem>
        <FormItem label="岗位">
          <Input v-model:value="formState.position" placeholder="请输入岗位" />
        </FormItem>
        <FormItem label="入职日期">
          <DatePicker v-model:value="entryDate" style="width: 100%" />
        </FormItem>
        <FormItem label="学历">
          <Input v-model:value="formState.education" placeholder="如：本科" />
        </FormItem>
        <FormItem label="邮箱">
          <Input v-model:value="formState.email" placeholder="请输入邮箱" />
        </FormItem>
        <FormItem label="员工状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '试用期', value: 0 },
              { label: '在职', value: 1 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
