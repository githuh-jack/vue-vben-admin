<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Table,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editProduct,
  getProgramList,
  getProductPage,
  getUserList,
  removeProduct,
  saveProduct,
} from '#/api/pm';

defineOptions({ name: 'PmProduct' });

const loading = ref(false);
const list = shallowRef<PmApi.Product[]>([]);
const programList = shallowRef<PmApi.Program[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  programId: undefined as number | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Product>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '产品名称', dataIndex: 'name', width: 200 },
  { title: '所属项目集', dataIndex: 'programName', width: 170 },
  { title: '负责人', dataIndex: 'ownerName', width: 110 },
  { title: '描述', dataIndex: 'description' },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getProductPage({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  load();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  load();
}

function openSave(record?: PmApi.Product) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { name: '', programId: undefined, ownerId: undefined, description: '' };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim()) {
    message.warning('请填写产品名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editProduct({ ...form.value, id: editingId.value });
    } else {
      await saveProduct({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Product) {
  Modal.confirm({
    title: `确认删除产品「${record.name}」？`,
    onOk: async () => {
      await removeProduct(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProgramList().then((res) => (programList.value = res ?? []));
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="产品名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.programId"
        :options="programList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="所属项目集"
        style="width: 180px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增产品</Button>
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
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 900 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑产品' : '新增产品'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="产品名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="产品名称" />
        </FormItem>
        <FormItem label="所属项目集">
          <Select
            v-model:value="form.programId"
            :options="programList.map((p) => ({ label: p.name, value: p.id }))"
            allow-clear
            placeholder="关联项目集"
          />
        </FormItem>
        <FormItem label="负责人">
          <Select
            v-model:value="form.ownerId"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="选择负责人"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
