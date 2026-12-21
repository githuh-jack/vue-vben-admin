<script lang="ts" setup>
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
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { MallApi } from '#/api/mall';

import {
  adjustMallMemberPoints,
  createMallMember,
  deleteMallMember,
  getMallMemberDetail,
  getMallMemberPage,
  updateMallMember,
} from '#/api/mall';

import { fmtDateTime, signedNum } from '../shared';

defineOptions({ name: 'MallMember' });

const loading = ref(false);
const list = shallowRef<MallApi.Member[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '会员编号', dataIndex: 'memberNo', width: 180 },
  { title: '会员姓名', dataIndex: 'name', width: 120 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '可用积分', dataIndex: 'points', width: 110 },
  { title: '累计获得', dataIndex: 'totalPoints', width: 110 },
  { title: '累计使用', dataIndex: 'usedPoints', width: 110 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<MallApi.Member>({
  name: '',
  phone: '',
  points: 0,
  status: 1,
  remark: '',
});

const adjustVisible = ref(false);
const adjustSaving = ref(false);
const adjustForm = reactive({
  memberId: 0,
  memberName: '',
  direction: 'increase' as 'decrease' | 'increase',
  amount: 100,
  remark: '',
});

const detailVisible = ref(false);
const detail = ref<MallApi.Member>();
const logs = shallowRef<MallApi.PointsLog[]>([]);

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMallMemberPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.status = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: MallApi.Member) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    name: record?.name || '',
    phone: record?.phone || '',
    points: record?.points ?? 0,
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.name?.trim()) {
    message.warning('请输入会员姓名');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateMallMember(formState);
    } else {
      await createMallMember(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

function openAdjust(record: MallApi.Member) {
  adjustForm.memberId = record.id!;
  adjustForm.memberName = record.name || '';
  adjustForm.direction = 'increase';
  adjustForm.amount = 100;
  adjustForm.remark = '';
  adjustVisible.value = true;
}

async function submitAdjust() {
  if (!adjustForm.amount || adjustForm.amount <= 0) {
    message.warning('请输入调整积分数量');
    return;
  }
  adjustSaving.value = true;
  try {
    await adjustMallMemberPoints({
      memberId: adjustForm.memberId,
      changePoints:
        adjustForm.direction === 'increase' ? adjustForm.amount : -adjustForm.amount,
      remark: adjustForm.remark,
    });
    message.success('积分调整成功');
    adjustVisible.value = false;
    loadData();
  } finally {
    adjustSaving.value = false;
  }
}

async function openDetail(record: MallApi.Member) {
  const res: any = await getMallMemberDetail(record.id!);
  detail.value = res.record;
  logs.value = res.logs || [];
  detailVisible.value = true;
}

async function remove(record: MallApi.Member) {
  await deleteMallMember(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="姓名 / 手机号 / 会员编号"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '正常', value: 1 },
          { label: '停用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增会员</Button>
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
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'points'">
          <span class="font-medium text-orange-500">{{ record.points }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '正常' : '停用' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">详情</Button>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Button type="link" size="small" @click="openAdjust(record)">
              积分调整
            </Button>
            <Popconfirm title="确定删除该会员吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑会员' : '新增会员'"
      width="560px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="会员姓名" required>
          <Input v-model:value="formState.name" placeholder="请输入会员姓名" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem v-if="!isEdit" label="初始积分">
          <InputNumber v-model:value="formState.points" :min="0" style="width: 100%" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="formState.status"
            :options="[
              { label: '正常', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="adjustVisible"
      :confirm-loading="adjustSaving"
      :title="`积分调整 - ${adjustForm.memberName}`"
      width="520px"
      @ok="submitAdjust"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="调整方向">
          <Select
            v-model:value="adjustForm.direction"
            :options="[
              { label: '增加积分', value: 'increase' },
              { label: '扣减积分', value: 'decrease' },
            ]"
          />
        </FormItem>
        <FormItem label="积分数量" required>
          <InputNumber v-model:value="adjustForm.amount" :min="1" style="width: 100%" />
        </FormItem>
        <FormItem label="调整原因">
          <Input.TextArea
            v-model:value="adjustForm.remark"
            :rows="3"
            placeholder="请输入调整原因"
          />
        </FormItem>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="会员详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="会员编号">{{ detail.memberNo }}</DescriptionsItem>
        <DescriptionsItem label="会员姓名">{{ detail.name }}</DescriptionsItem>
        <DescriptionsItem label="联系电话">{{ detail.phone || '-' }}</DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="detail.status === 1 ? 'green' : 'default'">
            {{ detail.status === 1 ? '正常' : '停用' }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="可用积分">{{ detail.points }}</DescriptionsItem>
        <DescriptionsItem label="累计获得">{{ detail.totalPoints }}</DescriptionsItem>
        <DescriptionsItem label="累计使用">{{ detail.usedPoints }}</DescriptionsItem>
        <DescriptionsItem label="备注">{{ detail.remark || '-' }}</DescriptionsItem>
      </Descriptions>

      <div class="mt-6">
        <div class="mb-3 font-medium">最近积分流水</div>
        <div v-if="logs.length === 0" class="text-sm text-gray-400">暂无积分流水</div>
        <div
          v-for="log in logs"
          :key="log.id"
          class="mb-3 rounded border border-gray-200 p-3"
        >
          <div class="flex items-center gap-2">
            <Tag>{{ log.bizType }}</Tag>
            <span
              class="font-medium"
              :class="Number(log.changePoints) > 0 ? 'text-green-600' : 'text-red-500'"
            >
              {{ signedNum(log.changePoints) }}
            </span>
            <span class="text-sm text-gray-500">
              {{ log.beforePoints }} → {{ log.afterPoints }}
            </span>
          </div>
          <div v-if="log.remark" class="mt-1 text-sm text-gray-600">
            {{ log.remark }}
          </div>
          <div class="mt-1 text-xs text-gray-400">
            {{ fmtDateTime(log.sys001) }} · {{ log.operator || '系统' }}
          </div>
        </div>
      </div>
    </Drawer>
  </Page>
</template>
