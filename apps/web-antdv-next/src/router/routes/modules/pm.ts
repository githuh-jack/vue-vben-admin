import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:kanban-square',
      order: 210,
      title: '项目管理',
    },
    name: 'Pm',
    path: '/app/pm',
    children: [
      {
        name: 'PmDept',
        path: '/app/pm/dept',
        component: () => import('#/views/app/pm/dept/index.vue'),
        meta: {
          icon: 'lucide:git-branch',
          title: '部门维护',
        },
      },
      {
        name: 'PmUser',
        path: '/app/pm/user',
        component: () => import('#/views/app/pm/user/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: '用户管理',
        },
      },
      {
        name: 'PmProgram',
        path: '/app/pm/program',
        component: () => import('#/views/app/pm/program/index.vue'),
        meta: {
          icon: 'lucide:layers',
          title: '项目集管理',
        },
      },
      {
        name: 'PmProduct',
        path: '/app/pm/product',
        component: () => import('#/views/app/pm/product/index.vue'),
        meta: {
          icon: 'lucide:package',
          title: '产品管理',
        },
      },
      {
        name: 'PmModule',
        path: '/app/pm/module',
        component: () => import('#/views/app/pm/module/index.vue'),
        meta: {
          icon: 'lucide:boxes',
          title: '模块维护',
        },
      },
      {
        name: 'PmPlan',
        path: '/app/pm/plan',
        component: () => import('#/views/app/pm/plan/index.vue'),
        meta: {
          icon: 'lucide:calendar',
          title: '计划维护',
        },
      },
      {
        name: 'PmStory',
        path: '/app/pm/story',
        component: () => import('#/views/app/pm/story/index.vue'),
        meta: {
          icon: 'lucide:lightbulb',
          title: '需求管理',
        },
      },
      {
        name: 'PmRelease',
        path: '/app/pm/release',
        component: () => import('#/views/app/pm/release/index.vue'),
        meta: {
          icon: 'lucide:rocket',
          title: '发布管理',
        },
      },
      {
        name: 'PmProject',
        path: '/app/pm/project',
        component: () => import('#/views/app/pm/project/index.vue'),
        meta: {
          icon: 'lucide:folder-kanban',
          title: '项目执行',
        },
      },
      {
        name: 'PmTask',
        path: '/app/pm/task',
        component: () => import('#/views/app/pm/task/index.vue'),
        meta: {
          icon: 'lucide:list-checks',
          title: '任务管理',
        },
      },
      {
        name: 'PmBug',
        path: '/app/pm/bug',
        component: () => import('#/views/app/pm/bug/index.vue'),
        meta: {
          icon: 'lucide:bug',
          title: '缺陷管理',
        },
      },
      {
        name: 'PmCase',
        path: '/app/pm/case',
        component: () => import('#/views/app/pm/case/index.vue'),
        meta: {
          icon: 'lucide:clipboard-check',
          title: '用例管理',
        },
      },
      {
        name: 'PmCommit',
        path: '/app/pm/commit',
        component: () => import('#/views/app/pm/commit/index.vue'),
        meta: {
          icon: 'lucide:git-commit-horizontal',
          title: '代码提交',
        },
      },
      {
        name: 'PmFlow',
        path: '/app/pm/flow',
        component: () => import('#/views/app/pm/flow/index.vue'),
        meta: {
          icon: 'lucide:git-merge',
          title: '流程配置',
        },
      },
      {
        name: 'PmFlowTodo',
        path: '/app/pm/flowtodo',
        component: () => import('#/views/app/pm/flowtodo/index.vue'),
        meta: {
          icon: 'lucide:list-filter',
          title: '流程待办',
        },
      },
      {
        name: 'PmWorkbench',
        path: '/app/pm/workbench',
        component: () => import('#/views/app/pm/workbench/index.vue'),
        meta: {
          icon: 'lucide:layout-dashboard',
          title: '工作台',
        },
      },
      {
        name: 'PmStat',
        path: '/app/pm/stat',
        component: () => import('#/views/app/pm/stat/index.vue'),
        meta: {
          icon: 'lucide:chart-column',
          title: '工时统计',
        },
      },
      {
        name: 'PmWorklog',
        path: '/app/pm/worklog',
        component: () => import('#/views/app/pm/worklog/index.vue'),
        meta: {
          icon: 'lucide:calendar-clock',
          title: '工时日历',
        },
      },
      {
        name: 'PmFile',
        path: '/app/pm/file',
        component: () => import('#/views/app/pm/file/index.vue'),
        meta: {
          icon: 'lucide:folder-open',
          title: '项目文件',
        },
      },
    ],
  },
];

export default routes;
