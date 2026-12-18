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
  editCase,
  executeCase,
  getCasePage,
  getModuleList,
  getProductList,
  removeCase,
  saveCase,
} from '#/api/pm';

defineOptions({ name: 'PmCase' });

const priorityText: Record<number, string> = { 1: 'P1高', 2: 'P2中', 3: 'P3低', 4: 'P4最低' };
const resultMap: Record<string, { color: string; text: string }> = {
  none: { color: 'default', text: '未执行' },
  pass: { color: 'success', text: '通过' },
  fail: { color: 'error', text: '失败' },
  blocked: { color: 'warning', text: '阻塞' },
};

const loading = ref(false);
const list = shallowRef<PmApi.Case[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const moduleList = shallowRef<PmApi.Module[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  moduleId: undefined as number | undefined,
  lastResult: undefined as string | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Case>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '用例标题', dataIndex: 'title', width: 240 },
  { title: '产品', dataIndex: 'productName', width: 120 },
  { title: '模块', dataIndex: 'moduleName', width: 110 },
  { title: '优先级', dataIndex: 'priority', width: 90 },
  { title: '最近结果', dataIndex: 'lastResult', width: 95 },
  { title: '执行人', dataIndex: 'executedByName', width: 95 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getCasePage({ ...query });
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

async function onProductChange(productId?: number) {
  moduleList.value = productId ? ((await getModuleList(productId)) ?? []) : [];
}

function openSave(record?: PmApi.Case) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: undefined, moduleId: undefined, title: '', priority: 2, steps: '', expected: '' };
  visible.value = true;
  onProductChange(form.value.productId);
}

async function submit() {
  if (!form.value.title?.trim()) {
    message.warning('请填写用例标题');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editCase({ ...form.value, id: editingId.value });
    } else {
      await saveCase({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function execute(record: PmApi.Case, result: string) {
  await executeCase(record.id!, result);
  message.success('执行结果已记录');
  load();
}

function remove(record: PmApi.Case) {
  Modal.confirm({
    title: `确认删除用例「${record.title}」？`,
    onOk: async () => {
      await removeCase(record.id!);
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
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="用例标题"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.productId"
        :options="productList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="产品"
        style="width: 160px"
        @change="() => { query.moduleId = undefined; search(); }"
      />
      <Select
        v-model:value="query.moduleId"
        :options="moduleList.map((m) => ({ label: m.name, value: m.id }))"
        allow-clear
        placeholder="模块"
        style="width: 140px"
        @change="search"
      />
      <Select
        v-model:value="query.lastResult"
        :options="[
          { label: '未执行', value: 'none' },
          { label: '通过', value: 'pass' },
          { label: '失败', value: 'fail' },
          { label: '阻塞', value: 'blocked' },
        ]"
        allow-clear
        placeholder="最近结果"
        style="width: 120px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增用例</Button>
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
      :scroll="{ x: 1200 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'priority'">
          {{ priorityText[record.priority] || record.priority }}
        </template>
        <template v-else-if="column.dataIndex === 'lastResult'">
          <Tag :color="resultMap[record.lastResult]?.color || 'default'">
            {{ resultMap[record.lastResult]?.text || record.lastResult }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="execute(record, 'pass')">通过</Button>
          <Button size="small" type="link" @click="execute(record, 'fail')">失败</Button>
          <Button size="small" type="link" @click="execute(record, 'blocked')">阻塞</Button>
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑用例' : '新增用例'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="所属产品">
          <Select
            v-model:value="form.productId"
            :options="productList.map((p) => ({ label: p.name, value: p.id }))"
            allow-clear
            placeholder="选择产品"
            @change="onProductChange"
          />
        </FormItem>
        <FormItem label="所属模块">
          <Select
            v-model:value="form.moduleId"
            :options="moduleList.map((m) => ({ label: m.name, value: m.id }))"
            allow-clear
            placeholder="选择模块"
          />
        </FormItem>
        <FormItem label="用例标题" required>
          <Input v-model:value="form.title" :maxlength="200" placeholder="用例标题" />
        </FormItem>
        <FormItem label="优先级">
          <Select
            v-model:value="form.priority"
            :options="[
              { label: 'P1 高', value: 1 },
              { label: 'P2 中', value: 2 },
              { label: 'P3 低', value: 3 },
              { label: 'P4 最低', value: 4 },
            ]"
          />
        </FormItem>
        <FormItem label="测试步骤">
          <TextArea v-model:value="form.steps" :maxlength="4000" :rows="4" placeholder="1. ...&#10;2. ..." />
        </FormItem>
        <FormItem label="预期结果">
          <TextArea v-model:value="form.expected" :maxlength="2000" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
