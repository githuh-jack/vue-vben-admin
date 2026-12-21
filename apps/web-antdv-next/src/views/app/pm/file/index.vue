<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  createPmFile,
  deletePmFile,
  getPmFilePage,
  getPmProjectList,
} from '#/api/pm';

import { FILE_CATEGORY_LABELS, FILE_CATEGORY_OPTIONS } from '../shared';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmFile' });

const projects = shallowRef<PmApi.Project[]>([]);
const dataList = shallowRef<PmApi.ProjectFile[]>([]);
const total = ref(0);
const loading = ref(false);

const query = reactive({
  page: 1,
  limit: 10,
  projectId: undefined as number | undefined,
  keyword: '',
  fileCategory: undefined as string | undefined,
});

const modalVisible = ref(false);
const submitting = ref(false);
const formRef = ref();

const form = reactive<PmApi.ProjectFile>({
  projectId: undefined,
  fileName: '',
  fileUrl: '',
  fileCategory: undefined,
  remark: '',
});

const rules: Record<string, any> = {
  projectId: [{ required: true, message: '请选择项目', trigger: 'change' }],
  fileName: [{ required: true, message: '请输入文件名', trigger: 'blur' }],
};

const projectOptions = computed(() =>
  projects.value.map((item) => ({ label: item.name, value: item.id! })),
);

const columns = [
  { title: '文件名', dataIndex: 'fileName', key: 'fileName', ellipsis: true },
  { title: '所属项目', dataIndex: 'projectName', key: 'projectName', width: 180 },
  { title: '分类', dataIndex: 'fileCategory', key: 'fileCategory', width: 120 },
  { title: '上传人', dataIndex: 'uploaderName', key: 'uploaderName', width: 120 },
  { title: '备注', dataIndex: 'remark', key: 'remark', ellipsis: true },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 180 },
  { title: '操作', key: 'action', width: 150, fixed: 'right' as const },
];

// ==================== 文件详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.ProjectFile>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '文件名', span: 2, value: record.fileName },
    { label: '所属项目', value: record.projectName || '-' },
    {
      label: '分类',
      value: record.fileCategory
        ? FILE_CATEGORY_LABELS[record.fileCategory] || record.fileCategory
        : '-',
    },
    { label: '上传人', value: record.uploaderName || '-' },
    { label: '创建时间', value: record.sys001 || '-' },
    { label: '文件地址', span: 2, value: record.fileUrl || '-' },
    { label: '备注', span: 2, value: record.remark || '-' },
  ];
});

function openDetail(record: PmApi.ProjectFile) {
  detailRecord.value = record;
  detailVisible.value = true;
}

async function loadProjects() {
  try {
    projects.value = (await getPmProjectList()) || [];
  } catch {
    message.error('加载项目列表失败');
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res = await getPmFilePage({
      page: query.page,
      limit: query.limit,
      projectId: query.projectId,
      keyword: query.keyword || undefined,
      fileCategory: query.fileCategory,
    });
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    message.error('加载文件列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.projectId = undefined;
  query.keyword = '';
  query.fileCategory = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  Object.assign(form, {
    projectId: query.projectId,
    fileName: '',
    fileUrl: '',
    fileCategory: undefined,
    remark: '',
  });
}

function handleAdd() {
  resetForm();
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitting.value = true;
    await createPmFile({ ...form });
    message.success('新增成功');
    modalVisible.value = false;
    loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitting.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmFile(id);
    message.success('删除成功');
    loadData();
  } catch {
    message.error('删除失败');
  }
}

onMounted(() => {
  loadProjects();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入文件名"
        style="width: 180px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectOptions"
        allow-clear
        placeholder="全部项目"
        style="width: 200px"
      />
      <Select
        v-model:value="query.fileCategory"
        :options="FILE_CATEGORY_OPTIONS"
        allow-clear
        placeholder="文件分类"
        style="width: 150px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增文件</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
      }"
      :scroll="{ x: 1100 }"
      row-key="id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'fileName'">
          <a
            v-if="record.fileUrl"
            :href="record.fileUrl"
            rel="noopener noreferrer"
            target="_blank"
          >
            {{ record.fileName }}
          </a>
          <span v-else>{{ record.fileName }}</span>
        </template>
        <template v-else-if="column.key === 'fileCategory'">
          <Tag v-if="record.fileCategory">
            {{ FILE_CATEGORY_LABELS[record.fileCategory] || record.fileCategory }}
          </Tag>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Popconfirm
              title="确定删除该文件吗？"
              @confirm="handleDelete(record.id!)"
            >
              <Button danger type="link" size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitting"
      title="新增文件"
      width="600px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="form"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="项目" name="projectId">
          <Select
            v-model:value="form.projectId"
            :options="projectOptions"
            placeholder="请选择项目"
          />
        </FormItem>
        <FormItem label="文件名" name="fileName">
          <Input v-model:value="form.fileName" placeholder="请输入文件名" />
        </FormItem>
        <FormItem label="文件地址" name="fileUrl">
          <Input
            v-model:value="form.fileUrl"
            placeholder="请输入外部链接地址"
          />
        </FormItem>
        <FormItem label="分类" name="fileCategory">
          <Select
            v-model:value="form.fileCategory"
            :options="FILE_CATEGORY_OPTIONS"
            allow-clear
            placeholder="请选择分类"
          />
        </FormItem>
        <FormItem label="备注" name="remark">
          <Input.TextArea
            v-model:value="form.remark"
            :rows="3"
            placeholder="请输入备注"
          />
        </FormItem>
      </Form>
    </Modal>

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="文件详情"
      width="720px"
    />
  </Page>
</template>
