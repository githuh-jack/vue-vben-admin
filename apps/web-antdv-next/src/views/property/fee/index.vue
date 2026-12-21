<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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

import type { PropertyApi } from '#/api/property';

import {
  createPropertyFee,
  deletePropertyFee,
  generatePropertyFee,
  getPropertyFeePage,
  getPropertyOptions,
  overduePropertyFee,
  payPropertyFee,
  refundPropertyFee,
  updatePropertyFee,
} from '#/api/property';

import { FEE_STATUS, FEE_TYPES, fmtDateTime, money } from '../shared';

defineOptions({ name: 'PropertyFee' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Fee[]>([]);
const owners = shallowRef<PropertyApi.Owner[]>([]);
const projects = shallowRef<PropertyApi.Project[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  feeType: undefined as string | undefined,
  period: '',
  projectName: undefined as string | undefined,
});

const columns = [
  { title: '账单号', dataIndex: 'billNo', width: 180 },
  { title: '所属项目', dataIndex: 'projectName', width: 150 },
  { title: '业主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 140 },
  { title: '费用类型', dataIndex: 'feeType', width: 100 },
  { title: '金额', dataIndex: 'amount', width: 110 },
  { title: '滞纳金', dataIndex: 'lateFee', width: 100 },
  { title: '账期', dataIndex: 'period', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '缴费时间', dataIndex: 'payTime', width: 160 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Fee>({
  ownerId: undefined,
  ownerName: '',
  projectName: '',
  buildingName: '',
  roomNo: '',
  feeType: '物业费',
  amount: 0,
  period: '',
  remark: '',
});

const payVisible = ref(false);
const paySaving = ref(false);
const payForm = reactive({ id: 0, payMethod: '线下缴费' });

const refundVisible = ref(false);
const refundSaving = ref(false);
const refundForm = reactive({
  id: 0,
  refundAmount: 0,
  refundRemark: '',
  maxAmount: 0,
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyFeePage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const res: any = await getPropertyOptions();
  owners.value = res.owners || [];
  projects.value = res.projects || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.status = undefined;
  query.feeType = undefined;
  query.period = '';
  query.projectName = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Fee) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    ownerId: record?.ownerId,
    ownerName: record?.ownerName || '',
    projectName: record?.projectName || '',
    buildingName: record?.buildingName || '',
    roomNo: record?.roomNo || '',
    feeType: record?.feeType || '物业费',
    amount: record?.amount ?? 0,
    period: record?.period || '',
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

function onOwnerChange(ownerId: number) {
  const owner = owners.value.find((item) => item.id === ownerId);
  if (owner) {
    formState.ownerName = owner.name || '';
    formState.buildingName = owner.buildingName || '';
    formState.roomNo = owner.roomNo || '';
  }
}

async function submit() {
  if (!formState.ownerId) {
    message.warning('请选择业主');
    return;
  }
  if (!formState.amount || formState.amount <= 0) {
    message.warning('请输入费用金额');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyFee(formState);
    } else {
      await createPropertyFee(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

function openPay(record: PropertyApi.Fee) {
  payForm.id = record.id!;
  payForm.payMethod = '线下缴费';
  payVisible.value = true;
}

async function submitPay() {
  paySaving.value = true;
  try {
    await payPropertyFee(payForm.id, payForm.payMethod);
    message.success('缴费登记成功');
    payVisible.value = false;
    loadData();
  } finally {
    paySaving.value = false;
  }
}

function openRefund(record: PropertyApi.Fee) {
  refundForm.id = record.id!;
  refundForm.maxAmount =
    Number(record.amount || 0) + Number(record.lateFee || 0);
  refundForm.refundAmount = refundForm.maxAmount;
  refundForm.refundRemark = '';
  refundVisible.value = true;
}

async function submitRefund() {
  if (!refundForm.refundAmount || refundForm.refundAmount <= 0) {
    message.warning('请输入退费金额');
    return;
  }
  refundSaving.value = true;
  try {
    await refundPropertyFee(refundForm.id, {
      refundAmount: refundForm.refundAmount,
      refundRemark: refundForm.refundRemark,
    });
    message.success('退费登记成功');
    refundVisible.value = false;
    loadData();
  } finally {
    refundSaving.value = false;
  }
}

async function markOverdue(record: PropertyApi.Fee) {
  await overduePropertyFee(record.id!);
  message.success('已标记逾期');
  loadData();
}

async function remove(record: PropertyApi.Fee) {
  await deletePropertyFee(record.id!);
  message.success('删除成功');
  loadData();
}

const now = new Date();
const generateVisible = ref(false);
const generating = ref(false);
const generateForm = reactive({
  period: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  unitPrice: 2.5,
  projectName: undefined as string | undefined,
});

function openGenerate() {
  generateForm.period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  generateForm.unitPrice = 2.5;
  generateForm.projectName = undefined;
  generateVisible.value = true;
}

async function submitGenerate() {
  if (!/^\d{4}-\d{2}$/.test(generateForm.period)) {
    message.warning('账期格式应为 yyyy-MM');
    return;
  }
  if (!generateForm.unitPrice || generateForm.unitPrice <= 0) {
    message.warning('请输入大于0的单价');
    return;
  }
  generating.value = true;
  try {
    const res: any = await generatePropertyFee({
      period: generateForm.period,
      unitPrice: generateForm.unitPrice,
      projectName: generateForm.projectName,
    });
    message.success(`生成 ${res.generated ?? 0} 条，跳过 ${res.skipped ?? 0} 条`);
    generateVisible.value = false;
    loadData();
  } finally {
    generating.value = false;
  }
}

onMounted(async () => {
  await loadOptions();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="账单号 / 业主 / 房号"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.feeType"
        :options="FEE_TYPES"
        allow-clear
        placeholder="费用类型"
        style="width: 130px"
      />
      <Input
        v-model:value="query.period"
        allow-clear
        placeholder="账期 2026-11"
        style="width: 140px"
      />
      <Select
        v-model:value="query.projectName"
        :options="projects.map((item) => ({ label: item.name, value: item.name }))"
        allow-clear
        placeholder="所属项目"
        style="width: 160px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待缴费', value: 0 },
          { label: '已缴费', value: 1 },
          { label: '已逾期', value: 2 },
          { label: '已退费', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增账单</Button>
      <Button @click="openGenerate">批量生成</Button>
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
      :scroll="{ x: 1250 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'roomNo'">
          {{ record.buildingName }} {{ record.roomNo }}
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          <span class="font-medium">{{ money(record.amount) }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'lateFee'">
          {{ record.lateFee ? money(record.lateFee) : '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="FEE_STATUS[record.status]?.color">
            {{ FEE_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'payTime'">
          {{ fmtDateTime(record.payTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button
              v-if="record.status !== 1"
              type="link"
              size="small"
              @click="openPay(record)"
            >
              缴费
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              size="small"
              @click="openRefund(record)"
            >
              退费
            </Button>
            <Popconfirm
              v-if="record.status === 0"
              title="确定标记为已逾期吗？"
              @confirm="markOverdue(record)"
            >
              <Button type="link" size="small">标记逾期</Button>
            </Popconfirm>
            <Popconfirm title="确定删除该账单吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑费用账单' : '新增费用账单'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="业主" required>
          <Select
            v-model:value="formState.ownerId"
            :options="owners.map((item) => ({ label: `${item.name}（${item.buildingName || ''} ${item.roomNo}）`, value: item.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="请选择业主"
            @change="onOwnerChange"
          />
        </FormItem>
        <FormItem label="费用类型" required>
          <Select v-model:value="formState.feeType" :options="FEE_TYPES" />
        </FormItem>
        <FormItem label="费用金额" required>
          <InputNumber
            v-model:value="formState.amount"
            :min="0"
            :precision="2"
            addon-before="¥"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="账期">
          <Input v-model:value="formState.period" placeholder="如：2026-11" />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="payVisible"
      :confirm-loading="paySaving"
      title="缴费登记"
      width="480px"
      @ok="submitPay"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="缴费方式">
          <Select
            v-model:value="payForm.payMethod"
            :options="[
              { label: '线下缴费', value: '线下缴费' },
              { label: '线上缴费', value: '线上缴费' },
              { label: '银行转账', value: '银行转账' },
            ]"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="refundVisible"
      :confirm-loading="refundSaving"
      title="账单退费"
      width="480px"
      @ok="submitRefund"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <FormItem label="退费金额" required>
          <InputNumber
            v-model:value="refundForm.refundAmount"
            :max="refundForm.maxAmount"
            :min="0.01"
            :precision="2"
            addon-before="¥"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="退费说明">
          <Input.TextArea v-model:value="refundForm.refundRemark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="generateVisible"
      :confirm-loading="generating"
      title="批量生成物业费"
      width="480px"
      @ok="submitGenerate"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 17 }">
        <FormItem label="账期" required>
          <Input v-model:value="generateForm.period" placeholder="如：2026-11" />
        </FormItem>
        <FormItem label="所属项目">
          <Select
            v-model:value="generateForm.projectName"
            :options="projects.map((item) => ({ label: item.name, value: item.name }))"
            allow-clear
            placeholder="不选则生成全部项目"
          />
        </FormItem>
        <FormItem label="单价(元/㎡)" required>
          <InputNumber
            v-model:value="generateForm.unitPrice"
            :min="0.01"
            :precision="2"
            style="width: 100%"
          />
        </FormItem>
        <div class="pl-6 text-xs text-muted-foreground">
          按已入住房屋面积生成物业费账单，已存在的同账期账单将自动跳过。
        </div>
      </Form>
    </Modal>
  </Page>
</template>
