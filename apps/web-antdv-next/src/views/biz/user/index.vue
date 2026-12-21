<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Drawer,
  Input,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import {
  freezeBizUser,
  getBizUserDetail,
  getBizUserList,
  removeBizUser,
  unfreezeBizUser,
} from '#/api/biz';

defineOptions({ name: 'BizUser' });

const dataList = shallowRef<BizAdminApi.BizUser[]>([]);
const loading = ref(false);
const total = ref(0);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: undefined as string | undefined,
  status: undefined as number | undefined,
});

const columns = [
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '笔名', dataIndex: 'nickname', key: 'nickname', width: 130 },
  { title: '账号', dataIndex: 'username', key: 'username', width: 130 },
  { title: '邮箱', dataIndex: 'email', key: 'email', ellipsis: true },
  { title: '铜钱', dataIndex: 'coins', key: 'coins', width: 90 },
  { title: '信用分', dataIndex: 'creditScore', key: 'creditScore', width: 90 },
  { title: '注册时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 170, fixed: 'right' as const },
];

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getBizUserList({ ...query });
    dataList.value = res?.list ?? res?.items ?? [];
    total.value = res?.total ?? dataList.value.length;
  } catch {
    message.error('加载用户列表失败');
  } finally {
    loading.value = false;
  }
}

function handleSearch() {
  query.page = 1;
  loadData();
}

function handleReset() {
  query.keyword = undefined;
  query.status = undefined;
  handleSearch();
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

const detailVisible = ref(false);
const detail = ref<Record<string, any>>({});

async function handleDetail(record: BizAdminApi.BizUser) {
  detail.value = (await getBizUserDetail(record.id!)) || {};
  detailVisible.value = true;
}

async function handleFreeze(record: BizAdminApi.BizUser) {
  Modal.confirm({
    content: `确定冻结用户「${record.nickname || record.username}」吗？冻结后无法登录。`,
    onOk: async () => {
      await freezeBizUser(record.id!);
      message.success('已冻结');
      loadData();
    },
    title: '冻结用户',
  });
}

async function handleUnfreeze(record: BizAdminApi.BizUser) {
  await unfreezeBizUser(record.id!);
  message.success('已解冻');
  loadData();
}

async function handleRemove(record: BizAdminApi.BizUser) {
  Modal.confirm({
    content: `确定删除用户「${record.nickname || record.username}」吗？删除后不可恢复。`,
    okType: 'danger',
    onOk: async () => {
      await removeBizUser(record.id!);
      message.success('已删除');
      loadData();
    },
    title: '删除用户',
  });
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="账号 / 笔名 / 编号"
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '正常', value: 1 },
          { label: '禁用', value: 0 },
        ]"
        allow-clear
        placeholder="状态"
        style="width: 120px"
      />
      <Button type="primary" @click="handleSearch">查询</Button>
      <Button @click="handleReset">重置</Button>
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
        showTotal: (t: number) => `共 ${t} 条`,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'error'">
            {{ record.status === 1 ? '正常' : '已冻结' }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'userNo'">
          {{ record.userNo ?? '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="handleDetail(record)">
            详情
          </Button>
          <Button
            v-if="record.status === 1"
            danger
            size="small"
            type="link"
            @click="handleFreeze(record)"
          >
            冻结
          </Button>
          <Button
            v-else
            size="small"
            type="link"
            @click="handleUnfreeze(record)"
          >
            解冻
          </Button>
          <Button danger size="small" type="link" @click="handleRemove(record)">
            删除
          </Button>
        </template>
      </template>
    </Table>

    <Drawer v-model:open="detailVisible" title="用户详情" width="640">
      <template v-if="detail.user">
        <Descriptions bordered :column="2" size="small">
          <DescriptionsItem label="用户编号">
            {{ detail.user.userNo || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="笔名">
            {{ detail.user.nickname || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="账号">
            {{ detail.user.username || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="邮箱">
            {{ detail.user.email || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="手机号">
            {{ detail.user.phone || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="状态">
            <Tag :color="detail.user.status === 1 ? 'success' : 'error'">
              {{ detail.user.status === 1 ? '正常' : '已冻结' }}
            </Tag>
          </DescriptionsItem>
          <DescriptionsItem label="信用分">
            {{ detail.user.creditScore ?? '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="注册时间">
            {{ detail.user.sys001 || '—' }}
          </DescriptionsItem>
        </Descriptions>

        <div class="mt-4 grid grid-cols-3 gap-3">
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">铜钱余额</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.balance ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">订单数</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.orderCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">可用邮票</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.stampCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">发出信件</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.sentLetterCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">收到信件</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.receivedLetterCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">好友数</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.friendCount ?? 0 }}</div>
          </div>
          <div class="rounded-lg border border-gray-200 p-3">
            <div class="text-xs text-gray-500">日记数</div>
            <div class="mt-1 text-xl font-semibold">{{ detail.diaryCount ?? 0 }}</div>
          </div>
        </div>
      </template>
    </Drawer>
  </Page>
</template>
