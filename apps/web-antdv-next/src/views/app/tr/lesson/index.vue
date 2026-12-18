<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  InputNumber,
  message,
  Modal,
  Select,
  Table,
  Tag,
} from 'antdv-next';

import type { TrApi } from '#/api/tr';
import {
  adjustTrLesson,
  consumeTrLesson,
  getTrAttendance,
  getTrClassList,
  getTrEnrollPage,
  getTrLessonLogs,
  getTrScheduleList,
} from '#/api/tr';

defineOptions({ name: 'TrLesson' });

const attendanceOptions = [
  { label: '到课', value: 1 },
  { label: '请假', value: 2 },
  { label: '缺勤', value: 3 },
];

const classes = shallowRef<TrApi.Clazz[]>([]);
const classId = ref<number | undefined>();
const schedules = shallowRef<TrApi.Schedule[]>([]);
const logs = shallowRef<TrApi.LessonLog[]>([]);
const enrolls = shallowRef<TrApi.Enroll[]>([]);
const loading = ref(false);

const consumeVisible = ref(false);
const consumeTarget = ref<TrApi.Schedule | null>(null);
const consumeRows = shallowRef<any[]>([]);
const consuming = ref(false);

const adjustVisible = ref(false);
const adjustForm = ref<any>({ delta: 0, remark: '补录课时' });

const scheduleColumns = [
  { title: '学次', dataIndex: 'lessonNo', width: 80 },
  { title: '开始时间', dataIndex: 'startTime', width: 190 },
  { title: '教室', dataIndex: 'room', width: 100 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '操作', key: 'action', width: 140 },
];

const logColumns = [
  { title: '学员', dataIndex: 'studentName', width: 110 },
  { title: '类型', dataIndex: 'changeType', width: 110 },
  { title: '变动', dataIndex: 'delta', width: 90 },
  { title: '剩余课时', dataIndex: 'balanceAfter', width: 100 },
  { title: '学次', dataIndex: 'lessonNo', width: 80 },
  { title: '备注', dataIndex: 'remark' },
  { title: '时间', dataIndex: 'sys001', width: 180 },
];

const changeTypeText = (type?: number) => {
  if (type === 1) return '报名发放';
  if (type === 2) return '消课';
  if (type === 3) return '退费扣减';
  if (type === 4) return '赠送';
  return '人工调整';
};

async function loadClassData() {
  if (!classId.value) {
    schedules.value = [];
    logs.value = [];
    enrolls.value = [];
    return;
  }
  loading.value = true;
  try {
    schedules.value = (await getTrScheduleList({ classId: classId.value })) ?? [];
    const logRes: any = await getTrLessonLogs({
      page: 1,
      limit: 100,
      classId: classId.value,
    });
    logs.value = logRes?.items ?? [];
    const enrollRes: any = await getTrEnrollPage({
      page: 1,
      limit: 200,
      classId: classId.value,
    });
    enrolls.value = enrollRes?.items ?? [];
  } finally {
    loading.value = false;
  }
}

async function openConsume(record: TrApi.Schedule) {
  consumeTarget.value = record;
  consumeRows.value = (await getTrAttendance(record.id!)) ?? [];
  consumeVisible.value = true;
}

async function submitConsume() {
  if (!consumeTarget.value) return;
  consuming.value = true;
  try {
    const res: any = await consumeTrLesson({
      scheduleId: consumeTarget.value.id!,
      attendance: consumeRows.value.map((row) => ({
        studentId: row.studentId,
        status: row.status,
      })),
    });
    message.success(
      `消课完成：扣课 ${res?.consumed ?? 0} 人，请假 ${res?.leave ?? 0} 人，跳过 ${res?.skipped ?? 0} 人，过期 ${res?.expired ?? 0} 人`,
    );
    consumeVisible.value = false;
    loadClassData();
  } finally {
    consuming.value = false;
  }
}

function openAdjust(record: TrApi.Enroll) {
  adjustForm.value = { enrollId: record.id, delta: 0, remark: '补录课时' };
  adjustVisible.value = true;
}

async function submitAdjust() {
  if (!adjustForm.value.delta) {
    message.warning('请填写调整课时');
    return;
  }
  await adjustTrLesson({
    enrollId: adjustForm.value.enrollId,
    delta: adjustForm.value.delta,
    remark: adjustForm.value.remark,
  });
  message.success('课时已调整');
  adjustVisible.value = false;
  loadClassData();
}

const enrollColumns = [
  { title: '学员', dataIndex: 'studentName', width: 120 },
  { title: '总课时', dataIndex: 'totalLessons', width: 90 },
  { title: '已消课', dataIndex: 'usedLessons', width: 90 },
  { title: '剩余', dataIndex: 'remainLessons', width: 90 },
  { title: '操作', key: 'action', width: 120 },
];

const consumeColumns = [
  { title: '学员', dataIndex: 'studentName', width: 160 },
  { title: '剩余课时', dataIndex: 'remainLessons', width: 110 },
  { title: '考勤', dataIndex: 'status', width: 140 },
];

onMounted(async () => {
  classes.value = (await getTrClassList()) ?? [];
  if (classes.value.length > 0) {
    classId.value = classes.value[0]!.id;
    await loadClassData();
  }
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="classId"
        :options="classes.map((c) => ({ label: `${c.name}（${c.courseName}）`, value: c.id }))"
        placeholder="选择班级"
        style="width: 280px"
        @change="loadClassData"
      />
      <Button @click="loadClassData">刷新</Button>
    </div>

    <div class="mb-6">
      <div class="mb-2 text-sm font-medium">排课与消课</div>
      <Table
        :columns="scheduleColumns"
        :data-source="schedules"
        :loading="loading"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'status'">
            <Tag :color="record.status === 1 ? 'green' : record.status === 2 ? 'default' : 'blue'">
              {{ record.status === 1 ? '已上课' : record.status === 2 ? '已取消' : '未上课' }}
            </Tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <Button
              v-if="record.status === 0"
              size="small"
              type="primary"
              @click="openConsume(record)"
            >
              消课
            </Button>
          </template>
        </template>
      </Table>
    </div>

    <div class="mb-6">
      <div class="mb-2 text-sm font-medium">学员课时余额</div>
      <Table
        :columns="enrollColumns"
        :data-source="enrolls"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <Button size="small" type="link" @click="openAdjust(record)">调整</Button>
          </template>
        </template>
      </Table>
    </div>

    <div>
      <div class="mb-2 text-sm font-medium">课时流水</div>
      <Table
        :columns="logColumns"
        :data-source="logs"
        :pagination="false"
        :row-key="(record: any) => record.id"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'changeType'">
            {{ changeTypeText(record.changeType) }}
          </template>
          <template v-else-if="column.dataIndex === 'delta'">
            <span :class="record.delta > 0 ? 'text-green-600' : 'text-red-500'">
              {{ record.delta > 0 ? `+${record.delta}` : record.delta }}
            </span>
          </template>
        </template>
      </Table>
    </div>

    <Modal
      v-model:open="consumeVisible"
      :confirm-loading="consuming"
      :title="`消课 - 第${consumeTarget?.lessonNo ?? ''}次课`"
      width="620px"
      @ok="submitConsume"
    >
      <div class="mb-2 text-xs text-gray-500">
        到课与缺勤扣 1 课时，请假不扣课时；重复消课会自动跳过。
      </div>
      <Table
        :columns="consumeColumns"
        :data-source="consumeRows"
        :pagination="false"
        :row-key="(record: any) => record.studentId"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'status'">
            <Select
              v-model:value="record.status"
              :options="attendanceOptions"
              style="width: 110px"
            />
          </template>
        </template>
      </Table>
    </Modal>

    <Modal v-model:open="adjustVisible" title="调整课时" @ok="submitAdjust">
      <Form layout="vertical" class="pt-2">
        <FormItem label="调整课时(正数增加，负数扣减)" required>
          <InputNumber v-model:value="adjustForm.delta" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="备注">
          <Select
            v-model:value="adjustForm.remark"
            :options="[
              { label: '补录课时', value: '补录课时' },
              { label: '赠送课时', value: '赠送课时' },
              { label: '纠错', value: '纠错' },
            ]"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
