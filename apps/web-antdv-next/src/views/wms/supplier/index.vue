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

import type { WmsApi } from '#/api/wms';

import {
  createWmsSupplier,
  deleteWmsSupplier,
  getWmsSupplierPage,
  updateWmsSupplier,
} from '#/api/wms';

defineOptions({ name: 'WmsSupplier' });

const loading = ref(false);
const list = shallowRef<WmsApi.Supplier[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '供应商编码', dataIndex: 'code', width: 140 },
  { title: '供应商名称', dataIndex: 'name', width: 220, ellipsis: true },
  { title: '联系人', dataIndex: 'contact', width: 120 },
  { title: '联系电话', dataIndex: 'phone', width: 150 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<WmsApi.Supplier>({
  code: '',
  name: '',
  contact: '',
  phone: '',
  address: '',
  status: 1,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getWmsSupplierPage({ ...query });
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
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: WmsApi.Supplier) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    code: record?.code || '',
    name: record?.name || '',
    contact: record?.contact || '',
    phone: record?.phone || '',
    address: record?.address || '',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入供应商名称');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateWmsSupplier(formState);
    } else {
      await createWmsSupplier(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: WmsApi.Supplier) {
  await deleteWmsSupplier(record.id!);
  message.success('删除成功');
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
        placeholder="名称 / 编码 / 联系人"
        style="width: 220px"
        @press-enter="search"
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
      <Button type="primary" @click="openForm()">新增供应商</Button>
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
      :scroll="{ x: 1000 }"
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
            <Button type="link" size="small" @click="openForm(record)">
              编辑
            </Button>
            <Popconfirm title="确定删除该供应商吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑供应商' : '新增供应商'"
      width="600px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="供应商编码">
          <Input v-model:value="formState.code" placeholder="如 GYS001" />
        </FormItem>
        <FormItem label="供应商名称" required>
          <Input v-model:value="formState.name" placeholder="请输入供应商名称" />
        </FormItem>
        <FormItem label="联系人">
          <Input v-model:value="formState.contact" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" />
        </FormItem>
        <FormItem label="地址">
          <Input v-model:value="formState.address" />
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
