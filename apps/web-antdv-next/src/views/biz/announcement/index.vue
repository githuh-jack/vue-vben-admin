<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  DatePicker,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Switch,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';
import dayjs from 'dayjs';

import type { BizAdminApi } from '#/api/biz';
import {
  createAnnouncement,
  deleteAnnouncement,
  getAnnouncementAdminList,
  updateAnnouncement,
} from '#/api/biz';

defineOptions({ name: 'BizAnnouncement' });

const dataList = shallowRef<BizAdminApi.Announcement[]>([]);
const loading = ref(false);
const editVisible = ref(false);
const saving = ref(false);

const form = ref<BizAdminApi.Announcement>({
  title: '',
  content: '',
  status: 1,
  startTime: undefined,
  endTime: undefined,
});
const isEdit = ref(false);

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
  { title: '内容', dataIndex: 'content', key: 'content', ellipsis: true },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '开始时间', dataIndex: 'startTime', key: 'startTime', width: 170 },
  { title: '结束时间', dataIndex: 'endTime', key: 'endTime', width: 170 },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getAnnouncementAdminList();
    dataList.value = res ?? [];
  } catch {
    message.error('加载公告失败');
  } finally {
    loading.value = false;
  }
}

function openAdd() {
  isEdit.value = false;
  form.value = {
    title: '',
    content: '',
    status: 1,
    startTime: undefined,
    endTime: undefined,
  };
  editVisible.value = true;
}

function openEdit(record: BizAdminApi.Announcement) {
  isEdit.value = true;
  form.value = { ...record };
  editVisible.value = true;
}

function toDayjs(val?: string) {
  return val ? dayjs(val) : undefined;
}

async function handleSave() {
  if (!form.value.title?.trim()) {
    message.warning('请填写公告标题');
    return;
  }
  if (!form.value.content?.trim()) {
    message.warning('请填写公告内容');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateAnnouncement(form.value);
      message.success('公告已更新');
    } else {
      await createAnnouncement(form.value);
      message.success('公告已发布');
    }
    editVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function handleRemove(record: BizAdminApi.Announcement) {
  Modal.confirm({
    content: `确定删除公告「${record.title}」吗？`,
    okType: 'danger',
    onOk: async () => {
      await deleteAnnouncement(record.id!);
      message.success('已删除');
      loadData();
    },
    title: '删除公告',
  });
}

function toggleStatus(record: BizAdminApi.Announcement) {
  const next = record.status === 1 ? 0 : 1;
  updateAnnouncement({ ...record, status: next }).then(() => {
    message.success(next === 1 ? '已上架' : '已下架');
    loadData();
  });
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4">
      <Button type="primary" @click="openAdd">发布公告</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 900 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '已发布' : '已下架' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openEdit(record)">编辑</Button>
          <Button size="small" type="link" @click="toggleStatus(record)">
            {{ record.status === 1 ? '下架' : '上架' }}
          </Button>
          <Button danger size="small" type="link" @click="handleRemove(record)">
            删除
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="editVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑公告' : '发布公告'"
      @ok="handleSave"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="标题" required>
          <Input v-model:value="form.title" :maxlength="100" placeholder="公告标题" />
        </FormItem>
        <FormItem label="内容" required>
          <TextArea
            v-model:value="form.content"
            :rows="5"
            placeholder="公告内容"
          />
        </FormItem>
        <FormItem label="开始时间">
          <DatePicker
            :show-time="{ format: 'HH:mm:ss' }"
            :value="toDayjs(form.startTime)"
            format="YYYY-MM-DD HH:mm:ss"
            placeholder="不填则立即展示"
            style="width: 100%"
            @change="(_d: any, s: string) => (form.startTime = s || undefined)"
          />
        </FormItem>
        <FormItem label="结束时间">
          <DatePicker
            :show-time="{ format: 'HH:mm:ss' }"
            :value="toDayjs(form.endTime)"
            format="YYYY-MM-DD HH:mm:ss"
            placeholder="不填则长期展示"
            style="width: 100%"
            @change="(_d: any, s: string) => (form.endTime = s || undefined)"
          />
        </FormItem>
        <FormItem label="是否发布">
          <Switch
            v-model:checked="form.status"
            :checked-value="1"
            :un-checked-value="0"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
