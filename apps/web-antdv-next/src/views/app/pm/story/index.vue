<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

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
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  changeStoryStatus,
  editStory,
  getModuleList,
  getProductList,
  getStoryPage,
  getUserList,
  removeStory,
  saveStory,
  saveTask,
} from '#/api/pm';
import FlowModal from '../components/FlowModal.vue';

defineOptions({ name: 'PmStory' });

const priorityMap: Record<number, { color: string; text: string }> = {
  1: { color: 'red', text: 'P1紧急' },
  2: { color: 'orange', text: 'P2高' },
  3: { color: 'blue', text: 'P3中' },
  4: { color: 'default', text: 'P4低' },
};
const statusMap: Record<string, { color: string; text: string }> = {
  draft: { color: 'default', text: '草稿' },
  active: { color: 'processing', text: '激活' },
  closed: { color: 'success', text: '关闭' },
};

const loading = ref(false);
const list = shallowRef<PmApi.Story[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const moduleList = shallowRef<PmApi.Module[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  status: undefined as string | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Story>({});

// 关闭弹窗
const closeVisible = ref(false);
const closeStory = ref<PmApi.Story | null>(null);
const closeForm = ref('');

// 流程弹窗
const flowVisible = ref(false);
const flowRecord = ref<PmApi.Story | null>(null);

// 拆分任务弹窗
const splitVisible = ref(false);
const splitForm = ref<PmApi.Task>({});
const userList = shallowRef<PmApi.User[]>([]);

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '需求标题', dataIndex: 'title', width: 240 },
  { title: '产品', dataIndex: 'productName', width: 130 },
  { title: '模块', dataIndex: 'moduleName', width: 120 },
  { title: '优先级', dataIndex: 'priority', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getStoryPage({ ...query });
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

async function onProductChange(productId?: number) {
  moduleList.value = productId ? ((await getModuleList(productId)) ?? []) : [];
}

function openSave(record?: PmApi.Story) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: undefined, moduleId: undefined, title: '', description: '', priority: 3, status: 'draft' };
  visible.value = true;
  onProductChange(form.value.productId);
}

async function submit() {
  if (!form.value.productId) {
    message.warning('请选择所属产品');
    return;
  }
  if (!form.value.title?.trim()) {
    message.warning('请填写需求标题');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editStory({ ...form.value, id: editingId.value });
    } else {
      await saveStory({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function openClose(record: PmApi.Story) {
  closeStory.value = record;
  closeForm.value = '';
  closeVisible.value = true;
}

async function submitClose() {
  await changeStoryStatus(closeStory.value!.id!, 'closed', closeForm.value || undefined);
  message.success('需求已关闭');
  closeVisible.value = false;
  load();
}

async function activate(record: PmApi.Story) {
  await changeStoryStatus(record.id!, 'active');
  message.success('需求已激活');
  load();
}

function openSplit(record: PmApi.Story) {
  splitForm.value = {
    storyId: record.id,
    name: `${record.title}-`,
    type: 'devel',
    assignedTo: undefined,
    status: 'wait',
    estimateHours: undefined,
    description: '',
  };
  splitVisible.value = true;
}

async function submitSplit() {
  if (!splitForm.value.name?.trim()) {
    message.warning('请填写任务名称');
    return;
  }
  saving.value = true;
  try {
    await saveTask({ ...splitForm.value });
    message.success('任务已拆分，可在任务管理中指派或由成员领取');
    splitVisible.value = false;
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Story) {
  Modal.confirm({
    title: `确认删除需求「${record.title}」？`,
    onOk: async () => {
      await removeStory(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProductList().then((res) => (productList.value = res ?? []));
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="需求标题"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.productId"
        :options="productList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="产品"
        style="width: 160px"
        @change="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '草稿', value: 'draft' },
          { label: '激活', value: 'active' },
          { label: '关闭', value: 'closed' },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增需求</Button>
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
        <template v-if="column.dataIndex === 'priority'">
          <Tag :color="priorityMap[record.priority]?.color || 'default'">
            {{ priorityMap[record.priority]?.text || record.priority }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button
            v-if="record.status !== 'closed'"
            size="small"
            type="link"
            @click="openClose(record)"
          >
            关闭
          </Button>
          <Button v-else size="small" type="link" @click="activate(record)">激活</Button>
          <Button
            v-if="record.status === 'active'"
            size="small"
            type="link"
            @click="openSplit(record)"
          >
            拆分任务
          </Button>
          <Button
            size="small"
            type="link"
            @click="((flowRecord = record), (flowVisible = true))"
          >
            流程
          </Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑需求' : '新增需求'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="所属产品" required>
          <Select
            v-model:value="form.productId"
            :options="productList.map((p) => ({ label: p.name, value: p.id }))"
            placeholder="选择产品"
            @change="onProductChange"
          />
        </FormItem>
        <FormItem label="所属模块">
          <Select
            v-model:value="form.moduleId"
            :options="moduleList.map((m) => ({ label: m.name, value: m.id }))"
            allow-clear
            placeholder="选择模块"
          />
        </FormItem>
        <FormItem label="需求标题" required>
          <Input v-model:value="form.title" :maxlength="200" placeholder="需求标题" />
        </FormItem>
        <FormItem label="优先级">
          <Select
            v-model:value="form.priority"
            :options="[
              { label: 'P1 紧急', value: 1 },
              { label: 'P2 高', value: 2 },
              { label: 'P3 中', value: 3 },
              { label: 'P4 低', value: 4 },
            ]"
          />
        </FormItem>
        <FormItem label="需求描述">
          <TextArea v-model:value="form.description" :maxlength="4000" :rows="4" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="splitVisible"
      :confirm-loading="saving"
      title="拆分任务"
      @ok="submitSplit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="任务名称" required>
          <Input v-model:value="splitForm.name" :maxlength="200" placeholder="任务名称" />
        </FormItem>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="任务类型">
            <Select
              v-model:value="splitForm.type"
              :options="[
                { label: '开发', value: 'devel' },
                { label: '测试', value: 'test' },
                { label: '设计', value: 'design' },
                { label: '文档', value: 'docs' },
              ]"
            />
          </FormItem>
          <FormItem class="flex-1" label="预计工时(小时)">
            <InputNumber v-model:value="splitForm.estimateHours" :min="0" :precision="1" style="width: 100%" />
          </FormItem>
        </div>
        <FormItem label="指派给(可空，由成员自行领取)">
          <Select
            v-model:value="splitForm.assignedTo"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="选择人员或留空"
          />
        </FormItem>
        <FormItem label="任务描述">
          <TextArea v-model:value="splitForm.description" :maxlength="1000" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="closeVisible"
      :confirm-loading="false"
      ok-text="确认关闭"
      title="关闭需求"
      @ok="submitClose"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="关闭原因">
          <TextArea v-model:value="closeForm" :maxlength="500" :rows="2" placeholder="如：已实现/不做/重复" />
        </FormItem>
      </Form>
    </Modal>
    <FlowModal
      v-model:open="flowVisible"
      :biz-id="flowRecord?.id"
      biz-type="story"
      @done="load"
    />
  </Page>
</template>
