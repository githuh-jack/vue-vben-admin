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
import {
  claimBug,
  closeBug,
  editBug,
  forwardBug,
  getBugPage,
  getProductList,
  getProjectList,
  getUserList,
  removeBug,
  resolveBug,
  saveBug,
  verifyBug,
} from '#/api/pm';
import FlowModal from '../components/FlowModal.vue';

defineOptions({ name: 'PmBug' });

const severityMap: Record<number, { color: string; text: string }> = {
  1: { color: 'red', text: '致命' },
  2: { color: 'orange', text: '严重' },
  3: { color: 'blue', text: '一般' },
  4: { color: 'default', text: '轻微' },
};
const statusMap: Record<string, { color: string; text: string }> = {
  active: { color: 'error', text: '激活' },
  resolved: { color: 'processing', text: '已解决' },
  closed: { color: 'success', text: '已关闭' },
};
const resolutionMap: Record<string, string> = {
  fixed: '已修复',
  bydesign: '设计如此',
  notrepro: '无法重现',
  duplicate: '重复缺陷',
};

const loading = ref(false);
const list = shallowRef<PmApi.Bug[]>([]);
const productList = shallowRef<PmApi.Product[]>([]);
const projectList = shallowRef<PmApi.Project[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  projectId: undefined as number | undefined,
  status: undefined as string | undefined,
  severity: undefined as number | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Bug>({});

// 解决弹窗
const resolveVisible = ref(false);
const resolveBugItem = ref<PmApi.Bug | null>(null);
const resolveForm = ref('fixed');
const resolveRemark = ref('');

// 转发弹窗
const forwardVisible = ref(false);
const forwardItem = ref<PmApi.Bug | null>(null);
const forwardTo = ref<number | undefined>(undefined);
const forwardRemark = ref('');

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '缺陷标题', dataIndex: 'title', width: 220 },
  { title: '产品', dataIndex: 'productName', width: 120 },
  { title: '项目', dataIndex: 'projectName', width: 120 },
  { title: '严重程度', dataIndex: 'severity', width: 95 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '解决方案', dataIndex: 'resolution', width: 100 },
  { title: '指派给', dataIndex: 'assignedName', width: 95 },
  { title: '操作', key: 'action', width: 250, fixed: 'right' as const },
];

// 流程弹窗
const flowVisible = ref(false);
const flowRecord = ref<PmApi.Bug | null>(null);

async function load() {
  loading.value = true;
  try {
    const res: any = await getBugPage({ ...query });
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

function openSave(record?: PmApi.Bug) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { productId: undefined, projectId: query.projectId, title: '', steps: '', severity: 3, assignedTo: undefined };
  visible.value = true;
}

async function submit() {
  if (!form.value.title?.trim()) {
    message.warning('请填写缺陷标题');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editBug({ ...form.value, id: editingId.value });
    } else {
      await saveBug({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function openResolve(record: PmApi.Bug) {
  resolveBugItem.value = record;
  resolveForm.value = 'fixed';
  resolveRemark.value = '';
  resolveVisible.value = true;
}

async function submitResolve() {
  await resolveBug(
    resolveBugItem.value!.id!,
    resolveForm.value,
    resolveRemark.value || undefined,
  );
  message.success('已标记解决');
  resolveVisible.value = false;
  load();
}

function claim(record: PmApi.Bug) {
  Modal.confirm({
    title: `确认领取缺陷「${record.title}」？`,
    onOk: async () => {
      await claimBug(record.id!);
      message.success('领取成功');
      load();
    },
  });
}

function openForward(record: PmApi.Bug) {
  forwardItem.value = record;
  forwardTo.value = undefined;
  forwardRemark.value = '';
  forwardVisible.value = true;
}

async function submitForward() {
  if (!forwardTo.value) {
    message.warning('请选择转发对象');
    return;
  }
  await forwardBug(forwardItem.value!.id!, forwardTo.value, forwardRemark.value || undefined);
  message.success('转发成功');
  forwardVisible.value = false;
  load();
}

async function verify(record: PmApi.Bug, pass: boolean) {
  await verifyBug(record.id!, pass);
  message.success(pass ? '验证通过，缺陷已关闭' : '验证不通过，缺陷已重新激活');
  load();
}

async function close(record: PmApi.Bug) {
  await closeBug(record.id!);
  message.success('缺陷已关闭');
  load();
}

function remove(record: PmApi.Bug) {
  Modal.confirm({
    title: `确认删除缺陷「${record.title}」？`,
    onOk: async () => {
      await removeBug(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  getProductList().then((res) => (productList.value = res ?? []));
  getProjectList().then((res) => (projectList.value = res ?? []));
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="缺陷标题"
        style="width: 190px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.productId"
        :options="productList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="产品"
        style="width: 150px"
        @change="search"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
        allow-clear
        placeholder="项目"
        style="width: 150px"
        @change="search"
      />
      <Select
        v-model:value="query.severity"
        :options="[
          { label: '致命', value: 1 },
          { label: '严重', value: 2 },
          { label: '一般', value: 3 },
          { label: '轻微', value: 4 },
        ]"
        allow-clear
        placeholder="严重程度"
        style="width: 110px"
        @change="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '激活', value: 'active' },
          { label: '已解决', value: 'resolved' },
          { label: '已关闭', value: 'closed' },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 110px"
        @change="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">提交缺陷</Button>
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
        <template v-if="column.dataIndex === 'severity'">
          <Tag :color="severityMap[record.severity]?.color || 'default'">
            {{ severityMap[record.severity]?.text || record.severity }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'resolution'">
          {{ record.resolution ? (resolutionMap[record.resolution] || record.resolution) : '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status === 'active' && !record.assignedTo"
            size="small"
            type="link"
            @click="claim(record)"
          >
            领取
          </Button>
          <Button v-if="record.status === 'active'" size="small" type="link" @click="openResolve(record)">
            解决
          </Button>
          <Button
            v-if="record.status === 'active'"
            size="small"
            type="link"
            @click="openForward(record)"
          >
            转发
          </Button>
          <template v-if="record.status === 'resolved'">
            <Button size="small" type="link" @click="verify(record, true)">验证通过</Button>
            <Button size="small" type="link" @click="verify(record, false)">验证不通过</Button>
          </template>
          <Button v-if="record.status === 'active'" size="small" type="link" @click="close(record)">
            关闭
          </Button>
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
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
      :title="editingId ? '编辑缺陷' : '提交缺陷'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="缺陷标题" required>
          <Input v-model:value="form.title" :maxlength="200" placeholder="一句话描述缺陷" />
        </FormItem>
        <div class="flex gap-3">
          <FormItem class="flex-1" label="所属产品">
            <Select
              v-model:value="form.productId"
              :options="productList.map((p) => ({ label: p.name, value: p.id }))"
              allow-clear
              placeholder="选择产品"
            />
          </FormItem>
          <FormItem class="flex-1" label="所属项目">
            <Select
              v-model:value="form.projectId"
              :options="projectList.map((p) => ({ label: p.name, value: p.id }))"
              allow-clear
              placeholder="选择项目"
            />
          </FormItem>
        </div>
        <FormItem label="严重程度">
          <Select
            v-model:value="form.severity"
            :options="[
              { label: '1 致命', value: 1 },
              { label: '2 严重', value: 2 },
              { label: '3 一般', value: 3 },
              { label: '4 轻微', value: 4 },
            ]"
          />
        </FormItem>
        <FormItem label="指派给">
          <Select
            v-model:value="form.assignedTo"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="选择研发人员"
          />
        </FormItem>
        <FormItem label="重现步骤">
          <TextArea v-model:value="form.steps" :maxlength="4000" :rows="4" placeholder="1. 打开xx页面&#10;2. 点击xx&#10;3. 出现xx" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="resolveVisible"
      ok-text="确认解决"
      title="解决缺陷"
      @ok="submitResolve"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="解决方案">
          <Select
            v-model:value="resolveForm"
            :options="[
              { label: '已修复', value: 'fixed' },
              { label: '设计如此', value: 'bydesign' },
              { label: '无法重现', value: 'notrepro' },
              { label: '重复缺陷', value: 'duplicate' },
            ]"
          />
        </FormItem>
        <FormItem label="解决说明(选填)">
          <TextArea v-model:value="resolveRemark" :rows="3" placeholder="说明问题原因与处理方式" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="forwardVisible"
      ok-text="确认转发"
      title="转发缺陷"
      @ok="submitForward"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="转发给" required>
          <Select
            v-model:value="forwardTo"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            show-search
            option-filter-prop="label"
            placeholder="选择人员"
          />
        </FormItem>
        <FormItem label="转发说明(不必填)">
          <TextArea v-model:value="forwardRemark" :rows="3" placeholder="补充说明，帮助对方了解上下文" />
        </FormItem>
      </Form>
    </Modal>
    <FlowModal
      v-model:open="flowVisible"
      :biz-id="flowRecord?.id"
      biz-type="bug"
      @done="load"
    />
  </Page>
</template>
