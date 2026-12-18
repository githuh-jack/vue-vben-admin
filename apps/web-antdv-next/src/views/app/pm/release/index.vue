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
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editRelease,
  getProductList,
  getReleaseList,
  removeRelease,
  saveRelease,
} from '#/api/pm';

defineOptions({ name: 'PmRelease' });

const loading = ref(false);
const list = shallowRef<PmApi.Release[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const query = reactive({ productId: undefined as number | undefined });

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Release>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '所属产品', dataIndex: 'productName', width: 160 },
  { title: '发布名称', dataIndex: 'name', width: 200 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '描述', dataIndex: 'description' },
  { title: '创建时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    list.value = (await getReleaseList(query.productId)) ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: PmApi.Release) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: query.productId, name: '', description: '', status: 0 };
  visible.value = true;
}

async function submit() {
  if (!form.value.productId) {
    message.warning('请选择所属产品');
    return;
  }
  if (!form.value.name?.trim()) {
    message.warning('请填写发布名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editRelease({ ...form.value, id: editingId.value });
    } else {
      await saveRelease({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function publish(record: PmApi.Release) {
  await editRelease({ ...record, status: 1 });
  message.success('已发布');
  load();
}

function remove(record: PmApi.Release) {
  Modal.confirm({
    title: `确认删除发布「${record.name}」？`,
    onOk: async () => {
      await removeRelease(record.id!);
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
      <Button type="primary" @click="openSave()">新增发布</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1000 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '已发布' : '未发布' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button v-if="record.status === 0" size="small" type="link" @click="publish(record)">
            发布
          </Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑发布' : '新增发布'"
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
        <FormItem label="发布名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="如 v1.0.0" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '未发布', value: 0 }, { label: '已发布', value: 1 }]"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="3" placeholder="发布内容说明" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
