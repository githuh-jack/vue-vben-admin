<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Input, message, Modal, Select, Table, Tag } from 'antdv-next';

import type { PayApi } from '#/api/pay';
import {
  getPayPermissionOptions,
  getPayPermissionUsers,
  grantPayPermission,
} from '#/api/pay';

defineOptions({ name: 'PayPermission' });

const loading = ref(false);
const users = shallowRef<PayApi.PermissionUser[]>([]);
const keyword = ref('');
const options = ref<Array<{ label: string; value: string }>>([]);

const grantVisible = ref(false);
const grantTarget = ref<PayApi.PermissionUser | null>(null);
const selected = ref<string[]>([]);
const saving = ref(false);

function labelOf(permission: string) {
  return options.value.find((item) => item.value === permission)?.label ?? permission;
}

const columns = [
  { title: '账号', dataIndex: 'username', width: 160 },
  { title: '姓名', dataIndex: 'realName', width: 120 },
  { title: '角色', dataIndex: 'role', width: 100 },
  { title: '已授收款权限', dataIndex: 'permissions' },
  { title: '操作', key: 'action', width: 120, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    users.value = (await getPayPermissionUsers({ keyword: keyword.value || undefined })) ?? [];
  } finally {
    loading.value = false;
  }
}

function openGrant(record: PayApi.PermissionUser) {
  grantTarget.value = record;
  selected.value = [...(record.permissions ?? [])];
  grantVisible.value = true;
}

async function submit() {
  saving.value = true;
  try {
    await grantPayPermission({
      userId: grantTarget.value!.userId,
      permissions: selected.value,
    });
    message.success('权限已更新');
    grantVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  options.value = (await getPayPermissionOptions()) ?? [];
  load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="姓名/账号"
        style="width: 210px"
        @press-enter="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <span class="text-xs text-gray-400">
        管理员/财务默认拥有业务权限；其他账号需在此单独授权后才能录入、确认收款与记支出。
      </span>
    </div>

    <Table
      :columns="columns"
      :data-source="users"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.userId"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'role'">
          <Tag :color="record.role === 'admin' || record.role === 'finance' ? 'blue' : 'default'">
            {{ record.role }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'permissions'">
          <template v-if="record.permissions.length > 0">
            <Tag v-for="permission in record.permissions" :key="permission" color="green">
              {{ labelOf(permission) }}
            </Tag>
          </template>
          <span v-else class="text-xs text-gray-400">未单独授权</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openGrant(record)">设置权限</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="grantVisible"
      title="设置收款权限"
      :confirm-loading="saving"
      @ok="submit"
    >
      <div v-if="grantTarget" class="space-y-3">
        <div class="rounded bg-gray-50 p-3 text-sm">
          {{ grantTarget.realName }}（{{ grantTarget.username }}）· {{ grantTarget.role }}
        </div>
        <div>
          <div class="mb-1 text-sm">授权权限</div>
          <Select
            v-model:value="selected"
            mode="multiple"
            :options="options"
            placeholder="选择权限"
            style="width: 100%"
          />
        </div>
        <div class="text-xs text-gray-400">保存为覆盖式授权，清空表示回收全部权限。</div>
      </div>
    </Modal>
  </Page>
</template>
