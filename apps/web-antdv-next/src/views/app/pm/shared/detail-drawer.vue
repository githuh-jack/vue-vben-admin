<script setup lang="ts">
import { Drawer, Descriptions, DescriptionsItem } from 'antdv-next';

defineOptions({ name: 'PmDetailDrawer' });

interface DetailField {
  label: string;
  span?: number;
  value?: any;
}

withDefaults(
  defineProps<{
    column?: number;
    fields: DetailField[];
    title?: string;
    width?: number | string;
  }>(),
  { column: 2, title: '详情', width: '720px' },
);

const visible = defineModel<boolean>('open', { default: false });
</script>

<template>
  <Drawer v-model:open="visible" :title="title" :width="width">
    <Descriptions bordered :column="column" size="small">
      <DescriptionsItem
        v-for="(field, index) in fields"
        :key="index"
        :label="field.label"
        :span="field.span ?? 1"
      >
        {{ field.value ?? '-' }}
      </DescriptionsItem>
    </Descriptions>
    <slot />
  </Drawer>
</template>
