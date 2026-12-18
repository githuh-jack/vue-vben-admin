<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';

import { Button, Form, FormItem, Input, message, Tag } from 'antdv-next';

import { changeGsPassword, gsMeApi } from '#/api/gs';
import { changeTrPassword, trMeApi } from '#/api/tr';

const route = useRoute();
const domain = computed(() => (route.path.startsWith('/app/tr') ? 'tr' : 'gs'));
const loading = ref(false);
const info = ref<any>({});
const form = ref({ oldPassword: '', newPassword: '', confirmPassword: '' });
const changing = ref(false);

const roleText = computed(() => {
  const role = info.value?.role;
  if (role === 'teacher') return '老师';
  if (role === 'finance') return '财务';
  if (role === 'admin') return '管理员';
  return '学生';
});

async function load() {
  loading.value = true;
  try {
    info.value = domain.value === 'tr' ? await trMeApi() : await gsMeApi();
  } finally {
    loading.value = false;
  }
}

async function submit() {
  if (!form.value.oldPassword || !form.value.newPassword) {
    message.warning('请填写原密码与新密码');
    return;
  }
  if (form.value.newPassword.length < 6) {
    message.warning('新密码至少6位');
    return;
  }
  if (form.value.newPassword !== form.value.confirmPassword) {
    message.warning('两次输入的新密码不一致');
    return;
  }
  changing.value = true;
  try {
    if (domain.value === 'tr') {
      await changeTrPassword({
        oldPassword: form.value.oldPassword,
        newPassword: form.value.newPassword,
      });
    } else {
      await changeGsPassword({
        oldPassword: form.value.oldPassword,
        newPassword: form.value.newPassword,
      });
    }
    message.success('密码已修改');
    form.value = { oldPassword: '', newPassword: '', confirmPassword: '' };
  } finally {
    changing.value = false;
  }
}

onMounted(load);
</script>

<template>
  <Page>
    <div class="max-w-2xl rounded-xl border border-gray-200 p-5">
      <div class="mb-4 text-base font-medium">账号信息</div>
      <div class="grid gap-2 text-sm">
        <div><span class="text-gray-500">登录账号：</span>{{ info.username || '—' }}</div>
        <div><span class="text-gray-500">姓名：</span>{{ info.realName || '—' }}</div>
        <div>
          <span class="text-gray-500">角色：</span>
          <Tag color="blue">{{ info.sysUser ? '系统管理员' : roleText }}</Tag>
        </div>
        <div v-if="info.className">
          <span class="text-gray-500">班级：</span>{{ info.className }}
        </div>
      </div>

      <div class="mb-2 mt-6 text-base font-medium">修改密码</div>
      <div v-if="info.sysUser" class="text-sm text-gray-500">
        平台管理员请在平台个人中心修改密码。
      </div>
      <Form v-else layout="vertical" class="pt-2" @submit.prevent>
        <FormItem label="原密码" required>
          <Input v-model:value="form.oldPassword" type="password" :maxlength="50" />
        </FormItem>
        <FormItem label="新密码" required>
          <Input v-model:value="form.newPassword" type="password" :maxlength="50" placeholder="至少6位" />
        </FormItem>
        <FormItem label="确认新密码" required>
          <Input v-model:value="form.confirmPassword" type="password" :maxlength="50" />
        </FormItem>
        <Button type="primary" :loading="changing" @click="submit">保存新密码</Button>
      </Form>
    </div>
  </Page>
</template>
