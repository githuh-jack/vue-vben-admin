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
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editUser,
  getDeptList,
  getUserPage,
  removeUser,
  resetUserPwd,
  saveUser,
} from '#/api/pm';

defineOptions({ name: 'PmUser' });

const roleOptions = [
  { label: '管理员', value: 'admin' },
  { label: '项目集负责人', value: 'owner' },
  { label: '产品经理', value: 'product' },
  { label: '项目经理', value: 'manager' },
  { label: '研发人员', value: 'dev' },
  { label: '测试人员', value: 'tester' },
];
const roleMap: Record<string, string> = {
  admin: '管理员',
  owner: '项目集负责人',
  product: '产品经理',
  manager: '项目经理',
  dev: '研发人员',
  tester: '测试人员',
};

const loading = ref(false);
const list = shallowRef<PmApi.User[]>([]);
const deptList = shallowRef<PmApi.Dept[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  deptId: undefined as number | undefined,
  role: undefined as string | undefined,
});
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.User>({});

const pwdVisible = ref(false);
const pwdSaving = ref(false);
const pwdUserId = ref<number | null>(null);
const pwdForm = ref('');

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '用户名', dataIndex: 'username', width: 120 },
  { title: '姓名', dataIndex: 'realName', width: 110 },
  { title: '部门', dataIndex: 'deptName', width: 130 },
  { title: '角色', dataIndex: 'role', width: 120 },
  { title: '邮箱', dataIndex: 'email', width: 170 },
  { title: '手机', dataIndex: 'phone', width: 130 },
  { title: '状态', dataIndex: 'status', width: 80 },
  { title: '操作', key: 'action', width: 180, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getUserPage({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadDepts() {
  deptList.value = (await getDeptList()) ?? [];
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

function openSave(record?: PmApi.User) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record, password: undefined }
    : { username: '', realName: '', deptId: undefined, role: 'dev', email: '', phone: '', status: 1, password: '' };
  visible.value = true;
}

async function submit() {
  if (!form.value.username?.trim()) {
    message.warning('请填写用户名');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editUser({ ...form.value, id: editingId.value });
    } else {
      await saveUser({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function openPwd(record: PmApi.User) {
  pwdUserId.value = record.id!;
  pwdForm.value = '';
  pwdVisible.value = true;
}

async function submitPwd() {
  if (pwdForm.value.length < 6) {
    message.warning('密码至少6位');
    return;
  }
  pwdSaving.value = true;
  try {
    await resetUserPwd(pwdUserId.value!, pwdForm.value);
    message.success('重置成功');
    pwdVisible.value = false;
  } finally {
    pwdSaving.value = false;
  }
}

function remove(record: PmApi.User) {
  Modal.confirm({
    title: `确认删除用户「${record.realName || record.username}」？`,
    onOk: async () => {
      await removeUser(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(() => {
  load();
  loadDepts();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="用户名/姓名"
        style="width: 200px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.deptId"
        :options="deptList.map((d) => ({ label: d.deptName, value: d.id }))"
        allow-clear
        placeholder="部门"
        style="width: 150px"
      />
      <Select
        v-model:value="query.role"
        :options="roleOptions"
        allow-clear
        placeholder="角色"
        style="width: 150px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增用户</Button>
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
        <template v-if="column.dataIndex === 'role'">
          <Tag color="blue">{{ roleMap[record.role] || record.role }}</Tag>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '正常' : '禁用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" @click="openPwd(record)">重置密码</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑用户' : '新增用户'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="用户名" required>
          <Input v-model:value="form.username" :disabled="!!editingId" :maxlength="50" placeholder="登录用户名" />
        </FormItem>
        <FormItem v-if="!editingId" help="至少6位" label="初始密码" required>
          <Input v-model:value="form.password" :maxlength="50" placeholder="初始密码" type="password" />
        </FormItem>
        <FormItem label="姓名">
          <Input v-model:value="form.realName" :maxlength="50" placeholder="真实姓名" />
        </FormItem>
        <FormItem label="部门">
          <Select
            v-model:value="form.deptId"
            :options="deptList.map((d) => ({ label: d.deptName, value: d.id }))"
            allow-clear
            placeholder="选择部门"
          />
        </FormItem>
        <FormItem label="角色" required>
          <Select v-model:value="form.role" :options="roleOptions" />
        </FormItem>
        <FormItem label="邮箱">
          <Input v-model:value="form.email" :maxlength="100" placeholder="邮箱" />
        </FormItem>
        <FormItem label="手机">
          <Input v-model:value="form.phone" :maxlength="20" placeholder="手机号" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '正常', value: 1 }, { label: '禁用', value: 0 }]"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="pwdVisible"
      :confirm-loading="pwdSaving"
      ok-text="重置"
      title="重置密码"
      @ok="submitPwd"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem help="至少6位" label="新密码" required>
          <Input v-model:value="pwdForm" :maxlength="50" placeholder="新密码" type="password" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
