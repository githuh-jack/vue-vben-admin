<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue';

import {
  Button,
  Descriptions,
  DescriptionsItem,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Select,
  Tag,
  TextArea,
  Timeline,
  TimelineItem,
} from 'antdv-next';

import type { PmApi } from '#/api/pm';
import { flowAct, getFlowInstance, getUserList, startFlow } from '#/api/pm';

defineOptions({ name: 'PmFlowModal' });

const props = defineProps<{
  bizId?: number;
  bizType: string;
  open: boolean;
}>();

const emit = defineEmits<{ done: []; 'update:open': [value: boolean] }>();

const bizTypeText = props.bizType === 'story' ? '需求' : '缺陷';
const statusMap: Record<string, { color: string; text: string }> = {
  running: { color: 'processing', text: '进行中' },
  finished: { color: 'success', text: '已完成' },
  terminated: { color: 'error', text: '已终止' },
};
const actionTextMap: Record<string, string> = {
  start: '发起',
  approve: '同意',
  reject: '拒绝',
  forward: '转发',
  complete: '完成',
};

const loading = ref(false);
const detail = ref<PmApi.FlowInstanceDetail | null>(null);
const starting = ref(false);
const saving = ref(false);
const actAction = ref<string>('approve');
const actRemark = ref('');
const actForwardTo = ref<number | undefined>(undefined);
const userList = shallowRef<PmApi.User[]>([]);

const actionsComputed = () =>
  (detail.value?.instance?.currentNodeActions || '')
    .split(',')
    .filter((a) => a)
    .map((a) => ({ label: actionTextMap[a] || a, value: a }));

async function load() {
  if (!props.bizId) return;
  loading.value = true;
  try {
    detail.value = await getFlowInstance(props.bizType, props.bizId);
    actAction.value = actionsComputed()[0]?.value ?? 'approve';
    actRemark.value = '';
    actForwardTo.value = undefined;
  } finally {
    loading.value = false;
  }
}

async function handleStart() {
  if (!props.bizId) return;
  starting.value = true;
  try {
    await startFlow(props.bizType, props.bizId);
    message.success('流程已发起');
    await load();
    emit('done');
  } finally {
    starting.value = false;
  }
}

async function submitAct() {
  const inst = detail.value?.instance;
  if (!inst?.id) return;
  if (actAction.value === 'forward' && !actForwardTo.value) {
    message.warning('请选择转发处理人');
    return;
  }
  saving.value = true;
  try {
    await flowAct({
      instanceId: inst.id,
      action: actAction.value,
      remark: actRemark.value || undefined,
      forwardTo: actForwardTo.value,
    });
    message.success('操作成功');
    await load();
    emit('done');
  } finally {
    saving.value = false;
  }
}

watch(
  () => props.open,
  (val) => {
    if (val) {
      load();
      if (userList.value.length === 0) {
        getUserList().then((res) => (userList.value = res ?? []));
      }
    }
  },
);
</script>

<template>
  <Modal
    :open="open"
    :footer="null"
    :title="`${bizTypeText}流程 - ${detail?.instance?.bizTitle ?? ''}`"
    width="640px"
    @cancel="emit('update:open', false)"
  >
    <div v-if="!detail?.instance" class="py-6 text-center">
      <p class="mb-4 text-gray-500">暂无流程记录</p>
      <Button :loading="starting" type="primary" @click="handleStart">发起流程</Button>
    </div>
    <template v-else>
      <Descriptions :column="2" bordered size="small" class="mb-4">
        <DescriptionsItem label="流程">{{ detail.instance.defName }}</DescriptionsItem>
        <DescriptionsItem label="状态">
          <Tag :color="statusMap[detail.instance.status]?.color || 'default'">
            {{ statusMap[detail.instance.status]?.text || detail.instance.status }}
          </Tag>
        </DescriptionsItem>
        <DescriptionsItem label="当前节点">
          {{ detail.instance.currentNodeName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="当前处理人">
          {{ detail.instance.assigneeName || '按角色处理' }}
        </DescriptionsItem>
        <DescriptionsItem label="发起人">
          {{ detail.instance.createdByName || '-' }}
        </DescriptionsItem>
        <DescriptionsItem label="发起时间">
          {{ detail.instance.sys001 || '-' }}
        </DescriptionsItem>
      </Descriptions>

      <div
        v-if="detail.instance.status === 'running' && detail.canHandle"
        class="mb-4 rounded bg-gray-50 p-3"
      >
        <Form layout="vertical" class="mb-0">
          <FormItem label="执行操作" class="mb-2">
            <Select v-model:value="actAction" :options="actionsComputed()" style="width: 160px" />
          </FormItem>
          <FormItem v-if="actAction === 'forward'" label="转发处理人" class="mb-2" required>
            <Select
              v-model:value="actForwardTo"
              :options="userList.map((u) => ({ label: u.realName || u.username, value: u.id }))"
              placeholder="选择处理人"
              show-search
              :filter-option="(input: string, option: any) => option.label?.includes(input)"
            />
          </FormItem>
          <FormItem label="备注" class="mb-2">
            <TextArea v-model:value="actRemark" :maxlength="200" :rows="2" placeholder="处理意见" />
          </FormItem>
          <Button :loading="saving" type="primary" @click="submitAct">提交</Button>
        </Form>
      </div>

      <div class="mb-1 font-medium">流转记录</div>
      <Timeline>
        <TimelineItem v-for="log in detail.logs" :key="log.id">
          <span class="font-medium">{{ actionTextMap[log.action] || log.action }}</span>
          <span class="ml-1 text-gray-500">
            {{ log.fromNodeName ? `【${log.fromNodeName}】` : '' }}
            {{ log.toNodeName ? `→ ${log.toNodeName}` : '' }}
          </span>
          <span class="ml-1">{{ log.operatorName }}</span>
          <div class="text-xs text-gray-400">{{ log.sys001 }}{{ log.remark ? `　${log.remark}` : '' }}</div>
        </TimelineItem>
      </Timeline>
    </template>
  </Modal>
</template>
