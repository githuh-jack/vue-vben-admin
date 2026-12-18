<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import {
  editProgram,
  getProgramPage,
  getUserList,
  removeProgram,
  removeStakeholder,
  saveProgram,
  saveStakeholder,
  getStakeholderList,
} from '#/api/pm';

defineOptions({ name: 'PmProgram' });

const loading = ref(false);
const list = shallowRef<PmApi.Program[]>([]);
const userList = shallowRef<PmApi.User[]>([]);
const query = reactive({ page: 1, limit: 10, keyword: '' });
const total = ref(0);

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<PmApi.Program>({});

// 干系人弹窗
const stakeVisible = ref(false);
const stakeSaving = ref(false);
const stakeProgram = ref<PmApi.Program | null>(null);
const stakeList = shallowRef<PmApi.Stakeholder[]>([]);
const stakeForm = ref<PmApi.Stakeholder>({});

const columns = [
  { title: 'ID', dataIndex: 'id', width: 70 },
  { title: '项目集名称', dataIndex: 'name', width: 200 },
  { title: '预算(万)', dataIndex: 'budget', width: 110 },
  { title: '负责人', dataIndex: 'ownerName', width: 110 },
  { title: '干系人', key: 'stake', width: 90 },
  {
    title: '状态',
    dataIndex: 'status',
    width: 90,
  },
  { title: '描述', dataIndex: 'description', width: 220 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

const stakeColumns = [
  { title: '姓名', dataIndex: 'name', width: 110 },
  { title: '角色', dataIndex: 'stakeholderRole', width: 110 },
  { title: '联系方式', dataIndex: 'contact', width: 150 },
  { title: '备注', dataIndex: 'remark' },
  { title: '操作', key: 'action', width: 80 },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getProgramPage({ ...query });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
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

function openSave(record?: PmApi.Program) {
  editingId.value = record?.id ?? null;
  form.value = record
    ? { ...record }
    : { name: '', budget: undefined, planDesc: '', ownerId: undefined, status: 1, description: '' };
  visible.value = true;
}

async function submit() {
  if (!form.value.name?.trim()) {
    message.warning('请填写项目集名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editProgram({ ...form.value, id: editingId.value });
    } else {
      await saveProgram({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: PmApi.Program) {
  Modal.confirm({
    title: `确认删除项目集「${record.name}」？`,
    onOk: async () => {
      await removeProgram(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

// ===== 干系人 =====
async function openStake(record: PmApi.Program) {
  stakeProgram.value = record;
  stakeVisible.value = true;
  stakeForm.value = { name: '', stakeholderRole: '', contact: '', remark: '' };
  stakeList.value = (await getStakeholderList(record.id!)) ?? [];
}

async function submitStake() {
  if (!stakeForm.value.name?.trim()) {
    message.warning('请填写干系人姓名');
    return;
  }
  stakeSaving.value = true;
  try {
    await saveStakeholder({ ...stakeForm.value, programId: stakeProgram.value!.id });
    message.success('添加成功');
    stakeForm.value = { name: '', stakeholderRole: '', contact: '', remark: '' };
    stakeList.value = (await getStakeholderList(stakeProgram.value!.id!)) ?? [];
  } finally {
    stakeSaving.value = false;
  }
}

async function removeStake(record: PmApi.Stakeholder) {
  await removeStakeholder(record.id!);
  message.success('移除成功');
  stakeList.value = (await getStakeholderList(stakeProgram.value!.id!)) ?? [];
}

onMounted(() => {
  load();
  getUserList().then((res) => (userList.value = res ?? []));
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="项目集名称"
        style="width: 200px"
        @press-enter="search"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button type="primary" @click="openSave()">新增项目集</Button>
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
        <template v-if="column.dataIndex === 'budget'">
          {{ record.budget ?? '—' }}
        </template>
        <template v-else-if="column.key === 'stake'">
          <Button size="small" type="link" @click="openStake(record)">维护</Button>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'default'">
            {{ record.status === 1 ? '进行中' : '已结束' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSave(record)">编辑</Button>
          <Button size="small" type="link" danger @click="remove(record)">删除</Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑项目集' : '新增项目集'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="项目集名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="项目集名称" />
        </FormItem>
        <FormItem label="预算(万)">
          <InputNumber v-model:value="form.budget" :min="0" :precision="2" style="width: 100%" />
        </FormItem>
        <FormItem label="负责人">
          <Select
            v-model:value="form.ownerId"
            :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="选择负责人"
          />
        </FormItem>
        <FormItem label="规划说明">
          <TextArea v-model:value="form.planDesc" :maxlength="2000" :rows="3" placeholder="预算与规划说明" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '进行中', value: 1 }, { label: '已结束', value: 0 }]"
          />
        </FormItem>
        <FormItem label="描述">
          <TextArea v-model:value="form.description" :maxlength="2000" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="stakeVisible"
      :footer="null"
      :title="`干系人管理 - ${stakeProgram?.name || ''}`"
      width="720px"
    >
      <Form layout="inline" class="mb-4 flex flex-wrap items-center gap-2">
        <FormItem label="姓名">
          <Input v-model:value="stakeForm.name" :maxlength="50" placeholder="姓名" style="width: 120px" />
        </FormItem>
        <FormItem label="角色">
          <Input v-model:value="stakeForm.stakeholderRole" :maxlength="50" placeholder="如：甲方接口人" style="width: 140px" />
        </FormItem>
        <FormItem label="联系方式">
          <Input v-model:value="stakeForm.contact" :maxlength="100" placeholder="联系方式" style="width: 150px" />
        </FormItem>
        <FormItem label="备注">
          <Input v-model:value="stakeForm.remark" :maxlength="200" placeholder="备注" style="width: 130px" />
        </FormItem>
        <Button :loading="stakeSaving" type="primary" @click="submitStake">添加</Button>
      </Form>
      <Table
        :columns="stakeColumns"
        :data-source="stakeList"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <Button size="small" type="link" danger @click="removeStake(record)">移除</Button>
          </template>
        </template>
      </Table>
    </Modal>
  </Page>
</template>
