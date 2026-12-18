import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:graduation-cap',
      order: 240,
      title: '课外培训',
    },
    name: 'Tr',
    path: '/app/tr',
    children: [
      {
        name: 'TrCourse',
        path: '/app/tr/course',
        component: () => import('#/views/app/tr/course/index.vue'),
        meta: { icon: 'lucide:book-marked', title: '课程管理' },
      },
      {
        name: 'TrClass',
        path: '/app/tr/class',
        component: () => import('#/views/app/tr/class/index.vue'),
        meta: { icon: 'lucide:calendar-days', title: '班级排课' },
      },
      {
        name: 'TrEnroll',
        path: '/app/tr/enroll',
        component: () => import('#/views/app/tr/enroll/index.vue'),
        meta: { icon: 'lucide:user-round-plus', title: '报名收费' },
      },
      {
        name: 'TrLesson',
        path: '/app/tr/lesson',
        component: () => import('#/views/app/tr/lesson/index.vue'),
        meta: { icon: 'lucide:timer', title: '课时消课' },
      },
      {
        name: 'TrOrder',
        path: '/app/tr/order',
        component: () => import('#/views/app/tr/order/index.vue'),
        meta: { icon: 'lucide:receipt', title: '收费订单' },
      },
      {
        name: 'TrMy',
        path: '/app/tr/my',
        component: () => import('#/views/app/tr/my/index.vue'),
        meta: { icon: 'lucide:hourglass', title: '我的课时' },
      },
      {
        name: 'TrPay',
        path: '/app/tr/pay',
        component: () => import('#/views/app/pay/my/index.vue'),
        meta: { icon: 'lucide:wallet-cards', title: '我的付款' },
      },
      {
        name: 'TrMessage',
        path: '/app/tr/message',
        component: () => import('#/views/app/tr/message/index.vue'),
        meta: { icon: 'lucide:message-square', title: '消息通知' },
      },
      {
        name: 'TrUser',
        path: '/app/tr/user',
        component: () => import('#/views/app/tr/user/index.vue'),
        meta: { icon: 'lucide:user-plus', title: '学员管理' },
      },
      {
        name: 'TrReport',
        path: '/app/tr/report',
        component: () => import('#/views/app/tr/report/index.vue'),
        meta: { icon: 'lucide:chart-pie', title: '财务报表' },
      },
      {
        name: 'TrAccount',
        path: '/app/tr/account',
        component: () => import('#/views/app/edu/account/index.vue'),
        meta: { icon: 'lucide:user-round-cog', title: '账号设置' },
      },
    ],
  },
];

export default routes;
