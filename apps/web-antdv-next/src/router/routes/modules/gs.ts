import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:school',
      order: 230,
      title: '成绩系统',
    },
    name: 'Gs',
    path: '/app/gs',
    children: [
      {
        name: 'GsClass',
        path: '/app/gs/class',
        component: () => import('#/views/app/gs/class/index.vue'),
        meta: { icon: 'lucide:users-round', title: '班级管理' },
      },
      {
        name: 'GsSubject',
        path: '/app/gs/subject',
        component: () => import('#/views/app/gs/subject/index.vue'),
        meta: { icon: 'lucide:book-open', title: '科目管理' },
      },
      {
        name: 'GsExam',
        path: '/app/gs/exam',
        component: () => import('#/views/app/gs/exam/index.vue'),
        meta: { icon: 'lucide:clipboard-list', title: '考试管理' },
      },
      {
        name: 'GsScore',
        path: '/app/gs/score',
        component: () => import('#/views/app/gs/score/index.vue'),
        meta: { icon: 'lucide:pen-line', title: '成绩录入' },
      },
      {
        name: 'GsQuery',
        path: '/app/gs/query',
        component: () => import('#/views/app/gs/query/index.vue'),
        meta: { icon: 'lucide:search', title: '成绩查询' },
      },
      {
        name: 'GsMessage',
        path: '/app/gs/message',
        component: () => import('#/views/app/gs/message/index.vue'),
        meta: { icon: 'lucide:message-square', title: '消息通知' },
      },
      {
        name: 'GsUser',
        path: '/app/gs/user',
        component: () => import('#/views/app/gs/user/index.vue'),
        meta: { icon: 'lucide:user-cog', title: '师生管理' },
      },
      {
        name: 'GsAnalysis',
        path: '/app/gs/analysis',
        component: () => import('#/views/app/gs/analysis/index.vue'),
        meta: { icon: 'lucide:chart-column', title: '成绩分析' },
      },
      {
        name: 'GsAccount',
        path: '/app/gs/account',
        component: () => import('#/views/app/edu/account/index.vue'),
        meta: { icon: 'lucide:user-round-cog', title: '账号设置' },
      },
    ],
  },
];

export default routes;
