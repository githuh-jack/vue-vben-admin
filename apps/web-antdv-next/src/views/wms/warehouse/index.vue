<script lang="ts" setup>
import { computed, onMounted, reactive, ref, shallowRef } from 'vue';

import { Page } from '@vben/common-ui';

import {
  Button,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  TabPane,
  Tabs,
  Tag,
} from 'antdv-next';

import type { WmsApi } from '#/api/wms';

import {
  createWmsLocation,
  createWmsWarehouse,
  createWmsZone,
  deleteWmsLocation,
  deleteWmsWarehouse,
  deleteWmsZone,
  getWmsLocationList,
  getWmsWarehouseList,
  getWmsZoneList,
  updateWmsLocation,
  updateWmsWarehouse,
  updateWmsZone,
} from '#/api/wms';

import { LOCATION_TYPES, ZONE_TYPES } from '../shared';

defineOptions({ name: 'WmsWarehouse' });

const activeTab = ref('warehouse');
const loading = ref(false);
const warehouses = shallowRef<WmsApi.Warehouse[]>([]);
const zones = shallowRef<WmsApi.Zone[]>([]);
const locations = shallowRef<WmsApi.Location[]>([]);
const zoneWarehouseFilter = ref<number | undefined>();
const locationWarehouseFilter = ref<number | undefined>();
const locationZoneFilter = ref<number | undefined>();

const warehouseModal = ref(false);
const warehouseSaving = ref(false);
const warehouseEdit = ref(false);
const warehouseForm = reactive<WmsApi.Warehouse>({
  code: '',
  name: '',
  address: '',
  manager: '',
  phone: '',
  status: 1,
  remark: '',
});

const zoneModal = ref(false);
const zoneSaving = ref(false);
const zoneEdit = ref(false);
const zoneForm = reactive<WmsApi.Zone>({
  warehouseId: undefined,
  code: '',
  name: '',
  zoneType: '存储区',
  status: 1,
  remark: '',
});

const locationModal = ref(false);
const locationSaving = ref(false);
const locationEdit = ref(false);
const locationForm = reactive<WmsApi.Location>({
  warehouseId: undefined,
  zoneId: undefined,
  code: '',
  name: '',
  locationType: '货架',
  capacity: 0,
  status: 1,
  remark: '',
});

const warehouseColumns = [
  { title: '仓库编码', dataIndex: 'code', width: 140 },
  { title: '仓库名称', dataIndex: 'name', width: 180 },
  { title: '负责人', dataIndex: 'manager', width: 110 },
  { title: '电话', dataIndex: 'phone', width: 140 },
  { title: '地址', dataIndex: 'address', ellipsis: true },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const zoneColumns = [
  { title: '库区编码', dataIndex: 'code', width: 140 },
  { title: '库区名称', dataIndex: 'name', width: 180 },
  { title: '所属仓库', dataIndex: 'warehouseId', width: 160 },
  { title: '库区类型', dataIndex: 'zoneType', width: 110 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const locationColumns = [
  { title: '库位编码', dataIndex: 'code', width: 140 },
  { title: '库位名称', dataIndex: 'name', width: 160 },
  { title: '所属仓库', dataIndex: 'warehouseId', width: 150 },
  { title: '所属库区', dataIndex: 'zoneId', width: 150 },
  { title: '类型', dataIndex: 'locationType', width: 90 },
  { title: '容量', dataIndex: 'capacity', width: 90 },
  { title: '状态', dataIndex: 'status', width: 90 },
  { title: '操作', key: 'action', width: 140, fixed: 'right' as const },
];

const warehouseOptions = computed(() =>
  warehouses.value.map((item) => ({
    label: `${item.code || ''} ${item.name || ''}`.trim(),
    value: item.id!,
  })),
);
const zoneOptions = computed(() =>
  zones.value
    .filter((item) =>
      locationForm.warehouseId
        ? item.warehouseId === locationForm.warehouseId
        : true,
    )
    .map((item) => ({
      label: `${item.code || ''} ${item.name || ''}`.trim(),
      value: item.id!,
    })),
);
const filteredZones = computed(() =>
  zoneWarehouseFilter.value
    ? zones.value.filter((item) => item.warehouseId === zoneWarehouseFilter.value)
    : zones.value,
);
const filteredLocations = computed(() =>
  locations.value.filter((item) => {
    if (
      locationWarehouseFilter.value &&
      item.warehouseId !== locationWarehouseFilter.value
    )
      return false;
    if (locationZoneFilter.value && item.zoneId !== locationZoneFilter.value)
      return false;
    return true;
  }),
);
const zoneFilterOptions = computed(() =>
  zones.value
    .filter((item) =>
      locationWarehouseFilter.value
        ? item.warehouseId === locationWarehouseFilter.value
        : true,
    )
    .map((item) => ({
      label: `${item.code || ''} ${item.name || ''}`.trim(),
      value: item.id!,
    })),
);

function warehouseName(id?: number) {
  return warehouses.value.find((item) => item.id === id)?.name || '-';
}

function zoneName(id?: number) {
  return zones.value.find((item) => item.id === id)?.name || '-';
}

async function loadWarehouses() {
  warehouses.value = (await getWmsWarehouseList()) || [];
}

async function loadZones() {
  const res = (await getWmsZoneList(
    zoneWarehouseFilter.value
      ? { warehouseId: zoneWarehouseFilter.value }
      : {},
  )) as WmsApi.Zone[];
  zones.value = res || [];
}

async function loadLocations() {
  locations.value = (await getWmsLocationList()) || [];
}

async function loadAll() {
  loading.value = true;
  try {
    await Promise.all([loadWarehouses(), loadZones(), loadLocations()]);
  } finally {
    loading.value = false;
  }
}

function openWarehouse(record?: WmsApi.Warehouse) {
  warehouseEdit.value = !!record;
  Object.assign(warehouseForm, {
    id: record?.id,
    code: record?.code || '',
    name: record?.name || '',
    address: record?.address || '',
    manager: record?.manager || '',
    phone: record?.phone || '',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  warehouseModal.value = true;
}

async function submitWarehouse() {
  if (!warehouseForm.name?.trim()) {
    message.warning('请输入仓库名称');
    return;
  }
  warehouseSaving.value = true;
  try {
    if (warehouseEdit.value) {
      await updateWmsWarehouse(warehouseForm);
    } else {
      await createWmsWarehouse(warehouseForm);
    }
    message.success('保存成功');
    warehouseModal.value = false;
    await loadWarehouses();
  } finally {
    warehouseSaving.value = false;
  }
}

function openZone(record?: WmsApi.Zone) {
  zoneEdit.value = !!record;
  Object.assign(zoneForm, {
    id: record?.id,
    warehouseId: record?.warehouseId,
    code: record?.code || '',
    name: record?.name || '',
    zoneType: record?.zoneType || '存储区',
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  zoneModal.value = true;
}

async function submitZone() {
  if (!zoneForm.warehouseId) {
    message.warning('请选择所属仓库');
    return;
  }
  if (!zoneForm.name?.trim()) {
    message.warning('请输入库区名称');
    return;
  }
  zoneSaving.value = true;
  try {
    if (zoneEdit.value) {
      await updateWmsZone(zoneForm);
    } else {
      await createWmsZone(zoneForm);
    }
    message.success('保存成功');
    zoneModal.value = false;
    await Promise.all([loadZones(), loadLocations()]);
  } finally {
    zoneSaving.value = false;
  }
}

function openLocation(record?: WmsApi.Location) {
  locationEdit.value = !!record;
  Object.assign(locationForm, {
    id: record?.id,
    warehouseId: record?.warehouseId,
    zoneId: record?.zoneId,
    code: record?.code || '',
    name: record?.name || '',
    locationType: record?.locationType || '货架',
    capacity: record?.capacity ?? 0,
    status: record?.status ?? 1,
    remark: record?.remark || '',
  });
  locationModal.value = true;
}

async function submitLocation() {
  if (!locationForm.warehouseId) {
    message.warning('请选择所属仓库');
    return;
  }
  if (!locationForm.zoneId) {
    message.warning('请选择所属库区');
    return;
  }
  if (!locationForm.name?.trim()) {
    message.warning('请输入库位名称');
    return;
  }
  locationSaving.value = true;
  try {
    if (locationEdit.value) {
      await updateWmsLocation(locationForm);
    } else {
      await createWmsLocation(locationForm);
    }
    message.success('保存成功');
    locationModal.value = false;
    await loadLocations();
  } finally {
    locationSaving.value = false;
  }
}

async function removeWarehouse(record: WmsApi.Warehouse) {
  await deleteWmsWarehouse(record.id!);
  message.success('删除成功');
  await loadWarehouses();
}

async function removeZone(record: WmsApi.Zone) {
  await deleteWmsZone(record.id!);
  message.success('删除成功');
  await Promise.all([loadZones(), loadLocations()]);
}

async function removeLocation(record: WmsApi.Location) {
  await deleteWmsLocation(record.id!);
  message.success('删除成功');
  await loadLocations();
}

onMounted(loadAll);
</script>

<template>
  <Page>
    <Tabs v-model:active-key="activeTab">
      <TabPane key="warehouse" tab="仓库管理">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Button type="primary" @click="openWarehouse()">新增仓库</Button>
        </div>
        <Table
          :columns="warehouseColumns"
          :data-source="warehouses"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1000 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button type="link" size="small" @click="openWarehouse(record)">
                  编辑
                </Button>
                <Popconfirm
                  title="删除前请先移除仓库下的库区"
                  @confirm="removeWarehouse(record)"
                >
                  <Button type="link" danger size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
      </TabPane>

      <TabPane key="zone" tab="库区管理">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Select
            v-model:value="zoneWarehouseFilter"
            :options="warehouseOptions"
            allow-clear
            placeholder="选择仓库"
            style="width: 200px"
            @change="loadZones"
          />
          <Button type="primary" @click="openZone()">新增库区</Button>
        </div>
        <Table
          :columns="zoneColumns"
          :data-source="filteredZones"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 900 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'warehouseId'">
              {{ warehouseName(record.warehouseId) }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button type="link" size="small" @click="openZone(record)">
                  编辑
                </Button>
                <Popconfirm
                  title="删除前请先移除库区下的库位"
                  @confirm="removeZone(record)"
                >
                  <Button type="link" danger size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
      </TabPane>

      <TabPane key="location" tab="库位管理">
        <div class="mb-4 flex flex-wrap items-center gap-2">
          <Select
            v-model:value="locationWarehouseFilter"
            :options="warehouseOptions"
            allow-clear
            placeholder="选择仓库"
            style="width: 180px"
          />
          <Select
            v-model:value="locationZoneFilter"
            :options="zoneFilterOptions"
            allow-clear
            placeholder="选择库区"
            style="width: 180px"
          />
          <Button type="primary" @click="openLocation()">新增库位</Button>
        </div>
        <Table
          :columns="locationColumns"
          :data-source="filteredLocations"
          :loading="loading"
          :pagination="false"
          :row-key="(record: any) => record.id"
          :scroll="{ x: 1100 }"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'warehouseId'">
              {{ warehouseName(record.warehouseId) }}
            </template>
            <template v-else-if="column.dataIndex === 'zoneId'">
              {{ zoneName(record.zoneId) }}
            </template>
            <template v-else-if="column.dataIndex === 'status'">
              <Tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </Tag>
            </template>
            <template v-else-if="column.key === 'action'">
              <Space>
                <Button type="link" size="small" @click="openLocation(record)">
                  编辑
                </Button>
                <Popconfirm
                  title="确定删除该库位吗？"
                  @confirm="removeLocation(record)"
                >
                  <Button type="link" danger size="small">删除</Button>
                </Popconfirm>
              </Space>
            </template>
          </template>
        </Table>
      </TabPane>
    </Tabs>

    <Modal
      v-model:open="warehouseModal"
      :confirm-loading="warehouseSaving"
      :title="warehouseEdit ? '编辑仓库' : '新增仓库'"
      width="600px"
      @ok="submitWarehouse"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="仓库编码">
          <Input v-model:value="warehouseForm.code" placeholder="如 WH001" />
        </FormItem>
        <FormItem label="仓库名称" required>
          <Input v-model:value="warehouseForm.name" placeholder="请输入仓库名称" />
        </FormItem>
        <FormItem label="负责人">
          <Input v-model:value="warehouseForm.manager" />
        </FormItem>
        <FormItem label="联系电话">
          <Input v-model:value="warehouseForm.phone" />
        </FormItem>
        <FormItem label="仓库地址">
          <Input v-model:value="warehouseForm.address" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="warehouseForm.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="warehouseForm.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="zoneModal"
      :confirm-loading="zoneSaving"
      :title="zoneEdit ? '编辑库区' : '新增库区'"
      width="600px"
      @ok="submitZone"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="所属仓库" required>
          <Select
            v-model:value="zoneForm.warehouseId"
            :options="warehouseOptions"
            placeholder="请选择仓库"
          />
        </FormItem>
        <FormItem label="库区编码">
          <Input v-model:value="zoneForm.code" placeholder="如 A区" />
        </FormItem>
        <FormItem label="库区名称" required>
          <Input v-model:value="zoneForm.name" placeholder="请输入库区名称" />
        </FormItem>
        <FormItem label="库区类型">
          <Select v-model:value="zoneForm.zoneType" :options="ZONE_TYPES" />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="zoneForm.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="zoneForm.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>

    <Modal
      v-model:open="locationModal"
      :confirm-loading="locationSaving"
      :title="locationEdit ? '编辑库位' : '新增库位'"
      width="600px"
      @ok="submitLocation"
    >
      <Form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <FormItem label="所属仓库" required>
          <Select
            v-model:value="locationForm.warehouseId"
            :options="warehouseOptions"
            placeholder="请选择仓库"
            @change="locationForm.zoneId = undefined"
          />
        </FormItem>
        <FormItem label="所属库区" required>
          <Select
            v-model:value="locationForm.zoneId"
            :options="zoneOptions"
            placeholder="请选择库区"
          />
        </FormItem>
        <FormItem label="库位编码">
          <Input v-model:value="locationForm.code" placeholder="如 A-01-01" />
        </FormItem>
        <FormItem label="库位名称" required>
          <Input v-model:value="locationForm.name" placeholder="请输入库位名称" />
        </FormItem>
        <FormItem label="库位类型">
          <Select
            v-model:value="locationForm.locationType"
            :options="LOCATION_TYPES"
          />
        </FormItem>
        <FormItem label="容量">
          <InputNumber
            v-model:value="locationForm.capacity"
            :min="0"
            style="width: 100%"
          />
        </FormItem>
        <FormItem label="状态">
          <Select
            v-model:value="locationForm.status"
            :options="[
              { label: '启用', value: 1 },
              { label: '停用', value: 0 },
            ]"
          />
        </FormItem>
        <FormItem label="备注">
          <Input.TextArea v-model:value="locationForm.remark" :rows="3" />
        </FormItem>
      </Form>
    </Modal>
  </Page>
</template>
