<script setup lang="ts">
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
  Select,
  Table,
  Tag,
  TextArea,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import {
  getMedalAdminList,
  getPaperBoatReportList,
  handlePaperBoatReport,
} from '#/api/biz';

defineOptions({ name: 'BizReport' });

const loading = ref(false);
const list = shallowRef<BizAdminApi.Report[]>([]);
// 勋章下拉选项(举报处理奖励勋章)
const medalOptions = ref<{ label: string; value: number }[]>([]);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  status: undefined as number | undefined,
});
const total = ref(0);

// 详情抽屉
const detailVisible = ref(false);
const detailData = shallowRef<BizAdminApi.Report>({});

// 处理弹窗
const handleVisible = ref(false);
const saving = ref(false);
const current = ref<BizAdminApi.Report | null>(null);
const form = reactive({
  replyToReporter: '',
  replyToReported: '',
  rewardCoins: 0,
  rewardStampId: undefined as number | undefined,
  rewardCredit: 0,
  rewardMedalId: undefined as number | undefined,
  confineDays: 0,
  deductCredit: 0,
  handleRemark: '',
});

const columns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '举报时间', dataIndex: 'sys001', key: 'sys001', width: 165 },
  { title: '目标类型', dataIndex: 'targetType', key: 'targetType', width: 90 },
  { title: '举报分类', dataIndex: 'category', key: 'category', width: 100 },
  { title: '说明', dataIndex: 'description', key: 'description', width: 180 },
  { title: '目标标题', dataIndex: 'targetTitle', key: 'targetTitle', width: 200 },
  { title: '举报人→被举报人', key: 'parties', width: 220 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 130, fixed: 'right' as const },
];

const statusOptions = [
  { label: '待处理', value: 0 },
  { label: '已处理', value: 1 },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getPaperBoatReportList({ ...query });
    list.value = res?.list ?? res?.items ?? res ?? [];
    total.value = res?.total ?? list.value.length;
  } catch {
    message.error('加载举报列表失败');
  } finally {
    loading.value = false;
  }
}

function search() {
  query.page = 1;
  load();
}

async function loadMedalOptions() {
  try {
    const res: any = await getMedalAdminList();
    const medals: BizAdminApi.Medal[] = res?.list ?? res?.items ?? res ?? [];
    medalOptions.value = medals
      .filter((m) => m.status === 1)
      .map((m) => ({ label: `${m.icon || '🎖'} ${m.name}`, value: m.id! }));
  } catch {
    // 勋章选项加载失败不阻断举报处理，保留手填ID兜底
  }
}

function medalName(id?: number) {
  if (!id) return '—';
  const m = medalOptions.value.find((o) => o.value === id);
  return m ? m.label : `勋章ID:${id}`;
}

function handleTableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  load();
}

function viewDetail(record: BizAdminApi.Report) {
  detailData.value = record;
  detailVisible.value = true;
}

function openHandle(record: BizAdminApi.Report) {
  current.value = record;
  form.replyToReporter = '';
  form.replyToReported = '';
  form.rewardCoins = 0;
  form.rewardStampId = undefined;
  form.rewardCredit = 0;
  form.rewardMedalId = undefined;
  form.confineDays = 0;
  form.deductCredit = 0;
  form.handleRemark = '';
  handleVisible.value = true;
}

async function submitHandle() {
  if (!current.value?.id) return;
  saving.value = true;
  try {
    const res: any = await handlePaperBoatReport(current.value.id, {
      replyToReporter: form.replyToReporter.trim() || undefined,
      replyToReported: form.replyToReported.trim() || undefined,
      rewardCoins: form.rewardCoins || 0,
      rewardStampId: form.rewardStampId || undefined,
      rewardCredit: form.rewardCredit || 0,
      rewardMedalId: form.rewardMedalId || undefined,
      confineDays: form.confineDays || 0,
      deductCredit: form.deductCredit || 0,
      handleRemark: form.handleRemark.trim() || undefined,
    });
    message.success(res ?? '处理成功');
    handleVisible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  load();
  loadMedalOptions();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="标题/说明/双方昵称编号"
        style="width: 220px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.status"
        :options="statusOptions"
        allow-clear
        placeholder="状态"
        style="width: 130px"
      />
      <Button type="primary" @click="search">查询</Button>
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
      :scroll="{ x: 1350 }"
      size="middle"
      @change="handleTableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'targetType'">
          <Tag :color="record.targetType === 'diary' ? 'purple' : 'blue'">
            {{ record.targetType === 'diary' ? '日记' : '信件' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'description'">
          <span :title="record.description">
            {{
              record.description?.length > 30
                ? record.description.slice(0, 30) + '…'
                : record.description || '—'
            }}
          </span>
        </template>
        <template v-else-if="column.key === 'targetTitle'">
          <span :title="record.targetTitle">
            {{
              record.targetTitle?.length > 20
                ? record.targetTitle.slice(0, 20) + '…'
                : record.targetTitle || '—'
            }}
          </span>
        </template>
        <template v-else-if="column.key === 'parties'">
          <span>
            {{ record.reporterName || '匿名' }}({{ record.reporterNo ?? '—' }})
            →
            {{ record.reportedName || '未知' }}({{ record.reportedNo ?? '—' }})
          </span>
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 1 ? 'success' : 'warning'">
            {{ record.status === 1 ? '已处理' : '待处理' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="viewDetail(record)">
            详情
          </Button>
          <Button
            v-if="record.status === 0"
            size="small"
            type="link"
            @click="openHandle(record)"
          >
            处理
          </Button>
        </template>
      </template>
    </Table>

    <!-- 详情抽屉：目标内容与处理结果 -->
    <Drawer
      v-model:open="detailVisible"
      placement="right"
      title="举报详情"
      width="560"
    >
      <Descriptions :column="1" bordered size="small">
        <DescriptionsItem label="目标类型">
          {{ detailData.targetType === 'diary' ? '日记' : '信件' }}(ID:
          {{ detailData.letterId ?? '—' }})
        </DescriptionsItem>
        <DescriptionsItem label="举报分类">
          {{ detailData.category || '—' }}
        </DescriptionsItem>
        <DescriptionsItem label="补充说明">
          {{ detailData.description || '—' }}
        </DescriptionsItem>
        <DescriptionsItem label="举报人">
          {{ detailData.reporterName || '匿名' }}(编号
          {{ detailData.reporterNo ?? '—' }})
        </DescriptionsItem>
        <DescriptionsItem label="被举报人">
          {{ detailData.reportedName || '未知' }}(编号
          {{ detailData.reportedNo ?? '—' }})
        </DescriptionsItem>
        <DescriptionsItem label="目标标题">
          {{ detailData.targetTitle || '—' }}
        </DescriptionsItem>
        <DescriptionsItem label="目标内容">
          <div class="max-h-60 overflow-auto whitespace-pre-wrap">
            {{ detailData.targetContent || '—' }}
          </div>
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="detailData.status === 1 ? 'success' : 'warning'">
            {{ detailData.status === 1 ? '已处理' : '待处理' }}
          </Tag>
        </DescriptionsItem>
        <template v-if="detailData.status === 1">
          <DescriptionsItem label="奖励铜钱">
            {{ detailData.rewardCoins > 0 ? `×${detailData.rewardCoins}` : '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="奖励邮票ID">
            {{ detailData.rewardStampId ?? '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="奖励信用分">
            {{ detailData.rewardCredit > 0 ? `+${detailData.rewardCredit}` : '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="奖励勋章">
            {{ medalName(detailData.rewardMedalId) }}
          </DescriptionsItem>
          <DescriptionsItem label="禁闭天数">
            {{ detailData.confineDays > 0 ? `${detailData.confineDays}天` : '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="扣减信用分">
            {{ detailData.deductCredit > 0 ? `-${detailData.deductCredit}` : '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="处理时间">
            {{ detailData.handleTime || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="处理备注">
            {{ detailData.handleRemark || '—' }}
          </DescriptionsItem>
          <DescriptionsItem label="双方回复邮件">
            <div>
              举报者邮件ID: {{ detailData.reporterMailId ?? '未发送' }}
            </div>
            <div>
              被举报者邮件ID: {{ detailData.reportedMailId ?? '未发送' }}
            </div>
          </DescriptionsItem>
        </template>
      </Descriptions>
    </Drawer>

    <!-- 处理弹窗：与后端 ReportService.handle 参数一一对应 -->
    <Modal
      v-model:open="handleVisible"
      :confirm-loading="saving"
      ok-text="确认处理"
      title="处理举报"
      width="640px"
      @ok="submitHandle"
    >
      <div v-if="current" class="mb-3 rounded bg-gray-50 p-3 text-sm">
        <div class="mb-1 text-gray-500">
          {{ current.targetType === 'diary' ? '日记' : '信件' }}「{{
            current.targetTitle || '无标题'
          }}」 · {{ current.category }}
          <span class="ml-2">
            {{ current.reporterName || '匿名' }}(编号
            {{ current.reporterNo ?? '—' }}) 举报
            {{ current.reportedName || '未知' }}(编号
            {{ current.reportedNo ?? '—' }})
          </span>
        </div>
        <div>{{ current.description || '无补充说明' }}</div>
      </div>
      <Form layout="vertical" class="pt-2">
        <FormItem label="回复举报者(随系统邮件发送)">
          <TextArea
            v-model:value="form.replyToReporter"
            :maxlength="1000"
            :rows="3"
            placeholder="发给举报者的回复内容，可留空"
            show-count
          />
        </FormItem>
        <FormItem label="回复被举报者(随处罚邮件发送)">
          <TextArea
            v-model:value="form.replyToReported"
            :maxlength="1000"
            :rows="3"
            placeholder="发给被举报者的回复内容，可留空"
            show-count
          />
        </FormItem>
        <div class="grid grid-cols-2 gap-x-4">
          <FormItem help="随回复邮件发放给举报者">
            <InputNumber
              v-model:value="form.rewardCoins"
              :min="0"
              :precision="0"
              placeholder="奖励铜钱数"
              style="width: 100%"
            />
          </FormItem>
          <FormItem help="随回复邮件发放给举报者，留空不发">
            <InputNumber
              v-model:value="form.rewardStampId"
              :min="1"
              :precision="0"
              placeholder="奖励邮票ID"
              style="width: 100%"
            />
          </FormItem>
          <FormItem help="即时发放给举报者">
            <InputNumber
              v-model:value="form.rewardCredit"
              :min="0"
              :precision="0"
              placeholder="奖励信用分"
              style="width: 100%"
            />
          </FormItem>
          <FormItem help="即时授予举报者，留空不发">
            <Select
              v-model:value="form.rewardMedalId"
              :options="medalOptions"
              allow-clear
              placeholder="奖励勋章"
            />
          </FormItem>
          <FormItem help="0=不禁闭，自被举报者领取处罚邮件起算">
            <InputNumber
              v-model:value="form.confineDays"
              :min="0"
              :precision="0"
              placeholder="禁闭天数"
              style="width: 100%"
            />
          </FormItem>
          <FormItem help="即时从被举报者信用分扣除">
            <InputNumber
              v-model:value="form.deductCredit"
              :min="0"
              :precision="0"
              placeholder="扣减信用分"
              style="width: 100%"
            />
          </FormItem>
        </div>
        <FormItem label="处理备注">
          <Input
            v-model:value="form.handleRemark"
            :maxlength="200"
            allow-clear
            placeholder="内部处理备注，可留空"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
