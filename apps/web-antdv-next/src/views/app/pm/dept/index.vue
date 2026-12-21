<script setup lang="ts">
import { computed, h, onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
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
  TreeSelect,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';

import {
  createPmDept,
  deletePmDept,
  getPmDeptTree,
  updatePmDept,
} from '#/api/pm';

import { ENABLE_STATUS_OPTIONS } from '../shared';

defineOptions({ name: 'PmDept' });

const deptList = ref<PmApi.Dept[]>([]);
const loading = ref(false);

const modalVisible = ref(false);
const modalTitle = ref('');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.Dept>({
  id: undefined,
  parentId: 0,
  deptName: '',
  sort: 0,
  leader: '',
  status: 1,
});

const rules: Record<string, any> = {
  parentId: [{ required: true, message: '请选择父部门', trigger: 'change' }],
  deptName: [{ required: true, message: '请输入部门名称', trigger: 'blur' }],
};

const columns: any[] = [
  { title: '部门名称', dataIndex: 'deptName', key: 'deptName', width: 240 },
  { title: '排序', dataIndex: 'sort', key: 'sort', width: 100 },
  { title: '负责人', dataIndex: 'leader', key: 'leader', width: 140 },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 100,
    customRender: ({ record }: any) =>
      h(
        Tag,
        { color: record.status === 1 ? 'green' : 'red' },
        () => (record.status === 1 ? '启用' : '停用'),
      ),
  },
  { title: '操作', key: 'action', width: 240, fixed: 'right' },
];

function toTreeData(list: PmApi.Dept[]): any[] {
  return list.map((item) => ({
    title: item.deptName,
    value: item.id!,
    children: item.children?.length ? toTreeData(item.children) : undefined,
  }));
}

const treeData = computed(() => [
  { title: '顶级', value: 0, children: toTreeData(deptList.value) },
]);

async function loadData() {
  loading.value = true;
  try {
    deptList.value = (await getPmDeptTree()) || [];
  } catch {
    message.error('加载部门树失败');
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  formState.value = {
    id: undefined,
    parentId: 0,
    deptName: '',
    sort: 0,
    leader: '',
    status: 1,
  };
}

function handleAdd() {
  isEdit.value = false;
  modalTitle.value = '新增部门';
  resetForm();
  modalVisible.value = true;
}

function handleAddChild(record: PmApi.Dept) {
  isEdit.value = false;
  modalTitle.value = '新增子部门';
  resetForm();
  formState.value.parentId = record.id!;
  modalVisible.value = true;
}

function handleEdit(record: PmApi.Dept) {
  isEdit.value = true;
  modalTitle.value = '编辑部门';
  formState.value = {
    id: record.id,
    parentId: record.parentId ?? 0,
    deptName: record.deptName,
    sort: record.sort ?? 0,
    leader: record.leader ?? '',
    status: record.status ?? 1,
  };
  modalVisible.value = true;
}

async function handleDelete(id: number) {
  await deletePmDept(id);
  message.success('删除成功');
  loadData();
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    if (isEdit.value) {
      await updatePmDept(formState.value);
      message.success('修改成功');
    } else {
      await createPmDept(formState.value);
      message.success('新增成功');
    }
    modalVisible.value = false;
    loadData();
  } catch {
    // 校验失败或请求异常由拦截器提示
  } finally {
    submitLoading.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex items-center gap-2">
      <Button type="primary" @click="handleAdd">新增部门</Button>
    </div>
    <Table
      :columns="columns"
      :data-source="deptList"
      :loading="loading"
      :pagination="false"
      :scroll="{ x: 900 }"
      row-key="id"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="handleAddChild(record)">
              新增子部门
            </Button>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Popconfirm
              title="确定删除该部门吗？"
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
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 6 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 16 }"
      >
        <FormItem label="父部门" name="parentId">
          <TreeSelect
            v-model:value="formState.parentId"
            :tree-data="treeData"
            placeholder="请选择父部门"
            tree-default-expand-all
          />
        </FormItem>
        <FormItem label="部门名称" name="deptName">
          <Input v-model:value="formState.deptName" placeholder="请输入部门名称" />
        </FormItem>
        <FormItem label="排序" name="sort">
          <InputNumber
            v-model:value="formState.sort"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="负责人" name="leader">
          <Input v-model:value="formState.leader" placeholder="请输入负责人" />
        </FormItem>
        <FormItem label="状态" name="status">
          <Select
            v-model:value="formState.status"
            :options="ENABLE_STATUS_OPTIONS"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
