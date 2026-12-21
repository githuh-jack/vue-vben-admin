<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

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
} from 'antdv-next';

import type { GsApi } from '#/api/gs';
import {
  editGsUser,
  getGsClassList,
  getGsUserPage,
  removeGsUser,
  resetGsUserPwd,
  saveGsUser,
} from '#/api/gs';

defineOptions({ name: 'GsUser' });

const loading = ref(false);
const list = shallowRef<GsApi.User[]>([]);
const classes = shallowRef<GsApi.Clazz[]>([]);
const keyword = ref('');
const role = ref<string | undefined>();

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<GsApi.User>({});

const pwdVisible = ref(false);
const pwdTarget = ref<number | null>(null);
const pwdValue = ref('123456');

const columns = [
  { title: '用户名', dataIndex: 'username', width: 140 },
  { title: '姓名', dataIndex: 'realName', width: 120 },
  { title: '角色', dataIndex: 'role', width: 100 },
  { title: '班级', dataIndex: 'className', width: 140 },
  { title: '手机号', dataIndex: 'phone', width: 130 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getGsUserPage({
      page: 1,
      limit: 200,
      keyword: keyword.value,
      role: role.value,
    });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: GsApi.User) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record, password: '' }
    : { role: 'student', status: 1 };
  visible.value = true;
}

async function submit() {
  if (!editingId.value && (!form.value.username?.trim() || !form.value.password)) {
    message.warning('请填写用户名与密码');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      const payload = { ...form.value, id: editingId.value };
      delete payload.password;
      await editGsUser(payload);
    } else {
      await saveGsUser({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function openPwd(record: GsApi.User) {
  pwdTarget.value = record.id!;
  pwdValue.value = '123456';
  pwdVisible.value = true;
}

async function submitPwd() {
  if (!pwdValue.value || pwdValue.value.length < 6) {
    message.warning('密码至少6位');
    return;
  }
  await resetGsUserPwd(pwdTarget.value!, pwdValue.value);
  message.success('密码已重置');
  pwdVisible.value = false;
}

function remove(record: GsApi.User) {
  Modal.confirm({
    title: `确认删除账号「${record.username}」？`,
    onOk: async () => {
      await removeGsUser(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

onMounted(async () => {
  classes.value = (await getGsClassList()) ?? [];
  await load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="用户名 / 姓名"
        style="width: 200px"
        @press-enter="load"
      />
      <Select
        v-model:value="role"
        :options="[
          { label: '全部角色', value: undefined },
          { label: '老师', value: 'teacher' },
          { label: '学生', value: 'student' },
          { label: '管理员', value: 'admin' },
        ]"
        style="width: 140px"
        @change="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button @click="openSave()">新增账号</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'role'">
          {{ record.role === 'teacher' ? '老师' : record.role === 'admin' ? '管理员' : '学生' }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <span :class="record.status === 1 ? 'text-green-600' : 'text-gray-400'">
            {{ record.status === 1 ? '正常' : '禁用' }}
          </span>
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
      :title="editingId ? '编辑账号' : '新增账号'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="用户名" required>
          <Input v-model:value="form.username" :disabled="!!editingId" :maxlength="50" />
        </FormItem>
        <FormItem v-if="!editingId" label="初始密码" required>
          <Input v-model:value="form.password" :maxlength="50" placeholder="至少6位" />
        </FormItem>
        <FormItem label="姓名">
          <Input v-model:value="form.realName" :maxlength="50" />
        </FormItem>
        <FormItem label="角色">
          <Select
            v-model:value="form.role"
            :options="[
              { label: '老师', value: 'teacher' },
              { label: '学生', value: 'student' },
              { label: '管理员', value: 'admin' },
            ]"
          />
        </FormItem>
        <FormItem label="所属班级(学生)">
          <Select
            v-model:value="form.classId"
            :options="classes.map((c) => ({ label: c.name, value: c.id }))"
            allow-clear
          />
        </FormItem>
        <FormItem label="手机号">
          <Input v-model:value="form.phone" :maxlength="20" />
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
      title="重置密码"
      @ok="submitPwd"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="新密码" required>
          <Input v-model:value="pwdValue" :maxlength="50" placeholder="至少6位" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
