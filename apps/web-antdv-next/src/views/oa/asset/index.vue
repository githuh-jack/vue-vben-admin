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
} from 'antdv-next';
import dayjs from 'dayjs';

import type { OaApi } from '#/api/oa';

import {
  createOaAsset,
  deleteOaAsset,
  getOaAssetDetail,
  getOaAssetPage,
  getOaAssetStat,
  oaAssetAction,
  updateOaAsset,
} from '#/api/oa';

import { ASSET_STATUS, fmtDate, fmtDateTime, toDate } from '../shared';

defineOptions({ name: 'OaAsset' });

const loading = ref(false);
const list = shallowRef<OaApi.Asset[]>([]);
const total = ref(0);
const stat = ref<Record<string, number>>({});
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  category: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '资产编号', dataIndex: 'assetNo', width: 180 },
  { title: '资产名称', dataIndex: 'name', width: 200, ellipsis: true },
  { title: '分类', dataIndex: 'category', width: 110 },
  { title: '使用人', dataIndex: 'keeperName', width: 110 },
  { title: '存放位置', dataIndex: 'location', width: 160 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '购入日期', dataIndex: 'purchaseDate', width: 120 },
  { title: '原值', dataIndex: 'price', width: 110 },
  { title: '当前净值', dataIndex: 'netValue', width: 110 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const isEdit = ref(false);
const formState = reactive<OaApi.Asset>({
  name: '',
  category: '',
  spec: '',
  brand: '',
  price: 0,
  usefulLife: 60,
  residualRate: 5,
  deptName: '',
  location: '',
  remark: '',
});
const purchaseDate = ref<any>();
const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入资产名称', trigger: 'blur' }],
};

const detailVisible = ref(false);
const detail = ref<OaApi.Asset>();
const records = shallowRef<OaApi.AssetRecord[]>([]);

const actionVisible = ref(false);
const actionSaving = ref(false);
const actionForm = reactive({
  assetId: 0,
  action: '领用',
  receiver: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaAssetPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadStat() {
  try {
    stat.value = (await getOaAssetStat()) || {};
  } catch {
    // 统计失败不影响列表
  }
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.category = '';
  query.status = undefined;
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
    assetNo: undefined,
    name: '',
    category: '',
    spec: '',
    brand: '',
    price: 0,
    usefulLife: 60,
    residualRate: 5,
    deptName: '',
    location: '',
    remark: '',
  });
  purchaseDate.value = undefined;
  modalVisible.value = true;
}

function openEdit(record: OaApi.Asset) {
  isEdit.value = true;
  Object.assign(formState, record);
  purchaseDate.value = record.purchaseDate
    ? dayjs(record.purchaseDate)
    : undefined;
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  saving.value = true;
  try {
    const payload = {
      ...formState,
      purchaseDate: toDate(purchaseDate.value),
    };
    if (isEdit.value) {
      await updateOaAsset(payload);
    } else {
      await createOaAsset(payload);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
    loadStat();
  } finally {
    saving.value = false;
  }
}

async function openDetail(record: OaApi.Asset) {
  const res: any = await getOaAssetDetail(record.id!);
  detail.value = res.record;
  records.value = res.records || [];
  detailVisible.value = true;
}

function openAction(record: OaApi.Asset) {
  actionForm.assetId = record.id!;
  actionForm.action = '领用';
  actionForm.receiver = record.keeperName || '';
  actionForm.remark = '';
  actionVisible.value = true;
}

async function submitAction() {
  actionSaving.value = true;
  try {
    await oaAssetAction(actionForm);
    message.success('操作成功');
    actionVisible.value = false;
    loadData();
    loadStat();
  } finally {
    actionSaving.value = false;
  }
}

async function remove(record: OaApi.Asset) {
  await deleteOaAsset(record.id!);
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
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">资产总数</div>
        <div class="mt-1 text-2xl font-semibold">{{ stat.total ?? 0 }}</div>
      </div>
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">资产原值</div>
        <div class="mt-1 text-2xl font-semibold">
          ¥{{ stat.originalValue ?? 0 }}
        </div>
      </div>
      <div class="rounded-lg border border-gray-200 bg-white p-4">
        <div class="text-sm text-gray-500">当前净值</div>
        <div class="mt-1 text-2xl font-semibold text-green-600">
          ¥{{ stat.netValue ?? 0 }}
        </div>
      </div>
      <div class="rounded-lg border border-orange-200 bg-orange-50 p-4">
        <div class="text-sm text-orange-600">月折旧额</div>
        <div class="mt-1 text-2xl font-semibold text-orange-600">
          ¥{{ stat.monthlyDepreciation ?? 0 }}
        </div>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="名称 / 编号 / 使用人"
        style="width: 200px"
        @press-enter="search"
      />
      <Input
        v-model:value="query.category"
        allow-clear
        placeholder="资产分类"
        style="width: 150px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '在库', value: 1 },
          { label: '使用中', value: 2 },
          { label: '维修中', value: 3 },
          { label: '已报废', value: 4 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增资产</Button>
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
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="ASSET_STATUS[record.status]?.color">
            {{ ASSET_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'purchaseDate'">
          {{ fmtDate(record.purchaseDate) }}
        </template>
        <template v-else-if="column.dataIndex === 'price'">
          {{ record.price ? `¥${record.price}` : '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'netValue'">
          {{ record.netValue != null ? `¥${record.netValue}` : '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openEdit(record)">
              编辑
            </Button>
            <Button type="link" size="small" @click="openAction(record)">
              业务操作
            </Button>
            <Popconfirm title="确定删除该资产吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑资产' : '新增资产'"
      width="680px"
      @ok="submit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 4 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 20 }"
      >
        <FormItem label="资产名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入资产名称" />
        </FormItem>
        <FormItem label="资产编号">
          <Input
            v-model:value="formState.assetNo"
            placeholder="留空则自动生成"
          />
        </FormItem>
        <FormItem label="分类">
          <Input v-model:value="formState.category" placeholder="如：电子设备" />
        </FormItem>
        <FormItem label="规格">
          <Input v-model:value="formState.spec" placeholder="请输入规格" />
        </FormItem>
        <FormItem label="品牌">
          <Input v-model:value="formState.brand" placeholder="请输入品牌" />
        </FormItem>
        <FormItem label="购入日期">
          <DatePicker v-model:value="purchaseDate" style="width: 100%" />
        </FormItem>
        <FormItem label="资产价值">
          <InputNumber
            v-model:value="formState.price"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="使用月数">
          <InputNumber
            v-model:value="formState.usefulLife"
            :min="1"
            addon-after="个月"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="残值率">
          <InputNumber
            v-model:value="formState.residualRate"
            :max="100"
            :min="0"
            addon-after="%"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="使用部门">
          <Input v-model:value="formState.deptName" placeholder="请输入部门" />
        </FormItem>
        <FormItem label="存放位置">
          <Input
            v-model:value="formState.location"
            placeholder="请输入存放位置"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="actionVisible"
      :confirm-loading="actionSaving"
      title="资产操作"
      width="520px"
      @ok="submitAction"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="操作类型">
          <Select
            v-model:value="actionForm.action"
            :options="[
              { label: '领用', value: '领用' },
              { label: '借用', value: '借用' },
              { label: '归还', value: '归还' },
              { label: '维修', value: '维修' },
              { label: '报废', value: '报废' },
              { label: '盘点', value: '盘点' },
            ]"
          />
        </FormItem>
        <FormItem label="使用人">
          <Input
            v-model:value="actionForm.receiver"
            placeholder="领用/借用时填写使用人"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="actionForm.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="资产详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="资产编号">
          {{ detail.assetNo }}
        </DescriptionsItem>
        <DescriptionsItem label="资产名称">
          {{ detail.name }}
        </DescriptionsItem>
        <DescriptionsItem label="分类">
          {{ detail.category || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="品牌">
          {{ detail.brand || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="规格">
          {{ detail.spec || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="价值">
          {{ detail.price ? `¥${detail.price}` : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="当前净值">
          {{ detail.netValue != null ? `¥${detail.netValue}` : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="使用月数">
          {{ detail.usefulLife ?? 60 }} 个月
        </DescriptionsItem>
        <DescriptionsItem label="残值率">
          {{ detail.residualRate ?? 5 }}%
        </DescriptionsItem>
        <DescriptionsItem label="月折旧额">
          {{ detail.monthlyDepreciation != null ? `¥${detail.monthlyDepreciation}` : '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="使用人">
          {{ detail.keeperName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="存放位置">
          {{ detail.location || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="ASSET_STATUS[detail.status ?? 1]?.color">
            {{ ASSET_STATUS[detail.status ?? 1]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="购入日期">
          {{ fmtDate(detail.purchaseDate) }}
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div class="mt-6">
        <div class="mb-3 font-medium">操作记录</div>
        <div v-if="records.length === 0" class="text-sm text-gray-400">
          暂无操作记录
        </div>
        <div
          v-for="record in records"
          :key="record.id"
          class="mb-3 rounded border border-gray-200 p-3"
        >
          <div class="flex items-center gap-2">
            <Tag>{{ record.action }}</Tag>
            <span>{{ record.operatorName }}</span>
            <span v-if="record.receiver">使用人：{{ record.receiver }}</span>
          </div>
          <div v-if="record.remark" class="mt-1 text-sm text-gray-600">
            {{ record.remark }}
          </div>
          <div class="mt-1 text-xs text-gray-400">
            {{ fmtDateTime(record.actionTime) }}
          </div>
        </div>
      </div>
    </Drawer>
  </Page>
</template>
