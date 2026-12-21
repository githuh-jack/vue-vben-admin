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
  TimePicker,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { OaApi } from '#/api/oa';

import {
  checkInOaAttendance,
  checkOutOaAttendance,
  createOaAttendance,
  deleteOaAttendance,
  getOaAttendancePage,
  getOaEmployeeList,
  updateOaAttendance,
} from '#/api/oa';

import { ATTENDANCE_STATUS, fmtDateTime, toDate } from '../shared';

defineOptions({ name: 'OaAttendance' });

const loading = ref(false);
const list = shallowRef<OaApi.Attendance[]>([]);
const employees = shallowRef<OaApi.Employee[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  checkDate: undefined as any,
  status: undefined as number | undefined,
});

const columns = [
  { title: '员工', dataIndex: 'employeeName', width: 100 },
  { title: '部门', dataIndex: 'deptName', width: 110 },
  { title: '考勤日期', dataIndex: 'checkDate', width: 120 },
  { title: '签到时间', dataIndex: 'checkInTime', width: 160 },
  { title: '签退时间', dataIndex: 'checkOutTime', width: 160 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '工时', dataIndex: 'workHours', width: 80 },
  { title: '来源', dataIndex: 'source', width: 100 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const checkInVisible = ref(false);
const checkInSaving = ref(false);
const checkInEmployeeId = ref<number>();

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const checkDate = ref<any>();
const checkInTime = ref<any>();
const checkOutTime = ref<any>();
const formState = reactive<OaApi.Attendance>({
  employeeId: undefined,
  employeeName: '',
  deptName: '',
  status: 0,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaAttendancePage({
      ...query,
      checkDate: query.checkDate ? toDate(query.checkDate) : undefined,
    });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadEmployees() {
  employees.value = (await getOaEmployeeList()) || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.checkDate = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openCheckIn() {
  checkInEmployeeId.value = undefined;
  checkInVisible.value = true;
}

async function submitCheckIn() {
  if (!checkInEmployeeId.value) {
    message.warning('请选择签到员工');
    return;
  }
  checkInSaving.value = true;
  try {
    await checkInOaAttendance(checkInEmployeeId.value);
    message.success('签到成功');
    checkInVisible.value = false;
    loadData();
  } finally {
    checkInSaving.value = false;
  }
}

function openCreate() {
  isEdit.value = false;
  formState.employeeId = undefined;
  formState.employeeName = '';
  formState.deptName = '';
  formState.status = 0;
  formState.remark = '';
  checkDate.value = dayjs();
  checkInTime.value = undefined;
  checkOutTime.value = undefined;
  modalVisible.value = true;
}

function openEdit(record: OaApi.Attendance) {
  isEdit.value = true;
  formState.employeeId = record.employeeId;
  formState.employeeName = record.employeeName || '';
  formState.deptName = record.deptName || '';
  formState.status = record.status ?? 0;
  formState.remark = record.remark || '';
  checkDate.value = record.checkDate ? dayjs(record.checkDate) : dayjs();
  checkInTime.value = record.checkInTime ? dayjs(record.checkInTime) : undefined;
  checkOutTime.value = record.checkOutTime ? dayjs(record.checkOutTime) : undefined;
  formState.id = record.id;
  modalVisible.value = true;
}

function onEmployeeChange(employeeId: number) {
  const employee = employees.value.find((item) => item.id === employeeId);
  if (employee) {
    formState.employeeName = employee.name || '';
    formState.deptName = employee.deptName || '';
  }
}

async function submit() {
  if (!formState.employeeId) {
    message.warning('请选择员工');
    return;
  }
  if (!checkDate.value) {
    message.warning('请选择考勤日期');
    return;
  }
  const dateStr = toDate(checkDate.value);
  saving.value = true;
  try {
    const payload = {
      ...formState,
      checkDate: dateStr,
      checkInTime: checkInTime.value
        ? `${dateStr} ${checkInTime.value.format('HH:mm:ss')}`
        : undefined,
      checkOutTime: checkOutTime.value
        ? `${dateStr} ${checkOutTime.value.format('HH:mm:ss')}`
        : undefined,
    };
    if (isEdit.value) {
      await updateOaAttendance(payload);
    } else {
      await createOaAttendance(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function checkOut(record: OaApi.Attendance) {
  await checkOutOaAttendance(record.id!);
  message.success('签退成功');
  loadData();
}

async function remove(record: OaApi.Attendance) {
  await deleteOaAttendance(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadEmployees();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="员工 / 部门"
        style="width: 180px"
        @press-enter="search"
      />
      <DatePicker
        v-model:value="query.checkDate"
        placeholder="考勤日期"
        style="width: 150px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '正常', value: 0 },
          { label: '迟到', value: 1 },
          { label: '早退', value: 2 },
          { label: '缺卡', value: 3 },
          { label: '请假', value: 4 },
        ]"
        allow-clear
        placeholder="考勤状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCheckIn">员工签到</Button>
      <Button @click="openCreate">补卡登记</Button>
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
        <template v-if="column.dataIndex === 'checkDate'">
          {{ record.checkDate || '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'checkInTime'">
          {{ fmtDateTime(record.checkInTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'checkOutTime'">
          {{ fmtDateTime(record.checkOutTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="ATTENDANCE_STATUS[record.status]?.color">
            {{ ATTENDANCE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'workHours'">
          {{ record.workHours ?? 0 }} h
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              v-if="record.checkInTime && !record.checkOutTime"
              type="link"
              size="small"
              @click="checkOut(record)"
            >
              签退
            </Button>
            <Button type="link" size="small" @click="openEdit(record)">编辑</Button>
            <Popconfirm title="确定删除该考勤记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="checkInVisible"
      :confirm-loading="checkInSaving"
      title="员工签到"
      width="480px"
      @ok="submitCheckIn"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="签到员工" required>
          <Select
            v-model:value="checkInEmployeeId"
            :options="employees.map((item) => ({ label: `${item.name}（${item.deptName || ''}）`, value: item.id }))"
            show-search
            option-filter-prop="label"
            placeholder="请选择员工"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑考勤记录' : '补卡登记'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="员工" required>
          <Select
            v-model:value="formState.employeeId"
            :options="employees.map((item) => ({ label: `${item.name}（${item.deptName || ''}）`, value: item.id }))"
            show-search
            option-filter-prop="label"
            placeholder="请选择员工"
            @change="onEmployeeChange"
          />
        </FormItem>
        <FormItem label="考勤日期" required>
          <DatePicker v-model:value="checkDate" style="width: 100%" />
        </FormItem>
        <FormItem label="签到时间">
          <TimePicker v-model:value="checkInTime" style="width: 100%" />
        </FormItem>
        <FormItem label="签退时间">
          <TimePicker v-model:value="checkOutTime" style="width: 100%" />
        </FormItem>
        <FormItem label="考勤状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '正常', value: 0 },
              { label: '迟到', value: 1 },
              { label: '早退', value: 2 },
              { label: '缺卡', value: 3 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
