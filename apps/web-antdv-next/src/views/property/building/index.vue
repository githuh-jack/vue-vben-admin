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
  createPropertyBuilding,
  deletePropertyBuilding,
  getPropertyBuildingPage,
  getPropertyOptions,
  updatePropertyBuilding,
} from '#/api/property';

import { BUILDING_TYPES } from '../shared';

defineOptions({ name: 'PropertyBuilding' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Building[]>([]);
const projects = shallowRef<PropertyApi.Project[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectId: undefined as number | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '所属项目', dataIndex: 'projectName', width: 160 },
  { title: '楼栋类型', dataIndex: 'buildingType', width: 100 },
  { title: '楼栋编码', dataIndex: 'code', width: 100 },
  { title: '楼栋名称', dataIndex: 'name', width: 140 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
  { title: '楼层数', dataIndex: 'floors', width: 90 },
  { title: '单元数', dataIndex: 'units', width: 90 },
  { title: '负责人', dataIndex: 'manager', width: 110 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Building>({
  projectId: undefined,
  projectName: '',
  buildingType: '住宅',
  code: '',
  name: '',
  address: '',
  floors: 0,
  units: 0,
  manager: '',
  phone: '',
  status: 1,
  remark: '',
});

async function loadOptions() {
  const res: any = await getPropertyOptions();
  projects.value = res.projects || [];
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyBuildingPage({ ...query });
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
  query.projectId = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Building) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    projectId: record?.projectId,
    projectName: record?.projectName || '',
    buildingType: record?.buildingType || '住宅',
    code: record?.code || '',
    name: record?.name || '',
    address: record?.address || '',
    floors: record?.floors ?? 0,
    units: record?.units ?? 0,
    manager: record?.manager || '',
    phone: record?.phone || '',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入楼栋名称');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyBuilding(formState);
    } else {
      await createPropertyBuilding(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: PropertyApi.Building) {
  await deletePropertyBuilding(record.id!);
  message.success('删除成功');
  loadData();
}

function onProjectChange(projectId: number) {
  const project = projects.value.find((item) => item.id === projectId);
  formState.projectName = project?.name || '';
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
        placeholder="名称 / 编码 / 地址"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.projectId"
        :options="projects.map((item) => ({ label: item.name, value: item.id }))"
        allow-clear
        placeholder="所属项目"
        style="width: 160px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '启用', value: 1 },
          { label: '停用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增楼栋</Button>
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
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该楼栋吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑楼栋' : '新增楼栋'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="所属项目">
          <Select
            v-model:value="formState.projectId"
            :options="projects.map((item) => ({ label: `${item.name}（${item.projectType}）`, value: item.id }))"
            allow-clear
            placeholder="请选择物业项目"
            @change="onProjectChange"
          />
        </FormItem>
        <FormItem label="楼栋类型">
          <Select v-model:value="formState.buildingType" :options="BUILDING_TYPES" />
        </FormItem>
        <FormItem label="楼栋名称" required>
          <Input v-model:value="formState.name" placeholder="如：A栋" />
        </FormItem>
        <FormItem label="楼栋编码">
          <Input v-model:value="formState.code" placeholder="如：A" />
        </FormItem>
        <FormItem label="地址">
          <Input v-model:value="formState.address" placeholder="请输入楼栋地址" />
        </FormItem>
        <FormItem label="楼层数">
          <InputNumber v-model:value="formState.floors" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="单元数">
          <InputNumber v-model:value="formState.units" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="负责人">
          <Input v-model:value="formState.manager" placeholder="请输入负责人" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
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
