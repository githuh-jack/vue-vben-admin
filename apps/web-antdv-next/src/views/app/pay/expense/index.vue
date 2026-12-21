<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
  Upload,
} from 'antdv-next';

import type { PayApi } from '#/api/pay';
import {
  downloadBlob,
  exportPayExpenses,
  getMyPayPermissions,
  getPayExpensePage,
  savePayExpense,
  updatePayExpense,
  uploadPayFile,
  viewPayFile,
  voidPayExpense,
} from '#/api/pay';

defineOptions({ name: 'PayExpense' });

const loading = ref(false);
const list = shallowRef<PayApi.Expense[]>([]);
const total = ref(0);
const page = ref(1);
const limit = ref(20);
const keyword = ref('');
const category = ref<string | undefined>();
const status = ref<number | undefined>(1);
const startDate = ref('');
const endDate = ref('');
const permissions = ref<string[]>([]);
const can = (permission: string) => permissions.value.includes(permission);

const categoryOptions = [
  { label: '房租', value: 'rent' },
  { label: '工资', value: 'salary' },
  { label: '教学支出', value: 'teaching' },
  { label: '办公费用', value: 'office' },
  { label: '推广费用', value: 'marketing' },
  { label: '设备采购', value: 'equipment' },
  { label: '其他', value: 'other' },
];

function categoryText(value?: string) {
  return categoryOptions.find((item) => item.value === value)?.label ?? '-';
}
function money(value?: number) {
  return Number(value ?? 0).toFixed(2);
}

const columns = [
  { title: '支出单号', dataIndex: 'expenseNo', width: 190 },
  { title: '分类', dataIndex: 'category', width: 120 },
  { title: '金额(元)', dataIndex: 'amount', width: 110 },
  { title: '支出日期', dataIndex: 'expenseDate', width: 120 },
  { title: '收款方', dataIndex: 'payee', width: 150 },
  { title: '支付方式', dataIndex: 'payWay', width: 110 },
  { title: '经办人', dataIndex: 'operatorName', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '备注', dataIndex: 'remark', ellipsis: true },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getPayExpensePage({
      page: page.value,
      limit: limit.value,
      keyword: keyword.value || undefined,
      category: category.value,
      status: status.value,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    });
    list.value = res?.items ?? [];
    total.value = res?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function search() {
  page.value = 1;
  load();
}

function handleTableChange(pagination: any) {
  page.value = pagination.current ?? 1;
  limit.value = pagination.pageSize ?? 20;
  load();
}

const editVisible = ref(false);
const editForm = ref<any>({});
const saving = ref(false);

function openCreate() {
  editForm.value = {
    id: undefined,
    category: 'office',
    amount: undefined,
    expenseDate: new Date().toISOString().slice(0, 10),
    payee: '',
    payWay: 'wechat',
    voucherFileId: undefined,
    voucherName: '',
    remark: '',
  };
  editVisible.value = true;
}

function openEdit(record: PayApi.Expense) {
  editForm.value = { ...record, voucherName: '' };
  editVisible.value = true;
}

async function submit() {
  if (!editForm.value.amount) {
    message.warning('请填写支出金额');
    return;
  }
  saving.value = true;
  try {
    const payload = { ...editForm.value };
    delete payload.voucherName;
    if (payload.id) {
      await updatePayExpense(payload);
      message.success('支出已更新');
    } else {
      await savePayExpense(payload);
      message.success('支出录入成功');
    }
    editVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function uploadVoucher(file: File) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res: any = await uploadPayFile(formData);
    editForm.value.voucherFileId = res?.id;
    editForm.value.voucherName = res?.fileName;
    message.success('凭证上传成功');
  } catch {
    message.error('凭证上传失败');
  }
  return false;
}

function confirmVoid(record: PayApi.Expense) {
  Modal.confirm({
    content: `确认作废支出 ${record.expenseNo} ?`,
    onOk: async () => {
      await voidPayExpense(record.id!);
      message.success('已作废');
      load();
    },
  });
}

async function exportExpenses() {
  await downloadBlob(
    exportPayExpenses({
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
    }),
    '支出明细.csv',
  );
}

onMounted(async () => {
  load();
  try {
    const info: any = await getMyPayPermissions();
    permissions.value = info?.permissions ?? [];
  } catch {
    permissions.value = [];
  }
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="支出单号/收款方/备注"
        style="width: 210px"
        @press-enter="search"
      />
      <Select
        v-model:value="category"
        :options="[{ label: '全部分类', value: undefined }, ...categoryOptions]"
        style="width: 140px"
        @change="search"
      />
      <Select
        v-model:value="status"
        :options="[
          { label: '全部状态', value: undefined },
          { label: '有效', value: 1 },
          { label: '已作废', value: 0 },
        ]"
        style="width: 130px"
        @change="search"
      />
      <Input v-model:value="startDate" type="date" style="width: 150px" />
      <span>至</span>
      <Input v-model:value="endDate" type="date" style="width: 150px" />
      <Button type="primary" @click="search">查询</Button>
      <Button v-if="can('expense:edit')" type="primary" ghost @click="openCreate">
        录入支出
      </Button>
      <Button v-if="can('expense:view')" @click="exportExpenses">导出CSV</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="{
        current: page,
        pageSize: limit,
        total,
        showSizeChanger: true,
      }"
      :row-key="(record: any) => record.id"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'category'">
          <Tag>{{ categoryText(record.category) }}</Tag>
        </template>
        <template v-else-if="column.dataIndex === 'amount'">
          <span class="text-red-500">￥{{ money(record.amount) }}</span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'green' : 'default'">
            {{ record.status === 1 ? '有效' : '已作废' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.voucherFileId"
            size="small"
            type="link"
            @click="viewPayFile(record.voucherFileId)"
          >
            凭证
          </Button>
          <Button
            v-if="can('expense:edit') && record.status === 1"
            size="small"
            type="link"
            @click="openEdit(record)"
          >
            编辑
          </Button>
          <Button
            v-if="can('expense:edit') && record.status === 1"
            size="small"
            type="link"
            danger
            @click="confirmVoid(record)"
          >
            作废
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="editVisible"
      :title="editForm.id ? '编辑支出' : '录入支出'"
      :confirm-loading="saving"
      @ok="submit"
    >
      <div class="space-y-3">
        <div>
          <div class="mb-1 text-sm">支出分类</div>
          <Select v-model:value="editForm.category" :options="categoryOptions" style="width: 100%" />
        </div>
        <div>
          <div class="mb-1 text-sm">支出金额(元)</div>
          <InputNumber v-model:value="editForm.amount" :min="0.01" :precision="2" style="width: 100%" />
        </div>
        <div>
          <div class="mb-1 text-sm">支出日期</div>
          <Input v-model:value="editForm.expenseDate" type="date" />
        </div>
        <div>
          <div class="mb-1 text-sm">收款方</div>
          <Input v-model:value="editForm.payee" placeholder="如：XX物业/供应商" />
        </div>
        <div>
          <div class="mb-1 text-sm">支付方式</div>
          <Select
            v-model:value="editForm.payWay"
            :options="[
              { label: '微信', value: 'wechat' },
              { label: '支付宝', value: 'alipay' },
              { label: '银行转账', value: 'transfer' },
              { label: '现金', value: 'cash' },
              { label: '其他', value: 'other' },
            ]"
            style="width: 100%"
          />
        </div>
        <div>
          <div class="mb-1 text-sm">票据凭证</div>
          <div class="flex items-center gap-3">
            <Upload
              accept="image/*,application/pdf"
              :show-upload-list="false"
              :before-upload="uploadVoucher"
            >
              <Button>上传凭证</Button>
            </Upload>
            <span v-if="editForm.voucherName" class="text-xs text-green-600">
              {{ editForm.voucherName }}
            </span>
            <Button
              v-else-if="editForm.voucherFileId"
              size="small"
              type="link"
              @click="viewPayFile(editForm.voucherFileId)"
            >
              查看已上传凭证
            </Button>
          </div>
        </div>
        <div>
          <div class="mb-1 text-sm">备注</div>
          <Input v-model:value="editForm.remark" />
        </div>
      </div>
    </Modal>
  </Page>
</template>
