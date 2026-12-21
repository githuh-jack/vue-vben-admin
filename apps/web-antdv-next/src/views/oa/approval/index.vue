<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Descriptions,
  DescriptionsItem,
  Drawer,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { OaApi } from '#/api/oa';

import {
  approveOaApproval,
  cancelOaApproval,
  getOaApprovalDetail,
  getOaApprovalPage,
  rejectOaApproval,
  submitOaApproval,
} from '#/api/oa';

import {
  APPROVAL_STATUS,
  APPROVAL_TYPES,
  fmtDateTime,
  toDateTime,
  typeLabel,
} from '../shared';

defineOptions({ name: 'OaApproval' });

const loading = ref(false);
const list = shallowRef<OaApi.Approval[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  type: undefined as string | undefined,
  mine: 0,
});

const columns = [
  { title: '审批单号', dataIndex: 'approvalNo', width: 190 },
  { title: '类型', dataIndex: 'type', width: 90 },
  { title: '标题', dataIndex: 'title', width: 220, ellipsis: true },
  { title: '申请人', dataIndex: 'applicantName', width: 110 },
  { title: '金额', dataIndex: 'amount', width: 110, align: 'right' as const },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '提交时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

const modalVisible = ref(false);
const submitLoading = ref(false);
const formRef = ref();
const startTime = ref<any>();
const endTime = ref<any>();
const formState = reactive<OaApi.Approval>({
  type: 'leave',
  title: '',
  amount: undefined,
  content: '',
});
const rules: Record<string, any> = {
  title: [{ required: true, message: '请输入审批标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择审批类型', trigger: 'change' }],
};

const detailVisible = ref(false);
const detail = ref<OaApi.Approval>();
const logs = shallowRef<OaApi.ApprovalLog[]>([]);
const approveRemark = ref('');
const actionLoading = ref(false);

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaApprovalPage({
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
  query.type = undefined;
  query.mine = 0;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openCreate() {
  formState.type = 'leave';
  formState.title = '';
  formState.amount = undefined;
  formState.content = '';
  startTime.value = undefined;
  endTime.value = undefined;
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  submitLoading.value = true;
  try {
    await submitOaApproval({
      ...formState,
      startTime: toDateTime(startTime.value),
      endTime: toDateTime(endTime.value),
    });
    message.success('提交成功');
    modalVisible.value = false;
    loadData();
  } finally {
    submitLoading.value = false;
  }
}

async function openDetail(record: OaApi.Approval) {
  const res: any = await getOaApprovalDetail(record.id!);
  detail.value = res.record;
  logs.value = res.logs || [];
  approveRemark.value = '';
  detailVisible.value = true;
}

async function handleApprove(approved: boolean) {
  if (!detail.value?.id) return;
  if (!approved && !approveRemark.value.trim()) {
    message.warning('驳回时请填写审批意见');
    return;
  }
  actionLoading.value = true;
  try {
    if (approved) {
      await approveOaApproval(detail.value.id, approveRemark.value);
    } else {
      await rejectOaApproval(detail.value.id, approveRemark.value);
    }
    message.success(approved ? '审批通过' : '已驳回');
    detailVisible.value = false;
    loadData();
  } finally {
    actionLoading.value = false;
  }
}

async function handleCancel(record: OaApi.Approval) {
  await cancelOaApproval(record.id!);
  message.success('已撤销');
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
        placeholder="单号 / 标题 / 申请人"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.type"
        :options="APPROVAL_TYPES"
        allow-clear
        placeholder="审批类型"
        style="width: 130px"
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
        placeholder="审批状态"
        style="width: 130px"
      />
      <Select
        v-model:value="query.mine"
        :options="[
          { label: '全部单据', value: 0 },
          { label: '我提交的', value: 1 },
        ]"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">发起审批</Button>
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
        <template v-if="column.dataIndex === 'type'">
          {{ typeLabel(APPROVAL_TYPES, record.type) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="APPROVAL_STATUS[record.status]?.color">
            {{ APPROVAL_STATUS[record.status]?.label || '未知' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          {{ record.amount ? `¥${record.amount}` : '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button
              v-if="record.status === 0"
              type="link"
              danger
              size="small"
              @click="handleCancel(record)"
            >
              撤销
            </Button>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitLoading"
      title="发起审批"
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
        <FormItem label="审批类型" name="type">
          <Select v-model:value="formState.type" :options="APPROVAL_TYPES" />
        </FormItem>
        <FormItem label="标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入审批标题" />
        </FormItem>
        <FormItem label="金额" name="amount">
          <InputNumber
            v-model:value="formState.amount"
            :min="0"
            placeholder="如涉及金额请填写"
            style="width: 100%"
          />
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
        <FormItem label="申请内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="4"
            placeholder="请填写申请事由"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="审批详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="审批单号" :span="2">
          {{ detail.approvalNo }}
        </DescriptionsItem>
        <DescriptionsItem label="类型">
          {{ typeLabel(APPROVAL_TYPES, detail.type) }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="APPROVAL_STATUS[detail.status ?? 0]?.color">
            {{ APPROVAL_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="标题" :span="2">
          {{ detail.title }}
        </DescriptionsItem>
        <DescriptionsItem label="申请人">
          {{ detail.applicantName }}
        </DescriptionsItem>
        <DescriptionsItem label="部门">
          {{ detail.deptName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="金额">
          {{ detail.amount ? `¥${detail.amount}` : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="提交时间">
          {{ fmtDateTime(detail.sys001) }}
        </DescriptionsItem>
        <DescriptionsItem label="开始时间">
          {{ fmtDateTime(detail.startTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="结束时间">
          {{ fmtDateTime(detail.endTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="申请内容" :span="2">
          {{ detail.content || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div v-if="detail?.status === 0" class="mt-4">
        <div class="mb-2 font-medium">审批操作</div>
        <Input.TextArea
          v-model:value="approveRemark"
          :rows="2"
          placeholder="审批意见（驳回时必填）"
        />
        <Space class="mt-3">
          <Button
            type="primary"
            :loading="actionLoading"
            @click="handleApprove(true)"
          >
            通过
          </Button>
          <Button danger :loading="actionLoading" @click="handleApprove(false)">
            驳回
          </Button>
        </Space>
      </div>

      <div class="mt-6">
        <div class="mb-3 font-medium">审批记录</div>
        <div v-if="logs.length === 0" class="text-sm text-gray-400">
          暂无审批记录
        </div>
        <div
          v-for="log in logs"
          :key="log.id"
          class="mb-3 rounded border border-gray-200 p-3"
        >
          <div class="flex items-center gap-2">
            <Tag>{{ log.operatorName || '系统' }}</Tag>
            <span>{{ log.remark }}</span>
          </div>
          <div class="mt-1 text-xs text-gray-400">
            {{ fmtDateTime(log.actionTime) }}
          </div>
        </div>
      </div>
    </Drawer>
  </Page>
</template>
