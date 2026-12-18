<script setup lang="ts">
import { Page } from '@vben/common-ui';

import MessageCenter from '#/views/app/edu/message-center.vue';

defineOptions({ name: 'TrMessage' });
</script>

<template>
  <Page>
    <MessageCenter
      domain="tr"
      :role-options="[
        { label: '学员', value: 'student' },
        { label: '老师', value: 'teacher' },
        { label: '财务', value: 'finance' },
      ]"
    />
  </Page>
</template>
