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
import { getCommitPage, getTaskPage, removeCommit, saveCommit } from '#/api/pm';

defineOptions({ name: 'PmCommit' });

const loading = ref(false);
const list = shallowRef<PmApi.Commit[]>([]);
const taskList = shallowRef<PmApi.Task[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  taskId: undefined as number | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const form = ref<PmApi.Commit>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '关联任务', dataIndex: 'taskName', width: 220 },
  { title: '提交人', dataIndex: 'userName', width: 110 },
  { title: '代码地址', dataIndex: 'codeUrl' },
  { title: '备注', dataIndex: 'remark', width: 200 },
  { title: '提交时间', dataIndex: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 90, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getCommitPage({ ...query });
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

async function openSave() {
  form.value = { taskId: undefined, codeUrl: '', remark: '' };
  visible.value = true;
  if (!taskList.value.length) {
    const res: any = await getTaskPage({ page: 1, limit: 100 });
    taskList.value = res?.items ?? [];
  }
}

async function submit() {
  if (!form.value.taskId) {
    message.warning('请选择关联任务');
    return;
  }
  if (!form.value.codeUrl?.trim()) {
    message.warning('请填写代码地址');
    return;
  }
  saving.value = true;
  try {
    await saveCommit({ ...form.value });
    message.success('提交成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Commit) {
  Modal.confirm({
    title: `确认删除该提交记录？`,
    onOk: async () => {
      await removeCommit(record.id!);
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
      <Select
        v-model:value="query.taskId"
        :options="taskList.map((t) => ({ label: t.name, value: t.id }))"
        allow-clear
        show-search
        option-filter-prop="label"
        placeholder="按任务筛选"
        style="width: 260px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave">提交代码</Button>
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
      :scroll="{ x: 1000 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'codeUrl'">
          <a v-if="record.codeUrl" :href="record.codeUrl" target="_blank" rel="noreferrer">
            {{ record.codeUrl?.length > 50 ? record.codeUrl.slice(0, 50) + '…' : record.codeUrl }}
          </a>
          <span v-else>—</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      title="提交代码"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="关联任务" required>
          <Select
            v-model:value="form.taskId"
            :options="taskList.map((t) => ({ label: t.name, value: t.id }))"
            show-search
            option-filter-prop="label"
            placeholder="选择任务"
          />
        </FormItem>
        <FormItem label="代码地址" required>
          <Input v-model:value="form.codeUrl" :maxlength="500" placeholder="commit/PR/MR 链接" />
        </FormItem>
        <FormItem label="备注">
          <TextArea v-model:value="form.remark" :maxlength="500" :rows="2" placeholder="本次提交说明" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
