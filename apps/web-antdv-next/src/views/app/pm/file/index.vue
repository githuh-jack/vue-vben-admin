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
import { getFilePage, getProjectList, removeFile, saveFile } from '#/api/pm';

defineOptions({ name: 'PmFile' });

const categoryMap: Record<string, { color: string; text: string }> = {
  survey: { color: 'purple', text: '调研' },
  requirement: { color: 'blue', text: '需求' },
  design: { color: 'cyan', text: '设计' },
  develop: { color: 'geekblue', text: '研发' },
  test: { color: 'orange', text: '测试' },
  release: { color: 'green', text: '上线' },
  ops: { color: 'gold', text: '运维' },
  other: { color: 'default', text: '其他' },
};

const loading = ref(false);
const projectList = shallowRef<PmApi.Project[]>([]);
const list = shallowRef<PmApi.PmFile[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  projectId: undefined as number | undefined,
  fileCategory: undefined as string | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const form = ref<PmApi.PmFile>({});

const columns = [
  { title: '文件名称', dataIndex: 'fileName', width: 240 },
  { title: '分类', dataIndex: 'fileCategory', width: 90 },
  { title: '所属项目', dataIndex: 'projectName', width: 140 },
  { title: '链接', dataIndex: 'fileUrl', width: 260 },
  { title: '备注', dataIndex: 'remark', width: 160 },
  { title: '上传人', dataIndex: 'uploaderName', width: 100 },
  { title: '上传时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 80 },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getFilePage({ ...query });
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

function openSave() {
  form.value = { projectId: query.projectId, fileName: '', fileUrl: '', fileCategory: 'requirement', remark: '' };
  visible.value = true;
}

async function submit() {
  if (!form.value.projectId) {
    message.warning('请选择项目');
    return;
  }
  if (!form.value.fileName?.trim()) {
    message.warning('请填写文件名称');
    return;
  }
  saving.value = true;
  try {
    await saveFile({ ...form.value });
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.PmFile) {
  Modal.confirm({
    title: `确认删除文件「${record.fileName}」？`,
    onOk: async () => {
      await removeFile(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProjectList().then((res) => (projectList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="文件名称"
        style="width: 180px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="项目"
        style="width: 160px"
        @change="search"
      />
      <Select
        v-model:value="query.fileCategory"
        :options="Object.entries(categoryMap).map(([value, v]) => ({ label: v.text, value }))"
        allow-clear
        placeholder="分类"
        style="width: 110px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave">上传文件</Button>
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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'fileCategory'">
          <Tag :color="categoryMap[record.fileCategory]?.color || 'default'">
            {{ categoryMap[record.fileCategory]?.text || record.fileCategory }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'fileUrl'">
          <a v-if="record.fileUrl" :href="record.fileUrl" target="_blank" rel="noopener">
            {{ record.fileUrl }}
          </a>
          <span v-else>—</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" danger @click="remove(record)">
            删除
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      title="上传项目文件"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="所属项目" required>
          <Select
            v-model:value="form.projectId"
            :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
            placeholder="选择项目"
          />
        </FormItem>
        <FormItem label="文件名称" required>
          <Input v-model:value="form.fileName" :maxlength="200" placeholder="如：需求说明书.docx" />
        </FormItem>
        <FormItem label="文件链接">
          <Input v-model:value="form.fileUrl" placeholder="文件访问地址或路径" />
        </FormItem>
        <FormItem label="分类">
          <Select
            v-model:value="form.fileCategory"
            :options="Object.entries(categoryMap).map(([value, v]) => ({ label: v.text, value }))"
          />
        </FormItem>
        <FormItem label="备注">
          <TextArea v-model:value="form.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
