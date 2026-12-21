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
  Tag,
} from 'antdv-next';

import type { TrApi } from '#/api/tr';
import { getTrOrderPage, payTrOrder, refundTrOrder } from '#/api/tr';

defineOptions({ name: 'TrOrder' });

const loading = ref(false);
const list = shallowRef<TrApi.Order[]>([]);
const keyword = ref('');
const payStatus = ref<number | undefined>();

const payVisible = ref(false);
const payTarget = ref<TrApi.Order | null>(null);
const payType = ref('cash');

const refundVisible = ref(false);
const refundTarget = ref<TrApi.Order | null>(null);
const refundForm = ref<any>({ lessons: 0, remark: '' });

const columns = [
  { title: '订单号', dataIndex: 'orderNo', width: 200 },
  { title: '学员', dataIndex: 'studentName', width: 110 },
  { title: '课程', dataIndex: 'courseName', width: 170 },
  { title: '班级', dataIndex: 'className', width: 150 },
  { title: '金额(元)', dataIndex: 'amount', width: 110 },
  { title: '已退(元)', dataIndex: 'refundAmount', width: 110 },
  { title: '支付方式', dataIndex: 'payType', width: 110 },
  { title: '状态', dataIndex: 'payStatus', width: 100 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getTrOrderPage({
      page: 1,
      limit: 200,
      keyword: keyword.value,
      payStatus: payStatus.value,
    });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openPay(record: TrApi.Order) {
  payTarget.value = record;
  payType.value = 'cash';
  payVisible.value = true;
}

async function submitPay() {
  await payTrOrder(payTarget.value!.id!, payType.value);
  message.success('已确认收款');
  payVisible.value = false;
  load();
}

function openRefund(record: TrApi.Order) {
  refundTarget.value = record;
  refundForm.value = { lessons: 0, remark: '退费' };
  refundVisible.value = true;
}

async function submitRefund() {
  const res: any = await refundTrOrder({
    orderId: refundTarget.value!.id!,
    lessons: refundForm.value.lessons || undefined,
    remark: refundForm.value.remark,
  });
  message.success(`退费成功，退款 ${res?.refundAmount ?? 0} 元`);
  refundVisible.value = false;
  load();
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="订单号"
        style="width: 220px"
        @press-enter="load"
      />
      <Select
        v-model:value="payStatus"
        :options="[
          { label: '全部状态', value: undefined },
          { label: '待支付', value: 0 },
          { label: '已支付', value: 1 },
          { label: '已退款', value: 2 },
        ]"
        style="width: 150px"
        @change="load"
      />
      <Button type="primary" @click="load">查询</Button>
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
        <template v-if="column.dataIndex === 'amount'">
          {{ Number(record.amount ?? 0).toFixed(2) }}
        </template>
        <template v-else-if="column.dataIndex === 'refundAmount'">
          {{ Number(record.refundAmount ?? 0).toFixed(2) }}
        </template>
        <template v-else-if="column.dataIndex === 'payStatus'">
          <Tag
            :color="record.payStatus === 1 ? 'green' : record.payStatus === 2 ? 'orange' : 'red'"
          >
            {{ record.payStatus === 1 ? '已支付' : record.payStatus === 2 ? '已退款' : '待支付' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.payStatus === 0"
            size="small"
            type="link"
            @click="openPay(record)"
          >
            确认收款
          </Button>
          <Button
            v-if="record.payStatus === 1"
            size="small"
            type="link"
            danger
            @click="openRefund(record)"
          >
            退费
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="payVisible"
      title="确认收款"
      @ok="submitPay"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="支付方式">
          <Select
            v-model:value="payType"
            :options="[
              { label: '现金', value: 'cash' },
              { label: '微信', value: 'wechat' },
              { label: '支付宝', value: 'alipay' },
              { label: '银行转账', value: 'transfer' },
            ]"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal v-model:open="refundVisible" title="退费" @ok="submitRefund">
      <Form layout="vertical" class="pt-2">
        <FormItem label="退课时(留空=全部剩余)">
          <Input v-model:value="refundForm.lessons" placeholder="如 4" />
        </FormItem>
        <FormItem label="退费说明">
          <Input v-model:value="refundForm.remark" :maxlength="100" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
