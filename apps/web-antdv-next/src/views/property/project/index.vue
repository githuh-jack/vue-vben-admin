<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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

import type { PropertyApi } from '#/api/property';

import {
  createPropertyProject,
  deletePropertyProject,
  getPropertyProjectDetail,
  getPropertyProjectPage,
  updatePropertyProject,
} from '#/api/property';

import { PROJECT_TYPES } from '../shared';

defineOptions({ name: 'PropertyProject' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Project[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectType: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '项目编码', dataIndex: 'code', width: 110 },
  { title: '项目名称', dataIndex: 'name', width: 180 },
  { title: '项目业态', dataIndex: 'projectType', width: 110 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
  { title: '负责人', dataIndex: 'manager', width: 110 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '建筑面积(㎡)', dataIndex: 'area', width: 120 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Project>({
  code: '',
  name: '',
  projectType: '住宅小区',
  address: '',
  manager: '',
  phone: '',
  area: 0,
  status: 1,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyProjectPage({ ...query });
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
  query.projectType = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Project) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    code: record?.code || '',
    name: record?.name || '',
    projectType: record?.projectType || '住宅小区',
    address: record?.address || '',
    manager: record?.manager || '',
    phone: record?.phone || '',
    area: Number(record?.area ?? 0),
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入项目名称');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyProject(formState);
    } else {
      await createPropertyProject(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: PropertyApi.Project) {
  await deletePropertyProject(record.id!);
  message.success('删除成功');
  loadData();
}

const detailVisible = ref(false);
const detailData = ref<Record<string, any>>({});

async function openDetail(record: PropertyApi.Project) {
  detailData.value = (await getPropertyProjectDetail(record.id!)) || {};
  detailVisible.value = true;
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="名称 / 编码 / 地址 / 负责人"
        style="width: 230px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.projectType"
        :options="PROJECT_TYPES"
        allow-clear
        placeholder="项目业态"
        style="width: 130px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '启用', value: 1 },
          { label: '停用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 110px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增项目</Button>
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
      :scroll="{ x: 1150 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'projectType'">
          <Tag :color="record.projectType === '写字楼' ? 'blue' : 'green'">
            {{ record.projectType }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该项目吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑物业项目' : '新增物业项目'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="项目名称" required>
          <Input v-model:value="formState.name" placeholder="如：幸福里小区 / 幸福中心写字楼" />
        </FormItem>
        <FormItem label="项目编码">
          <Input v-model:value="formState.code" placeholder="如：XM001" />
        </FormItem>
        <FormItem label="项目业态">
          <Select v-model:value="formState.projectType" :options="PROJECT_TYPES" />
        </FormItem>
        <FormItem label="项目地址">
          <Input v-model:value="formState.address" placeholder="请输入项目地址" />
        </FormItem>
        <FormItem label="负责人">
          <Input v-model:value="formState.manager" placeholder="请输入负责人" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="建筑面积(㎡)">
          <InputNumber
            v-model:value="formState.area"
            :min="0"
            :precision="2"
            style="width: 100%"
          />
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

    <Drawer v-model:open="detailVisible" title="项目档案" width="760">
      <template v-if="detailData.record">
        <Descriptions bordered :column="2" size="small">
          <DescriptionsItem label="项目名称">
            {{ detailData.record.name }}
          </DescriptionsItem>
          <DescriptionsItem label="项目编码">
            {{ detailData.record.code || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="项目业态">
            {{ detailData.record.projectType || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="负责人">
            {{ detailData.record.manager || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="联系电话">
            {{ detailData.record.phone || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="建筑面积">
            {{ detailData.record.area ? `${detailData.record.area} ㎡` : '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="地址" :span="2">
            {{ detailData.record.address || '-' }}
          </DescriptionsItem>
        </Descriptions>

        <div class="mt-4 grid grid-cols-3 gap-3">
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-sm text-gray-500">房屋总数</div>
            <div class="mt-1 text-xl font-semibold">{{ detailData.roomCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-sm text-gray-500">已入住</div>
            <div class="mt-1 text-xl font-semibold text-green-600">
              {{ detailData.occupiedCount ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-sm text-gray-500">业主数</div>
            <div class="mt-1 text-xl font-semibold">{{ detailData.ownerCount ?? 0 }}</div>
          </div>
        </div>

        <div class="mt-4 mb-2 font-medium">楼栋列表</div>
        <Table
          :columns="[
            { title: '楼栋名称', dataIndex: 'name', width: 160 },
            { title: '编码', dataIndex: 'code', width: 110 },
            { title: '类型', dataIndex: 'buildingType', width: 100 },
            { title: '楼层数', dataIndex: 'floorCount', width: 90 },
            { title: '状态', dataIndex: 'status', width: 90 },
          ]"
          :data-source="detailData.buildings || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </Tag>
            </template>
          </template>
        </Table>
      </template>
    </Drawer>
  </Page>
</template>
