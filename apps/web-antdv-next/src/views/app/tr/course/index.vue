<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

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

import type { TrApi } from '#/api/tr';
import {
  editTrCourse,
  getTrCoursePage,
  removeTrCourse,
  saveTrCourse,
} from '#/api/tr';

defineOptions({ name: 'TrCourse' });

const loading = ref(false);
const list = shallowRef<TrApi.Course[]>([]);
const keyword = ref('');
const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<TrApi.Course>({});

const columns = [
  { title: '课程', dataIndex: 'name', width: 220 },
  { title: '类别', dataIndex: 'category', width: 120 },
  { title: '标准课时', dataIndex: 'totalLessons', width: 110 },
  { title: '售价(元)', dataIndex: 'price', width: 120 },
  { title: '有效期(天)', dataIndex: 'validDays', width: 110 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getTrCoursePage({ page: 1, limit: 200, keyword: keyword.value });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: TrApi.Course) {
  editingId.value = record?.id ?? null;
  form.value = record ? { ...record } : { status: 1, totalLessons: 0, price: 0, validDays: 365 };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim()) {
    message.warning('请填写课程名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editTrCourse({ ...form.value, id: editingId.value });
    } else {
      await saveTrCourse({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: TrApi.Course) {
  Modal.confirm({
    title: `确认删除课程「${record.name}」？`,
    onOk: async () => {
      await removeTrCourse(record.id!);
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
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="课程 / 类别"
        style="width: 220px"
        @press-enter="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button @click="openSave()">新增课程</Button>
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
            {{ record.status === 1 ? '上架' : '下架' }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'price'">
          {{ Number(record.price ?? 0).toFixed(2) }}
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
      :title="editingId ? '编辑课程' : '新增课程'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="课程名称" required>
          <Input v-model:value="form.name" :maxlength="100" />
        </FormItem>
        <FormItem label="类别">
          <Input v-model:value="form.category" :maxlength="30" placeholder="如 科技 / 艺术" />
        </FormItem>
        <FormItem label="标准课时">
          <InputNumber v-model:value="form.totalLessons" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="售价(元)">
          <InputNumber v-model:value="form.price" :min="0" :precision="2" style="width: 100%" />
        </FormItem>
        <FormItem label="课包有效期(天)">
          <InputNumber v-model:value="form.validDays" :min="1" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="课程介绍">
          <Input.TextArea v-model:value="form.description" :maxlength="500" :rows="3" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '上架', value: 1 }, { label: '下架', value: 0 }]"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
