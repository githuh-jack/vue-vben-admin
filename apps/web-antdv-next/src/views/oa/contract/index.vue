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
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Upload,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { OaApi } from '#/api/oa';

import {
  createOaContract,
  deleteOaContract,
  getOaContractPage,
  getOaContractStat,
  renewOaContract,
  terminateOaContract,
  updateOaContract,
  uploadOaAttachment,
} from '#/api/oa';

import {
  CONTRACT_STATUS,
  CONTRACT_TYPES,
  fmtDate,
  toDate,
  typeLabel,
} from '../shared';

defineOptions({ name: 'OaContract' });

const loading = ref(false);
const list = shallowRef<OaApi.Contract[]>([]);
const total = ref(0);
const stat = ref<Record<string, number>>({});
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  contractType: undefined as string | undefined,
  status: undefined as number | undefined,
  expiring: 0,
});

const columns = [
  { title: '合同编号', dataIndex: 'contractNo', width: 170 },
  { title: '合同名称', dataIndex: 'name', width: 220, ellipsis: true },
  { title: '类型', dataIndex: 'contractType', width: 100 },
  { title: '签约对方', dataIndex: 'counterparty', width: 180, ellipsis: true },
  { title: '金额', dataIndex: 'amount', width: 120, align: 'right' as const },
  { title: '结束日期', dataIndex: 'endDate', width: 120 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const isEdit = ref(false);
const formState = reactive<OaApi.Contract>({
  name: '',
  contractType: '销售',
  counterparty: '',
  amount: 0,
  ownerName: '',
  status: 1,
  fileUrl: '',
  remark: '',
});
const signDate = ref<any>();
const startDate = ref<any>();
const endDate = ref<any>();
const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入合同名称', trigger: 'blur' }],
};

const detailVisible = ref(false);
const detail = ref<OaApi.Contract>();

const uploading = ref(false);
const renewVisible = ref(false);
const renewSaving = ref(false);
const renewTarget = ref<OaApi.Contract>();
const renewEndDate = ref<any>();
const renewAmount = ref<number>();

const terminateVisible = ref(false);
const terminateSaving = ref(false);
const terminateTarget = ref<OaApi.Contract>();
const terminateRemark = ref('');

async function handleFileUpload(file: any) {
  if (file.size / 1024 / 1024 > 5) {
    message.error('文件大小不能超过5MB');
    return false;
  }
  uploading.value = true;
  try {
    const res: any = await uploadOaAttachment(file);
    formState.fileUrl = res?.url || '';
    message.success('附件上传成功');
  } catch {
    message.error('附件上传失败');
  } finally {
    uploading.value = false;
  }
  return false;
}

function openRenew(record: OaApi.Contract) {
  renewTarget.value = record;
  renewEndDate.value = record.endDate
    ? dayjs(record.endDate).add(1, 'year')
    : dayjs().add(1, 'year');
  renewAmount.value = record.amount;
  renewVisible.value = true;
}

async function submitRenew() {
  if (!renewEndDate.value) {
    message.warning('请选择续签后的结束日期');
    return;
  }
  renewSaving.value = true;
  try {
    await renewOaContract(renewTarget.value!.id!, {
      endDate: dayjs(renewEndDate.value).format('YYYY-MM-DD'),
      amount: renewAmount.value,
    });
    message.success('续签成功');
    renewVisible.value = false;
    loadData();
    loadStat();
  } finally {
    renewSaving.value = false;
  }
}

function openTerminate(record: OaApi.Contract) {
  terminateTarget.value = record;
  terminateRemark.value = '';
  terminateVisible.value = true;
}

async function submitTerminate() {
  terminateSaving.value = true;
  try {
    await terminateOaContract(terminateTarget.value!.id!, terminateRemark.value);
    message.success('合同已终止');
    terminateVisible.value = false;
    loadData();
    loadStat();
  } finally {
    terminateSaving.value = false;
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaContractPage({
      ...query,
      expiring: query.expiring === 1,
    });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadStat() {
  try {
    stat.value = (await getOaContractStat()) || {};
  } catch {
    // 统计失败不影响列表
  }
}

function search() {
  query.page = 1;
  loadData();
  loadStat();
}

function reset() {
  query.keyword = '';
  query.contractType = undefined;
  query.status = undefined;
  query.expiring = 0;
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
    contractNo: undefined,
    name: '',
    contractType: '销售',
    counterparty: '',
    amount: 0,
    ownerName: '',
    status: 1,
    fileUrl: '',
    remark: '',
  });
  signDate.value = undefined;
  startDate.value = undefined;
  endDate.value = undefined;
  modalVisible.value = true;
}

function openEdit(record: OaApi.Contract) {
  isEdit.value = true;
  Object.assign(formState, record);
  signDate.value = record.signDate ? dayjs(record.signDate) : undefined;
  startDate.value = record.startDate ? dayjs(record.startDate) : undefined;
  endDate.value = record.endDate ? dayjs(record.endDate) : undefined;
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  saving.value = true;
  try {
    const payload = {
      ...formState,
      signDate: toDate(signDate.value),
      startDate: toDate(startDate.value),
      endDate: toDate(endDate.value),
    };
    if (isEdit.value) {
      await updateOaContract(payload);
    } else {
      await createOaContract(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
    loadStat();
  } finally {
    saving.value = false;
  }
}

function openDetail(record: OaApi.Contract) {
  detail.value = record;
  detailVisible.value = true;
}

async function remove(record: OaApi.Contract) {
  await deleteOaContract(record.id!);
  message.success('删除成功');
  loadData();
  loadStat();
}

onMounted(() => {
  loadData();
  loadStat();
});
</script>

<template>
  <Page>
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">合同总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ stat.total ?? 0 }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">履行中</div>
        <div class="mt-1 text-2xl font-semibold text-green-600">
          {{ stat.running ?? 0 }}
        </div>
      </div>
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">已完成</div>
        <div class="mt-1 text-2xl font-semibold text-blue-600">
          {{ stat.finished ?? 0 }}
        </div>
      </div>
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">已终止</div>
        <div class="mt-1 text-2xl font-semibold text-gray-500">
          {{ stat.terminated ?? 0 }}
        </div>
      </div>
      <div class="rounded-lg border border-orange-200 bg-orange-50 p-4">
        <div class="text-sm text-orange-600">30天内到期</div>
        <div class="mt-1 text-2xl font-semibold text-orange-600">
          {{ stat.expiring ?? 0 }}
        </div>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="名称 / 编号 / 对方"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.contractType"
        :options="CONTRACT_TYPES"
        allow-clear
        placeholder="合同类型"
        style="width: 130px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '履行中', value: 1 },
          { label: '已完成', value: 2 },
          { label: '已终止', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Select
        v-model:value="query.expiring"
        :options="[
          { label: '全部合同', value: 0 },
          { label: '30天内到期', value: 1 },
        ]"
        style="width: 140px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增合同</Button>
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
        <template v-if="column.dataIndex === 'contractType'">
          {{ typeLabel(CONTRACT_TYPES, record.contractType) }}
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          {{ record.amount ? `¥${record.amount}` : '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'endDate'">
          {{ fmtDate(record.endDate) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="CONTRACT_STATUS[record.status]?.color">
            {{ CONTRACT_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openEdit(record)">
              编辑
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              size="small"
              @click="openRenew(record)"
            >
              续签
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              danger
              size="small"
              @click="openTerminate(record)"
            >
              终止
            </Button>
            <Popconfirm title="确定删除该合同吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑合同' : '新增合同'"
      width="720px"
      @ok="submit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 4 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 20 }"
      >
        <FormItem label="合同名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入合同名称" />
        </FormItem>
        <FormItem label="合同编号">
          <Input v-model:value="formState.contractNo" placeholder="请输入编号" />
        </FormItem>
        <FormItem label="合同类型">
          <Select
            v-model:value="formState.contractType"
            :options="CONTRACT_TYPES"
          />
        </FormItem>
        <FormItem label="签约对方">
          <Input
            v-model:value="formState.counterparty"
            placeholder="请输入签约对方"
          />
        </FormItem>
        <FormItem label="合同金额">
          <InputNumber
            v-model:value="formState.amount"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="签订日期">
          <DatePicker v-model:value="signDate" style="width: 100%" />
        </FormItem>
        <FormItem label="开始日期">
          <DatePicker v-model:value="startDate" style="width: 100%" />
        </FormItem>
        <FormItem label="结束日期">
          <DatePicker v-model:value="endDate" style="width: 100%" />
        </FormItem>
        <FormItem label="负责人">
          <Input v-model:value="formState.ownerName" placeholder="请输入负责人" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '履行中', value: 1 },
              { label: '已完成', value: 2 },
              { label: '已终止', value: 3 },
            ]"
          />
        </FormItem>
        <FormItem label="附件">
          <div class="flex flex-col gap-2">
            <div v-if="formState.fileUrl" class="flex items-center gap-2">
              <a :href="formState.fileUrl" target="_blank" rel="noopener noreferrer">
                {{ formState.fileUrl }}
              </a>
              <Button danger size="small" type="link" @click="formState.fileUrl = ''">
                移除
              </Button>
            </div>
            <Upload
              :before-upload="handleFileUpload"
              :disabled="uploading"
              :show-upload-list="false"
            >
              <Button :loading="uploading">上传附件</Button>
            </Upload>
          </div>
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="renewVisible"
      :confirm-loading="renewSaving"
      title="合同续签"
      width="480px"
      @ok="submitRenew"
    >
      <Form :label-col="{ span: 7 }" :wrapper-col="{ span: 15 }">
        <FormItem label="原合同">
          <span>{{ renewTarget?.name }}</span>
        </FormItem>
        <FormItem label="新开始日期">
          <span>
            {{
              renewTarget?.endDate
                ? dayjs(renewTarget.endDate).add(1, 'day').format('YYYY-MM-DD')
                : dayjs().format('YYYY-MM-DD')
            }}
          </span>
        </FormItem>
        <FormItem label="新结束日期" required>
          <DatePicker v-model:value="renewEndDate" style="width: 100%" />
        </FormItem>
        <FormItem label="合同金额">
          <InputNumber v-model:value="renewAmount" :min="0" style="width: 100%" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="terminateVisible"
      :confirm-loading="terminateSaving"
      title="合同终止"
      width="480px"
      @ok="submitTerminate"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="合同">
          <span>{{ terminateTarget?.name }}</span>
        </FormItem>
        <FormItem label="终止原因">
          <Input.TextArea
            v-model:value="terminateRemark"
            :rows="3"
            placeholder="请填写终止原因"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="合同详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="合同名称" :span="2">
          {{ detail.name }}
        </DescriptionsItem>
        <DescriptionsItem label="合同编号">
          {{ detail.contractNo || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="类型">
          {{ typeLabel(CONTRACT_TYPES, detail.contractType) }}
        </DescriptionsItem>
        <DescriptionsItem label="签约对方">
          {{ detail.counterparty || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="金额">
          {{ detail.amount ? `¥${detail.amount}` : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="签订日期">
          {{ fmtDate(detail.signDate) }}
        </DescriptionsItem>
        <DescriptionsItem label="开始日期">
          {{ fmtDate(detail.startDate) }}
        </DescriptionsItem>
        <DescriptionsItem label="结束日期">
          {{ fmtDate(detail.endDate) }}
        </DescriptionsItem>
        <DescriptionsItem label="负责人">
          {{ detail.ownerName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="CONTRACT_STATUS[detail.status ?? 1]?.color">
            {{ CONTRACT_STATUS[detail.status ?? 1]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="附件地址" :span="2">
          <a
            v-if="detail.fileUrl"
            :href="detail.fileUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ detail.fileUrl }}
          </a>
          <span v-else>-</span>
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>
    </Drawer>
  </Page>
</template>
