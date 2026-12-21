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

import type { OaApi } from '#/api/oa';

import {
  approveOaLeave,
  cancelOaLeave,
  createOaLeave,
  deleteOaLeave,
  getOaEmployeeList,
  getOaLeavePage,
  rejectOaLeave,
} from '#/api/oa';

import { fmtDateTime, LEAVE_STATUS, LEAVE_TYPES, toDateTime } from '../shared';

defineOptions({ name: 'OaLeave' });

const loading = ref(false);
const list = shallowRef<OaApi.Leave[]>([]);
const employees = shallowRef<OaApi.Employee[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  leaveType: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '请假单号', dataIndex: 'leaveNo', width: 190 },
  { title: '员工', dataIndex: 'employeeName', width: 100 },
  { title: '部门', dataIndex: 'deptName', width: 110 },
  { title: '请假类型', dataIndex: 'leaveType', width: 100 },
  { title: '开始时间', dataIndex: 'startTime', width: 160 },
  { title: '结束时间', dataIndex: 'endTime', width: 160 },
  { title: '天数', dataIndex: 'days', width: 80 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '审批人', dataIndex: 'approver', width: 110 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const rangeValue = ref<[any, any] | undefined>();
const formState = reactive<OaApi.Leave>({
  employeeId: undefined,
  employeeName: '',
  deptName: '',
  leaveType: '事假',
  days: 1,
  reason: '',
});

const rejectVisible = ref(false);
const rejectSaving = ref(false);
const rejectForm = reactive({ id: 0, approveRemark: '' });

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaLeavePage({ ...query });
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
  query.leaveType = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openCreate() {
  formState.employeeId = undefined;
  formState.employeeName = '';
  formState.deptName = '';
  formState.leaveType = '事假';
  formState.days = 1;
  formState.reason = '';
  rangeValue.value = undefined;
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
    message.warning('请选择请假员工');
    return;
  }
  if (!rangeValue.value || rangeValue.value.length !== 2) {    message.warning('请选择请假起止时间');
    return;
  }
  saving.value = true;
  try {
    await createOaLeave({
      ...formState,
      startTime: toDateTime(rangeValue.value[0]),
      endTime: toDateTime(rangeValue.value[1]),
    });
    message.success('请假申请已提交');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function approve(record: OaApi.Leave) {
  await approveOaLeave(record.id!);
  message.success('已审批通过');
  loadData();
}

function openReject(record: OaApi.Leave) {
  rejectForm.id = record.id!;
  rejectForm.approveRemark = '';
  rejectVisible.value = true;
}

async function submitReject() {
  if (!rejectForm.approveRemark?.trim()) {
    message.warning('请填写驳回原因');
    return;
  }
  rejectSaving.value = true;
  try {
    await rejectOaLeave(rejectForm.id, rejectForm.approveRemark);
    message.success('已驳回');
    rejectVisible.value = false;
    loadData();
  } finally {
    rejectSaving.value = false;
  }
}

async function cancel(record: OaApi.Leave) {
  await cancelOaLeave(record.id!);
  message.success('已撤销');
  loadData();
}

async function remove(record: OaApi.Leave) {
  await deleteOaLeave(record.id!);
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
        placeholder="单号 / 员工 / 事由"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.leaveType"
        :options="LEAVE_TYPES"
        allow-clear
        placeholder="请假类型"
        style="width: 120px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待审批', value: 0 },
          { label: '已通过', value: 1 },
          { label: '已驳回', value: 2 },
          { label: '已撤销', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">发起请假</Button>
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
      :scroll="{ x: 1400 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'startTime'">
          {{ fmtDateTime(record.startTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'endTime'">
          {{ fmtDateTime(record.endTime) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="LEAVE_STATUS[record.status]?.color">
            {{ LEAVE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Popconfirm
              v-if="record.status === 0"
              title="确认审批通过？"
              @confirm="approve(record)"
            >
              <Button type="link" size="small">通过</Button>
            </Popconfirm>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="openReject(record)"
            >
              驳回
            </Button>
            <Popconfirm
              v-if="record.status === 0"
              title="确定撤销该申请吗？"
              @confirm="cancel(record)"
            >
              <Button type="link" size="small">撤销</Button>
            </Popconfirm>
            <Popconfirm title="确定删除该请假记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      title="发起请假"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="请假员工" required>
          <Select
            v-model:value="formState.employeeId"
            :options="employees.map((item) => ({ label: `${item.name}（${item.deptName || ''}）`, value: item.id }))"
            show-search
            option-filter-prop="label"
            placeholder="请选择员工"
            @change="onEmployeeChange"
          />
        </FormItem>
        <FormItem label="所属部门">
          <Input v-model:value="formState.deptName" disabled />
        </FormItem>
        <FormItem label="请假类型">
          <Select v-model:value="formState.leaveType" :options="LEAVE_TYPES" />
        </FormItem>
        <FormItem label="起止时间" required>
          <DatePicker.RangePicker
            v-model:value="rangeValue"
            show-time
            format="YYYY-MM-DD HH:mm"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="请假天数">
          <InputNumber
            v-model:value="formState.days"
            :min="0.5"
            :step="0.5"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="请假事由">
          <Input.TextArea
            v-model:value="formState.reason"
            :rows="3"
            placeholder="请输入请假事由"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="rejectVisible"
      :confirm-loading="rejectSaving"
      title="驳回请假申请"
      width="480px"
      @ok="submitReject"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="驳回原因" required>
          <Input.TextArea
            v-model:value="rejectForm.approveRemark"
            :rows="3"
            placeholder="请输入驳回原因"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
