<script lang="ts" setup>
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
} from 'antdv-next';

import type { MallApi } from '#/api/mall';

import {
  createMallAddress,
  deleteMallAddress,
  getMallAddressPage,
  getMallMemberList,
  setDefaultMallAddress,
  updateMallAddress,
} from '#/api/mall';

defineOptions({ name: 'MallAddress' });

const loading = ref(false);
const list = shallowRef<MallApi.MemberAddress[]>([]);
const members = shallowRef<MallApi.Member[]>([]);
const total = ref(0);
const query = reactive({
  page: 1,
  limit: 10,
  keyword: '',
  memberId: undefined as number | undefined,
});

const columns = [
  { title: '会员', dataIndex: 'memberName', width: 100 },
  { title: '收货人', dataIndex: 'contactName', width: 100 },
  { title: '联系电话', dataIndex: 'phone', width: 140 },
  { title: '所在地区', dataIndex: 'region', width: 200 },
  { title: '详细地址', dataIndex: 'detailAddress', ellipsis: true },
  { title: '邮编', dataIndex: 'postalCode', width: 90 },
  { title: '默认地址', dataIndex: 'isDefault', width: 100 },
  { title: '操作', key: 'action', width: 230, fixed: 'right' as const },
];

const modalVisible = ref(false);
const saving = ref(false);
const isEdit = ref(false);
const formState = reactive<MallApi.MemberAddress>({
  memberId: undefined,
  contactName: '',
  phone: '',
  province: '',
  city: '',
  district: '',
  detailAddress: '',
  postalCode: '',
  isDefault: 0,
  remark: '',
});

async function loadData() {
  loading.value = true;
  try {
    const res: any = await getMallAddressPage({ ...query });
    list.value = res.items ?? res.list ?? [];
    total.value = res.total ?? 0;
  } finally {
    loading.value = false;
  }
}

async function loadMembers() {
  members.value = (await getMallMemberList()) || [];
}

function search() {
  query.page = 1;
  loadData();
}

function reset() {
  query.keyword = '';
  query.memberId = undefined;
  search();
}

function tableChange(pagination: any) {
  query.page = pagination.current;
  query.limit = pagination.pageSize;
  loadData();
}

function openForm(record?: MallApi.MemberAddress) {
  isEdit.value = !!record;
  Object.assign(formState, {
    id: record?.id,
    memberId: record?.memberId,
    contactName: record?.contactName || '',
    phone: record?.phone || '',
    province: record?.province || '',
    city: record?.city || '',
    district: record?.district || '',
    detailAddress: record?.detailAddress || '',
    postalCode: record?.postalCode || '',
    isDefault: record?.isDefault ?? 0,
    remark: record?.remark || '',
  });
  modalVisible.value = true;
}

async function submit() {
  if (!formState.memberId) {
    message.warning('请选择会员');
    return;
  }
  if (!formState.contactName?.trim()) {
    message.warning('请输入收货人');
    return;
  }
  if (!formState.phone?.trim()) {
    message.warning('请输入联系电话');
    return;
  }
  if (!formState.detailAddress?.trim()) {
    message.warning('请输入详细地址');
    return;
  }
  saving.value = true;
  try {
    if (isEdit.value) {
      await updateMallAddress(formState);
    } else {
      await createMallAddress(formState);
    }
    message.success('保存成功');
    modalVisible.value = false;
    loadData();
  } finally {
    saving.value = false;
  }
}

async function setDefault(record: MallApi.MemberAddress) {
  await setDefaultMallAddress(record.id!);
  message.success('已设为默认地址');
  loadData();
}

async function remove(record: MallApi.MemberAddress) {
  await deleteMallAddress(record.id!);
  message.success('删除成功');
  loadData();
}

onMounted(async () => {
  await loadMembers();
  loadData();
});
</script>

<template>
  <Page>
    <div class="mb-4 flex flex-wrap items-center gap-2">
      <Input
        v-model:value="query.keyword"
        allow-clear
        placeholder="会员 / 收货人 / 电话 / 地址"
        style="width: 230px"
        @press-enter="search"
      />
      <Select
        v-model:value="query.memberId"
        :options="members.map((item) => ({ label: `${item.name}（${item.phone || ''}）`, value: item.id }))"
        allow-clear
        show-search
        option-filter-prop="label"
        placeholder="所属会员"
        style="width: 190px"
      />
      <Button type="primary" @click="search">查询</Button>
      <Button @click="reset">重置</Button>
      <Button type="primary" @click="openForm()">新增地址</Button>
    </div>

    <Table
      :columns="columns"
      :data-source="list"
      :loading="loading"
      :pagination="{
        current: query.page,
        pageSize: query.limit,
        total,
        showSizeChanger: true,
      }"
      :row-key="(record: any) => record.id"
      :scroll="{ x: 1100 }"
      size="middle"
      @change="tableChange"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.dataIndex === 'region'">
          {{ [record.province, record.city, record.district].filter(Boolean).join(' ') }}
        </template>
        <template v-else-if="column.dataIndex === 'isDefault'">
          <Tag :color="record.isDefault === 1 ? 'green' : 'default'">
            {{ record.isDefault === 1 ? '默认' : '普通' }}
          </Tag>
        </template>
        <template v-else-if="column.key === 'action'">
          <Space>
            <Button
              v-if="record.isDefault !== 1"
              type="link"
              size="small"
              @click="setDefault(record)"
            >
              设为默认
            </Button>
            <Button type="link" size="small" @click="openForm(record)">编辑</Button>
            <Popconfirm title="确定删除该地址吗？" @confirm="remove(record)">
              <Button type="link" danger size="small">删除</Button>
            </Popconfirm>
          </Space>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="modalVisible"
      :confirm-loading="saving"
      :title="isEdit ? '编辑收货地址' : '新增收货地址'"
      width="640px"
      @ok="submit"
    >
      <Form :label-col="{ span: 5 }" :model="formState" :wrapper-col="{ span: 18 }">
        <FormItem label="所属会员" required>
          <Select
            v-model:value="formState.memberId"
            :options="members.map((item) => ({ label: `${item.name}（${item.phone || ''}）`, value: item.id }))"
            show-search
            option-filter-prop="label"
            placeholder="请选择会员"
          />
        </FormItem>
        <FormItem label="收货人" required>
          <Input v-model:value="formState.contactName" placeholder="请输入收货人姓名" />
        </FormItem>
        <FormItem label="联系电话" required>
          <Input v-model:value="formState.phone" placeholder="请输入联系电话" />
        </FormItem>
        <FormItem label="所在地区">
          <div class="grid grid-cols-3 gap-2">
            <Input v-model:value="formState.province" placeholder="省/直辖市" />
            <Input v-model:value="formState.city" placeholder="城市" />
            <Input v-model:value="formState.district" placeholder="区/县" />
          </div>
        </FormItem>
        <FormItem label="详细地址" required>
          <Input.TextArea
            v-model:value="formState.detailAddress"
            :rows="2"
            placeholder="街道、门牌号等"
          />
        </FormItem>
        <FormItem label="邮政编码">
          <Input v-model:value="formState.postalCode" placeholder="请输入邮编" />
        </FormItem>
        <FormItem label="默认地址">
          <Select
            v-model:value="formState.isDefault"
            :options="[
              { label: '是', value: 1 },
              { label: '否', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="formState.remark" :rows="2" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
