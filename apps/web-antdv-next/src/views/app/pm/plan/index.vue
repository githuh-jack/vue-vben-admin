<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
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
  editPlan,
  getPlanList,
  getProductList,
  removePlan,
  savePlan,
} from '#/api/pm';

defineOptions({ name: 'PmPlan' });

const planStatusMap: Record<number, { color: string; text: string }> = {
  1: { color: 'default', text: '未开始' },
  2: { color: 'processing', text: '进行中' },
  3: { color: 'success', text: '已结束' },
};

const loading = ref(false);
const list = shallowRef<PmApi.Plan[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const query = reactive({ productId: undefined as number | undefined });

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Plan>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '所属产品', dataIndex: 'productName', width: 150 },
  { title: '计划标题', dataIndex: 'title', width: 200 },
  { title: '开始日期', dataIndex: 'startDate', width: 110 },
  { title: '结束日期', dataIndex: 'endDate', width: 110 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '描述', dataIndex: 'description' },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    list.value = (await getPlanList(query.productId)) ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: PmApi.Plan) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: query.productId, title: '', description: '', startDate: '', endDate: '', status: 1 };
  visible.value = true;
}

async function submit() {
  if (!form.value.productId) {
    message.warning('请选择所属产品');
    return;
  }
  if (!form.value.title?.trim()) {
    message.warning('请填写计划标题');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editPlan({ ...form.value, id: editingId.value });
    } else {
      await savePlan({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Plan) {
  Modal.confirm({
    title: `确认删除计划「${record.title}」？`,
    onOk: async () => {
      await removePlan(record.id!);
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
      <Button type="primary" @click="openSave()">新增计划</Button>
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
          <Tag :color="planStatusMap[record.status]?.color || 'default'">
            {{ planStatusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑计划' : '新增计划'"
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
        <FormItem label="计划标题" required>
          <Input v-model:value="form.title" :maxlength="100" placeholder="计划标题" />
        </FormItem>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="开始日期">
            <DatePicker
              v-model:value="form.startDate"
              style="width: 100%"
              value-format="YYYY-MM-DD"
            />
          </FormItem>
          <FormItem class="flex-1" label="结束日期">
            <DatePicker
              v-model:value="form.endDate"
              style="width: 100%"
              value-format="YYYY-MM-DD"
            />
          </FormItem>
        </div>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[
              { label: '未开始', value: 1 },
              { label: '进行中', value: 2 },
              { label: '已结束', value: 3 },
            ]"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
