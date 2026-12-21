<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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
  assignPropertyRepair,
  cancelPropertyRepair,
  completePropertyRepair,
  createPropertyRepair,
  deletePropertyRepair,
  getPropertyOptions,
  getPropertyRepairPage,
  updatePropertyRepair,
} from '#/api/property';

import { fmtDateTime, REPAIR_STATUS, REPAIR_TYPES } from '../shared';

defineOptions({ name: 'PropertyRepair' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Repair[]>([]);
const owners = shallowRef<PropertyApi.Owner[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  repairType: undefined as string | undefined,
});

const columns = [
  { title: '报修单号', dataIndex: 'repairNo', width: 180 },
  { title: '业主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 140 },
  { title: '报修类型', dataIndex: 'repairType', width: 100 },
  { title: '标题', dataIndex: 'title', width: 180, ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '维修人', dataIndex: 'handler', width: 110 },
  { title: '报修时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Repair>({
  ownerId: undefined,
  ownerName: '',
  phone: '',
  buildingName: '',
  roomNo: '',
  repairType: '水电',
  title: '',
  content: '',
  remark: '',
});

const assignVisible = ref(false);
const assignSaving = ref(false);
const assignForm = reactive({ id: 0, handler: '' });

const completeVisible = ref(false);
const completeSaving = ref(false);
const completeForm = reactive({ id: 0, remark: '' });

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyRepairPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const res: any = await getPropertyOptions();
  owners.value = res.owners || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.status = undefined;
  query.repairType = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Repair) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    ownerId: record?.ownerId,
    ownerName: record?.ownerName || '',
    phone: record?.phone || '',
    buildingName: record?.buildingName || '',
    roomNo: record?.roomNo || '',
    repairType: record?.repairType || '水电',
    title: record?.title || '',
    content: record?.content || '',
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

function onOwnerChange(ownerId: number) {
  const owner = owners.value.find((item) => item.id === ownerId);
  if (owner) {
    formState.ownerName = owner.name || '';
    formState.phone = owner.phone || '';
    formState.buildingName = owner.buildingName || '';
    formState.roomNo = owner.roomNo || '';
  }
}

async function submit() {
  if (!formState.title?.trim()) {
    message.warning('请输入报修标题');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyRepair(formState);
    } else {
      await createPropertyRepair(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

function openAssign(record: PropertyApi.Repair) {
  assignForm.id = record.id!;
  assignForm.handler = record.handler || '';
  assignVisible.value = true;
}

async function submitAssign() {
  if (!assignForm.handler?.trim()) {
    message.warning('请填写维修人员');
    return;
  }
  assignSaving.value = true;
  try {
    await assignPropertyRepair(assignForm.id, assignForm.handler);
    message.success('派单成功');
    assignVisible.value = false;
    loadData();
  } finally {
    assignSaving.value = false;
  }
}

function openComplete(record: PropertyApi.Repair) {
  completeForm.id = record.id!;
  completeForm.remark = '';
  completeVisible.value = true;
}

async function submitComplete() {
  completeSaving.value = true;
  try {
    await completePropertyRepair(completeForm.id, completeForm.remark);
    message.success('工单已完成');
    completeVisible.value = false;
    loadData();
  } finally {
    completeSaving.value = false;
  }
}

async function cancel(record: PropertyApi.Repair) {
  await cancelPropertyRepair(record.id!);
  message.success('工单已取消');
  loadData();
}

async function remove(record: PropertyApi.Repair) {
  await deletePropertyRepair(record.id!);
  message.success('删除成功');
  loadData();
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
        placeholder="单号 / 标题 / 业主 / 房号"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.repairType"
        :options="REPAIR_TYPES"
        allow-clear
        placeholder="报修类型"
        style="width: 130px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待派单', value: 0 },
          { label: '处理中', value: 1 },
          { label: '已完成', value: 2 },
          { label: '已取消', value: 3 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增报修</Button>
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
        <template v-if="column.dataIndex === 'roomNo'">
          {{ record.buildingName }} {{ record.roomNo }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="REPAIR_STATUS[record.status]?.color">
            {{ REPAIR_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button
              v-if="record.status === 0 || record.status === 1"
              type="link"
              size="small"
              @click="openAssign(record)"
            >
              派单
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              size="small"
              @click="openComplete(record)"
            >
              完成
            </Button>
            <Popconfirm
              v-if="record.status === 0 || record.status === 1"
              title="确定取消该工单吗？"
              @confirm="cancel(record)"
            >
              <Button type="link" size="small">取消</Button>
            </Popconfirm>
            <Popconfirm title="确定删除该工单吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑报修工单' : '新增报修工单'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="报修业主">
          <Select
            v-model:value="formState.ownerId"
            :options="owners.map((item) => ({ label: `${item.name}（${item.buildingName || ''} ${item.roomNo}）`, value: item.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="请选择报修业主"
            @change="onOwnerChange"
          />
        </FormItem>
        <FormItem label="报修类型">
          <Select v-model:value="formState.repairType" :options="REPAIR_TYPES" />
        </FormItem>
        <FormItem label="报修标题" required>
          <Input v-model:value="formState.title" placeholder="请输入报修标题" />
        </FormItem>
        <FormItem label="报修内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="3"
            placeholder="请描述故障情况"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="assignVisible"
      :confirm-loading="assignSaving"
      title="工单派单"
      width="480px"
      @ok="submitAssign"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="维修人员" required>
          <Input v-model:value="assignForm.handler" placeholder="请输入维修人员" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="completeVisible"
      :confirm-loading="completeSaving"
      title="完成工单"
      width="480px"
      @ok="submitComplete"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="处理说明">
          <Input.TextArea
            v-model:value="completeForm.remark"
            :rows="3"
            placeholder="请输入处理结果"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
