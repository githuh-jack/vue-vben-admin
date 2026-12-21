<script setup lang="ts">
import type { PmApi } from '#/api/pm';

import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Drawer,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import {
  createPmFlowDef,
  createPmFlowNode,
  deletePmFlowDef,
  deletePmFlowNode,
  getPmFlowDefPage,
  getPmFlowNodeList,
  updatePmFlowDef,
  updatePmFlowNode,
} from '#/api/pm';

import {
  ENABLE_STATUS_OPTIONS,
  FLOW_ACTION_LABELS,
  FLOW_BIZ_TYPE_LABELS,
  FLOW_BIZ_TYPE_OPTIONS,
  FLOW_NODE_TYPE_LABELS,
  FLOW_NODE_TYPE_OPTIONS,
} from '../shared';

defineOptions({ name: 'PmFlow' });

const dataList = shallowRef<PmApi.FlowDef[]>([]);
const loading = ref(false);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  bizType: undefined as string | undefined,
});

const modalVisible = ref(false);
const modalTitle = ref('新增流程');
const submitLoading = ref(false);
const isEdit = ref(false);
const formRef = ref();

const formState = reactive<PmApi.FlowDef>({
  id: undefined,
  code: '',
  name: '',
  bizType: 'story',
  description: '',
  status: 1,
});

const rules: Record<string, any> = {
  code: [{ required: true, message: '请输入流程编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入流程名称', trigger: 'blur' }],
  bizType: [{ required: true, message: '请选择业务类型', trigger: 'change' }],
};

const columns = [
  { title: '编码', dataIndex: 'code', key: 'code', width: 160 },
  { title: '名称', dataIndex: 'name', key: 'name', width: 180 },
  { title: '业务类型', dataIndex: 'bizType', key: 'bizType', width: 110 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '节点数', dataIndex: 'nodeCount', key: 'nodeCount', width: 90 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

// ==================== 节点配置 ====================
const drawerVisible = ref(false);
const currentDef = ref<PmApi.FlowDef>();
const nodeList = shallowRef<PmApi.FlowNode[]>([]);
const nodeLoading = ref(false);

const nodeModalVisible = ref(false);
const nodeModalTitle = ref('新增节点');
const nodeSubmitLoading = ref(false);
const nodeIsEdit = ref(false);
const nodeFormRef = ref();

const nodeForm = reactive<PmApi.FlowNode>({
  id: undefined,
  defId: undefined,
  nodeKey: '',
  nodeName: '',
  nodeType: 'approval',
  sort: 0,
  handlerRole: '',
  actions: '',
  approveTo: '',
  rejectTo: '',
  bizStatus: '',
});

const nodeRules: Record<string, any> = {
  nodeKey: [{ required: true, message: '请输入节点编码', trigger: 'blur' }],
  nodeName: [{ required: true, message: '请输入节点名称', trigger: 'blur' }],
};

const nodeColumns = [
  { title: '节点编码', dataIndex: 'nodeKey', key: 'nodeKey', width: 140 },
  { title: '节点名称', dataIndex: 'nodeName', key: 'nodeName', width: 140 },
  { title: '节点类型', dataIndex: 'nodeType', key: 'nodeType', width: 100 },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 80 },
  { title: '处理角色', dataIndex: 'handlerRole', key: 'handlerRole', width: 110 },
  { title: '可用操作', dataIndex: 'actions', key: 'actions', width: 150 },
  { title: '同意后', dataIndex: 'approveTo', key: 'approveTo', width: 110 },
  { title: '拒绝后', dataIndex: 'rejectTo', key: 'rejectTo', width: 110 },
  { title: '业务状态', dataIndex: 'bizStatus', key: 'bizStatus', width: 110 },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

function actionLabels(actions?: string) {
  if (!actions) return '-';
  return actions
    .split(',')
    .filter(Boolean)
    .map((action) => FLOW_ACTION_LABELS[action] || action)
    .join('、');
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = (await getPmFlowDefPage({ ...query })) ?? {};
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    message.error('加载流程定义失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = '';
  query.bizType = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  Object.assign(formState, {
    id: undefined,
    code: '',
    name: '',
    bizType: 'story',
    description: '',
    status: 1,
  });
}

function handleAdd() {
  resetForm();
  isEdit.value = false;
  modalTitle.value = '新增流程';
  modalVisible.value = true;
}

function handleEdit(record: PmApi.FlowDef) {
  resetForm();
  Object.assign(formState, record);
  isEdit.value = true;
  modalTitle.value = '编辑流程';
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    if (isEdit.value) {
      await updatePmFlowDef({ ...formState });
      message.success('修改成功');
    } else {
      await createPmFlowDef({ ...formState });
      message.success('新增成功');
    }
    modalVisible.value = false;
    await loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmFlowDef(id);
    message.success('删除成功');
    await loadData();
  } catch {
    message.error('删除失败');
  }
}

async function loadNodes() {
  if (!currentDef.value?.id) {
    nodeList.value = [];
    return;
  }
  nodeLoading.value = true;
  try {
    nodeList.value = (await getPmFlowNodeList(currentDef.value.id)) ?? [];
  } catch {
    message.error('加载流程节点失败');
  } finally {
    nodeLoading.value = false;
  }
}

function handleNodeConfig(record: PmApi.FlowDef) {
  currentDef.value = record;
  drawerVisible.value = true;
  loadNodes();
}

function resetNodeForm() {
  Object.assign(nodeForm, {
    id: undefined,
    defId: currentDef.value?.id,
    nodeKey: '',
    nodeName: '',
    nodeType: 'approval',
    sort: 0,
    handlerRole: '',
    actions: '',
    approveTo: '',
    rejectTo: '',
    bizStatus: '',
  });
}

function handleNodeAdd() {
  resetNodeForm();
  nodeIsEdit.value = false;
  nodeModalTitle.value = '新增节点';
  nodeModalVisible.value = true;
}

function handleNodeEdit(record: PmApi.FlowNode) {
  resetNodeForm();
  Object.assign(nodeForm, record);
  nodeIsEdit.value = true;
  nodeModalTitle.value = '编辑节点';
  nodeModalVisible.value = true;
}

async function handleNodeSubmit() {
  try {
    await nodeFormRef.value?.validate();
    nodeSubmitLoading.value = true;
    const payload = { ...nodeForm, defId: currentDef.value?.id };
    if (nodeIsEdit.value) {
      await updatePmFlowNode(payload);
      message.success('修改成功');
    } else {
      await createPmFlowNode(payload);
      message.success('新增成功');
    }
    nodeModalVisible.value = false;
    await loadNodes();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    nodeSubmitLoading.value = false;
  }
}

async function handleNodeDelete(id: number) {
  try {
    await deletePmFlowNode(id);
    message.success('删除成功');
    await loadNodes();
  } catch {
    message.error('删除失败');
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入流程名称/编码"
        style="width: 220px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.bizType"
        :options="FLOW_BIZ_TYPE_OPTIONS"
        allow-clear
        placeholder="业务类型"
        style="width: 140px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增流程</Button>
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
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'bizType'">
          <Tag :color="record.bizType === 'bug' ? 'red' : 'blue'">
            {{ FLOW_BIZ_TYPE_LABELS[record.bizType] || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'description'">
          {{ record.description || '-' }}
        </template>
        <template v-else-if="column.key === 'nodeCount'">
          {{ record.nodeCount ?? 0 }}
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              type="link"
              size="small"
              @click="handleNodeConfig(record)"
            >
              节点配置
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该流程吗？"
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
      :confirm-loading="submitLoading"
      :title="modalTitle"
      width="600px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="流程编码" name="code">
          <Input v-model:value="formState.code" placeholder="请输入流程编码" />
        </FormItem>
        <FormItem label="流程名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入流程名称" />
        </FormItem>
        <FormItem label="业务类型" name="bizType">
          <Select
            v-model:value="formState.bizType"
            :options="FLOW_BIZ_TYPE_OPTIONS"
            placeholder="请选择业务类型"
          />
        </FormItem>
        <FormItem label="描述" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :rows="3"
            placeholder="请输入描述"
          />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="ENABLE_STATUS_OPTIONS"
            placeholder="请选择状态"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer
      v-model:open="drawerVisible"
      :title="`节点配置 - ${currentDef?.name || ''}`"
      width="1000"
    >
      <div class="mb-4 flex items-center gap-2">
        <Button type="primary" @click="handleNodeAdd">新增节点</Button>
        <Button @click="loadNodes">刷新</Button>
      </div>
      <Table
        :columns="nodeColumns"
        :data-source="nodeList"
        :loading="nodeLoading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 1150 }"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'nodeType'">
            {{ FLOW_NODE_TYPE_LABELS[record.nodeType] || '-' }}
          </template>
          <template v-else-if="column.key === 'handlerRole'">
            {{ record.handlerRole || '-' }}
          </template>
          <template v-else-if="column.key === 'actions'">
            {{ actionLabels(record.actions) }}
          </template>
          <template v-else-if="column.key === 'approveTo'">
            {{ record.approveTo || '-' }}
          </template>
          <template v-else-if="column.key === 'rejectTo'">
            {{ record.rejectTo || '-' }}
          </template>
          <template v-else-if="column.key === 'bizStatus'">
            {{ record.bizStatus || '-' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <Space>
              <Button type="link" size="small" @click="handleNodeEdit(record)">
                编辑
              </Button>
              <Popconfirm
                title="确定删除该节点吗？"
                @confirm="handleNodeDelete(record.id)"
              >
                <Button danger type="link" size="small">删除</Button>
              </Popconfirm>
            </Space>
          </template>
        </template>
      </Table>
    </Drawer>

    <Modal
      v-model:open="nodeModalVisible"
      :confirm-loading="nodeSubmitLoading"
      :title="nodeModalTitle"
      width="640px"
      @ok="handleNodeSubmit"
    >
      <Form
        ref="nodeFormRef"
        :label-col="{ span: 5 }"
        :model="nodeForm"
        :rules="nodeRules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="节点编码" name="nodeKey">
          <Input v-model:value="nodeForm.nodeKey" placeholder="请输入节点编码" />
        </FormItem>
        <FormItem label="节点名称" name="nodeName">
          <Input v-model:value="nodeForm.nodeName" placeholder="请输入节点名称" />
        </FormItem>
        <FormItem label="节点类型" name="nodeType">
          <Select
            v-model:value="nodeForm.nodeType"
            :options="FLOW_NODE_TYPE_OPTIONS"
            placeholder="请选择节点类型"
          />
        </FormItem>
        <FormItem label="排序" name="sort">
          <InputNumber
            v-model:value="nodeForm.sort"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="处理角色" name="handlerRole">
          <Input
            v-model:value="nodeForm.handlerRole"
            placeholder="请输入处理角色"
          />
        </FormItem>
        <FormItem label="可用操作" name="actions">
          <Input
            v-model:value="nodeForm.actions"
            placeholder="多个动作用英文逗号分隔，如 approve,reject"
          />
        </FormItem>
        <FormItem label="同意后节点" name="approveTo">
          <Input
            v-model:value="nodeForm.approveTo"
            placeholder="请输入同意后流转节点编码"
          />
        </FormItem>
        <FormItem label="拒绝后节点" name="rejectTo">
          <Input
            v-model:value="nodeForm.rejectTo"
            placeholder="请输入拒绝后流转节点编码"
          />
        </FormItem>
        <FormItem label="业务状态" name="bizStatus">
          <Input
            v-model:value="nodeForm.bizStatus"
            placeholder="请输入节点对应的业务状态"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
