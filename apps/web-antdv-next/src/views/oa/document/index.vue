<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Drawer,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Upload,
} from 'antdv-next';

import type { OaApi } from '#/api/oa';

import {
  createOaDocument,
  deleteOaDocument,
  getOaDocument,
  getOaDocumentPage,
  updateOaDocument,
  uploadOaAttachment,
} from '#/api/oa';

import { fmtDateTime } from '../shared';

defineOptions({ name: 'OaDocument' });

const loading = ref(false);
const list = shallowRef<OaApi.Document[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  category: '',
});

const columns = [
  { title: '文档名称', dataIndex: 'name', width: 260, ellipsis: true },
  { title: '分类', dataIndex: 'category', width: 120 },
  { title: '版本', dataIndex: 'version', width: 90 },
  { title: '上传人', dataIndex: 'uploaderName', width: 110 },
  { title: '查看次数', dataIndex: 'downloadCount', width: 100 },
  { title: '更新时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const isEdit = ref(false);
const formState = reactive<OaApi.Document>({
  name: '',
  category: '',
  version: 'V1.0',
  content: '',
  fileUrl: '',
});
const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入文档名称', trigger: 'blur' }],
};

const detailVisible = ref(false);
const detail = ref<OaApi.Document>();
const uploading = ref(false);

async function handleFileUpload(file: any) {
  if (file.size / 1024 / 1024 > 5) {
    message.error('文件大小不能超过5MB');
    return false;
  }
  uploading.value = true;
  try {
    const res: any = await uploadOaAttachment(file);
    formState.fileUrl = res?.url || '';
    message.success('附件上传成功');
  } catch {
    message.error('附件上传失败');
  } finally {
    uploading.value = false;
  }
  return false;
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaDocumentPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.category = '';
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openCreate() {
  isEdit.value = false;
  Object.assign(formState, {
    id: undefined,
    name: '',
    category: '',
    version: 'V1.0',
    content: '',
    fileUrl: '',
  });
  modalVisible.value = true;
}

function openEdit(record: OaApi.Document) {
  isEdit.value = true;
  Object.assign(formState, record);
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateOaDocument(formState);
    } else {
      await createOaDocument(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function openDetail(record: OaApi.Document) {
  detail.value = await getOaDocument(record.id!);
  detailVisible.value = true;
}

async function remove(record: OaApi.Document) {
  await deleteOaDocument(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="名称 / 内容"
        style="width: 200px"
        @press-enter="search"
      />
      <Input
        v-model:value="query.category"
        allow-clear
        placeholder="文档分类"
        style="width: 160px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增文档</Button>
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
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              查看
            </Button>
            <Button type="link" size="small" @click="openEdit(record)">
              编辑
            </Button>
            <Popconfirm title="确定删除该文档吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑文档' : '新增文档'"
      width="720px"
      @ok="submit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 4 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 20 }"
      >
        <FormItem label="文档名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入文档名称" />
        </FormItem>
        <FormItem label="分类">
          <Input v-model:value="formState.category" placeholder="如：制度流程" />
        </FormItem>
        <FormItem label="版本">
          <Input v-model:value="formState.version" placeholder="如：V1.0" />
        </FormItem>
        <FormItem label="附件">
          <div class="flex flex-col gap-2">
            <div v-if="formState.fileUrl" class="flex items-center gap-2">
              <a :href="formState.fileUrl" target="_blank" rel="noopener noreferrer">
                {{ formState.fileUrl }}
              </a>
              <Button danger size="small" type="link" @click="formState.fileUrl = ''">
                移除
              </Button>
            </div>
            <Upload
              :before-upload="handleFileUpload"
              :disabled="uploading"
              :show-upload-list="false"
            >
              <Button :loading="uploading">上传附件</Button>
            </Upload>
          </div>
        </FormItem>
        <FormItem label="文档内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="8"
            placeholder="请输入文档内容"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="文档详情" width="760">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="名称" :span="2">
          {{ detail.name }}
        </DescriptionsItem>
        <DescriptionsItem label="分类">
          {{ detail.category || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="版本">
          <Tag>{{ detail.version }}</Tag>
        </DescriptionsItem>
        <DescriptionsItem label="上传人">
          {{ detail.uploaderName }}
        </DescriptionsItem>
        <DescriptionsItem label="查看次数">
          {{ detail.downloadCount }}
        </DescriptionsItem>
        <DescriptionsItem label="附件地址" :span="2">
          <a
            v-if="detail.fileUrl"
            :href="detail.fileUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ detail.fileUrl }}
          </a>
          <span v-else>-</span>
        </DescriptionsItem>
        <DescriptionsItem label="内容" :span="2">
          <div class="whitespace-pre-wrap">{{ detail.content || '-' }}</div>
        </DescriptionsItem>
      </Descriptions>
    </Drawer>
  </Page>
</template>
