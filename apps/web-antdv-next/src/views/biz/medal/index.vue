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

import type { BizAdminApi } from '#/api/biz';
import { getMedalAdminList, saveMedal } from '#/api/biz';

defineOptions({ name: 'BizMedal' });

const loading = ref(false);
const list = shallowRef<BizAdminApi.Medal[]>([]);

// 新增/编辑弹窗
const editVisible = ref(false);
const saving = ref(false);
const form = reactive({
  id: undefined as number | undefined,
  name: '',
  icon: '',
  description: '',
  status: 1,
});

const statusOptions = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
];

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '图标', key: 'icon', width: 80 },
  { title: '名称', dataIndex: 'name', key: 'name', width: 180 },
  { title: '描述', dataIndex: 'description', key: 'description', width: 320 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 90, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getMedalAdminList();
    list.value = res?.list ?? res?.items ?? res ?? [];
  } catch {
    message.error('加载勋章列表失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  form.id = undefined;
  form.name = '';
  form.icon = '';
  form.description = '';
  form.status = 1;
  editVisible.value = true;
}

function openEdit(record: BizAdminApi.Medal) {
  form.id = record.id;
  form.name = record.name || '';
  form.icon = record.icon || '';
  form.description = record.description || '';
  form.status = record.status ?? 1;
  editVisible.value = true;
}

async function submitSave() {
  if (!form.name.trim()) {
    message.warning('请填写勋章名称');
    return;
  }
  saving.value = true;
  try {
    await saveMedal({
      id: form.id,
      name: form.name.trim(),
      icon: form.icon.trim(),
      description: form.description.trim(),
      status: form.status,
    });
    message.success(form.id ? '勋章已保存' : '勋章已新增');
    editVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Button type="primary" @click="openCreate">新增勋章</Button>
      <span class="text-gray-400">用户端勋章墙展示已启用的勋章定义</span>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 900 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'icon'">
          <span class="text-xl">{{ record.icon || '🎖' }}</span>
        </template>
        <template v-else-if="column.key === 'description'">
          <span :title="record.description">
            {{
              record.description?.length > 40
                ? record.description.slice(0, 40) + '…'
                : record.description || '—'
            }}
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openEdit(record)">
            编辑
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="editVisible"
      :confirm-loading="saving"
      :title="form.id ? '编辑勋章' : '新增勋章'"
      ok-text="保存"
      @ok="submitSave"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem
          help="举报处理时奖励勋章的下拉选项来源"
          label="勋章名称"
          required
        >
          <Input
            v-model:value="form.name"
            :maxlength="50"
            allow-clear
            placeholder="如：见义勇为"
            show-count
          />
        </FormItem>
        <FormItem help="用户端勋章墙展示，建议填 emoji（留空默认 🎖）" label="图标">
          <Input v-model:value="form.icon" allow-clear placeholder="如：🏅" />
        </FormItem>
        <FormItem label="描述">
          <TextArea
            v-model:value="form.description"
            :maxlength="200"
            :rows="3"
            placeholder="勋章获得条件说明，可留空"
            show-count
          />
        </FormItem>
        <FormItem label="状态">
          <Select v-model:value="form.status" :options="statusOptions" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
