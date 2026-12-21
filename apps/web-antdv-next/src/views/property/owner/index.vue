<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Drawer,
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

import type { PropertyApi } from '#/api/property';

import {
  createPropertyOwner,
  deletePropertyOwner,
  getPropertyOptions,
  getPropertyOwnerDetail,
  getPropertyOwnerPage,
  updatePropertyOwner,
} from '#/api/property';

import { FEE_STATUS, fmtDateTime, money, OWNER_TYPES } from '../shared';

defineOptions({ name: 'PropertyOwner' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Owner[]>([]);
const buildings = shallowRef<PropertyApi.Building[]>([]);
const rooms = shallowRef<PropertyApi.Room[]>([]);
const projects = shallowRef<PropertyApi.Project[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectName: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '姓名/联系人', dataIndex: 'name', width: 120 },
  { title: '企业名称', dataIndex: 'company', width: 160 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '证件号码', dataIndex: 'idCard', width: 180 },
  { title: '所属项目', dataIndex: 'projectName', width: 160 },
  { title: '所属楼栋', dataIndex: 'buildingName', width: 120 },
  { title: '房号', dataIndex: 'roomNo', width: 90 },
  { title: '身份', dataIndex: 'ownerType', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Owner>({
  name: '',
  phone: '',
  idCard: '',
  buildingId: undefined,
  projectName: '',
  company: '',
  roomNo: '',
  ownerType: '业主',
  status: 1,
  remark: '',
});

const roomOptions = computed(() =>
  rooms.value
    .filter((item) => !formState.buildingId || item.buildingId === formState.buildingId)
    .map((item) => ({
      label: `${item.buildingName || ''} ${item.roomNo}`,
      value: item.roomNo,
    })),
);

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyOwnerPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const res: any = await getPropertyOptions();
  buildings.value = res.buildings || [];
  rooms.value = res.rooms || [];
  projects.value = res.projects || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.projectName = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Owner) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    phone: record?.phone || '',
    idCard: record?.idCard || '',
    buildingId: record?.buildingId,
    projectName: record?.projectName || '',
    company: record?.company || '',
    roomNo: record?.roomNo || '',
    ownerType: record?.ownerType || '业主',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入业主姓名');
    return;
  }
  if (!formState.phone?.trim()) {
    message.warning('请输入联系电话');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyOwner(formState);
    } else {
      await createPropertyOwner(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: PropertyApi.Owner) {
  await deletePropertyOwner(record.id!);
  message.success('删除成功');
  loadData();
}

const detailVisible = ref(false);
const detailData = ref<Record<string, any>>({});

async function openDetail(record: PropertyApi.Owner) {
  detailData.value = (await getPropertyOwnerDetail(record.id!)) || {};
  detailVisible.value = true;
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
        placeholder="姓名 / 企业 / 电话 / 房号"
        style="width: 200px"
        @press-enter="search"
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
          { label: '正常', value: 1 },
          { label: '停用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增业主</Button>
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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '正常' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该业主吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑业主' : '新增业主'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="业主姓名" required>
          <Input v-model:value="formState.name" placeholder="请输入业主/联系人姓名" />
        </FormItem>
        <FormItem label="企业名称">
          <Input v-model:value="formState.company" placeholder="写字楼租户/企业业主填写" />
        </FormItem>
        <FormItem label="联系电话" required>
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="证件号码">
          <Input v-model:value="formState.idCard" placeholder="请输入证件号码" />
        </FormItem>
        <FormItem label="所属楼栋">
          <Select
            v-model:value="formState.buildingId"
            :options="buildings.map((item) => ({ label: `${item.name}${item.projectName ? '（' + item.projectName + '）' : ''}`, value: item.id }))"
            allow-clear
            placeholder="请选择楼栋"
          />
        </FormItem>
        <FormItem label="房号">
          <Select
            v-model:value="formState.roomNo"
            :options="roomOptions"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="请选择房号"
          />
        </FormItem>
        <FormItem label="身份">
          <Select v-model:value="formState.ownerType" :options="OWNER_TYPES" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '正常', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="业主档案" width="760">
      <template v-if="detailData.record">
        <Descriptions bordered :column="2" size="small">
          <DescriptionsItem label="业主姓名">
            {{ detailData.record.name }}
          </DescriptionsItem>
          <DescriptionsItem label="企业名称">
            {{ detailData.record.company || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="联系电话">
            {{ detailData.record.phone || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="证件号码">
            {{ detailData.record.idCard || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="所属项目">
            {{ detailData.record.projectName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="所属楼栋">
            {{ detailData.record.buildingName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="房号">
            {{ detailData.record.roomNo || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="身份">
            {{ detailData.record.ownerType || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="状态">
            <Tag :color="detailData.record.status === 1 ? 'green' : 'default'">
              {{ detailData.record.status === 1 ? '正常' : '停用' }}
            </Tag>
          </DescriptionsItem>
          <DescriptionsItem label="备注">
            {{ detailData.record.remark || '-' }}
          </DescriptionsItem>
        </Descriptions>

        <div class="mt-4 mb-2 font-medium">账单记录</div>
        <Table
          :columns="[
            { title: '账单号', dataIndex: 'billNo', width: 170 },
            { title: '类型', dataIndex: 'feeType', width: 90 },
            { title: '金额', dataIndex: 'amount', width: 100 },
            { title: '账期', dataIndex: 'period', width: 90 },
            { title: '状态', dataIndex: 'status', width: 90 },
          ]"
          :data-source="detailData.fees || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'amount'">
              {{ money(record.amount) }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="FEE_STATUS[record.status]?.color">
                {{ FEE_STATUS[record.status]?.label }}
              </Tag>
            </template>
          </template>
        </Table>

        <div class="mt-4 mb-2 font-medium">报修记录</div>
        <Table
          :columns="[
            { title: '报修单号', dataIndex: 'repairNo', width: 170 },
            { title: '标题', dataIndex: 'title', ellipsis: true },
            { title: '时间', dataIndex: 'sys001', width: 150 },
          ]"
          :data-source="detailData.repairs || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'sys001'">
              {{ fmtDateTime(record.sys001) }}
            </template>
          </template>
        </Table>
      </template>
    </Drawer>
  </Page>
</template>
