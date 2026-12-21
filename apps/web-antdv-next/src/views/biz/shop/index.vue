<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Image as AImage,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Upload,
} from 'antdv-next';

import type { BizAdminApi } from '#/api/biz';
import {
  createEnvelope,
  createStamp,
  deleteEnvelope,
  deleteStamp,
  getEnvelopeAdminList,
  getStampAdminList,
  updateEnvelope,
  updateStamp,
  uploadBizImage,
} from '#/api/biz';

defineOptions({ name: 'BizShop' });

// ==================== 邮票 ====================
const stampList = shallowRef<BizAdminApi.Stamp[]>([]);
const stampLoading = ref(false);
const stampModalVisible = ref(false);
const stampModalTitle = ref('新增邮票');
const stampSubmitting = ref(false);
const stampIsEdit = ref(false);
const stampUploading = ref(false);
const shopTab = ref('stamp');
const shopTabItems = [
  { key: 'stamp', label: '邮票' },
  { key: 'envelope', label: '信纸' },
];

const stampForm = reactive<BizAdminApi.Stamp>({
  id: undefined,
  name: '',
  description: '',
  imageUrl: '',
  price: 1,
  stock: -1,
  stampType: '普通',
  series: '',
  deliveryDays: 3,
  status: 1,
});

const stampColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '图片', dataIndex: 'imageUrl', key: 'imageUrl', width: 80 },
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '类型', dataIndex: 'stampType', key: 'stampType', width: 100 },
  { title: '套系', dataIndex: 'series', key: 'series', width: 120 },
  { title: '单价(文)', dataIndex: 'price', key: 'price', width: 100 },
  {
    title: '库存',
    dataIndex: 'stock',
    key: 'stock',
    width: 100,
    customRender: ({ text }: { text: number }) =>
      text < 0 ? '不限' : text,
  },
  {
    title: '送达天数',
    dataIndex: 'deliveryDays',
    key: 'deliveryDays',
    width: 100,
  },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function loadStamps() {
  stampLoading.value = true;
  try {
    const res: any = await getStampAdminList();
    stampList.value = res ?? [];
  } catch {
    message.error('加载邮票列表失败');
  } finally {
    stampLoading.value = false;
  }
}

function resetStampForm() {
  Object.assign(stampForm, {
    id: undefined,
    name: '',
    description: '',
    imageUrl: '',
    price: 1,
    stock: -1,
    stampType: '普通',
    series: '',
    deliveryDays: 3,
    status: 1,
  });
}

function handleStampAdd() {
  resetStampForm();
  stampIsEdit.value = false;
  stampModalTitle.value = '新增邮票';
  stampModalVisible.value = true;
}

function handleStampEdit(record: BizAdminApi.Stamp) {
  resetStampForm();
  Object.assign(stampForm, record);
  stampIsEdit.value = true;
  stampModalTitle.value = '编辑邮票';
  stampModalVisible.value = true;
}

async function handleStampUpload(file: any) {
  if (!file?.type?.startsWith('image/')) {
    message.error('请选择图片文件');
    return false;
  }
  if (file.size / 1024 / 1024 > 5) {
    message.error('图片大小不能超过5MB');
    return false;
  }
  stampUploading.value = true;
  try {
    const res: any = await uploadBizImage(file);
    stampForm.imageUrl = res?.url || res?.fileName || '';
    message.success('图片上传成功');
  } catch {
    message.error('图片上传失败');
  } finally {
    stampUploading.value = false;
  }
  return false;
}

async function handleStampSubmit() {
  if (!stampForm.name) {
    message.warning('请输入邮票名称');
    return;
  }
  try {
    stampSubmitting.value = true;
    if (stampIsEdit.value) {
      await updateStamp(stampForm);
      message.success('修改成功');
    } else {
      const { id: _id, ...payload } = stampForm;
      await createStamp(payload as BizAdminApi.Stamp);
      message.success('新增成功');
    }
    stampModalVisible.value = false;
    await loadStamps();
  } catch {
    message.error('保存失败');
  } finally {
    stampSubmitting.value = false;
  }
}

async function handleStampDelete(id: number) {
  try {
    await deleteStamp(id);
    message.success('删除成功');
    await loadStamps();
  } catch {
    message.error('删除失败');
  }
}

// ==================== 信纸 ====================
const envelopeList = shallowRef<BizAdminApi.Envelope[]>([]);
const envelopeLoading = ref(false);
const envelopeModalVisible = ref(false);
const envelopeModalTitle = ref('新增信纸');
const envelopeSubmitting = ref(false);
const envelopeIsEdit = ref(false);

const envelopeForm = reactive<BizAdminApi.Envelope>({
  id: undefined,
  name: '',
  description: '',
  imageUrl: '',
  price: 1,
  stock: -1,
  envelopeType: '普通',
  status: 1,
});

const envelopeColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 80 },
  { title: '名称', dataIndex: 'name', key: 'name' },
  { title: '类型', dataIndex: 'envelopeType', key: 'envelopeType', width: 100 },
  { title: '单价(文)', dataIndex: 'price', key: 'price', width: 100 },
  {
    title: '库存',
    dataIndex: 'stock',
    key: 'stock',
    width: 100,
    customRender: ({ text }: { text: number }) =>
      text < 0 ? '不限' : text,
  },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100 },
  { title: '操作', key: 'action', width: 160, fixed: 'right' as const },
];

async function loadEnvelopes() {
  envelopeLoading.value = true;
  try {
    const res: any = await getEnvelopeAdminList();
    envelopeList.value = res ?? [];
  } catch {
    message.error('加载信纸列表失败');
  } finally {
    envelopeLoading.value = false;
  }
}

function resetEnvelopeForm() {
  Object.assign(envelopeForm, {
    id: undefined,
    name: '',
    description: '',
    imageUrl: '',
    price: 1,
    stock: -1,
    envelopeType: '普通',
    status: 1,
  });
}

function handleEnvelopeAdd() {
  resetEnvelopeForm();
  envelopeIsEdit.value = false;
  envelopeModalTitle.value = '新增信纸';
  envelopeModalVisible.value = true;
}

function handleEnvelopeEdit(record: BizAdminApi.Envelope) {
  resetEnvelopeForm();
  Object.assign(envelopeForm, record);
  envelopeIsEdit.value = true;
  envelopeModalTitle.value = '编辑信纸';
  envelopeModalVisible.value = true;
}

async function handleEnvelopeSubmit() {
  if (!envelopeForm.name) {
    message.warning('请输入信纸名称');
    return;
  }
  try {
    envelopeSubmitting.value = true;
    if (envelopeIsEdit.value) {
      await updateEnvelope(envelopeForm);
      message.success('修改成功');
    } else {
      const { id: _id, ...payload } = envelopeForm;
      await createEnvelope(payload as BizAdminApi.Envelope);
      message.success('新增成功');
    }
    envelopeModalVisible.value = false;
    await loadEnvelopes();
  } catch {
    message.error('保存失败');
  } finally {
    envelopeSubmitting.value = false;
  }
}

async function handleEnvelopeDelete(id: number) {
  try {
    await deleteEnvelope(id);
    message.success('删除成功');
    await loadEnvelopes();
  } catch {
    message.error('删除失败');
  }
}

onMounted(() => {
  loadStamps();
  loadEnvelopes();
});
</script>

<template>
  <Page>
    <Tabs v-model:active-key="shopTab" :items="shopTabItems" />

    <div v-show="shopTab === 'stamp'">
        <div class="mb-4 flex items-center gap-2">
          <Button type="primary" @click="handleStampAdd">新增邮票</Button>
          <Button @click="loadStamps">刷新</Button>
        </div>

        <Table
          :columns="stampColumns"
          :data-source="stampList"
          :loading="stampLoading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1000 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'imageUrl'">
              <AImage
                v-if="record.imageUrl"
                :height="40"
                :src="record.imageUrl"
                :width="40"
                class="rounded object-cover"
              />
              <span v-else class="text-gray-400">—</span>
            </template>
            <template v-else-if="column.dataIndex === 'series'">
              {{ record.series || '散票' }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '上架' : '下架' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button type="link" size="small" @click="handleStampEdit(record)">
                  编辑
                </Button>
                <Popconfirm
                  title="确定要删除该邮票吗？"
                  @confirm="handleStampDelete(record.id)"
                >
                  <Button danger type="link" size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
    </div>

    <div v-show="shopTab === 'envelope'">
        <div class="mb-4 flex items-center gap-2">
          <Button type="primary" @click="handleEnvelopeAdd">新增信纸</Button>
          <Button @click="loadEnvelopes">刷新</Button>
        </div>

        <Table
          :columns="envelopeColumns"
          :data-source="envelopeList"
          :loading="envelopeLoading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 900 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '上架' : '下架' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button
                  type="link"
                  size="small"
                  @click="handleEnvelopeEdit(record)"
                >
                  编辑
                </Button>
                <Popconfirm
                  title="确定要删除该信纸吗？"
                  @confirm="handleEnvelopeDelete(record.id)"
                >
                  <Button danger type="link" size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
    </div>

    <Modal
      v-model:open="stampModalVisible"
      :confirm-loading="stampSubmitting"
      :title="stampModalTitle"
      width="600px"
      @ok="handleStampSubmit"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="名称" required>
          <Input v-model:value="stampForm.name" placeholder="邮票名称" />
        </FormItem>
        <FormItem label="类型">
          <Input v-model:value="stampForm.stampType" placeholder="普通/稀有/限量" />
        </FormItem>
        <FormItem label="套系">
          <Input
            v-model:value="stampForm.series"
            placeholder="套系主题，留空为散票"
          />
        </FormItem>
        <FormItem label="单价(文)" required>
          <InputNumber
            v-model:value="stampForm.price"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="库存(-1不限)">
          <InputNumber
            v-model:value="stampForm.stock"
            :min="-1"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="送达天数">
          <InputNumber
            v-model:value="stampForm.deliveryDays"
            :min="1"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="图片">
          <div class="flex items-start gap-3">
            <div
              class="flex h-24 w-24 items-center justify-center overflow-hidden rounded border border-dashed border-gray-300"
            >
              <AImage
                v-if="stampForm.imageUrl"
                :height="96"
                :src="stampForm.imageUrl"
                :width="96"
                class="object-cover"
              />
              <span v-else class="text-xs text-gray-400">暂无图片</span>
            </div>
            <div class="flex flex-col gap-2">
              <Upload
                accept="image/*"
                :before-upload="handleStampUpload"
                :disabled="stampUploading"
                :show-upload-list="false"
              >
                <Button :loading="stampUploading">上传图片</Button>
              </Upload>
              <Button
                v-if="stampForm.imageUrl"
                danger
                size="small"
                type="link"
                @click="stampForm.imageUrl = ''"
              >
                移除图片
              </Button>
            </div>
          </div>
        </FormItem>
        <FormItem label="描述">
          <Input
            v-model:value="stampForm.description"
            :rows="3"
            type="textarea"
          />
        </FormItem>
        <FormItem label="上架">
          <Switch
            :checked="stampForm.status === 1"
            checked-children="上架"
            un-checked-children="下架"
            @change="(c: boolean) => (stampForm.status = c ? 1 : 0)"
          />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="envelopeModalVisible"
      :confirm-loading="envelopeSubmitting"
      :title="envelopeModalTitle"
      width="600px"
      @ok="handleEnvelopeSubmit"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
        <FormItem label="名称" required>
          <Input v-model:value="envelopeForm.name" placeholder="信纸名称" />
        </FormItem>
        <FormItem label="类型">
          <Input
            v-model:value="envelopeForm.envelopeType"
            placeholder="普通/精美/限量"
          />
        </FormItem>
        <FormItem label="单价(文)" required>
          <InputNumber
            v-model:value="envelopeForm.price"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="库存(-1不限)">
          <InputNumber
            v-model:value="envelopeForm.stock"
            :min="-1"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="图片URL">
          <Input v-model:value="envelopeForm.imageUrl" placeholder="图片链接" />
        </FormItem>
        <FormItem label="描述">
          <Input
            v-model:value="envelopeForm.description"
            :rows="3"
            type="textarea"
          />
        </FormItem>
        <FormItem label="上架">
          <Switch
            :checked="envelopeForm.status === 1"
            checked-children="上架"
            un-checked-children="下架"
            @change="(c: boolean) => (envelopeForm.status = c ? 1 : 0)"
          />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
