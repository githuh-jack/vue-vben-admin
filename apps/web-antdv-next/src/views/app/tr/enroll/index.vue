<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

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
  Table,
  Tag,
} from 'antdv-next';

import type { TrApi } from '#/api/tr';
import {
  adjustTrLesson,
  enrollTrStudent,
  getTrClassList,
  getTrEnrollPage,
  getTrUserList,
  pauseTrEnroll,
  renewTrEnroll,
  resumeTrEnroll,
} from '#/api/tr';

defineOptions({ name: 'TrEnroll' });

const loading = ref(false);
const list = shallowRef<TrApi.Enroll[]>([]);
const classes = shallowRef<TrApi.Clazz[]>([]);
const students = shallowRef<TrApi.User[]>([]);
const classId = ref<number | undefined>();

const visible = ref(false);
const saving = ref(false);
const form = ref<any>({ totalLessons: 0, amount: 0 });

const adjustVisible = ref(false);
const adjustForm = ref<any>({ delta: 0, remark: '' });

const renewVisible = ref(false);
const renewing = ref(false);
const renewForm = ref<any>({ enrollId: null, totalLessons: 0, amount: null, remark: '' });

const columns = [
  { title: '学员', dataIndex: 'studentName', width: 120 },
  { title: '班级', dataIndex: 'className', width: 160 },
  { title: '课程', dataIndex: 'courseName', width: 160 },
  { title: '总课时', dataIndex: 'totalLessons', width: 90 },
  { title: '已消课', dataIndex: 'usedLessons', width: 90 },
  { title: '剩余', dataIndex: 'remainLessons', width: 90 },
  { title: '订单号', dataIndex: 'orderNo', width: 190 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 200, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getTrEnrollPage({
      page: 1,
      limit: 200,
      classId: classId.value,
    });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openEnroll() {
  form.value = { classId: classId.value, totalLessons: 0, amount: 0 };
  visible.value = true;
}

function onClassChange(value: number) {
  const clazz = classes.value.find((c) => c.id === value);
  form.value.classId = value;
  if (clazz) {
    form.value.amount = form.value.amount || 0;
  }
}

async function submitEnroll() {
  if (!form.value.classId || !form.value.studentId) {
    message.warning('请选择班级与学员');
    return;
  }
  saving.value = true;
  try {
    const res: any = await enrollTrStudent({
      classId: form.value.classId,
      studentId: form.value.studentId,
      totalLessons: form.value.totalLessons || undefined,
      amount: form.value.amount || undefined,
      remark: form.value.remark,
    });
    message.success(`报名成功，待缴费；订单号 ${res?.orderNo ?? ''}`);
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

async function pause(record: TrApi.Enroll) {
  await pauseTrEnroll(record.id!);
  message.success('已停课');
  load();
}

async function resume(record: TrApi.Enroll) {
  await resumeTrEnroll(record.id!);
  message.success('已复课');
  load();
}

function openAdjust(record: TrApi.Enroll) {
  adjustForm.value = { enrollId: record.id, delta: 0, remark: '' };
  adjustVisible.value = true;
}

function openRenew(record: TrApi.Enroll) {
  renewForm.value = {
    enrollId: record.id,
    totalLessons: 0,
    amount: null,
    remark: `续费-${record.studentName ?? ''}`,
  };
  renewVisible.value = true;
}

async function submitRenew() {
  if (!renewForm.value.totalLessons || renewForm.value.totalLessons <= 0) {
    message.warning('请填写续费课时');
    return;
  }
  renewing.value = true;
  try {
    const res: any = await renewTrEnroll({
      enrollId: renewForm.value.enrollId,
      totalLessons: renewForm.value.totalLessons,
      amount: renewForm.value.amount ?? undefined,
      remark: renewForm.value.remark,
    });
    message.success(`续费成功，待缴费；订单号 ${res?.orderNo ?? ''}`);
    renewVisible.value = false;
    load();
  } finally {
    renewing.value = false;
  }
}

async function submitAdjust() {
  if (!adjustForm.value.delta) {
    message.warning('请填写调整课时（正数增加，负数扣减）');
    return;
  }
  await adjustTrLesson({
    enrollId: adjustForm.value.enrollId,
    delta: adjustForm.value.delta,
    remark: adjustForm.value.remark,
  });
  message.success('课时已调整');
  adjustVisible.value = false;
  load();
}

onMounted(async () => {
  classes.value = (await getTrClassList()) ?? [];
  students.value = (await getTrUserList({ role: 'student' })) ?? [];
  await load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="classId"
        :options="classes.map((c) => ({ label: c.name, value: c.id }))"
        allow-clear
        placeholder="全部班级"
        style="width: 220px"
        @change="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button @click="openEnroll">新增报名</Button>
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
        <template v-if="column.dataIndex === 'status'">
          <Tag :color="record.status === 0 ? 'red' : record.status === 1 ? 'green' : record.status === 2 ? 'orange' : 'default'">
            {{ record.status === 0 ? '待缴费' : record.status === 1 ? '在读' : record.status === 2 ? '停课' : '已结课' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openRenew(record)">续费</Button>
          <Button size="small" type="link" @click="openAdjust(record)">调整课时</Button>
          <Button
            v-if="record.status === 1"
            size="small"
            type="link"
            @click="pause(record)"
          >
            停课
          </Button>
          <Button
            v-if="record.status === 2"
            size="small"
            type="link"
            @click="resume(record)"
          >
            复课
          </Button>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      title="新增报名"
      @ok="submitEnroll"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="班级" required>
          <Select
            v-model:value="form.classId"
            :options="classes.map((c) => ({ label: `${c.name}（${c.courseName}）`, value: c.id }))"
            @change="onClassChange"
          />
        </FormItem>
        <FormItem label="学员" required>
          <Select
            v-model:value="form.studentId"
            :options="students.map((s) => ({ label: `${s.realName}(${s.username})`, value: s.id }))"
            show-search
            :filter-option="(input: string, option: any) => option.label.includes(input)"
          />
        </FormItem>
        <FormItem label="购买课时(留空取课程标准课时)">
          <InputNumber v-model:value="form.totalLessons" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="实收金额(留空取课程售价)">
          <InputNumber v-model:value="form.amount" :min="0" :precision="2" style="width: 100%" />
        </FormItem>
      </Form>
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

    <Modal
      v-model:open="renewVisible"
      :confirm-loading="renewing"
      title="续费"
      @ok="submitRenew"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="续费课时" required>
          <InputNumber
            v-model:value="renewForm.totalLessons"
            :min="1"
            :precision="0"
            placeholder="留空将按课程标准课时"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="实收金额(元)">
          <InputNumber v-model:value="renewForm.amount" :min="0" :precision="2" style="width: 100%" />
        </FormItem>
        <FormItem label="备注">
          <Input v-model:value="renewForm.remark" :maxlength="100" style="width: 100%" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
