<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Empty, Select, Table, Tag } from 'antdv-next';

import type { GsApi } from '#/api/gs';
import { getGsExamList, getGsScoreAnalysis } from '#/api/gs';

defineOptions({ name: 'GsAnalysis' });

const exams = shallowRef<GsApi.Exam[]>([]);
const examId = ref<number | undefined>();
const loading = ref(false);
const data = shallowRef<any>(null);

const subjectColumns = [
  { title: '科目', dataIndex: 'subjectName', width: 120 },
  { title: '满分', dataIndex: 'fullScore', width: 80 },
  { title: '已录入', dataIndex: 'enteredCount', width: 90 },
  { title: '缺考', dataIndex: 'absentCount', width: 80 },
  { title: '免考', dataIndex: 'exemptCount', width: 80 },
  { title: '缓考', dataIndex: 'deferredCount', width: 80 },
  { title: '平均分', dataIndex: 'avgScore', width: 90 },
  { title: '最高分', dataIndex: 'maxScore', width: 90 },
  { title: '最低分', dataIndex: 'minScore', width: 90 },
  { title: '及格率(%)', dataIndex: 'passRate', width: 100 },
  { title: '优秀率(%)', dataIndex: 'excellentRate', width: 100 },
];

const rankColumns = [
  { title: '排名', dataIndex: 'rank', width: 80 },
  { title: '学生', dataIndex: 'studentName', width: 160 },
  { title: '总分', dataIndex: 'totalScore', width: 120 },
];

async function load() {
  if (!examId.value) {
    data.value = null;
    return;
  }
  loading.value = true;
  try {
    data.value = await getGsScoreAnalysis({ examId: examId.value });
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  exams.value = (await getGsExamList()) ?? [];
  if (exams.value.length > 0) {
    examId.value = exams.value[0]!.id;
    await load();
  }
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Select
        v-model:value="examId"
        :options="exams.map((e) => ({ label: e.name, value: e.id }))"
        placeholder="选择考试"
        style="width: 300px"
        @change="load"
      />
      <Tag v-if="data" color="blue">班级人数 {{ data.studentCount ?? 0 }}</Tag>
    </div>

    <Empty v-if="!loading && !data" description="请选择考试查看分析" />
    <template v-else-if="data">
      <div class="mb-6">
        <div class="mb-2 text-base font-medium">科目统计</div>
        <Table
          :columns="subjectColumns"
          :data-source="data.subjectStats ?? []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.subjectId"
          size="small"
          scroll="{ x: 1100 }"
        />
      </div>
      <div>
        <div class="mb-2 text-base font-medium">总分排名</div>
        <Table
          :columns="rankColumns"
          :data-source="data.totalRank ?? []"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.studentId"
          size="small"
        />
      </div>
    </template>
  </Page>
</template>
