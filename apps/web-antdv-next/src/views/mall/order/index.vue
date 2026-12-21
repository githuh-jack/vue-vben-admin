<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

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
  cancelMallOrder,
  completeMallOrder,
  createMallOrder,
  deleteMallOrder,
  getMallAddressPage,
  getMallGoodsList,
  getMallMemberList,
  getMallOrderDetail,
  getMallOrderPage,
  refundMallOrder,
  shipMallOrder,
} from '#/api/mall';

import { fmtDateTime, ORDER_STATUS } from '../shared';

defineOptions({ name: 'MallOrder' });

const loading = ref(false);
const list = shallowRef<MallApi.Order[]>([]);
const members = shallowRef<MallApi.Member[]>([]);
const goodsList = shallowRef<MallApi.Goods[]>([]);
const memberAddresses = shallowRef<MallApi.MemberAddress[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '订单号', dataIndex: 'orderNo', width: 200 },
  { title: '会员', dataIndex: 'memberName', width: 110 },
  { title: '兑换商品', dataIndex: 'goodsName', width: 180, ellipsis: true },
  { title: '单品积分', dataIndex: 'points', width: 100 },
  { title: '数量', dataIndex: 'quantity', width: 80 },
  { title: '合计积分', dataIndex: 'totalPoints', width: 110 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '创建时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 260, fixed: 'right' as const },
];

const createVisible = ref(false);
const creating = ref(false);
const createForm = reactive({
  memberId: undefined as number | undefined,
  addressId: undefined as number | undefined,
  goodsId: undefined as number | undefined,
  quantity: 1,
  receiver: '',
  phone: '',
  address: '',
  remark: '',
});

const addressOptions = computed(() =>
  memberAddresses.value.map((item) => ({
    label: `${item.contactName || ''} ${item.phone || ''} ${[item.province, item.city, item.district, item.detailAddress].filter(Boolean).join('')}`,
    value: item.id,
  })),
);

const shipVisible = ref(false);
const shipping = ref(false);
const shipForm = reactive({
  id: 0,
  expressCompany: '',
  expressNo: '',
});

const detailVisible = ref(false);
const detail = ref<MallApi.Order>();

const refundVisible = ref(false);
const refunding = ref(false);
const refundForm = reactive({ id: 0, refundRemark: '' });

const memberOptions = computed(() =>
  members.value.map((item) => ({
    label: `${item.name}（${item.phone || '-'} / ${item.points}积分）`,
    value: item.id,
  })),
);

const goodsOptions = computed(() =>
  goodsList.value.map((item) => ({
    label: `${item.name}（${item.points}积分 / 库存${item.stock}）`,
    value: item.id,
  })),
);

const selectedGoods = computed(() =>
  goodsList.value.find((item) => item.id === createForm.goodsId),
);

const estimatePoints = computed(() => {
  const points = selectedGoods.value?.points || 0;
  return points * (createForm.quantity || 1);
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMallOrderPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const [memberRes, goodsRes] = await Promise.all([
    getMallMemberList(),
    getMallGoodsList(),
  ]);
  members.value = memberRes || [];
  goodsList.value = goodsRes || [];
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

function openCreate() {
  createForm.memberId = undefined;
  createForm.addressId = undefined;
  createForm.goodsId = undefined;
  createForm.quantity = 1;
  createForm.receiver = '';
  createForm.phone = '';
  createForm.address = '';
  createForm.remark = '';
  memberAddresses.value = [];
  createVisible.value = true;
}

function applyAddress(addressId: number) {
  const address = memberAddresses.value.find((item) => item.id === addressId);
  if (address) {
    createForm.receiver = address.contactName || '';
    createForm.phone = address.phone || '';
    createForm.address = [address.province, address.city, address.district, address.detailAddress]
      .filter(Boolean)
      .join('');
  }
}

async function onMemberChange(memberId: number) {
  const member = members.value.find((item) => item.id === memberId);
  if (member) {
    createForm.receiver = member.name || '';
    createForm.phone = member.phone || '';
  }
  createForm.addressId = undefined;
  const res: any = await getMallAddressPage({ memberId, page: 1, limit: 100 });
  memberAddresses.value = res.items ?? res.list ?? [];
  const defaultAddress = memberAddresses.value.find((item) => item.isDefault === 1)
    || memberAddresses.value[0];
  if (defaultAddress) {
    createForm.addressId = defaultAddress.id;
    applyAddress(defaultAddress.id!);
  }
}

async function submitCreate() {
  if (!createForm.memberId) {
    message.warning('请选择会员');
    return;
  }
  if (!createForm.goodsId) {
    message.warning('请选择兑换商品');
    return;
  }
  if (!createForm.address?.trim()) {
    message.warning('请填写收货地址');
    return;
  }
  creating.value = true;
  try {
    await createMallOrder({
      memberId: createForm.memberId,
      goodsId: createForm.goodsId,
      quantity: createForm.quantity,
      receiver: createForm.receiver,
      phone: createForm.phone,
      address: createForm.address,
      remark: createForm.remark,
    });
    message.success('兑换成功');
    createVisible.value = false;
    loadData();
    loadOptions();
  } finally {
    creating.value = false;
  }
}

function openShip(record: MallApi.Order) {
  shipForm.id = record.id!;
  shipForm.expressCompany = '';
  shipForm.expressNo = '';
  shipVisible.value = true;
}

async function submitShip() {
  if (!shipForm.expressNo?.trim()) {
    message.warning('请填写物流单号');
    return;
  }
  shipping.value = true;
  try {
    await shipMallOrder(shipForm.id, {
      expressCompany: shipForm.expressCompany,
      expressNo: shipForm.expressNo,
    });
    message.success('发货成功');
    shipVisible.value = false;
    loadData();
  } finally {
    shipping.value = false;
  }
}

async function complete(record: MallApi.Order) {
  await completeMallOrder(record.id!);
  message.success('订单已完成');
  loadData();
}

async function cancel(record: MallApi.Order) {
  await cancelMallOrder(record.id!);
  message.success('订单已取消，积分与库存已返还');
  loadData();
  loadOptions();
}

function openRefund(record: MallApi.Order) {
  refundForm.id = record.id!;
  refundForm.refundRemark = '';
  refundVisible.value = true;
}

async function submitRefund() {
  refunding.value = true;
  try {
    await refundMallOrder(refundForm.id, refundForm.refundRemark);
    message.success('退款成功，积分与库存已返还');
    refundVisible.value = false;
    loadData();
    loadOptions();
  } finally {
    refunding.value = false;
  }
}

async function openDetail(record: MallApi.Order) {
  detail.value = await getMallOrderDetail(record.id!);
  detailVisible.value = true;
}

async function remove(record: MallApi.Order) {
  await deleteMallOrder(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadOptions();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="订单号 / 会员 / 商品"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="[
          { label: '待发货', value: 0 },
          { label: '已发货', value: 1 },
          { label: '已完成', value: 2 },
          { label: '已取消', value: 3 },
          { label: '已退款', value: 4 },
        ]"
        allow-clear
        placeholder="订单状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增兑换</Button>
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
      :scroll="{ x: 1300 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'totalPoints'">
          <span class="font-medium text-orange-500">{{ record.totalPoints }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="ORDER_STATUS[record.status]?.color">
            {{ ORDER_STATUS[record.status]?.label }}
          </Tag>
        </template>
        <template v-else-if="column.dataIndex === 'sys001'">
          {{ fmtDateTime(record.sys001) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button type="link" size="small" @click="openDetail(record)">详情</Button>
            <Button
              v-if="record.status === 0"
              type="link"
              size="small"
              @click="openShip(record)"
            >
              发货
            </Button>
            <Popconfirm
              v-if="record.status === 1"
              title="确认订单已完成？"
              @confirm="complete(record)"
            >
              <Button type="link" size="small">完成</Button>
            </Popconfirm>
            <Popconfirm
              v-if="record.status === 0"
              title="取消后将返还积分和库存，确定取消？"
              @confirm="cancel(record)"
            >
              <Button type="link" size="small">取消</Button>
            </Popconfirm>
            <Button
              v-if="record.status === 1 || record.status === 2"
              type="link"
              size="small"
              @click="openRefund(record)"
            >
              退款
            </Button>
            <Popconfirm
              v-if="record.status === 2 || record.status === 3"
              title="确定删除该订单吗？"
              @confirm="remove(record)"
            >
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="createVisible"
      :confirm-loading="creating"
      title="新增积分兑换"
      width="620px"
      @ok="submitCreate"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="兑换会员" required>
          <Select
            v-model:value="createForm.memberId"
            :options="memberOptions"
            show-search
            option-filter-prop="label"
            placeholder="请选择会员"
            @change="onMemberChange"
          />
        </FormItem>
        <FormItem v-if="memberAddresses.length > 0" label="选择地址">
          <Select
            v-model:value="createForm.addressId"
            :options="addressOptions"
            placeholder="从会员地址簿选择"
            @change="applyAddress"
          />
        </FormItem>
        <FormItem label="兑换商品" required>
          <Select
            v-model:value="createForm.goodsId"
            :options="goodsOptions"
            show-search
            option-filter-prop="label"
            placeholder="请选择商品"
          />
        </FormItem>
        <FormItem label="兑换数量" required>
          <InputNumber
            v-model:value="createForm.quantity"
            :min="1"
            :max="selectedGoods?.stock || 1"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="预计消耗">
          <span class="font-medium text-orange-500">{{ estimatePoints }} 积分</span>
        </FormItem>
        <FormItem label="收货人">
          <Input v-model:value="createForm.receiver" placeholder="请输入收货人" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="createForm.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="收货地址" required>
          <Input.TextArea
            v-model:value="createForm.address"
            :rows="2"
            placeholder="请输入收货地址"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="createForm.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="shipVisible"
      :confirm-loading="shipping"
      title="订单发货"
      width="520px"
      @ok="submitShip"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="物流公司">
          <Input v-model:value="shipForm.expressCompany" placeholder="如：顺丰速运" />
        </FormItem>
        <FormItem label="物流单号" required>
          <Input v-model:value="shipForm.expressNo" placeholder="请输入物流单号" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="refundVisible"
      :confirm-loading="refunding"
      title="订单退款"
      width="480px"
      @ok="submitRefund"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="退款原因">
          <Input.TextArea
            v-model:value="refundForm.refundRemark"
            :rows="3"
            placeholder="请填写退款原因"
          />
        </FormItem>
        <div class="pl-5 text-xs text-gray-400">
          退款后将返还兑换积分并恢复商品库存。
        </div>
      </Form>
    </Modal>

    <Drawer v-model:open="detailVisible" title="订单详情" width="720">
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="订单号">{{ detail.orderNo }}</DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="ORDER_STATUS[detail.status ?? 0]?.color">
            {{ ORDER_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="会员">{{ detail.memberName }}</DescriptionsItem>
        <DescriptionsItem label="联系电话">{{ detail.phone || '-' }}</DescriptionsItem>
        <DescriptionsItem label="兑换商品">{{ detail.goodsName }}</DescriptionsItem>
        <DescriptionsItem label="商品分类">{{ detail.categoryName || '-' }}</DescriptionsItem>
        <DescriptionsItem label="单品积分">{{ detail.points }}</DescriptionsItem>
        <DescriptionsItem label="兑换数量">{{ detail.quantity }}</DescriptionsItem>
        <DescriptionsItem label="合计积分">{{ detail.totalPoints }}</DescriptionsItem>
        <DescriptionsItem label="收货人">{{ detail.receiver || '-' }}</DescriptionsItem>
        <DescriptionsItem label="收货地址" :span="2">
          {{ detail.address || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="物流公司">
          {{ detail.expressCompany || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="物流单号">{{ detail.expressNo || '-' }}</DescriptionsItem>
        <DescriptionsItem label="创建时间">
          {{ fmtDateTime(detail.sys001) }}
        </DescriptionsItem>
        <DescriptionsItem label="发货时间">
          {{ fmtDateTime(detail.shipTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="完成时间">
          {{ fmtDateTime(detail.finishTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="取消时间">
          {{ fmtDateTime(detail.cancelTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="退款时间">
          {{ fmtDateTime(detail.refundTime) }}
        </DescriptionsItem>
        <DescriptionsItem label="退款原因" :span="2">
          {{ detail.refundRemark || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">
          {{ detail.remark || '-' }}
        </DescriptionsItem>
      </Descriptions>
    </Drawer>
  </Page>
</template>
