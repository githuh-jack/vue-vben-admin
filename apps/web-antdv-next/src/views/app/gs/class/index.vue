<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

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

import { useUserStore } from '@vben/stores';

import type { GsApi } from '#/api/gs';
import {
  editGsClass,
  getGsClassPage,
  getGsUserList,
  removeGsClass,
  saveGsClass,
} from '#/api/gs';

defineOptions({ name: 'GsClass' });

const userStore = useUserStore();
const isAdmin = computed(() =>
  (userStore.userInfo?.roles ?? []).includes('admin'),
);

const loading = ref(false);
const list = shallowRef<GsApi.Clazz[]>([]);
const teachers = shallowRef<GsApi.User[]>([]);
const keyword = ref('');

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<GsApi.Clazz>({});

const columns = [
  { title: '班级', dataIndex: 'name', width: 180 },
  { title: '年级', dataIndex: 'gradeYear', width: 120 },
  { title: '班主任', dataIndex: 'headTeacherName', width: 120 },
  { title: '任课老师', dataIndex: 'teacherNames', width: 180 },
  { title: '学生数', dataIndex: 'studentCount', width: 90 },
  { title: '排序', dataIndex: 'sort', width: 80 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getGsClassPage({ page: 1, limit: 200, keyword: keyword.value });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

async function loadTeachers() {
  teachers.value = (await getGsUserList({ role: 'teacher' })) ?? [];
}

function openSave(record?: GsApi.Clazz) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record, teacherIds: record.teacherIds ?? [] }
    : { name: '', gradeYear: '', sort: 0, status: 1, teacherIds: [] };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim()) {
    message.warning('请填写班级名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editGsClass({ ...form.value, id: editingId.value });
    } else {
      await saveGsClass({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: GsApi.Clazz) {
  Modal.confirm({
    title: `确认删除班级「${record.name}」？`,
    onOk: async () => {
      await removeGsClass(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(async () => {
  await Promise.all([load(), loadTeachers()]);
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="班级 / 年级"
        style="width: 220px"
        @press-enter="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button v-if="isAdmin" @click="openSave()">新增班级</Button>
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
          <template v-if="isAdmin">
            <Button size="small" type="link" @click="openSave(record)">编辑</Button>
            <Button size="small" type="link" danger @click="remove(record)">删除</Button>
          </template>
          <span v-else class="text-xs text-gray-400">只读</span>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑班级' : '新增班级'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="班级名称" required>
          <Input v-model:value="form.name" :maxlength="50" placeholder="如 高一(1)班" />
        </FormItem>
        <FormItem label="年级">
          <Input v-model:value="form.gradeYear" :maxlength="20" placeholder="如 2026级" />
        </FormItem>
        <FormItem label="班主任">
          <Select
            v-model:value="form.headTeacherId"
            :options="teachers.map((t) => ({ label: t.realName, value: t.id }))"
            allow-clear
            placeholder="选择老师"
          />
        </FormItem>
        <FormItem label="任课老师(可多选)">
          <Select
            v-model:value="form.teacherIds"
            mode="multiple"
            :options="teachers.map((t) => ({ label: t.realName, value: t.id }))"
            allow-clear
          />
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
