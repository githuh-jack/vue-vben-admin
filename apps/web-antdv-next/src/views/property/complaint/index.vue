<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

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

import type { PropertyApi } from '#/api/property';

import {
  acceptPropertyComplaint,
  createPropertyComplaint,
  deletePropertyComplaint,
  getPropertyComplaintPage,
  getPropertyOptions,
  handlePropertyComplaint,
  updatePropertyComplaint,
} from '#/api/property';

import { COMPLAINT_STATUS, COMPLAINT_TYPES, fmtDateTime } from '../shared';

defineOptions({ name: 'PropertyComplaint' });

const loading = ref(false);
const list = shallowRef<PropertyApi.Complaint[]>([]);
const owners = shallowRef<PropertyApi.Owner[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
  type: undefined as string | undefined,
});

const columns = [
  { title: '投诉单号', dataIndex: 'complaintNo', width: 180 },
  { title: '业主', dataIndex: 'ownerName', width: 100 },
  { title: '房屋', dataIndex: 'roomNo', width: 140 },
  { title: '类型', dataIndex: 'type', width: 90 },
  { title: '标题', dataIndex: 'title', width: 180, ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '处理人', dataIndex: 'handler', width: 100 },
  { title: '提交时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<PropertyApi.Complaint>({
  ownerId: undefined,
  ownerName: '',
  phone: '',
  buildingName: '',
  roomNo: '',
  type: '投诉',
  title: '',
  content: '',
});

const acceptVisible = ref(false);
const acceptSaving = ref(false);
const acceptForm = reactive({ id: 0, handler: '物业客服' });

const handleVisible = ref(false);
const handleSaving = ref(false);
const handleForm = reactive({ id: 0, handler: '物业客服', reply: '' });

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPropertyComplaintPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOwners() {
  const res: any = await getPropertyOptions();
  owners.value = res.owners || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.status = undefined;
  query.type = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: PropertyApi.Complaint) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    ownerId: record?.ownerId,
    ownerName: record?.ownerName || '',
    phone: record?.phone || '',
    buildingName: record?.buildingName || '',
    roomNo: record?.roomNo || '',
    type: record?.type || '投诉',
    title: record?.title || '',
    content: record?.content || '',
  });
  modalVisible.value = true;
}

function onOwnerChange(ownerId: number) {
  const owner = owners.value.find((item) => item.id === ownerId);
  if (owner) {
    formState.ownerName = owner.name || '';
    formState.phone = owner.phone || '';
    formState.buildingName = owner.buildingName || '';
    formState.roomNo = owner.roomNo || '';
  }
}

async function submit() {
  if (!formState.title?.trim()) {
    message.warning('请输入标题');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updatePropertyComplaint(formState);
    } else {
      await createPropertyComplaint(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

function openAccept(record: PropertyApi.Complaint) {
  acceptForm.id = record.id!;
  acceptForm.handler = record.handler || '物业客服';
  acceptVisible.value = true;
}

async function submitAccept() {
  acceptSaving.value = true;
  try {
    await acceptPropertyComplaint(acceptForm.id, acceptForm.handler);
    message.success('已受理');
    acceptVisible.value = false;
    loadData();
  } finally {
    acceptSaving.value = false;
  }
}

function openHandle(record: PropertyApi.Complaint) {
  handleForm.id = record.id!;
  handleForm.handler = record.handler || '物业客服';
  handleForm.reply = record.reply || '';
  handleVisible.value = true;
}

async function submitHandle() {
  if (!handleForm.reply?.trim()) {
    message.warning('请填写处理结果');
    return;
  }
  handleSaving.value = true;
  try {
    await handlePropertyComplaint(handleForm.id, {
      handler: handleForm.handler,
      reply: handleForm.reply,
    });
    message.success('处理完成');
    handleVisible.value = false;
    loadData();
  } finally {
    handleSaving.value = false;
  }
}

async function remove(record: PropertyApi.Complaint) {
  await deletePropertyComplaint(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadOwners();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="单号 / 标题 / 业主"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.type"
        :options="COMPLAINT_TYPES"
        allow-clear
        placeholder="类型"
        style="width: 110px"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待处理', value: 0 },
          { label: '处理中', value: 1 },
          { label: '已处理', value: 2 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增记录</Button>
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
      :scroll="{ x: 1250 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'roomNo'">
          {{ record.buildingName }} {{ record.roomNo }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="COMPLAINT_STATUS[record.status]?.color">
            {{ COMPLAINT_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="openAccept(record)"
            >
              受理
            </Button>
            <Button
              v-if="record.status !== 2"
              type="link"
              size="small"
              @click="openHandle(record)"
            >
              处理
            </Button>
            <Popconfirm title="确定删除该记录吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑投诉建议' : '新增投诉建议'"
      width="620px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="业主">
          <Select
            v-model:value="formState.ownerId"
            :options="owners.map((item) => ({ label: `${item.name}（${item.buildingName || ''} ${item.roomNo}）`, value: item.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="请选择业主"
            @change="onOwnerChange"
          />
        </FormItem>
        <FormItem label="类型">
          <Select v-model:value="formState.type" :options="COMPLAINT_TYPES" />
        </FormItem>
        <FormItem label="标题" required>
          <Input v-model:value="formState.title" placeholder="请输入标题" />
        </FormItem>
        <FormItem label="内容">
          <Input.TextArea
            v-model:value="formState.content"
            :rows="4"
            placeholder="请输入详细内容"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="acceptVisible"
      :confirm-loading="acceptSaving"
      title="受理投诉"
      width="480px"
      @ok="submitAccept"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="处理人">
          <Input v-model:value="acceptForm.handler" placeholder="请输入处理人" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="handleVisible"
      :confirm-loading="handleSaving"
      title="处理投诉"
      width="520px"
      @ok="submitHandle"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="处理人">
          <Input v-model:value="handleForm.handler" placeholder="请输入处理人" />
        </FormItem>
        <FormItem label="处理结果" required>
          <Input.TextArea
            v-model:value="handleForm.reply"
            :rows="4"
            placeholder="请输入处理结果"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
