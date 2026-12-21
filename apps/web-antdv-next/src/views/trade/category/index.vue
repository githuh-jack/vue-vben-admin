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

import type { TradeApi } from '#/api/trade';

import {
  createTradeCategory,
  deleteTradeCategory,
  getTradeCategoryPage,
  updateTradeCategory,
} from '#/api/trade';

defineOptions({ name: 'TradeCategory' });

const loading = ref(false);
const list = shallowRef<TradeApi.Category[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
});

const columns = [
  { title: '分类名称', dataIndex: 'name', width: 200 },
  { title: '排序', dataIndex: 'sort', width: 90 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<TradeApi.Category>({
  name: '',
  sort: 0,
  status: 1,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getTradeCategoryPage({ ...query });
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
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: TradeApi.Category) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    sort: record?.sort ?? 0,
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入分类名称');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateTradeCategory(formState);
    } else {
      await createTradeCategory(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: TradeApi.Category) {
  try {
    await deleteTradeCategory(record.id!);
    message.success('删除成功');
    loadData();
  } catch {
    // 接口错误已由请求层统一提示
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="分类名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增分类</Button>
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
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'remark'">
          {{ record.remark || '-' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该分类吗？" @confirm="remove(record)">
              <Button danger type="link" size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑分类' : '新增分类'"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="分类名称" required>
          <Input v-model:value="formState.name" placeholder="请输入分类名称" />
        </FormItem>
        <FormItem label="排序">
          <InputNumber v-model:value="formState.sort" :min="0" style="width: 100%" />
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
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
