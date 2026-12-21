<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import { Empty, Table, Tag } from 'antdv-next';

import type { GsApi } from '#/api/gs';
import { getGsMyScores } from '#/api/gs';

defineOptions({ name: 'GsQuery' });

const loading = ref(false);
const sheets = shallowRef<GsApi.MySheet[]>([]);
const errorText = ref('');

const columns = [
  { title: '科目', dataIndex: 'subjectName', width: 140 },
  { title: '分数', dataIndex: 'score', width: 100 },
  { title: '满分', dataIndex: 'fullScore', width: 100 },
  { title: '班级排名', dataIndex: 'classRank', width: 110 },
];

const scoreStatusText = (status?: number) => {
  if (status === 1) return '缺考';
  if (status === 2) return '免考';
  if (status === 3) return '缓考';
  return '—';
};

const scoreColor = (score?: number | null, full?: number) => {
  if (score === null || score === undefined || !full) return 'default';
  const ratio = Number(score) / Number(full);
  if (ratio >= 0.85) return 'green';
  if (ratio >= 0.6) return 'blue';
  return 'red';
};

async function load() {
  loading.value = true;
  errorText.value = '';
  try {
    sheets.value = (await getGsMyScores()) ?? [];
  } catch (error: any) {
    errorText.value = '仅学生账号可查看个人成绩单';
    sheets.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page>
    <div v-if="errorText" class="mb-3 text-sm text-gray-500">{{ errorText }}</div>
    <div v-if="loading" class="text-sm text-gray-500">加载中...</div>
    <Empty v-else-if="sheets.length === 0" description="暂无已发布的成绩" />

    <div v-else class="grid gap-4 lg:grid-cols-2">
      <div
        v-for="sheet in sheets"
        :key="sheet.examId"
        class="rounded-xl border border-gray-200 p-4"
      >
        <div class="mb-1 flex items-center justify-between">
          <div class="text-base font-medium">{{ sheet.examName }}</div>
          <Tag color="green">
            总分 {{ sheet.totalScore ?? 0 }} / {{ sheet.totalFullScore ?? 0 }}
          </Tag>
          <Tag color="blue">
            总分排名 {{ sheet.totalRank || '—' }} / {{ sheet.totalStudents ?? 0 }}
          </Tag>
        </div>
        <div class="mb-3 text-xs text-gray-500">
          {{ sheet.term || '—' }} · {{ sheet.examDate || '—' }}
        </div>
        <Table
          :columns="columns"
          :data-source="sheet.subjects"
          :pagination="false"
          :row-key="(record: any) => record.subjectId"
          size="small"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'score'">
              <Tag :color="scoreColor(record.score, record.fullScore)">
                {{ record.score ?? scoreStatusText(record.scoreStatus) }}
              </Tag>
            </template>
            <template v-else-if="column.dataIndex === 'classRank'">
              {{ record.classRank ? `第 ${record.classRank} 名` : '—' }}
            </template>
          </template>
        </Table>
      </div>
    </div>
  </Page>
</template>
