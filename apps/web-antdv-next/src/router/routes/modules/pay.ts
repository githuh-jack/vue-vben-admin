import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:wallet',
      order: 250,
      title: '收费中心',
    },
    name: 'Pay',
    path: '/app/pay',
    children: [
      {
        name: 'PayOrder',
        path: '/app/pay/order',
        component: () => import('#/views/app/pay/order/index.vue'),
        meta: { icon: 'lucide:receipt-text', title: '订单管理' },
      },
      {
        name: 'PayExpense',
        path: '/app/pay/expense',
        component: () => import('#/views/app/pay/expense/index.vue'),
        meta: { icon: 'lucide:hand-coins', title: '支出管理' },
      },
      {
        name: 'PayReport',
        path: '/app/pay/report',
        component: () => import('#/views/app/pay/report/index.vue'),
        meta: { icon: 'lucide:chart-pie', title: '财务总览' },
      },
      {
        name: 'PayRecon',
        path: '/app/pay/recon',
        component: () => import('#/views/app/pay/recon/index.vue'),
        meta: { icon: 'lucide:scale', title: '退款对账' },
      },
      {
        name: 'PayConfig',
        path: '/app/pay/config',
        component: () => import('#/views/app/pay/config/index.vue'),
        meta: { icon: 'lucide:settings-2', title: '支付配置' },
      },
      {
        name: 'PayPermission',
        path: '/app/pay/permission',
        component: () => import('#/views/app/pay/permission/index.vue'),
        meta: { icon: 'lucide:shield-check', title: '收款权限' },
      },
    ],
  },
];

export default routes;
