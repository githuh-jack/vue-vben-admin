<script setup lang="ts">
import { onMounted, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import MessageCenter from '#/views/app/edu/message-center.vue';

import { getGsClassList } from '#/api/gs';

defineOptions({ name: 'GsMessage' });

const classOptions = shallowRef<Array<{ label: string; value: number }>>([]);

onMounted(async () => {
  const classes = (await getGsClassList()) ?? [];
  classOptions.value = classes.map((c) => ({ label: c.name!, value: c.id! }));
});
</script>

<template>
  <Page>
    <MessageCenter
      domain="gs"
      :class-options="classOptions"
      :role-options="[
        { label: '学生', value: 'student' },
        { label: '老师', value: 'teacher' },
      ]"
    />
  </Page>
</template>
