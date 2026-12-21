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
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from 'antdv-next';

import type { OaApi } from '#/api/oa';

import {
  createOaAnnouncement,
  deleteOaAnnouncement,
  getOaAnnouncement,
  getOaAnnouncementPage,
  offlineOaAnnouncement,
  publishOaAnnouncement,
  updateOaAnnouncement,
} from '#/api/oa';

import {
  ANNOUNCEMENT_STATUS,
  ANNOUNCEMENT_TYPES,
  fmtDateTime,
  typeLabel,
} from '../shared';

defineOptions({ name: 'OaAnnouncement' });

const loading = ref(false);
const list = shallowRef<OaApi.Announcement[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  type: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '标题', dataIndex: 'title', width: 280, ellipsis: true },
  { title: '类型', dataIndex: 'type', width: 90 },
  { title: '发布人', dataIndex: 'publisherName', width: 110 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '置顶', dataIndex: 'topFlag', width: 80 },
  { title: '浏览量', dataIndex: 'viewCount', width: 90 },
  { title: '发布时间', dataIndex: 'publishTime', width: 160 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const formRef = ref();
const isEdit = ref(false);
const formState = reactive<OaApi.Announcement>({
  title: '',
  type: 'notice',
  content: '',
  topFlag: 0,
  status: 0,
});
const rules: Record<string, any> = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
};

const detailVisible = ref(false);
const detail = ref<OaApi.Announcement>();

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getOaAnnouncementPage({ ...query });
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
  query.type = undefined;
  query.status = undefined;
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
    title: '',
    type: 'notice',
    content: '',
    topFlag: 0,
    status: 0,
  });
  modalVisible.value = true;
}

function openEdit(record: OaApi.Announcement) {
  isEdit.value = true;
  Object.assign(formState, record);
  modalVisible.value = true;
}

async function submit() {
  await formRef.value?.validate();
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateOaAnnouncement(formState);
    } else {
      await createOaAnnouncement(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function openDetail(record: OaApi.Announcement) {
  detail.value = await getOaAnnouncement(record.id!);
  detailVisible.value = true;
}

async function publish(record: OaApi.Announcement) {
  await publishOaAnnouncement(record.id!);
  message.success('已发布');
  loadData();
}

async function offline(record: OaApi.Announcement) {
  await offlineOaAnnouncement(record.id!);
  message.success('已下线');
  loadData();
}

async function remove(record: OaApi.Announcement) {
  await deleteOaAnnouncement(record.id!);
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
        placeholder="请输入标题"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.type"
        :options="ANNOUNCEMENT_TYPES"
        allow-clear
        placeholder="公告类型"
        style="width: 130px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '草稿', value: 0 },
          { label: '已发布', value: 1 },
          { label: '已下线', value: 2 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增公告</Button>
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
      :scroll="{ x: 1200 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'type'">
          {{ typeLabel(ANNOUNCEMENT_TYPES, record.type) }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="ANNOUNCEMENT_STATUS[record.status]?.color">
            {{ ANNOUNCEMENT_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'topFlag'">
          <Tag v-if="record.topFlag === 1" color="red">置顶</Tag>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.dataIndex === 'publishTime'">
          {{ fmtDateTime(record.publishTime) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              查看
            </Button>
            <Button type="link" size="small" @click="openEdit(record)">
              编辑
            </Button>
            <Button
              v-if="record.status !== 1"
              type="link"
              size="small"
              @click="publish(record)"
            >
              发布
            </Button>
            <Button
              v-if="record.status === 1"
              type="link"
              size="small"
              @click="offline(record)"
            >
              下线
            </Button>
            <Popconfirm title="确定删除该公告吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑公告' : '新增公告'"
      width="680px"
      @ok="submit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 4 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 20 }"
      >
        <FormItem label="标题" name="title">
          <Input v-model:value="formState.title" placeholder="请输入公告标题" />
        </FormItem>
        <FormItem label="类型">
          <Select v-model:value="formState.type" :options="ANNOUNCEMENT_TYPES" />
        </FormItem>
        <FormItem label="置顶">
          <Switch
            :checked="formState.topFlag === 1"
            @change="(checked: boolean) => (formState.topFlag = checked ? 1 : 0)"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '草稿', value: 0 },
              { label: '直接发布', value: 1 },
            ]"
          />
        </FormItem>
        <FormItem label="内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="8"
            placeholder="请输入公告内容"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="公告详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="标题" :span="2">
          {{ detail.title }}
        </DescriptionsItem>
        <DescriptionsItem label="类型">
          {{ typeLabel(ANNOUNCEMENT_TYPES, detail.type) }}
        </DescriptionsItem>
        <DescriptionsItem label="发布人">
          {{ detail.publisherName }}
        </DescriptionsItem>
        <DescriptionsItem label="发布时间">
          {{ fmtDateTime(detail.publishTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="浏览量">
          {{ detail.viewCount }}
        </DescriptionsItem>
        <DescriptionsItem label="内容" :span="2">
          <div class="whitespace-pre-wrap">{{ detail.content || '-' }}</div>
        </DescriptionsItem>
      </Descriptions>
    </Drawer>
  </Page>
</template>
