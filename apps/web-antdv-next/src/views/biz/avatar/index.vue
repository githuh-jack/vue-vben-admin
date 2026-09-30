<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Button, Image as AImage, Input, message, Modal, Table, Tag } from 'antdv-next';

import { getAvatarReviewList, reviewAvatar } from '#/api/biz';

defineOptions({ name: 'BizAvatarReview' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const statusFilter = ref<number | undefined>(undefined);
const rejectVisible = ref(false);
const rejectTarget = shallowRef<any>({});
const rejectRemark = ref('');

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '笔名', dataIndex: 'userName', key: 'userName', width: 130 },
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '头像', dataIndex: 'imageUrl', key: 'imageUrl', width: 100 },
  { title: '审核状态', dataIndex: 'status', key: 'status', width: 110 },
  { title: '申请时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '备注', dataIndex: 'remark', key: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 150, fixed: 'right' as const },
];

const statusMap: Record<number, { color: string; text: string }> = {
  0: { color: 'processing', text: '待审核' },
  1: { color: 'success', text: '已通过' },
  2: { color: 'error', text: '已拒绝' },
};

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getAvatarReviewList(statusFilter.value);
    dataList.value = res ?? [];
  } catch {
    message.error('加载审核列表失败');
  } finally {
    loading.value = false;
  }
}

async function handlePass(record: any) {
  await reviewAvatar({ id: record.id, pass: true, remark: '' });
  message.success('已通过，头像生效');
  loadData();
}

function openReject(record: any) {
  rejectTarget.value = record;
  rejectRemark.value = '';
  rejectVisible.value = true;
}

async function confirmReject() {
  await reviewAvatar({
    id: rejectTarget.value.id,
    pass: false,
    remark: rejectRemark.value,
  });
  message.success('已拒绝');
  rejectVisible.value = false;
  loadData();
}

onMounted(loadData);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Button
        :type="statusFilter === undefined ? 'primary' : 'default'"
        @click="() => { statusFilter = undefined; loadData(); }"
      >
        全部
      </Button>
      <Button
        :type="statusFilter === 0 ? 'primary' : 'default'"
        @click="() => { statusFilter = 0; loadData(); }"
      >
        待审核
      </Button>
      <Button
        :type="statusFilter === 1 ? 'primary' : 'default'"
        @click="() => { statusFilter = 1; loadData(); }"
      >
        已通过
      </Button>
      <Button
        :type="statusFilter === 2 ? 'primary' : 'default'"
        @click="() => { statusFilter = 2; loadData(); }"
      >
        已拒绝
      </Button>
    </div>

    <Table
      :columns="columns"
      :data-source="dataList"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1000 }"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'imageUrl'">
          <a-image
            v-if="record.imageUrl"
            :height="48"
            :src="record.imageUrl"
            :width="48"
            class="rounded object-cover"
          />
          <span v-else>—</span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="statusMap[record.status]?.color || 'default'">
            {{ statusMap[record.status]?.text || record.status }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'userNo'">
          {{ record.userNo ?? '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <template v-if="record.status === 0">
            <Button size="small" type="link" @click="handlePass(record)">
              通过
            </Button>
            <Button danger size="small" type="link" @click="openReject(record)">
              拒绝
            </Button>
          </template>
          <span v-else>—</span>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="rejectVisible"
      title="拒绝头像"
      @ok="confirmReject"
    >
      <div class="pt-2">
        <p class="mb-2">
          拒绝用户「{{ rejectTarget.userName || rejectTarget.userId }}」的头像申请：
        </p>
        <Input v-model:value="rejectRemark" placeholder="拒绝原因(可选)" />
      </div>
    </Modal>
  </Page>
</template>
