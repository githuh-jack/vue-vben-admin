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

import type { TradeApi } from '#/api/trade';

import {
  createTradeCustomer,
  deleteTradeCustomer,
  getTradeCustomerPage,
  updateTradeCustomer,
} from '#/api/trade';

import { money } from '../shared';

defineOptions({ name: 'TradeCustomer' });

const loading = ref(false);
const list = shallowRef<TradeApi.Customer[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '买家姓名', dataIndex: 'name', width: 120 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '默认收货地址', dataIndex: 'address', ellipsis: true },
  { title: '已支付订单', dataIndex: 'orderCount', width: 120 },
  { title: '累计消费', dataIndex: 'totalSpent', width: 130 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<TradeApi.Customer>({
  name: '',
  phone: '',
  address: '',
  status: 1,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getTradeCustomerPage({ ...query });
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

function openForm(record?: TradeApi.Customer) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    phone: record?.phone || '',
    address: record?.address || '',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入买家姓名');
    return;
  }
  if (!formState.phone?.trim()) {
    message.warning('请输入联系电话');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateTradeCustomer(formState);
    } else {
      await createTradeCustomer(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function remove(record: TradeApi.Customer) {
  try {
    await deleteTradeCustomer(record.id!);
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
        placeholder="姓名 / 电话"
        style="width: 200px"
        @press-enter="search"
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
      <Button type="primary" @click="openForm()">新增买家</Button>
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
      :scroll="{ x: 1050 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'address'">
          {{ record.address || '-' }}
        </template>
        <template v-else-if="column.dataIndex === 'totalSpent'">
          <b>{{ money(record.totalSpent) }}</b>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '正常' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该买家吗？" @confirm="remove(record)">
              <Button danger type="link" size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑买家' : '新增买家'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="买家姓名" required>
          <Input v-model:value="formState.name" placeholder="请输入买家姓名" />
        </FormItem>
        <FormItem label="联系电话" required>
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="收货地址">
          <Input.TextArea
            v-model:value="formState.address"
            :rows="2"
            placeholder="默认收货地址，下单时自动带出"
          />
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
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
