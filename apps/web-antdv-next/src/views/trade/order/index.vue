<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Descriptions,
  DescriptionsItem,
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

import type { TradeApi } from '#/api/trade';

import {
  cancelTradeOrder,
  completeTradeOrder,
  createTradeOrder,
  deleteTradeOrder,
  getTradeCustomerList,
  getTradeGoodsList,
  getTradeOrderDetail,
  getTradeOrderPage,
  payTradeOrder,
  refundTradeOrder,
  shipTradeOrder,
} from '#/api/trade';

import {
  EXPRESS_COMPANIES,
  fmtDateTime,
  money,
  num,
  ORDER_STATUS,
  PAY_METHODS,
} from '../shared';

defineOptions({ name: 'TradeOrder' });

const loading = ref(false);
const list = shallowRef<TradeApi.Order[]>([]);
const total = ref(0);
const customers = shallowRef<TradeApi.Customer[]>([]);
const goodsList = shallowRef<TradeApi.Goods[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});

const columns = [
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '买家', dataIndex: 'customerName', width: 100 },
  { title: '商品', dataIndex: 'goodsName', width: 160, ellipsis: true },
  { align: 'right' as const, title: '单价', dataIndex: 'price', width: 100 },
  { align: 'right' as const, title: '数量', dataIndex: 'quantity', width: 80 },
  { align: 'right' as const, title: '订单金额', dataIndex: 'totalAmount', width: 120 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '下单时间', dataIndex: 'sys001', width: 160 },
  { title: '操作', key: 'action', width: 250, fixed: 'right' as const },
];

// ===== 新增订单 =====
const createVisible = ref(false);
const saving = ref(false);
const createForm = reactive({
  customerId: undefined as number | undefined,
  goodsId: undefined as number | undefined,
  quantity: 1,
  phone: '',
  address: '',
  remark: '',
});
const selectedGoods = computed(() =>
  goodsList.value.find((item) => item.id === createForm.goodsId),
);
const previewAmount = computed(() =>
  num(selectedGoods.value?.price) * Number(createForm.quantity || 0),
);

// ===== 操作弹窗 =====
const actionVisible = ref(false);
const actionLoading = ref(false);
const actionType = ref<'pay' | 'refund' | 'ship'>('pay');
const actionForm = reactive({
  id: undefined as number | undefined,
  payMethod: '微信支付',
  expressCompany: '顺丰速运',
  expressNo: '',
  reason: '',
});

const detailVisible = ref(false);
const detail = ref<null | TradeApi.Order>(null);

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getTradeOrderPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  const [customerRes, goodsRes] = await Promise.all([
    getTradeCustomerList(),
    getTradeGoodsList(),
  ]);
  customers.value = (customerRes as any) || [];
  goodsList.value = (goodsRes as any) || [];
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
  Object.assign(createForm, {
    customerId: undefined,
    goodsId: undefined,
    quantity: 1,
    phone: '',
    address: '',
    remark: '',
  });
  createVisible.value = true;
}

function onCustomerChange(customerId?: number) {
  const customer = customers.value.find((item) => item.id === customerId);
  createForm.phone = customer?.phone || '';
  createForm.address = customer?.address || '';
}

async function submitCreate() {
  if (!createForm.customerId) {
    message.warning('请选择买家');
    return;
  }
  if (!createForm.goodsId) {
    message.warning('请选择商品');
    return;
  }
  if (!(Number(createForm.quantity) > 0)) {
    message.warning('购买数量必须大于0');
    return;
  }
  saving.value = true;
  try {
    await createTradeOrder({ ...createForm });
    message.success('订单已创建，请及时支付');
    createVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

function openAction(type: 'pay' | 'refund' | 'ship', record: TradeApi.Order) {
  actionType.value = type;
  Object.assign(actionForm, {
    id: record.id,
    payMethod: '微信支付',
    expressCompany: '顺丰速运',
    expressNo: '',
    reason: '',
  });
  actionVisible.value = true;
}

async function submitAction() {
  if (actionType.value === 'ship' && !actionForm.expressNo.trim()) {
    message.warning('请填写物流单号');
    return;
  }
  actionLoading.value = true;
  try {
    if (actionType.value === 'pay') {
      await payTradeOrder(actionForm.id!, actionForm.payMethod);
      message.success('支付成功，订单进入待发货');
    } else if (actionType.value === 'ship') {
      await shipTradeOrder(actionForm.id!, {
        expressCompany: actionForm.expressCompany,
        expressNo: actionForm.expressNo,
      });
      message.success('发货成功');
    } else {
      await refundTradeOrder(actionForm.id!, actionForm.reason);
      message.success('退款完成');
    }
    actionVisible.value = false;
    loadData();
  } finally {
    actionLoading.value = false;
  }
}

async function cancelOrder(record: TradeApi.Order) {
  try {
    await cancelTradeOrder(record.id!);
    message.success('订单已取消，库存已恢复');
    loadData();
  } catch {
    // 接口错误已由请求层统一提示
  }
}

async function completeOrder(record: TradeApi.Order) {
  try {
    await completeTradeOrder(record.id!);
    message.success('订单已完成');
    loadData();
  } catch {
    // 接口错误已由请求层统一提示
  }
}

async function removeOrder(record: TradeApi.Order) {
  try {
    await deleteTradeOrder(record.id!);
    message.success('订单已删除');
    loadData();
  } catch {
    // 接口错误已由请求层统一提示
  }
}

async function openDetail(record: TradeApi.Order) {
  detail.value = (await getTradeOrderDetail(record.id!)) as any;
  detailVisible.value = true;
}

const actionTitle = computed(() => {
  if (actionType.value === 'pay') return '订单支付';
  if (actionType.value === 'ship') return '订单发货';
  return '订单退款';
});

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
        placeholder="订单号 / 买家 / 商品"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="
          Object.entries(ORDER_STATUS).map(([value, item]) => ({
            label: item.label,
            value: Number(value),
          }))
        "
        allow-clear
        placeholder="订单状态"
        style="width: 140px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openCreate">新增订单</Button>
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
        <template v-if="column.dataIndex === 'price'">
          {{ money(record.price) }}
        </template>
        <template v-else-if="column.dataIndex === 'totalAmount'">
          <b class="text-orange-500">{{ money(record.totalAmount) }}</b>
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
          <Space :size="0">
            <Button type="link" size="small" @click="openDetail(record)">
              详情
            </Button>
            <template v-if="record.status === 0">
              <Button type="link" size="small" @click="openAction('pay', record)">
                支付
              </Button>
              <Popconfirm title="取消后库存将恢复，确定取消？" @confirm="cancelOrder(record)">
                <Button type="link" size="small">取消</Button>
              </Popconfirm>
            </template>
            <template v-else-if="record.status === 1">
              <Button type="link" size="small" @click="openAction('ship', record)">
                发货
              </Button>
              <Button type="link" danger size="small" @click="openAction('refund', record)">
                退款
              </Button>
            </template>
            <template v-else-if="record.status === 2">
              <Popconfirm title="确认买家已收货完成订单？" @confirm="completeOrder(record)">
                <Button type="link" size="small">完成</Button>
              </Popconfirm>
              <Button type="link" danger size="small" @click="openAction('refund', record)">
                退款
              </Button>
            </template>
            <template v-else-if="record.status === 3">
              <Button type="link" danger size="small" @click="openAction('refund', record)">
                退款
              </Button>
            </template>
            <template v-else-if="record.status === 4">
              <Popconfirm title="确定删除该已取消订单吗？" @confirm="removeOrder(record)">
                <Button type="link" danger size="small">删除</Button>
              </Popconfirm>
            </template>
          </Space>
        </template>
      </template>
    </Table>

    <!-- 新增订单 -->
    <Modal
      v-model:open="createVisible"
      :confirm-loading="saving"
      title="新增订单"
      width="640px"
      @ok="submitCreate"
    >
      <Form layout="vertical">
        <FormItem label="买家" required>
          <Select
            v-model:value="createForm.customerId"
            :options="
              customers.map((item) => ({
                label: `${item.name}（${item.phone}）`,
                value: item.id,
              }))
            "
            placeholder="请选择买家"
            show-search
            @change="onCustomerChange"
          />
        </FormItem>
        <FormItem label="商品" required>
          <Select
            v-model:value="createForm.goodsId"
            :options="
              goodsList.map((item) => ({
                label: `${item.name}　${money(item.price)}　库存 ${item.stock}`,
                value: item.id,
              }))
            "
            placeholder="请选择商品"
            show-search
          />
        </FormItem>
        <FormItem label="购买数量" required>
          <InputNumber v-model:value="createForm.quantity" :min="1" class="w-full" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="createForm.phone" placeholder="默认取买家电话" />
        </FormItem>
        <FormItem label="收货地址" required>
          <Input.TextArea
            v-model:value="createForm.address"
            :rows="2"
            placeholder="默认取买家地址，可修改"
          />
        </FormItem>
        <FormItem label="备注">
          <Input v-model:value="createForm.remark" :maxlength="64" />
        </FormItem>
        <div class="text-right text-sm">
          订单金额：
          <b class="text-lg text-orange-500">{{ money(previewAmount) }}</b>
        </div>
      </Form>
    </Modal>

    <!-- 支付 / 发货 / 退款 -->
    <Modal
      v-model:open="actionVisible"
      :confirm-loading="actionLoading"
      :title="actionTitle"
      @ok="submitAction"
    >
      <Form layout="vertical">
        <template v-if="actionType === 'pay'">
          <FormItem label="支付方式">
            <Select
              v-model:value="actionForm.payMethod"
              :options="PAY_METHODS.map((item) => ({ label: item, value: item }))"
            />
          </FormItem>
        </template>
        <template v-else-if="actionType === 'ship'">
          <FormItem label="快递公司">
            <Select
              v-model:value="actionForm.expressCompany"
              :options="EXPRESS_COMPANIES.map((item) => ({ label: item, value: item }))"
            />
          </FormItem>
          <FormItem label="物流单号" required>
            <Input v-model:value="actionForm.expressNo" placeholder="请输入物流单号" />
          </FormItem>
        </template>
        <template v-else>
          <FormItem label="退款原因">
            <Input.TextArea
              v-model:value="actionForm.reason"
              :rows="2"
              placeholder="选填，将记录到退款流水"
            />
          </FormItem>
          <div class="text-sm text-muted-foreground">
            退款后将恢复商品库存与销量，并回退买家累计消费。
          </div>
        </template>
      </Form>
    </Modal>

    <!-- 订单详情 -->
    <Modal
      v-model:open="detailVisible"
      :footer="null"
      title="订单详情"
      width="720px"
    >
      <Descriptions v-if="detail" bordered :column="2" size="small">
        <DescriptionsItem label="订单号">{{ detail.orderNo }}</DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="ORDER_STATUS[detail.status ?? 0]?.color">
            {{ ORDER_STATUS[detail.status ?? 0]?.label }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="买家">{{ detail.customerName }}</DescriptionsItem>
        <DescriptionsItem label="联系电话">{{ detail.phone || '-' }}</DescriptionsItem>
        <DescriptionsItem label="商品">{{ detail.goodsName }}</DescriptionsItem>
        <DescriptionsItem label="分类">{{ detail.categoryName || '-' }}</DescriptionsItem>
        <DescriptionsItem label="单价">{{ money(detail.price) }}</DescriptionsItem>
        <DescriptionsItem label="数量">{{ detail.quantity }}</DescriptionsItem>
        <DescriptionsItem label="订单金额">
          <b class="text-orange-500">{{ money(detail.totalAmount) }}</b>
        </DescriptionsItem>
        <DescriptionsItem label="支付方式">{{ detail.payMethod || '-' }}</DescriptionsItem>
        <DescriptionsItem label="收货地址" :span="2">
          {{ detail.address || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="快递公司">{{ detail.expressCompany || '-' }}</DescriptionsItem>
        <DescriptionsItem label="物流单号">{{ detail.expressNo || '-' }}</DescriptionsItem>
        <DescriptionsItem label="下单时间">{{ fmtDateTime(detail.sys001) }}</DescriptionsItem>
        <DescriptionsItem label="支付时间">{{ fmtDateTime(detail.payTime) }}</DescriptionsItem>
        <DescriptionsItem label="发货时间">{{ fmtDateTime(detail.shipTime) }}</DescriptionsItem>
        <DescriptionsItem label="完成时间">{{ fmtDateTime(detail.finishTime) }}</DescriptionsItem>
        <DescriptionsItem label="取消时间">{{ fmtDateTime(detail.cancelTime) }}</DescriptionsItem>
        <DescriptionsItem label="退款时间">{{ fmtDateTime(detail.refundTime) }}</DescriptionsItem>
        <DescriptionsItem label="备注" :span="2">{{ detail.remark || '-' }}</DescriptionsItem>
      </Descriptions>
    </Modal>
  </Page>
</template>
