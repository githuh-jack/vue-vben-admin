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
  Switch,
  Table,
  Tag,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import {
  createRedeemCode,
  deleteRedeemCode,
  getRedeemCodeList,
  getRedeemLogList,
  getStampAdminList,
  updateRedeemCode,
} from '#/api/biz';

defineOptions({ name: 'BizRedeem' });

const activeTab = ref('codes');
const loading = ref(false);

// 兑换码
const codeList = shallowRef<BizAdminApi.RedeemCode[]>([]);
const editVisible = ref(false);
const saving = ref(false);
const form = ref<BizAdminApi.RedeemCode>({
  code: '',
  coinAmount: 100,
  maxCount: 1,
  stampId: 0,
  status: 1,
});
const isEdit = ref(false);

// 邮票选项(赠送邮票下拉)
const stampOptions = shallowRef<BizAdminApi.Stamp[]>([]);

// 兑换记录
const logList = shallowRef<BizAdminApi.RedeemLog[]>([]);
const logQuery = reactive({
  page: 1,
  limit: 10,
  userId: undefined as number | undefined,
  code: '',
});
const logTotal = ref(0);

const codeColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '兑换码', dataIndex: 'code', key: 'code', width: 160 },
  { title: '兑换铜钱', dataIndex: 'coinAmount', key: 'coinAmount', width: 110 },
  { title: '赠送邮票', key: 'stampName', width: 130 },
  { title: '已兑/总次数', key: 'count', width: 120 },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 100,
  },
  { title: '创建时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const logColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '兑换码', dataIndex: 'code', key: 'code', width: 160 },
  { title: '编号', dataIndex: 'userNo', key: 'userNo', width: 100 },
  { title: '用户', dataIndex: 'userName', key: 'userName', width: 120 },
  { title: '到账铜钱', dataIndex: 'coinAmount', key: 'coinAmount', width: 110 },
  { title: '获赠邮票', dataIndex: 'stampName', key: 'stampName', width: 130 },
  { title: '兑换时间', dataIndex: 'sys001', key: 'sys001', width: 170 },
];

async function loadCodes() {
  loading.value = true;
  try {
    const res: any = await getRedeemCodeList();
    codeList.value = res ?? [];
  } catch {
    message.error('加载兑换码失败');
  } finally {
    loading.value = false;
  }
}

async function loadLogs() {
  loading.value = true;
  try {
    const res: any = await getRedeemLogList({ ...logQuery });
    logList.value = res?.list ?? res?.items ?? res ?? [];
    logTotal.value = res?.total ?? logList.value.length;
  } catch {
    message.error('加载兑换记录失败');
  } finally {
    loading.value = false;
  }
}

function handleTabChange(key: string) {
  activeTab.value = key;
  if (key === 'codes') loadCodes();
  else loadLogs();
}

function searchLogs() {
  logQuery.page = 1;
  loadLogs();
}

function handleLogTableChange(pagination: any) {
  logQuery.page = pagination.current;
  logQuery.limit = pagination.pageSize;
  loadLogs();
}

function openAdd() {
  isEdit.value = false;
  form.value = { code: '', coinAmount: 100, maxCount: 1, stampId: 0, status: 1 };
  editVisible.value = true;
}

function openEdit(record: BizAdminApi.RedeemCode) {
  isEdit.value = true;
  form.value = { ...record, stampId: record.stampId ?? 0 };
  editVisible.value = true;
}

async function handleSave() {
  if (!isEdit.value && form.value.code && !/^[A-Za-z0-9]{1,32}$/.test(form.value.code.trim())) {
    message.warning('兑换码仅支持1-32位字母或数字');
    return;
  }
  if (!form.value.coinAmount || form.value.coinAmount <= 0) {
    message.warning('请填写大于0的兑换铜钱数');
    return;
  }
  if (!form.value.maxCount || form.value.maxCount < 1) {
    message.warning('可兑换次数至少为1');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateRedeemCode({
        id: form.value.id,
        coinAmount: form.value.coinAmount,
        maxCount: form.value.maxCount,
        // 0 表示取消赠送邮票
        stampId: form.value.stampId ?? 0,
        status: form.value.status,
      });
      message.success('兑换码已更新');
    } else {
      await createRedeemCode(form.value);
      message.success('兑换码已创建');
    }
    editVisible.value = false;
    loadCodes();
  } finally {
    saving.value = false;
  }
}

function handleRemove(record: BizAdminApi.RedeemCode) {
  Modal.confirm({
    content: `确定删除兑换码「${record.code}」吗？已产生的兑换记录不受影响。`,
    okType: 'danger',
    onOk: async () => {
      await deleteRedeemCode(record.id!);
      message.success('已删除');
      loadCodes();
    },
    title: '删除兑换码',
  });
}

function toggleStatus(record: BizAdminApi.RedeemCode) {
  const next = record.status === 1 ? 0 : 1;
  updateRedeemCode({
    id: record.id,
    coinAmount: record.coinAmount,
    maxCount: record.maxCount,
    status: next,
  }).then(() => {
    message.success(next === 1 ? '已启用' : '已停用');
    loadCodes();
  });
}

async function loadStampOptions() {
  try {
    const res: any = await getStampAdminList();
    stampOptions.value = res ?? [];
  } catch {
    // 邮票选项加载失败不影响主流程
  }
}

onMounted(() => {
  loadCodes();
  loadStampOptions();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Button
          :type="activeTab === 'codes' ? 'primary' : 'default'"
          @click="handleTabChange('codes')"
        >
          兑换码
        </Button>
        <Button
          :type="activeTab === 'logs' ? 'primary' : 'default'"
          @click="handleTabChange('logs')"
        >
          兑换记录
        </Button>
      </div>
      <Button v-show="activeTab === 'codes'" type="primary" @click="openAdd">
        添加兑换码
      </Button>
    </div>

    <div v-show="activeTab === 'codes'">
      <Table
        :columns="codeColumns"
        :data-source="codeList"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 900 }"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'count'">
            {{ record.usedCount }}/{{ record.maxCount }}
          </template>
          <template v-else-if="column.key === 'stampName'">
            {{ stampOptions.find((s: any) => s.id === record.stampId)?.name || '—' }}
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
            <Button size="small" type="link" @click="toggleStatus(record)">
              {{ record.status === 1 ? '停用' : '启用' }}
            </Button>
            <Button danger size="small" type="link" @click="handleRemove(record)">
              删除
            </Button>
          </template>
        </template>
      </Table>
    </div>

    <div v-show="activeTab === 'logs'">
      <div class="mb-4 flex flex-wrap items-center gap-2">
        <Input
          v-model:value="logQuery.userId"
          allow-clear
          placeholder="用户ID"
          style="width: 140px"
          type="number"
          @press-enter="searchLogs"
        />
        <Input
          v-model:value="logQuery.code"
          allow-clear
          placeholder="兑换码"
          style="width: 200px"
          @press-enter="searchLogs"
        />
        <Button type="primary" @click="searchLogs">查询</Button>
      </div>
      <Table
        :columns="logColumns"
        :data-source="logList"
        :loading="loading"
        :pagination="{
          current: logQuery.page,
          pageSize: logQuery.limit,
          total: logTotal,
          showSizeChanger: true,
          showTotal: (t: number) => `共 ${t} 条`,
        }"
        :row-key="(record: any) => record.id"
        :scroll="{ x: 900 }"
        size="middle"
        @change="handleLogTableChange"
      />
    </div>

    <Modal
      v-model:open="editVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑兑换码' : '添加兑换码'"
      @ok="handleSave"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem :required="!isEdit" label="兑换码">
          <Input
            v-model:value="form.code"
            :disabled="isEdit"
            :maxlength="32"
            placeholder="留空则自动生成8位兑换码"
          />
        </FormItem>
        <FormItem label="兑换铜钱" required>
          <InputNumber
            v-model:value="form.coinAmount"
            :min="1"
            :precision="0"
            placeholder="兑换铜钱数"
            style="width: 100%"
          />
        </FormItem>
        <FormItem help="选中后每次兑换额外赠送1张该邮票，清空则仅兑换铜钱" label="赠送邮票(可选)">
          <Select
            v-model:value="form.stampId"
            :options="stampOptions.map((s: any) => ({ label: s.name, value: s.id }))"
            allow-clear
            placeholder="仅赠送铜钱"
            style="width: 100%"
          />
        </FormItem>
        <FormItem help="每个用户对每个兑换码仅可兑换一次" label="可兑换次数" required>
          <InputNumber
            v-model:value="form.maxCount"
            :min="1"
            :precision="0"
            placeholder="总兑换次数"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="是否启用">
          <Switch
            v-model:checked="form.status"
            :checked-value="1"
            :un-checked-value="0"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
