<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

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
} from 'antdv-next';

import type { GsApi } from '#/api/gs';
import {
  editGsExam,
  getGsClassList,
  getGsExamPage,
  publishGsExam,
  removeGsExam,
  saveGsExam,
  unpublishGsExam,
} from '#/api/gs';

defineOptions({ name: 'GsExam' });

const loading = ref(false);
const list = shallowRef<GsApi.Exam[]>([]);
const classes = shallowRef<GsApi.Clazz[]>([]);
const keyword = ref('');
const classId = ref<number | undefined>();

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<GsApi.Exam>({});

const columns = [
  { title: '考试名称', dataIndex: 'name', width: 220 },
  { title: '学期', dataIndex: 'term', width: 140 },
  { title: '班级', dataIndex: 'className', width: 140 },
  { title: '考试日期', dataIndex: 'examDate', width: 120 },
  { title: '成绩条数', dataIndex: 'scoreCount', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getGsExamPage({
      page: 1,
      limit: 200,
      keyword: keyword.value,
      classId: classId.value,
    });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: GsApi.Exam) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { classId: classId.value, term: '', examDate: '' };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim() || !form.value.classId) {
    message.warning('请填写考试名称并选择班级');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editGsExam({ ...form.value, id: editingId.value });
    } else {
      await saveGsExam({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function publish(record: GsApi.Exam) {
  await publishGsExam(record.id!);
  message.success('已发布，学生现在可以查询成绩');
  load();
}

async function unpublish(record: GsApi.Exam) {
  await unpublishGsExam(record.id!);
  message.success('已撤回发布');
  load();
}

function remove(record: GsApi.Exam) {
  Modal.confirm({
    title: `确认删除考试「${record.name}」及其成绩？`,
    onOk: async () => {
      await removeGsExam(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(async () => {
  classes.value = (await getGsClassList()) ?? [];
  await load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="考试名称"
        style="width: 200px"
        @press-enter="load"
      />
      <Select
        v-model:value="classId"
        :options="classes.map((c) => ({ label: c.name, value: c.id }))"
        allow-clear
        placeholder="全部班级"
        style="width: 180px"
        @change="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button @click="openSave()">新增考试</Button>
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
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '已发布' : '草稿' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status !== 1"
            size="small"
            type="link"
            @click="openSave(record)"
          >
            编辑
          </Button>
          <Button
            v-if="record.status !== 1"
            size="small"
            type="link"
            @click="publish(record)"
          >
            发布
          </Button>
          <Button v-else size="small" type="link" @click="unpublish(record)">
            撤回发布
          </Button>
          <Button
            v-if="record.status !== 1"
            size="small"
            type="link"
            danger
            @click="remove(record)"
          >
            删除
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑考试' : '新增考试'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="考试名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="如 2026学年第一学期期中考试" />
        </FormItem>
        <FormItem label="学期">
          <Input v-model:value="form.term" :maxlength="20" placeholder="如 2026-2027-1" />
        </FormItem>
        <FormItem label="班级" required>
          <Select
            v-model:value="form.classId"
            :options="classes.map((c) => ({ label: c.name, value: c.id }))"
          />
        </FormItem>
        <FormItem label="考试日期">
          <Input v-model:value="form.examDate" placeholder="yyyy-MM-dd" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
