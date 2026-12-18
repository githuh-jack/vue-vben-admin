<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Input,
  InputNumber,
  message,
  Select,
  Table,
  Tag,
  Upload,
} from 'antdv-next';

import type { GsApi } from '#/api/gs';
import {
  exportGsScores,
  getGsExamList,
  getGsScoreSheet,
  getGsSubjectList,
  importGsScores,
  publishGsExam,
  saveGsScores,
} from '#/api/gs';

defineOptions({ name: 'GsScore' });

const statusOptions = [
  { label: '正常', value: 0 },
  { label: '缺考', value: 1 },
  { label: '免考', value: 2 },
  { label: '缓考', value: 3 },
];

const exams = shallowRef<GsApi.Exam[]>([]);
const subjects = shallowRef<GsApi.Subject[]>([]);
const examId = ref<number | undefined>();
const subjectId = ref<number | undefined>();
const rows = shallowRef<GsApi.SheetRow[]>([]);
const sheet = shallowRef<GsApi.Sheet | null>(null);
const loading = ref(false);
const saving = ref(false);
const importing = ref(false);

const columns = [
  { title: '学生', dataIndex: 'studentName', width: 160 },
  { title: '状态', dataIndex: 'scoreStatus', width: 120 },
  { title: '分数', dataIndex: 'score', width: 150 },
  { title: '备注', dataIndex: 'remark' },
];

function onStatusChange(record: GsApi.SheetRow) {
  if (record.scoreStatus !== 0) {
    record.score = null;
  }
}

async function loadSheet() {
  if (!examId.value || !subjectId.value) {
    rows.value = [];
    sheet.value = null;
    return;
  }
  loading.value = true;
  try {
    const res = await getGsScoreSheet({
      examId: examId.value,
      subjectId: subjectId.value,
    });
    sheet.value = res;
    rows.value = (res?.students ?? []).map((row) => ({
      ...row,
      scoreStatus: row.scoreStatus ?? 0,
    }));
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (!examId.value || !subjectId.value) {
    message.warning('请先选择考试与科目');
    return;
  }
  saving.value = true;
  try {
    await saveGsScores({
      examId: examId.value,
      subjectId: subjectId.value,
      items: rows.value.map((r) => ({
        studentId: r.studentId,
        score: r.score,
        scoreStatus: r.scoreStatus ?? 0,
        remark: r.remark,
      })),
    });
    message.success('成绩已保存');
    loadSheet();
  } finally {
    saving.value = false;
  }
}

async function exportCsv() {
  if (!examId.value || !subjectId.value) {
    message.warning('请先选择考试与科目');
    return;
  }
  const res: any = await exportGsScores({
    examId: examId.value,
    subjectId: subjectId.value,
  });
  const blob = res instanceof Blob ? res : new Blob([res]);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `成绩_${examId.value}_${subjectId.value}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

async function handleImport(file: File) {
  if (!examId.value || !subjectId.value) {
    message.warning('请先选择考试与科目');
    return false;
  }
  importing.value = true;
  try {
    const formData = new FormData();
    formData.append('examId', String(examId.value));
    formData.append('subjectId', String(subjectId.value));
    formData.append('file', file);
    const res: any = await importGsScores(formData);
    message.success(`导入完成：成功 ${res?.updated ?? 0} 条，跳过 ${res?.skipped ?? 0} 条`);
    loadSheet();
  } finally {
    importing.value = false;
  }
  return false;
}

async function publish() {
  if (!examId.value) return;
  await publishGsExam(examId.value);
  message.success('成绩已发布，学生可查询');
  exams.value = (await getGsExamList()) ?? [];
  loadSheet();
}

onMounted(async () => {
  exams.value = (await getGsExamList()) ?? [];
  subjects.value = (await getGsSubjectList()) ?? [];
  if (exams.value.length > 0) {
    examId.value = exams.value[0]!.id;
  }
  if (subjects.value.length > 0) {
    subjectId.value = subjects.value[0]!.id;
  }
  await loadSheet();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="examId"
        :options="exams.map((e) => ({ label: e.name, value: e.id }))"
        placeholder="选择考试"
        style="width: 260px"
        @change="loadSheet"
      />
      <Select
        v-model:value="subjectId"
        :options="subjects.map((s) => ({ label: `${s.name}(满分${s.fullScore})`, value: s.id }))"
        placeholder="选择科目"
        style="width: 200px"
        @change="loadSheet"
      />
      <Tag v-if="sheet?.published" color="green">已发布</Tag>
      <Tag v-else color="default">草稿</Tag>
      <Button type="primary" :disabled="sheet?.published" :loading="saving" @click="save">
        保存成绩
      </Button>
      <Button :disabled="sheet?.published" @click="publish">发布成绩</Button>
      <Button @click="exportCsv">导出 CSV</Button>
      <Upload
        accept=".csv"
        :before-upload="handleImport"
        :disabled="sheet?.published || importing"
        :show-upload-list="false"
      >
        <Button :disabled="sheet?.published" :loading="importing">导入 CSV</Button>
      </Upload>
    </div>

    <div class="mb-2 text-xs text-gray-500">
      导入格式：姓名,分数,状态,备注；状态支持 正常/缺考/免考/缓考。
    </div>

    <div v-if="sheet?.published" class="mb-2 text-xs text-gray-500">
      成绩已发布，如需修改请先到「考试管理」撤回发布。
    </div>

    <Table
      :columns="columns"
      :data-source="rows"
      :loading="loading"
      :pagination="false"
      :row-key="(record: any) => record.studentId"
      size="middle"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'scoreStatus'">
          <Select
            v-model:value="record.scoreStatus"
            :disabled="sheet?.published"
            :options="statusOptions"
            style="width: 100px"
            @change="onStatusChange(record)"
          />
        </template>
        <template v-else-if="column.dataIndex === 'score'">
          <InputNumber
            v-model:value="record.score"
            :disabled="sheet?.published || record.scoreStatus !== 0"
            :max="sheet?.subject?.fullScore"
            :min="0"
            :precision="1"
            placeholder="未录入"
            style="width: 140px"
          />
        </template>
        <template v-else-if="column.dataIndex === 'remark'">
          <Input
            v-model:value="record.remark"
            :disabled="sheet?.published"
            :maxlength="100"
            placeholder="选填"
          />
        </template>
      </template>
    </Table>
  </Page>
</template>
