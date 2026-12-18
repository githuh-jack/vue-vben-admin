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
  editFlowDef,
  editFlowNode,
  getFlowDefPage,
  getFlowNodeList,
  removeFlowDef,
  removeFlowNode,
  saveFlowDef,
  saveFlowNode,
} from '#/api/pm';

defineOptions({ name: 'PmFlow' });

const bizTypeMap: Record<string, { color: string; text: string }> = {
  story: { color: 'blue', text: '需求' },
  bug: { color: 'orange', text: '缺陷' },
};
const nodeTypeMap: Record<string, { color: string; text: string }> = {
  start: { color: 'green', text: '开始' },
  approval: { color: 'blue', text: '审批' },
  task: { color: 'purple', text: '执行' },
  end: { color: 'red', text: '结束' },
};
const roleOptions = [
  { label: '任意(*)', value: '*' },
  { label: '系统管理员', value: 'admin' },
  { label: '项目集负责人', value: 'owner' },
  { label: '产品经理', value: 'product' },
  { label: '项目经理', value: 'manager' },
  { label: '研发人员', value: 'dev' },
  { label: '测试人员', value: 'tester' },
];
const actionOptions = [
  { label: '同意(approve)', value: 'approve' },
  { label: '拒绝(reject)', value: 'reject' },
  { label: '转发(forward)', value: 'forward' },
  { label: '完成(complete)', value: 'complete' },
];

const loading = ref(false);
const list = shallowRef<PmApi.FlowDef[]>([]);
const query = reactive({ page: 1, limit: 10, keyword: '' });
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.FlowDef>({});

// 节点配置
const nodeVisible = ref(false);
const nodeSaving = ref(false);
const nodeEditVisible = ref(false);
const editingNodeId = ref<number | null>(null);
const currentDef = ref<PmApi.FlowDef | null>(null);
const nodeList = shallowRef<PmApi.FlowNode[]>([]);
const nodeForm = ref<PmApi.FlowNode>({});
const nodeActions = ref<string[]>([]);

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '流程编码', dataIndex: 'code', width: 140 },
  { title: '流程名称', dataIndex: 'name', width: 160 },
  { title: '业务类型', dataIndex: 'bizType', width: 100 },
  { title: '节点数', dataIndex: 'nodeCount', width: 80 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '说明', dataIndex: 'description' },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

const nodeColumns = [
  { title: '排序', dataIndex: 'sort', width: 70 },
  { title: '节点标识', dataIndex: 'nodeKey', width: 110 },
  { title: '节点名称', dataIndex: 'nodeName', width: 120 },
  { title: '类型', dataIndex: 'nodeType', width: 90 },
  { title: '处理角色', dataIndex: 'handlerRole', width: 120 },
  { title: '可用操作', dataIndex: 'actions', width: 200 },
  { title: '同意后', dataIndex: 'approveTo', width: 100 },
  { title: '拒绝后', dataIndex: 'rejectTo', width: 100 },
  { title: '回写状态', dataIndex: 'bizStatus', width: 100 },
  { title: '操作', key: 'action', width: 120, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getFlowDefPage({ ...query });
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

function openSave(record?: PmApi.FlowDef) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { code: '', name: '', bizType: 'story', description: '', status: 1 };
  visible.value = true;
}

async function submit() {
  if (!form.value.code?.trim()) {
    message.warning('请填写流程编码');
    return;
  }
  if (!form.value.name?.trim()) {
    message.warning('请填写流程名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editFlowDef({ ...form.value, id: editingId.value });
    } else {
      await saveFlowDef({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.FlowDef) {
  Modal.confirm({
    title: `确认删除流程「${record.name}」及其节点配置？`,
    onOk: async () => {
      await removeFlowDef(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

// ==================== 节点配置 ====================
async function openNodes(record: PmApi.FlowDef) {
  currentDef.value = record;
  nodeVisible.value = true;
  await loadNodes(record.id!);
}

async function loadNodes(defId: number) {
  nodeList.value = (await getFlowNodeList(defId)) ?? [];
}

function openNodeSave(record?: PmApi.FlowNode) {
  editingNodeId.value = record?.id ?? null;
  nodeForm.value = record
    ? { ...record }
    : { nodeKey: '', nodeName: '', nodeType: 'approval', sort: nodeList.value.length + 1, handlerRole: '*', actions: 'approve,reject', approveTo: undefined, rejectTo: undefined, bizStatus: undefined };
  nodeActions.value = record?.actions ? record.actions.split(',').filter((s) => s) : ['approve', 'reject'];
  nodeEditVisible.value = true;
}

async function submitNode() {
  if (!nodeForm.value.nodeKey?.trim()) {
    message.warning('请填写节点标识');
    return;
  }
  if (!nodeForm.value.nodeName?.trim()) {
    message.warning('请填写节点名称');
    return;
  }
  nodeSaving.value = true;
  try {
    const data = { ...nodeForm.value, defId: currentDef.value?.id, actions: nodeActions.value.join(',') };
    if (editingNodeId.value) {
      await editFlowNode({ ...data, id: editingNodeId.value });
    } else {
      await saveFlowNode(data);
    }
    message.success('保存成功');
    nodeEditVisible.value = false;
    await loadNodes(currentDef.value!.id!);
    // 更新列表节点数
    load();
  } finally {
    nodeSaving.value = false;
  }
}

function removeNode(record: PmApi.FlowNode) {
  Modal.confirm({
    title: `确认删除节点「${record.nodeName}」？`,
    onOk: async () => {
      await removeFlowNode(record.id!);
      message.success('删除成功');
      await loadNodes(currentDef.value!.id!);
      load();
    },
  });
}

onMounted(() => {
  load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="流程编码/名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增流程</Button>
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
      :scroll="{ x: 1100 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'bizType'">
          <Tag :color="bizTypeMap[record.bizType]?.color || 'default'">
            {{ bizTypeMap[record.bizType]?.text || record.bizType }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openNodes(record)">节点配置</Button>
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑流程' : '新增流程'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="流程编码" required>
          <Input v-model:value="form.code" :maxlength="50" placeholder="如 story_flow" />
        </FormItem>
        <FormItem label="流程名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="流程名称" />
        </FormItem>
        <FormItem label="业务类型" required>
          <Select
            v-model:value="form.bizType"
            :options="[
              { label: '需求', value: 'story' },
              { label: '缺陷', value: 'bug' },
            ]"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="说明">
          <TextArea v-model:value="form.description" :maxlength="500" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="nodeVisible"
      :footer="null"
      :title="`节点配置 - ${currentDef?.name ?? ''}`"
      width="1000px"
    >
      <div class="mb-2">
        <Button type="primary" @click="openNodeSave()">新增节点</Button>
      </div>
      <Table
        :columns="nodeColumns"
        :data-source="nodeList"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'nodeType'">
            <Tag :color="nodeTypeMap[record.nodeType]?.color || 'default'">
              {{ nodeTypeMap[record.nodeType]?.text || record.nodeType }}
            </Tag>
          </template>
          <template v-else-if="column.dataIndex === 'handlerRole'">
            {{ roleOptions.find((r) => r.value === record.handlerRole)?.label || record.handlerRole }}
          </template>
          <template v-else-if="column.dataIndex === 'approveTo'">
            {{ nodeList.find((n) => n.nodeKey === record.approveTo)?.nodeName || record.approveTo || '-' }}
          </template>
          <template v-else-if="column.dataIndex === 'rejectTo'">
            {{
              record.rejectTo
                ? nodeList.find((n) => n.nodeKey === record.rejectTo)?.nodeName || record.rejectTo
                : '终止'
            }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Button size="small" type="link" @click="openNodeSave(record)">编辑</Button>
            <Button size="small" type="link" danger @click="removeNode(record)">删除</Button>
          </template>
        </template>
      </Table>
    </Modal>

    <Modal
      v-model:open="nodeEditVisible"
      :confirm-loading="nodeSaving"
      :title="editingNodeId ? '编辑节点' : '新增节点'"
      @ok="submitNode"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="节点标识" required>
          <Input v-model:value="nodeForm.nodeKey" :maxlength="50" placeholder="如 review" />
        </FormItem>
        <FormItem label="节点名称" required>
          <Input v-model:value="nodeForm.nodeName" :maxlength="50" placeholder="如 产品评审" />
        </FormItem>
        <FormItem label="节点类型">
          <Select
            v-model:value="nodeForm.nodeType"
            :options="[
              { label: '开始(start)', value: 'start' },
              { label: '审批(approval)', value: 'approval' },
              { label: '执行(task)', value: 'task' },
              { label: '结束(end)', value: 'end' },
            ]"
          />
        </FormItem>
        <FormItem label="排序">
          <Input v-model:value="nodeForm.sort" type="number" />
        </FormItem>
        <FormItem label="处理角色">
          <Select v-model:value="nodeForm.handlerRole" :options="roleOptions" />
        </FormItem>
        <FormItem label="可用操作">
          <Select v-model:value="nodeActions" :options="actionOptions" mode="multiple" />
        </FormItem>
        <FormItem label="同意后进入节点">
          <Select
            v-model:value="nodeForm.approveTo"
            :options="nodeList.map((n) => ({ label: n.nodeName, value: n.nodeKey }))"
            allow-clear
            placeholder="选择节点"
          />
        </FormItem>
        <FormItem label="拒绝后进入节点">
          <Select
            v-model:value="nodeForm.rejectTo"
            :options="nodeList.map((n) => ({ label: n.nodeName, value: n.nodeKey }))"
            allow-clear
            placeholder="留空=终止流程"
          />
        </FormItem>
        <FormItem label="进入节点回写业务状态">
          <Select
            v-model:value="nodeForm.bizStatus"
            :options="[
              { label: 'draft(草稿)', value: 'draft' },
              { label: 'active(激活)', value: 'active' },
              { label: 'resolved(已解决)', value: 'resolved' },
              { label: 'closed(关闭)', value: 'closed' },
            ]"
            allow-clear
            placeholder="不回写"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
