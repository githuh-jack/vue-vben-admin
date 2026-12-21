<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';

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
  claimPmBug,
  closePmBug,
  createPmBug,
  deletePmBug,
  forwardPmBug,
  getPmBugPage,
  getPmProductList,
  getPmProjectList,
  getPmReleaseList,
  getPmStoryList,
  getPmUserList,
  resolvePmBug,
  startPmFlow,
  updatePmBug,
  verifyPmBug,
} from '#/api/pm';

import {
  BUG_SEVERITY_LABELS,
  BUG_SEVERITY_OPTIONS,
  BUG_STATUS_LABELS,
  BUG_STATUS_OPTIONS,
  RESOLUTION_LABELS,
  RESOLUTION_OPTIONS,
} from '../shared';
import LifecycleDrawer from '../shared/lifecycle-drawer.vue';
import PmDetailDrawer from '../shared/detail-drawer.vue';

defineOptions({ name: 'PmBug' });

interface BugForm {
  id?: number;
  productId?: number;
  projectId?: number;
  title: string;
  steps?: string;
  severity?: number;
  assignedTo?: number;
  /** 关联需求ID */
  storyId?: number;
  /** 关联发布ID */
  releaseId?: number;
}

const dataList = ref<PmApi.Bug[]>([]);
const lifecycleVisible = ref(false);
const lifecycleId = ref<number>();
const lifecycleTitle = ref('');

function openLifecycle(record: PmApi.Bug) {
  lifecycleId.value = record.id;
  lifecycleTitle.value = record.title;
  lifecycleVisible.value = true;
}
const loading = ref(false);
const total = ref(0);

const productList = ref<PmApi.Product[]>([]);
const projectList = ref<PmApi.Project[]>([]);
const userList = ref<PmApi.User[]>([]);
const storyList = ref<PmApi.Story[]>([]);
const releaseList = ref<PmApi.Release[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  productId: undefined as number | undefined,
  projectId: undefined as number | undefined,
  status: undefined as string | undefined,
  severity: undefined as number | undefined,
  assignedTo: undefined as number | undefined,
});

const productOptions = computed(() =>
  productList.value.map((item) => ({ label: item.name, value: item.id! })),
);
const projectOptions = computed(() =>
  projectList.value.map((item) => ({ label: item.name, value: item.id! })),
);
const userOptions = computed(() =>
  userList.value.map((item) => ({
    label: item.realName || item.username,
    value: item.id!,
  })),
);
const projectNameMap = computed(() => {
  const map: Record<number, string> = {};
  projectList.value.forEach((item) => {
    if (item.id) map[item.id] = item.name;
  });
  return map;
});

// ==================== 缺陷详情 ====================
const detailVisible = ref(false);
const detailRecord = ref<PmApi.Bug>();
const detailFields = computed(() => {
  const record = detailRecord.value;
  if (!record) {
    return [];
  }
  return [
    { label: '缺陷标题', span: 2, value: record.title },
    { label: '所属产品', value: record.productName || '-' },
    { label: '关联需求', value: record.storyTitle || '-' },
    { label: '关联发布', value: record.releaseName || '-' },
    {
      label: '所属项目',
      value: record.projectId
        ? projectNameMap.value[record.projectId] || `#${record.projectId}`
        : '-',
    },
    {
      label: '严重程度',
      value: BUG_SEVERITY_LABELS[record.severity ?? 0] || '-',
    },
    {
      label: '状态',
      value: BUG_STATUS_LABELS[record.status || ''] || record.status || '-',
    },
    { label: '提出人', value: record.openedByName || '-' },
    { label: '指派给', value: record.assignedToName || '-' },
    { label: '解决人', value: record.resolvedByName || '-' },
    {
      label: '解决方案',
      value: RESOLUTION_LABELS[record.resolution || ''] || '-',
    },
    { label: '解决说明', value: record.resolveRemark || '-' },
    { label: '备注', value: record.remark || '-' },
    { label: '创建时间', value: record.sys001 || '-' },
    { label: '复现步骤', span: 2, value: record.steps || '-' },
  ];
});

function openDetail(record: PmApi.Bug) {
  detailRecord.value = record;
  detailVisible.value = true;
}

const statusColorMap: Record<string, string> = {
  active: 'error',
  resolved: 'warning',
  closed: 'default',
};
const severityColorMap: Record<number, string> = {
  1: 'default',
  2: 'blue',
  3: 'orange',
  4: 'red',
};

const columns = [
  { title: '标题', dataIndex: 'title', key: 'title', width: 220 },
  { title: '产品', dataIndex: 'productName', key: 'productName', width: 140 },
  { title: '所属项目', key: 'project', width: 150 },
  { title: '严重程度', dataIndex: 'severity', key: 'severity', width: 100 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  {
    title: '提出人',
    dataIndex: 'openedByName',
    key: 'openedByName',
    width: 110,
  },
  {
    title: '指派给',
    dataIndex: 'assignedToName',
    key: 'assignedToName',
    width: 110,
  },
  {
    title: '解决人',
    dataIndex: 'resolvedByName',
    key: 'resolvedByName',
    width: 110,
  },
  { title: '操作', key: 'action', width: 490, fixed: 'right' as const },
];

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();
const formState = ref<BugForm>({
  id: undefined,
  productId: undefined,
  projectId: undefined,
  title: '',
  steps: '',
  severity: 2,
  assignedTo: undefined,
  storyId: undefined,
  releaseId: undefined,
});

const storyOptions = computed(() =>
  storyList.value.map((item) => ({ label: item.title, value: item.id! })),
);
const releaseOptions = computed(() =>
  releaseList.value.map((item) => ({ label: item.name, value: item.id! })),
);

async function loadBizOptions(productId?: number) {
  if (!productId) {
    storyList.value = [];
    releaseList.value = [];
    return;
  }
  try {
    const [stories, releases] = await Promise.all([
      getPmStoryList({ productId }),
      getPmReleaseList({ productId }),
    ]);
    storyList.value = stories || [];
    releaseList.value = releases || [];
  } catch {
    // 失败由全局拦截器提示
  }
}

function handleFormProductChange(value?: number) {
  formState.value.storyId = undefined;
  formState.value.releaseId = undefined;
  loadBizOptions(value);
}

async function handleStartFlow(record: PmApi.Bug) {
  try {
    await startPmFlow('bug', record.id!);
    message.success('流程已发起');
  } catch {
    // 失败由全局拦截器提示
  }
}

const rules = computed<Record<string, any>>(() => ({
  productId: isEdit.value
    ? []
    : [{ required: true, message: '请选择产品', trigger: 'change' }],
  title: [
    { required: true, message: '请输入缺陷标题', trigger: 'blur' },
  ],
}));

// 转发
const forwardVisible = ref(false);
const forwardSubmitting = ref(false);
const forwardBugId = ref<number>();
const forwardForm = reactive<{ toUserId?: number; remark: string }>({
  toUserId: undefined,
  remark: '',
});

// 解决
const resolveVisible = ref(false);
const resolveSubmitting = ref(false);
const resolveBugId = ref<number>();
const resolveForm = reactive<{ resolution: string; remark: string }>({
  resolution: 'fixed',
  remark: '',
});

// 关闭
const closeVisible = ref(false);
const closeSubmitting = ref(false);
const closeBugId = ref<number>();
const closeRemark = ref('');

// 验证
const verifyVisible = ref(false);
const verifySubmitting = ref(false);
const verifyBugId = ref<number>();
const verifyPass = ref(true);
const verifyRemark = ref('');

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmBugPage({ ...query });
    dataList.value = res?.items ?? res?.list ?? [];
    total.value = res?.total ?? 0;
  } catch {
    message.error('加载缺陷列表失败');
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  try {
    const [products, projects, users] = await Promise.all([
      getPmProductList(),
      getPmProjectList(),
      getPmUserList(),
    ]);
    productList.value = products || [];
    projectList.value = projects || [];
    userList.value = users || [];
  } catch {
    message.error('加载下拉数据失败');
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = '';
  query.productId = undefined;
  query.projectId = undefined;
  query.status = undefined;
  query.severity = undefined;
  query.assignedTo = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新建缺陷';
  formState.value = {
    id: undefined,
    productId: undefined,
    projectId: undefined,
    title: '',
    steps: '',
    severity: 2,
    assignedTo: undefined,
    storyId: undefined,
    releaseId: undefined,
  };
  storyList.value = [];
  releaseList.value = [];
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Bug) {
  isEdit.value = true;
  modalTitle.value = '编辑缺陷';
  formState.value = {
    id: record.id,
    productId: record.productId,
    projectId: record.projectId,
    title: record.title,
    steps: record.steps || '',
    severity: record.severity ?? 2,
    assignedTo: record.assignedTo,
    storyId: record.storyId,
    releaseId: record.releaseId,
  };
  loadBizOptions(record.productId);
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    const payload: PmApi.Bug = { ...formState.value };
    if (isEdit.value) {
      const { id, title, steps, severity, assignedTo, storyId, releaseId } =
        payload;
      await updatePmBug({
        id,
        title,
        steps,
        severity,
        assignedTo,
        storyId,
        releaseId,
      });
      message.success('修改成功');
    } else {
      await createPmBug(payload);
      message.success('创建成功');
    }
    modalVisible.value = false;
    loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmBug(id);
    message.success('删除成功');
    loadData();
  } catch {
    message.error('删除失败');
  }
}

async function handleClaim(record: PmApi.Bug) {
  try {
    await claimPmBug(record.id!);
    message.success('领取成功');
    loadData();
  } catch {
    message.error('领取失败');
  }
}

function openForward(record: PmApi.Bug) {
  forwardBugId.value = record.id;
  forwardForm.toUserId = undefined;
  forwardForm.remark = '';
  forwardVisible.value = true;
}

async function handleForward() {
  if (!forwardForm.toUserId) {
    message.warning('请选择转发人');
    return;
  }
  if (!forwardForm.remark.trim()) {
    message.warning('请填写转交备注');
    return;
  }
  try {
    forwardSubmitting.value = true;
    await forwardPmBug(
      forwardBugId.value!,
      forwardForm.toUserId,
      forwardForm.remark.trim(),
    );
    message.success('转发成功');
    forwardVisible.value = false;
    loadData();
  } catch {
    message.error('转发失败');
  } finally {
    forwardSubmitting.value = false;
  }
}

function openResolve(record: PmApi.Bug) {
  resolveBugId.value = record.id;
  resolveForm.resolution = 'fixed';
  resolveForm.remark = '';
  resolveVisible.value = true;
}

async function handleResolve() {
  try {
    resolveSubmitting.value = true;
    await resolvePmBug(
      resolveBugId.value!,
      resolveForm.resolution,
      resolveForm.remark || undefined,
    );
    message.success('缺陷已解决');
    resolveVisible.value = false;
    loadData();
  } catch {
    message.error('解决失败');
  } finally {
    resolveSubmitting.value = false;
  }
}

function openVerify(record: PmApi.Bug, pass: boolean) {
  verifyBugId.value = record.id;
  verifyPass.value = pass;
  verifyRemark.value = '';
  verifyVisible.value = true;
}

async function handleVerify() {
  if (verifyPass.value && !verifyRemark.value.trim()) {
    message.warning('请填写验证备注');
    return;
  }
  try {
    verifySubmitting.value = true;
    await verifyPmBug(
      verifyBugId.value!,
      verifyPass.value,
      verifyRemark.value.trim() || undefined,
    );
    message.success(verifyPass.value ? '验证通过' : '验证不通过');
    verifyVisible.value = false;
    loadData();
  } catch {
    message.error('验证失败');
  } finally {
    verifySubmitting.value = false;
  }
}

function openClose(record: PmApi.Bug) {
  closeBugId.value = record.id;
  closeRemark.value = '';
  closeVisible.value = true;
}

async function handleClose() {
  if (!closeRemark.value.trim()) {
    message.warning('请填写关闭备注');
    return;
  }
  try {
    closeSubmitting.value = true;
    await closePmBug(closeBugId.value!, closeRemark.value.trim());
    message.success('关闭成功');
    closeVisible.value = false;
    loadData();
  } catch {
    message.error('关闭失败');
  } finally {
    closeSubmitting.value = false;
  }
}

onMounted(() => {
  loadOptions();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入缺陷标题"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.productId"
        :options="productOptions"
        allow-clear
        placeholder="产品"
        style="width: 160px"
      />
      <Select
        v-model:value="query.projectId"
        :options="projectOptions"
        allow-clear
        placeholder="项目"
        style="width: 160px"
      />
      <Select
        v-model:value="query.status"
        :options="BUG_STATUS_OPTIONS"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Select
        v-model:value="query.severity"
        :options="BUG_SEVERITY_OPTIONS"
        allow-clear
        placeholder="严重程度"
        style="width: 140px"
      />
      <Select
        v-model:value="query.assignedTo"
        :options="userOptions"
        allow-clear
        placeholder="指派给"
        show-search
        option-filter-prop="label"
        style="width: 160px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新建缺陷</Button>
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
      :scroll="{ x: 1600 }"
      row-key="id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'project'">
          {{
            record.projectId
              ? projectNameMap[record.projectId] || `#${record.projectId}`
              : '-'
          }}
        </template>
        <template v-else-if="column.key === 'severity'">
          <Tag :color="severityColorMap[record.severity as number] || 'default'">
            {{ BUG_SEVERITY_LABELS[record.severity as number] || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="statusColorMap[record.status as string] || 'default'">
            {{ BUG_STATUS_LABELS[record.status as string] || record.status || '-' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="openLifecycle(record)">
              生命周期
            </Button>
            <Button type="link" size="small" @click="handleStartFlow(record)">
              发起流程
            </Button>
            <Button
              v-if="record.status === 'active'"
              type="link"
              size="small"
              @click="handleClaim(record)"
            >
              领取
            </Button>
            <Button
              v-if="record.status === 'active'"
              type="link"
              size="small"
              @click="openForward(record)"
            >
              转发
            </Button>
            <Button
              v-if="record.status === 'active'"
              type="link"
              size="small"
              @click="openResolve(record)"
            >
              解决
            </Button>
            <template v-if="record.status === 'resolved'">
              <Button type="link" size="small" @click="openVerify(record, true)">
                验证通过
              </Button>
              <Button
                danger
                type="link"
                size="small"
                @click="openVerify(record, false)"
              >
                验证不通过
              </Button>
            </template>
            <Button
              v-if="record.status !== 'closed'"
              type="link"
              size="small"
              @click="openClose(record)"
            >
              关闭
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该缺陷吗？"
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
      width="640px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem v-if="!isEdit" label="产品" name="productId">
          <Select
            v-model:value="formState.productId"
            :options="productOptions"
            placeholder="请选择产品"
            @change="handleFormProductChange"
          />
        </FormItem>
        <FormItem label="关联需求" name="storyId">
          <Select
            v-model:value="formState.storyId"
            :options="storyOptions"
            allow-clear
            placeholder="请选择关联需求"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="关联发布" name="releaseId">
          <Select
            v-model:value="formState.releaseId"
            :options="releaseOptions"
            allow-clear
            placeholder="请选择关联发布"
          />
        </FormItem>
        <FormItem v-if="!isEdit" label="所属项目" name="projectId">
          <Select
            v-model:value="formState.projectId"
            :options="projectOptions"
            allow-clear
            placeholder="请选择所属项目"
          />
        </FormItem>
        <FormItem label="标题" name="title">
          <Input
            v-model:value="formState.title"
            placeholder="请输入缺陷标题"
          />
        </FormItem>
        <FormItem label="复现步骤" name="steps">
          <Input.TextArea
            v-model:value="formState.steps"
            :rows="4"
            placeholder="请输入复现步骤"
          />
        </FormItem>
        <FormItem label="严重程度" name="severity">
          <Select
            v-model:value="formState.severity"
            :options="BUG_SEVERITY_OPTIONS"
            placeholder="请选择严重程度"
          />
        </FormItem>
        <FormItem label="指派给" name="assignedTo">
          <Select
            v-model:value="formState.assignedTo"
            :options="userOptions"
            allow-clear
            placeholder="请选择指派给"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="forwardVisible"
      :confirm-loading="forwardSubmitting"
      title="转发缺陷"
      width="480px"
      @ok="handleForward"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="转发给">
          <Select
            v-model:value="forwardForm.toUserId"
            :options="userOptions"
            placeholder="请选择转发人"
            show-search
            option-filter-prop="label"
          />
        </FormItem>
        <FormItem label="备注" required>
          <Input.TextArea
            v-model:value="forwardForm.remark"
            :rows="3"
            placeholder="请填写转交备注"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="verifyVisible"
      :confirm-loading="verifySubmitting"
      :title="verifyPass ? '验证通过（关闭缺陷）' : '验证不通过（重新激活）'"
      width="480px"
      @ok="handleVerify"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="验证备注" :required="verifyPass">
          <Input.TextArea
            v-model:value="verifyRemark"
            :rows="3"
            :placeholder="
              verifyPass ? '请填写验证结论（必填）' : '请填写不通过原因（选填）'
            "
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="closeVisible"
      :confirm-loading="closeSubmitting"
      title="关闭缺陷"
      width="480px"
      @ok="handleClose"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="关闭备注" required>
          <Input.TextArea
            v-model:value="closeRemark"
            :rows="3"
            placeholder="请填写关闭原因或验证结论"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="resolveVisible"
      :confirm-loading="resolveSubmitting"
      title="解决缺陷"
      width="480px"
      @ok="handleResolve"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="解决方案">
          <Select
            v-model:value="resolveForm.resolution"
            :options="RESOLUTION_OPTIONS"
            placeholder="请选择解决方案"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea
            v-model:value="resolveForm.remark"
            :rows="3"
            placeholder="请输入备注"
          />
        </FormItem>
      </Form>
    </Modal>

    <LifecycleDrawer
      v-model:open="lifecycleVisible"
      biz-type="bug"
      :biz-id="lifecycleId"
      :title="lifecycleTitle"
    />

    <PmDetailDrawer
      v-model:open="detailVisible"
      :fields="detailFields"
      title="缺陷详情"
      width="720px"
    />
  </Page>
</template>
