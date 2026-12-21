<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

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
} from 'antdv-next';

import {
  getMedalAdminList,
  getReportAdminList,
  getStampAdminList,
  handleReport,
} from '#/api/biz';

defineOptions({ name: 'BizReport' });

const dataList = shallowRef<any[]>([]);
const loading = ref(false);
const total = ref(0);
const stampList = shallowRef<any[]>([]);
const medalList = shallowRef<any[]>([]);

const query = reactive({
  page: 1,
  limit: 10,
  keyword: undefined as string | undefined,
  status: undefined as number | undefined,
});

const statusOptions = [
  { label: '待处理', value: 0 },
  { label: '已处理', value: 1 },
];

const stampOptions = computed(() =>
  stampList.value.map((item) => ({ label: item.name, value: item.id })),
);
const medalOptions = computed(() =>
  medalList.value.map((item) => ({ label: item.name, value: item.id })),
);

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '类型', dataIndex: 'targetType', key: 'targetType', width: 80 },
  { title: '举报目标', dataIndex: 'targetTitle', key: 'targetTitle', ellipsis: true },
  { title: '举报人', key: 'reporter', width: 150 },
  { title: '被举报人', key: 'reported', width: 150 },
  { title: '举报选项', dataIndex: 'category', key: 'category', width: 110 },
  { title: '说明', dataIndex: 'description', key: 'description', width: 160, ellipsis: true },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '处理时间', dataIndex: 'handleTime', key: 'handleTime', width: 170 },
  { title: '操作', key: 'action', width: 120, fixed: 'right' as const },
];

const modalVisible = ref(false);
const submitting = ref(false);
const current = ref<any>(null);
const form = reactive({
  replyToReporter: '',
  rewardCoins: 0,
  rewardStampId: undefined as number | undefined,
  rewardCredit: 0,
  rewardMedalId: undefined as number | undefined,
  replyToReported: '',
  confineDays: 0,
  deductCredit: 0,
  handleRemark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getReportAdminList({ ...query });
    dataList.value = res?.items ?? res?.list ?? [];
    total.value = res?.total ?? 0;
  } catch {
    message.error('加载举报列表失败');
  } finally {
    loading.value = false;
  }
}

async function loadOptions() {
  try {
    const [stamps, medals] = await Promise.all([
      getStampAdminList(),
      getMedalAdminList(),
    ]);
    stampList.value = (stamps as any) || [];
    medalList.value = (medals as any) || [];
  } catch {
    // 失败由全局拦截器提示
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

function openHandle(record: any) {
  current.value = record;
  Object.assign(form, {
    replyToReporter: '',
    rewardCoins: 0,
    rewardStampId: undefined,
    rewardCredit: 0,
    rewardMedalId: undefined,
    replyToReported: '',
    confineDays: 0,
    deductCredit: 0,
    handleRemark: '',
  });
  modalVisible.value = true;
}

async function handleSubmit() {
  if (!current.value) {
    return;
  }
  submitting.value = true;
  try {
    await handleReport(current.value.id, { ...form });
    message.success('处理成功');
    modalVisible.value = false;
    loadData();
  } catch {
    message.error('处理失败');
  } finally {
    submitting.value = false;
  }
}

onMounted(() => {
  loadOptions();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="标题 / 说明 / 昵称 / 编号"
        style="width: 220px"
        @press-enter="handleSearch"
      />
      <Select
        v-model:value="query.status"
        allow-clear
        :options="statusOptions"
        placeholder="处理状态"
        style="width: 140px"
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
      :scroll="{ x: 1400 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'targetType'">
          <Tag :color="record.targetType === 'diary' ? 'purple' : 'blue'">
            {{ record.targetType === 'diary' ? '日记' : '信件' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'targetTitle'">
          {{ record.targetTitle || '—' }}
        </template>
        <template v-else-if="column.key === 'reporter'">
          {{ record.reporterName || '匿名' }}
          <span v-if="record.reporterNo" class="text-gray-400">
            · {{ record.reporterNo }}
          </span>
        </template>
        <template v-else-if="column.key === 'reported'">
          {{ record.reportedName || '匿名' }}
          <span v-if="record.reportedNo" class="text-gray-400">
            · {{ record.reportedNo }}
          </span>
        </template>
        <template v-else-if="column.key === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'warning'">
            {{ record.status === 1 ? '已处理' : '待处理' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'handleTime'">
          {{ record.handleTime || '—' }}
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            v-if="record.status !== 1"
            type="link"
            size="small"
            @click="openHandle(record)"
          >
            处理
          </Button>
          <Button v-else type="link" size="small" @click="openHandle(record)">
            查看
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="submitting"
      :ok-button-props="{ disabled: current?.status === 1 }"
      :title="current?.status === 1 ? '举报详情' : '处理举报'"
      :width="720"
      @ok="handleSubmit"
    >
      <template v-if="current">
        <div class="mb-4 rounded bg-gray-50 p-3 text-sm">
          <div class="mb-1">
            <span class="text-gray-500">举报人：</span>
            {{ current.reporterName || '匿名' }}
            <span v-if="current.reporterNo">（{{ current.reporterNo }}）</span>
            <span class="ml-4 text-gray-500">被举报人：</span>
            {{ current.reportedName || '匿名' }}
            <span v-if="current.reportedNo">（{{ current.reportedNo }}）</span>
          </div>
          <div class="mb-1">
            <span class="text-gray-500">举报选项：</span>
            {{ current.category || '—' }}
            <span v-if="current.description" class="ml-2 text-gray-600">
              补充说明：{{ current.description }}
            </span>
          </div>
          <div class="mb-1 font-medium">
            {{ current.targetType === 'diary' ? '日记' : '信件' }}标题：{{
              current.targetTitle || '—'
            }}
          </div>
          <div class="max-h-32 overflow-y-auto whitespace-pre-wrap text-gray-700">
            {{ current.targetContent || '（无内容）' }}
          </div>
        </div>

        <div v-if="current.status === 1" class="text-sm text-gray-600">
          <div>处理备注：{{ current.handleRemark || '—' }}</div>
          <div>奖励铜钱：{{ current.rewardCoins || 0 }}</div>
          <div>奖励信用分：{{ current.rewardCredit || 0 }}</div>
          <div>禁闭天数：{{ current.confineDays || 0 }}</div>
          <div>扣减信用分：{{ current.deductCredit || 0 }}</div>
        </div>

        <template v-else>
          <div class="mb-3">
            <div class="mb-1">回复举报人</div>
            <Input.TextArea
              v-model:value="form.replyToReporter"
              :maxlength="1000"
              :rows="3"
              placeholder="将随系统邮件发送给举报人"
              show-count
            />
          </div>
          <div class="mb-3 grid grid-cols-2 gap-3">
            <div>
              <div class="mb-1">奖励铜钱</div>
              <InputNumber
                v-model:value="form.rewardCoins"
                :min="0"
                style="width: 100%"
              />
            </div>
            <div>
              <div class="mb-1">奖励邮票</div>
              <Select
                v-model:value="form.rewardStampId"
                allow-clear
                :options="stampOptions"
                placeholder="不奖励"
                show-search
                option-filter-prop="label"
                style="width: 100%"
              />
            </div>
            <div>
              <div class="mb-1">奖励信用分</div>
              <InputNumber
                v-model:value="form.rewardCredit"
                :min="0"
                style="width: 100%"
              />
            </div>
            <div>
              <div class="mb-1">授予勋章</div>
              <Select
                v-model:value="form.rewardMedalId"
                allow-clear
                :options="medalOptions"
                placeholder="不授予"
                show-search
                option-filter-prop="label"
                style="width: 100%"
              />
            </div>
          </div>
          <div class="mb-3">
            <div class="mb-1">回复被举报人（处罚通知）</div>
            <Input.TextArea
              v-model:value="form.replyToReported"
              :maxlength="1000"
              :rows="2"
              placeholder="将随处罚通知邮件发送给被举报人"
              show-count
            />
          </div>
          <div class="mb-3 grid grid-cols-2 gap-3">
            <div>
              <div class="mb-1">禁闭天数</div>
              <InputNumber
                v-model:value="form.confineDays"
                :min="0"
                style="width: 100%"
              />
            </div>
            <div>
              <div class="mb-1">扣减信用分</div>
              <InputNumber
                v-model:value="form.deductCredit"
                :min="0"
                style="width: 100%"
              />
            </div>
          </div>
          <div>
            <div class="mb-1">处理备注</div>
            <Input v-model:value="form.handleRemark" placeholder="仅后台可见" />
          </div>
        </template>
      </template>
    </Modal>
  </Page>
</template>
