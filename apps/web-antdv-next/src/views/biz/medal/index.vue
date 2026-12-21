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
  Switch,
  Table,
  Tag,
} from 'antdv-next';

import { getMedalAdminList, saveMedal } from '#/api/biz';

defineOptions({ name: 'BizMedal' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);

const modalVisible = ref(false);
const modalTitle = ref('新增勋章');
const submitting = ref(false);
const formRef = ref();

const formState = reactive<{
  description: string;
  icon: string;
  id?: number;
  name: string;
  status: number;
}>({
  id: undefined,
  name: '',
  icon: '',
  description: '',
  status: 1,
});

const rules: Record<string, any> = {
  name: [{ required: true, message: '请输入勋章名称', trigger: 'blur' }],
};

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '图标', dataIndex: 'icon', key: 'icon', width: 100 },
  { title: '名称', dataIndex: 'name', key: 'name', width: 160 },
  { title: '说明', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' as const },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMedalAdminList();
    dataList.value = res ?? [];
  } catch {
    message.error('加载勋章列表失败');
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  Object.assign(formState, {
    id: undefined,
    name: '',
    icon: '',
    description: '',
    status: 1,
  });
}

function handleAdd() {
  resetForm();
  modalTitle.value = '新增勋章';
  modalVisible.value = true;
}

function handleEdit(record: any) {
  Object.assign(formState, {
    id: record.id,
    name: record.name || '',
    icon: record.icon || '',
    description: record.description || '',
    status: record.status ?? 1,
  });
  modalTitle.value = '编辑勋章';
  modalVisible.value = true;
}

async function handleSubmit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  submitting.value = true;
  try {
    await saveMedal({ ...formState });
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } catch {
    message.error('保存失败');
  } finally {
    submitting.value = false;
  }
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Button type="primary" @click="handleAdd">新增勋章</Button>
      <Button @click="loadData">刷新</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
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
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '启用' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button type="link" size="small" @click="handleEdit(record)">
            编辑
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitting"
      :title="modalTitle"
      width="520px"
      @ok="handleSubmit"
    >
      <Form
        ref="formRef"
        :label-col="{ span: 5 }"
        :model="formState"
        :rules="rules"
        :wrapper-col="{ span: 17 }"
      >
        <FormItem label="名称" name="name">
          <Input v-model:value="formState.name" placeholder="勋章名称" />
        </FormItem>
        <FormItem label="图标" name="icon">
          <Input
            v-model:value="formState.icon"
            placeholder="图标 emoji，如 🎖（留空默认 🎖）"
          />
        </FormItem>
        <FormItem label="说明" name="description">
          <Input.TextArea
            v-model:value="formState.description"
            :maxlength="200"
            :rows="3"
            placeholder="勋章说明"
          />
        </FormItem>
        <FormItem label="启用" name="status">
          <Switch
            :checked="formState.status === 1"
            checked-children="启用"
            un-checked-children="停用"
            @change="(c: boolean) => (formState.status = c ? 1 : 0)"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
