<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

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
  createPmUser,
  deletePmUser,
  getPmDeptList,
  getPmUserPage,
  resetPmUserPassword,
  updatePmUser,
} from '#/api/pm';

import {
  ENABLE_STATUS_OPTIONS,
  PM_ROLE_LABELS,
  PM_ROLE_OPTIONS,
} from '../shared';

defineOptions({ name: 'PmUser' });

const dataList = shallowRef<PmApi.User[]>([]);
const loading = ref(false);
const total = ref(0);
const deptList = shallowRef<PmApi.Dept[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  role: undefined as string | undefined,
  deptId: undefined as number | undefined,
});

const modalVisible = ref(false);
const modalTitle = ref('新增用户');
const isEdit = ref(false);
const submitLoading = ref(false);
const formRef = ref();

const formState = ref<PmApi.User>({
  id: undefined,
  username: '',
  password: '',
  realName: '',
  deptId: undefined,
  role: undefined,
  email: '',
  phone: '',
  status: 1,
});

const resetModalVisible = ref(false);
const resetLoading = ref(false);
const resetPwdForm = reactive({
  id: undefined as number | undefined,
  password: '',
});

const deptOptions = computed(() =>
  deptList.value.map((item) => ({
    label: item.deptName,
    value: item.id!,
  })),
);

const rules = computed<Record<string, any>>(() => ({
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: isEdit.value
    ? []
    : [
        { required: true, message: '请输入密码', trigger: 'blur' },
        { min: 6, message: '密码至少 6 位', trigger: 'blur' },
      ],
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  deptId: [{ required: true, message: '请选择部门', trigger: 'change' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}));

const columns = [
  { title: '账号', dataIndex: 'username', key: 'username', width: 140 },
  { title: '姓名', dataIndex: 'realName', key: 'realName', width: 120 },
  { title: '部门', dataIndex: 'deptName', key: 'deptName', width: 140 },
  { title: '角色', dataIndex: 'role', key: 'role', width: 120 },
  { title: '邮箱', dataIndex: 'email', key: 'email', width: 180 },
  { title: '手机', dataIndex: 'phone', key: 'phone', width: 140 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 240, fixed: 'right' as const },
];

async function loadDeptList() {
  try {
    deptList.value = (await getPmDeptList()) || [];
  } catch {
    // 异常由全局拦截器提示
  }
}

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getPmUserPage({ ...query });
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
  query.role = undefined;
  query.deptId = undefined;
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
    username: '',
    password: '',
    realName: '',
    deptId: undefined,
    role: undefined,
    email: '',
    phone: '',
    status: 1,
  };
}

function handleAdd() {
  resetForm();
  isEdit.value = false;
  modalTitle.value = '新增用户';
  modalVisible.value = true;
}

function handleEdit(record: PmApi.User) {
  resetForm();
  formState.value = {
    id: record.id,
    username: record.username,
    password: '',
    realName: record.realName ?? '',
    deptId: record.deptId,
    role: record.role,
    email: record.email ?? '',
    phone: record.phone ?? '',
    status: record.status ?? 1,
  };
  isEdit.value = true;
  modalTitle.value = '编辑用户';
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
    submitLoading.value = true;
    if (isEdit.value) {
      const { password: _password, ...payload } = formState.value;
      await updatePmUser(payload);
      message.success('修改成功');
    } else {
      await createPmUser(formState.value);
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
    await deletePmUser(id);
    message.success('删除成功');
    await loadData();
  } catch {
    // 异常由全局拦截器提示
  }
}

function handleResetPassword(record: PmApi.User) {
  resetPwdForm.id = record.id;
  resetPwdForm.password = '';
  resetModalVisible.value = true;
}

async function handleResetSubmit() {
  if (!resetPwdForm.password || resetPwdForm.password.length < 6) {
    message.warning('新密码至少 6 位');
    return;
  }
  try {
    resetLoading.value = true;
    await resetPmUserPassword(resetPwdForm.id!, resetPwdForm.password);
    message.success('密码重置成功');
    resetModalVisible.value = false;
  } catch {
    // 异常由全局拦截器提示
  } finally {
    resetLoading.value = false;
  }
}

onMounted(() => {
  loadDeptList();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="请输入账号/姓名"
        style="width: 180px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.role"
        :options="PM_ROLE_OPTIONS"
        allow-clear
        placeholder="角色"
        style="width: 140px"
      />
      <Select
        v-model:value="query.deptId"
        :options="deptOptions"
        allow-clear
        placeholder="部门"
        style="width: 180px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
      <Button type="primary" @click="handleAdd">新增用户</Button>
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
      :scroll="{ x: 1200 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'role'">
          <Tag color="blue">
            {{ PM_ROLE_LABELS[record.role] || record.role }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'red'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="handleEdit(record)">
              编辑
            </Button>
            <Button
              type="link"
              size="small"
              @click="handleResetPassword(record)"
            >
              重置密码
            </Button>
            <Popconfirm
              title="确定删除该用户吗？"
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
        <FormItem label="账号" name="username">
          <Input
            v-model:value="formState.username"
            :disabled="isEdit"
            placeholder="请输入账号"
          />
        </FormItem>
        <FormItem v-if="!isEdit" label="密码" name="password">
          <Input.Password
            v-model:value="formState.password"
            placeholder="请输入密码，至少 6 位"
          />
        </FormItem>
        <FormItem label="姓名" name="realName">
          <Input v-model:value="formState.realName" placeholder="请输入姓名" />
        </FormItem>
        <FormItem label="部门" name="deptId">
          <Select
            v-model:value="formState.deptId"
            :options="deptOptions"
            placeholder="请选择部门"
          />
        </FormItem>
        <FormItem label="角色" name="role">
          <Select
            v-model:value="formState.role"
            :options="PM_ROLE_OPTIONS"
            placeholder="请选择角色"
          />
        </FormItem>
        <FormItem label="邮箱" name="email">
          <Input v-model:value="formState.email" placeholder="请输入邮箱" />
        </FormItem>
        <FormItem label="手机" name="phone">
          <Input v-model:value="formState.phone" placeholder="请输入手机号" />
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

    <Modal
      v-model:open="resetModalVisible"
      :confirm-loading="resetLoading"
      title="重置密码"
      width="420px"
      @ok="handleResetSubmit"
    >
      <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <FormItem label="新密码">
          <Input.Password
            v-model:value="resetPwdForm.password"
            placeholder="请输入新密码，至少 6 位"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
