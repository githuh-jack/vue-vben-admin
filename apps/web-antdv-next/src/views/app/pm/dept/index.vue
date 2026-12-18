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
import { editDept, getDeptList, removeDept, saveDept } from '#/api/pm';

defineOptions({ name: 'PmDept' });

const loading = ref(false);
const list = shallowRef<PmApi.Dept[]>([]);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Dept>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '部门名称', dataIndex: 'deptName', width: 180 },
  { title: '上级ID', dataIndex: 'parentId', width: 90 },
  { title: '负责人', dataIndex: 'leader', width: 120 },
  { title: '排序', dataIndex: 'sort', width: 80 },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
  },
  { title: '操作', key: 'action', width: 120, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    list.value = (await getDeptList()) ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: PmApi.Dept) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { parentId: 0, deptName: '', leader: '', sort: 0, status: 1 };
  visible.value = true;
}

async function submit() {
  if (!form.value.deptName?.trim()) {
    message.warning('请填写部门名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editDept({ ...form.value, id: editingId.value });
    } else {
      await saveDept({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Dept) {
  Modal.confirm({
    title: `确认删除部门「${record.deptName}」？`,
    onOk: async () => {
      await removeDept(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Button type="primary" @click="openSave()">新增部门</Button>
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
        <template v-if="column.dataIndex === 'status'">
          <span :class="record.status === 1 ? 'text-green-600' : 'text-gray-400'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </span>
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
      :title="editingId ? '编辑部门' : '新增部门'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="上级部门(0=顶级)">
          <InputNumber v-model:value="form.parentId" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="部门名称" required>
          <Input v-model:value="form.deptName" :maxlength="50" placeholder="部门名称" />
        </FormItem>
        <FormItem label="负责人">
          <Input v-model:value="form.leader" :maxlength="50" placeholder="负责人姓名" />
        </FormItem>
        <FormItem label="排序">
          <InputNumber v-model:value="form.sort" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '启用', value: 1 }, { label: '停用', value: 0 }]"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
