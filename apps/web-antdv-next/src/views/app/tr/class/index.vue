<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue';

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

import { useUserStore } from '@vben/stores';

import type { TrApi } from '#/api/tr';
import {
  batchTrSchedule,
  cancelTrSchedule,
  editTrClass,
  editTrSchedule,
  getTrClassPage,
  getTrCourseList,
  getTrScheduleList,
  getTrUserList,
  removeTrClass,
  removeTrSchedule,
  saveTrClass,
  saveTrSchedule,
} from '#/api/tr';

defineOptions({ name: 'TrClass' });

const userStore = useUserStore();
const canManage = computed(() =>
  (userStore.userInfo?.roles ?? []).some((role) =>
    ['admin', 'teacher'].includes(role),
  ),
);

const loading = ref(false);
const list = shallowRef<TrApi.Clazz[]>([]);
const courses = shallowRef<TrApi.Course[]>([]);
const teachers = shallowRef<TrApi.User[]>([]);
const keyword = ref('');

const visible = ref(false);
const saving = ref(false);
const editingId = ref<number | null>(null);
const form = ref<TrApi.Clazz>({});

const scheduleVisible = ref(false);
const currentClass = ref<TrApi.Clazz | null>(null);
const schedules = shallowRef<TrApi.Schedule[]>([]);
const scheduleForm = ref<TrApi.Schedule>({});
const scheduleEditVisible = ref(false);

const batchVisible = ref(false);
const batchSaving = ref(false);
const batchForm = ref<any>({
  count: 4,
  intervalDays: 7,
  room: 'A101',
  startTime: '',
  endTime: '',
});

const columns = [
  { title: '班级', dataIndex: 'name', width: 180 },
  { title: '课程', dataIndex: 'courseName', width: 180 },
  { title: '老师', dataIndex: 'teacherName', width: 110 },
  { title: '开班日期', dataIndex: 'startDate', width: 120 },
  { title: '报名/容量', dataIndex: 'capacity', width: 110 },
  { title: '排课数', dataIndex: 'lessonCount', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 220, fixed: 'right' as const },
];

async function load() {
  loading.value = true;
  try {
    const res: any = await getTrClassPage({ page: 1, limit: 200, keyword: keyword.value });
    list.value = res?.items ?? [];
  } finally {
    loading.value = false;
  }
}

function openSave(record?: TrApi.Clazz) {
  editingId.value = record?.id ?? null;
  form.value = record ? { ...record } : { status: 1, capacity: 20 };
  visible.value = true;
}

async function submit() {
  if (!form.value.courseId || !form.value.name?.trim()) {
    message.warning('请选择课程并填写班级名称');
    return;
  }
  saving.value = true;
  try {
    if (editingId.value) {
      await editTrClass({ ...form.value, id: editingId.value });
    } else {
      await saveTrClass({ ...form.value });
    }
    message.success('保存成功');
    visible.value = false;
    load();
  } finally {
    saving.value = false;
  }
}

function remove(record: TrApi.Clazz) {
  Modal.confirm({
    title: `确认删除班级「${record.name}」？`,
    onOk: async () => {
      await removeTrClass(record.id!);
      message.success('删除成功');
      load();
    },
  });
}

async function openSchedules(record: TrApi.Clazz) {
  currentClass.value = record;
  scheduleVisible.value = true;
  schedules.value = (await getTrScheduleList({ classId: record.id })) ?? [];
}

function openScheduleForm(record?: TrApi.Schedule) {
  scheduleForm.value = record
    ? { ...record }
    : { classId: currentClass.value?.id, room: 'A101' };
  scheduleEditVisible.value = true;
}

async function submitSchedule() {
  if (!scheduleForm.value.classId) {
    message.warning('请选择班级');
    return;
  }
  if (scheduleForm.value.id) {
    await editTrSchedule({ ...scheduleForm.value });
  } else {
    await saveTrSchedule({ ...scheduleForm.value });
  }
  message.success('保存成功');
  scheduleEditVisible.value = false;
  schedules.value = (await getTrScheduleList({ classId: currentClass.value?.id })) ?? [];
  load();
}

function openBatch() {
  batchForm.value = {
    classId: currentClass.value?.id,
    count: 4,
    intervalDays: 7,
    room: 'A101',
    startTime: '',
    endTime: '',
    teacherId: currentClass.value?.teacherId,
  };
  batchVisible.value = true;
}

async function submitBatch() {
  if (!batchForm.value.startTime) {
    message.warning('请填写首次上课开始时间');
    return;
  }
  batchSaving.value = true;
  try {
    const res: any = await batchTrSchedule({
      classId: currentClass.value!.id!,
      count: batchForm.value.count,
      intervalDays: batchForm.value.intervalDays,
      room: batchForm.value.room,
      startTime: batchForm.value.startTime,
      endTime: batchForm.value.endTime || undefined,
      teacherId: batchForm.value.teacherId || undefined,
    });
    message.success(
      `批量排课完成：新增 ${res?.created ?? 0} 节，冲突跳过 ${res?.skipped ?? 0} 节`,
    );
    batchVisible.value = false;
    schedules.value = (await getTrScheduleList({ classId: currentClass.value?.id })) ?? [];
    load();
  } finally {
    batchSaving.value = false;
  }
}

async function cancelSchedule(record: TrApi.Schedule) {
  await cancelTrSchedule(record.id!);
  message.success('已取消');
  schedules.value = (await getTrScheduleList({ classId: currentClass.value?.id })) ?? [];
}

async function removeSchedule(record: TrApi.Schedule) {
  await removeTrSchedule(record.id!);
  message.success('已删除');
  schedules.value = (await getTrScheduleList({ classId: currentClass.value?.id })) ?? [];
  load();
}

const scheduleColumns = [
  { title: '学次', dataIndex: 'lessonNo', width: 70 },
  { title: '开始时间', dataIndex: 'startTime', width: 180 },
  { title: '结束时间', dataIndex: 'endTime', width: 180 },
  { title: '教室', dataIndex: 'room', width: 100 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 160 },
];

onMounted(async () => {
  courses.value = (await getTrCourseList()) ?? [];
  teachers.value = (await getTrUserList({ role: 'teacher' })) ?? [];
  await load();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="keyword"
        allow-clear
        placeholder="班级名称"
        style="width: 200px"
        @press-enter="load"
      />
      <Button type="primary" @click="load">查询</Button>
      <Button v-if="canManage" @click="openSave()">新增开班</Button>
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
        <template v-if="column.dataIndex === 'capacity'">
          {{ record.enrollCount ?? 0 }} / {{ record.capacity ?? 0 }}
        </template>
        <template v-else-if="column.dataIndex === 'status'">
          <span :class="record.status === 1 ? 'text-green-600' : 'text-gray-400'">
            {{ record.status === 1 ? '开班' : '停班' }}
          </span>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button size="small" type="link" @click="openSchedules(record)">排课</Button>
          <template v-if="canManage">
            <Button size="small" type="link" @click="openSave(record)">编辑</Button>
            <Button size="small" type="link" danger @click="remove(record)">删除</Button>
          </template>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="visible"
      :confirm-loading="saving"
      :title="editingId ? '编辑班级' : '新增开班'"
      @ok="submit"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="课程" required>
          <Select
            v-model:value="form.courseId"
            :options="courses.map((c) => ({ label: c.name, value: c.id }))"
          />
        </FormItem>
        <FormItem label="班级名称" required>
          <Input v-model:value="form.name" :maxlength="100" placeholder="如 Scratch 周六班" />
        </FormItem>
        <FormItem label="任课老师">
          <Select
            v-model:value="form.teacherId"
            :options="teachers.map((t) => ({ label: t.realName, value: t.id }))"
            allow-clear
          />
        </FormItem>
        <FormItem label="开班日期">
          <Input v-model:value="form.startDate" placeholder="yyyy-MM-dd" />
        </FormItem>
        <FormItem label="结班日期">
          <Input v-model:value="form.endDate" placeholder="yyyy-MM-dd" />
        </FormItem>
        <FormItem label="容量">
          <InputNumber v-model:value="form.capacity" :min="0" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="form.status"
            :options="[{ label: '开班', value: 1 }, { label: '停班', value: 0 }]"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="scheduleVisible"
      :footer="null"
      :title="`排课 - ${currentClass?.name ?? ''}`"
      width="820px"
    >
      <div v-if="canManage" class="mb-3 flex gap-2">
        <Button type="primary" @click="openScheduleForm()">新增排课</Button>
        <Button @click="openBatch">批量排课</Button>
      </div>
      <Table
        :columns="scheduleColumns"
        :data-source="schedules"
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
              v-if="record.status === 0 && canManage"
              size="small"
              type="link"
              @click="cancelSchedule(record)"
            >
              取消
            </Button>
            <Button
              v-if="record.status !== 1 && canManage"
              size="small"
              type="link"
              danger
              @click="removeSchedule(record)"
            >
              删除
            </Button>
          </template>
        </template>
      </Table>
    </Modal>

    <Modal
      v-model:open="scheduleEditVisible"
      title="新增排课"
      @ok="submitSchedule"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="学次">
          <InputNumber
            v-model:value="scheduleForm.lessonNo"
            :min="1"
            :precision="0"
            placeholder="留空自动按顺序"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="开始时间">
          <Input v-model:value="scheduleForm.startTime" placeholder="yyyy-MM-dd HH:mm:ss" />
        </FormItem>
        <FormItem label="结束时间">
          <Input v-model:value="scheduleForm.endTime" placeholder="yyyy-MM-dd HH:mm:ss" />
        </FormItem>
        <FormItem label="教室">
          <Input v-model:value="scheduleForm.room" :maxlength="50" />
        </FormItem>
        <FormItem label="上课老师">
          <Select
            v-model:value="scheduleForm.teacherId"
            :options="teachers.map((t) => ({ label: t.realName, value: t.id }))"
            allow-clear
            placeholder="默认班级老师"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="batchVisible"
      :confirm-loading="batchSaving"
      title="批量排课"
      @ok="submitBatch"
    >
      <Form layout="vertical" class="pt-2">
        <FormItem label="首次开始时间" required>
          <Input v-model:value="batchForm.startTime" placeholder="yyyy-MM-dd HH:mm:ss" />
        </FormItem>
        <FormItem label="首次结束时间">
          <Input v-model:value="batchForm.endTime" placeholder="yyyy-MM-dd HH:mm:ss" />
        </FormItem>
        <FormItem label="排课数量">
          <InputNumber v-model:value="batchForm.count" :min="1" :max="60" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="间隔天数">
          <InputNumber v-model:value="batchForm.intervalDays" :min="1" :precision="0" style="width: 100%" />
        </FormItem>
        <FormItem label="教室">
          <Input v-model:value="batchForm.room" :maxlength="50" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
