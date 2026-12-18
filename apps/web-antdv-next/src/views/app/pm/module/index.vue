<script setup lang="ts">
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
  Select,
  Table,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editModule,
  getModuleList,
  getProductList,
  removeModule,
  saveModule,
} from '#/api/pm';

defineOptions({ name: 'PmModule' });

const loading = ref(false);
const list = shallowRef<PmApi.Module[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const query = reactive({ productId: undefined as number | undefined });

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Module>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '所属产品', dataIndex: 'productName', width: 160 },
  { title: '模块名称', dataIndex: 'name', width: 200 },
  { title: '上级模块ID', dataIndex: 'parentId', width: 110 },
  { title: '排序', dataIndex: 'sort', width: 80 },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    list.value = (await getModuleList(query.productId)) ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: PmApi.Module) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: query.productId, name: '', parentId: 0, sort: 0 };
  visible.value = true;
}

async function submit() {
  if (!form.value.productId) {
    message.warning('请选择所属产品');
    return;
  }
  if (!form.value.name?.trim()) {
    message.warning('请填写模块名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editModule({ ...form.value, id: editingId.value });
    } else {
      await saveModule({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Module) {
  Modal.confirm({
    title: `确认删除模块「${record.name}」？`,
    onOk: async () => {
      await removeModule(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProductList().then((res) => (productList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="query.productId"
        :options="productList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="按产品筛选"
        style="width: 200px"
        @change="load"
      />
      <Button type="primary" @click="openSave()">新增模块</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      size="middle"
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
      :title="editingId ? '编辑模块' : '新增模块'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="所属产品" required>
          <Select
            v-model:value="form.productId"
            :options="productList.map((p) => ({ label: p.name, value: p.id }))"
            placeholder="选择产品"
          />
        </FormItem>
        <FormItem label="模块名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="模块名称" />
        </FormItem>
        <FormItem label="上级模块(0=顶级)">
          <InputNumber v-model:value="form.parentId" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="排序">
          <InputNumber v-model:value="form.sort" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
