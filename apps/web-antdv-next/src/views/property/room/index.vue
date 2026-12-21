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
  createPropertyRoom,
  deletePropertyRoom,
  getPropertyOptions,
  getPropertyRoomDetail,
  getPropertyRoomPage,
  updatePropertyRoom,
} from '#/api/property';

import { FEE_STATUS, fmtDateTime, money, ROOM_STATUS, ROOM_TYPES } from '../shared';

defineOptions({ name: 'PropertyRoom' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Room[]>([]);
const buildings = shallowRef<PropertyApi.Building[]>([]);
const owners = shallowRef<PropertyApi.Owner[]>([]);
const projects = shallowRef<PropertyApi.Project[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  buildingId: undefined as number | undefined,
  projectName: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '所属项目', dataIndex: 'projectName', width: 160 },
  { title: '所属楼栋', dataIndex: 'buildingName', width: 130 },
  { title: '房号', dataIndex: 'roomNo', width: 100 },
  { title: '楼层', dataIndex: 'floor', width: 80 },
  { title: '面积(㎡)', dataIndex: 'area', width: 100 },
  { title: '房屋类型', dataIndex: 'roomType', width: 110 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '业主', dataIndex: 'ownerName', width: 120 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Room>({
  buildingId: undefined,
  roomNo: '',
  floor: 1,
  area: 0,
  roomType: '住宅',
  status: 1,
  ownerId: undefined,
  ownerName: '',
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyRoomPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const res: any = await getPropertyOptions();
  buildings.value = res.buildings || [];
  owners.value = res.owners || [];
  projects.value = res.projects || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.buildingId = undefined;
  query.projectName = undefined;
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Room) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    buildingId: record?.buildingId,
    projectName: record?.projectName || '',
    roomNo: record?.roomNo || '',
    floor: record?.floor ?? 1,
    area: record?.area ?? 0,
    roomType: record?.roomType || '住宅',
    status: record?.status ?? 1,
    ownerId: record?.ownerId,
    ownerName: record?.ownerName || '',
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

function onOwnerChange(ownerId: number) {
  const owner = owners.value.find((item) => item.id === ownerId);
  if (owner) {
    formState.ownerName = owner.name || '';
  }
}

async function submit() {
  if (!formState.buildingId) {
    message.warning('请选择所属楼栋');
    return;
  }
  if (!formState.roomNo?.trim()) {
    message.warning('请输入房号');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyRoom(formState);
    } else {
      await createPropertyRoom(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: PropertyApi.Room) {
  await deletePropertyRoom(record.id!);
  message.success('删除成功');
  loadData();
}

const detailVisible = ref(false);
const detailData = ref<Record<string, any>>({});

async function openDetail(record: PropertyApi.Room) {
  detailData.value = (await getPropertyRoomDetail(record.id!)) || {};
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
        placeholder="房号 / 业主 / 楼栋 / 项目"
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
        v-model:value="query.buildingId"
        :options="buildings.map((item) => ({ label: item.name, value: item.id }))"
        allow-clear
        placeholder="所属楼栋"
        style="width: 140px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '空置', value: 1 },
          { label: '已入住', value: 2 },
          { label: '维修中', value: 3 },
        ]"
        allow-clear
        placeholder="房屋状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增房屋</Button>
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
          <Tag :color="ROOM_STATUS[record.status]?.color">
            {{ ROOM_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该房屋吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑房屋' : '新增房屋'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="所属楼栋" required>
          <Select
            v-model:value="formState.buildingId"
            :options="buildings.map((item) => ({ label: item.name, value: item.id }))"
            placeholder="请选择楼栋"
          />
        </FormItem>
        <FormItem label="房号" required>
          <Input v-model:value="formState.roomNo" placeholder="如：101" />
        </FormItem>
        <FormItem label="楼层">
          <InputNumber v-model:value="formState.floor" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="面积(㎡)">
          <InputNumber
            v-model:value="formState.area"
            :min="0"
            :precision="2"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="房屋类型">
          <Select v-model:value="formState.roomType" :options="ROOM_TYPES" />
        </FormItem>
        <FormItem label="房屋状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '空置', value: 1 },
              { label: '已入住', value: 2 },
              { label: '维修中', value: 3 },
            ]"
          />
        </FormItem>
        <FormItem label="业主">
          <Select
            v-model:value="formState.ownerId"
            :options="owners.map((item) => ({ label: item.name, value: item.id }))"
            allow-clear
            placeholder="请选择业主"
            @change="onOwnerChange"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="房屋档案" width="760">
      <template v-if="detailData.record">
        <Descriptions bordered :column="2" size="small">
          <DescriptionsItem label="所属项目">
            {{ detailData.record.projectName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="所属楼栋">
            {{ detailData.record.buildingName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="房号">
            {{ detailData.record.roomNo }}
          </DescriptionsItem>
          <DescriptionsItem label="楼层">
            {{ detailData.record.floor ?? '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="面积">
            {{ detailData.record.area ? `${detailData.record.area} ㎡` : '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="房屋类型">
            {{ detailData.record.roomType || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="状态">
            <Tag :color="ROOM_STATUS[detailData.record.status]?.color">
              {{ ROOM_STATUS[detailData.record.status]?.label }}
            </Tag>
          </DescriptionsItem>
          <DescriptionsItem label="业主">
            {{ detailData.record.ownerName || '-' }}
          </DescriptionsItem>
        </Descriptions>

        <div class="mt-4 mb-2 font-medium">业主信息</div>
        <Table
          :columns="[
            { title: '姓名', dataIndex: 'name', width: 110 },
            { title: '电话', dataIndex: 'phone', width: 130 },
            { title: '身份', dataIndex: 'ownerType', width: 90 },
          ]"
          :data-source="detailData.owners || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        />

        <div class="mt-4 mb-2 font-medium">账单记录</div>
        <Table
          :columns="[
            { title: '账单号', dataIndex: 'billNo', width: 170 },
            { title: '类型', dataIndex: 'feeType', width: 90 },
            { title: '金额', dataIndex: 'amount', width: 100 },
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
