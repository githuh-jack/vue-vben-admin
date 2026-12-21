<script setup lang="ts">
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
  Table,
  Tag,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  createPmProduct,
  deletePmProduct,
  getPmProductDetail,
  getPmProductPage,
  getPmProgramList,
  getPmUserList,
  updatePmProduct,
} from '#/api/pm';

import { ENABLE_STATUS_OPTIONS } from '../shared';

defineOptions({ name: 'PmProduct' });

const dataList = shallowRef<PmApi.Product[]>([]);
const loading = ref(false);
const total = ref(0);

const programOptions = shallowRef<{ label: string; value: number }[]>([]);
const userOptions = shallowRef<{ label: string; value: number }[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  programId: undefined as number | undefined,
});

const modalVisible = ref(false);
const modalTitle = ref('新增产品');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.Product>({
  id: undefined,
  name: '',
  programId: undefined,
  ownerId: undefined,
  description: '',
  status: 1,
});

const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
  programId: [{ required: true, message: '请选择项目集', trigger: 'change' }],
  ownerId: [{ required: true, message: '请选择负责人', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
};

const columns = [
  { title: '产品名称', dataIndex: 'name', key: 'name', width: 200 },
  {
    title: '所属项目集',
    dataIndex: 'programName',
    key: 'programName',
    width: 180,
  },
  { title: '负责人', dataIndex: 'ownerName', key: 'ownerName', width: 120 },
  { title: '描述', dataIndex: 'description', key: 'description' },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function loadProgramList() {
  try {
    const list = (await getPmProgramList()) || [];
    programOptions.value = list.map((item) => ({
      label: item.name,
      value: item.id!,
    }));
  } catch {
    // 异常由全局拦截器提示
  }
}

async function loadUserList() {
  try {
    const list = (await getPmUserList()) || [];
    userOptions.value = list.map((item) => ({
      label: item.realName || item.username,
      value: item.id!,
    }));
  } catch {
    // 异常由全局拦截器提示
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmProductPage({ ...query });
    dataList.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } catch {
    // 异常由全局拦截器提示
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
  query.programId = undefined;
  query.page = 1;
  loadData();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function resetForm() {
  formState.value = {
    id: undefined,
    name: '',
    programId: undefined,
    ownerId: undefined,
    description: '',
    status: 1,
  };
}

function handleAdd() {
  resetForm();
  isEdit.value = false;
  modalTitle.value = '新增产品';
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Product) {
  resetForm();
  formState.value = {
    id: record.id,
    name: record.name,
    programId: record.programId,
    ownerId: record.ownerId,
    description: record.description ?? '',
    status: record.status ?? 1,
  };
  isEdit.value = true;
  modalTitle.value = '编辑产品';
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    if (isEdit.value) {
      await updatePmProduct(formState.value);
      message.success('修改成功');
    } else {
      await createPmProduct(formState.value);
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

const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<Record<string, any>>({});

async function handleDetail(record: PmApi.Product) {
  detailVisible.value = true;
  detailLoading.value = true;
  try {
    detailData.value = (await getPmProductDetail(record.id!)) || {};
  } finally {
    detailLoading.value = false;
  }
}

async function handleDelete(id: number) {
  try {
    await deletePmProduct(id);
    message.success('删除成功');
    await loadData();
  } catch {
    // 异常由全局拦截器提示
  }
}

onMounted(() => {
  loadProgramList();
  loadUserList();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入产品名称"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.programId"
        :options="programOptions"
        allow-clear
        placeholder="所属项目集"
        style="width: 200px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增产品</Button>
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
      :scroll="{ x: 900 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'red'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="handleDetail(record)">
              详情
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该产品吗？"
              @confirm="handleDelete(record.id!)"
            >
              <Button type="link" size="small" danger>删除</Button>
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
        <FormItem label="产品名称" name="name">
          <Input v-model:value="formState.name" placeholder="请输入产品名称" />
        </FormItem>
        <FormItem label="所属项目集" name="programId">
          <Select
            v-model:value="formState.programId"
            :options="programOptions"
            placeholder="请选择项目集"
          />
        </FormItem>
        <FormItem label="负责人" name="ownerId">
          <Select
            v-model:value="formState.ownerId"
            :options="userOptions"
            allow-clear
            placeholder="请选择负责人"
            show-search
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

    <Drawer v-model:open="detailVisible" title="产品详情" width="920">
      <div v-if="detailData.product">
        <Descriptions bordered :column="2" size="small">
          <DescriptionsItem label="产品名称">
            {{ detailData.product.name }}
          </DescriptionsItem>
          <DescriptionsItem label="所属项目集">
            {{ detailData.product.programName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="负责人">
            {{ detailData.product.ownerName || '-' }}
          </DescriptionsItem>
          <DescriptionsItem label="状态">
            <Tag :color="detailData.product.status === 1 ? 'green' : 'red'">
              {{ detailData.product.status === 1 ? '启用' : '停用' }}
            </Tag>
          </DescriptionsItem>
          <DescriptionsItem label="描述" :span="2">
            {{ detailData.product.description || '-' }}
          </DescriptionsItem>
        </Descriptions>

        <div class="mt-4 grid grid-cols-4 gap-3">
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">模块数</div>
            <div class="mt-1 text-xl font-semibold">
              {{ detailData.modules?.length ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">计划数</div>
            <div class="mt-1 text-xl font-semibold">
              {{ detailData.plans?.length ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">需求数</div>
            <div class="mt-1 text-xl font-semibold">
              {{ detailData.storyCount ?? 0 }}
            </div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">缺陷 / 用例</div>
            <div class="mt-1 text-xl font-semibold">
              {{ detailData.bugCount ?? 0 }} / {{ detailData.caseCount ?? 0 }}
            </div>
          </div>
        </div>

        <div class="mt-5 mb-2 font-medium">模块</div>
        <Table
          :columns="[
            { title: '模块名称', dataIndex: 'name' },
            { title: '排序', dataIndex: 'sort', width: 80 },
          ]"
          :data-source="detailData.modules || []"
          :loading="detailLoading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        />

        <div class="mt-5 mb-2 font-medium">计划</div>
        <Table
          :columns="[
            { title: '计划名称', dataIndex: 'title' },
            { title: '开始日期', dataIndex: 'startDate', width: 120 },
            { title: '结束日期', dataIndex: 'endDate', width: 120 },
            { title: '状态', dataIndex: 'status', width: 100 },
          ]"
          :data-source="detailData.plans || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              {{ ['未开始', '进行中', '已完成'][record.status - 1] || '-' }}
            </template>
          </template>
        </Table>

        <div class="mt-5 mb-2 font-medium">需求</div>
        <Table
          :columns="[
            { title: '需求标题', dataIndex: 'title', ellipsis: true },
            { title: '模块', dataIndex: 'moduleName', width: 120 },
            { title: '计划', dataIndex: 'planTitle', width: 140 },
            { title: '关联发布', dataIndex: 'releaseName', width: 140 },
            { title: '状态', dataIndex: 'status', width: 90 },
          ]"
          :data-source="detailData.stories || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        />

        <div class="mt-5 mb-2 font-medium">发布</div>
        <Table
          :columns="[
            { title: '发布名称', dataIndex: 'name' },
            { title: '发布日期', dataIndex: 'releaseDate', width: 120 },
            { title: '需求数', dataIndex: 'storyCount', width: 90 },
            { title: '缺陷数', dataIndex: 'bugCount', width: 90 },
            { title: '状态', dataIndex: 'status', width: 90 },
          ]"
          :data-source="detailData.releases || []"
          :pagination="false"
          :row-key="(record: any) => record.id"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '已发布' : '未发布' }}
              </Tag>
            </template>
          </template>
        </Table>
      </div>
    </Drawer>
  </Page>
</template>
