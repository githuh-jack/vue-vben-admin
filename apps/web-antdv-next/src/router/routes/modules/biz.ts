import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      icon: 'lucide:book-open',
      order: 200,
      title: '业务管理',
    },
    name: 'Biz',
    path: '/biz',
    children: [
      {
        name: 'BizUser',
        path: '/biz/user',
        component: () => import('#/views/biz/user/index.vue'),
        meta: {
          icon: 'lucide:id-card',
          title: '用户管理',
        },
      },
      {
        name: 'BizLetter',
        path: '/biz/letter',
        component: () => import('#/views/biz/letter/index.vue'),
        meta: {
          icon: 'lucide:mail',
          title: '信件管理',
        },
      },
      {
        name: 'BizFriend',
        path: '/biz/friend',
        component: () => import('#/views/biz/friend/index.vue'),
        meta: {
          icon: 'lucide:users',
          title: '好友关系',
        },
      },
      {
        name: 'BizDiary',
        path: '/biz/diary',
        component: () => import('#/views/biz/diary/index.vue'),
        meta: {
          icon: 'lucide:notebook-pen',
          title: '日记管理',
        },
      },
      {
        name: 'BizThought',
        path: '/biz/thought',
        component: () => import('#/views/biz/thought/index.vue'),
        meta: {
          icon: 'lucide:lightbulb',
          title: '感想管理',
        },
      },
      {
        name: 'BizAvatarReview',
        path: '/biz/avatar',
        component: () => import('#/views/biz/avatar/index.vue'),
        meta: {
          icon: 'lucide:image',
          title: '头像审核',
        },
      },
      {
        name: 'BizAnnouncement',
        path: '/biz/announcement',
        component: () => import('#/views/biz/announcement/index.vue'),
        meta: {
          icon: 'lucide:megaphone',
          title: '公告配置',
        },
      },
      {
        name: 'BizSysMail',
        path: '/biz/sysmail',
        component: () => import('#/views/biz/sysmail/index.vue'),
        meta: {
          icon: 'lucide:mail-plus',
          title: '系统邮件',
        },
      },
      {
        name: 'BizShop',
        path: '/biz/shop',
        component: () => import('#/views/biz/shop/index.vue'),
        meta: {
          icon: 'lucide:store',
          title: '邮票商城',
        },
      },
      {
        name: 'BizStampItems',
        path: '/biz/stamp_items',
        component: () => import('#/views/biz/stamp_items/index.vue'),
        meta: {
          icon: 'lucide:list',
          title: '邮票列表',
        },
      },
      {
        name: 'BizCoin',
        path: '/biz/coin',
        component: () => import('#/views/biz/coin/index.vue'),
        meta: {
          icon: 'lucide:coins',
          title: '铜钱管理',
        },
      },
      {
        name: 'BizGold',
        path: '/biz/gold',
        redirect: '/biz/gold/overview',
        meta: {
          icon: 'lucide:trending-up',
          title: '黄金投资',
        },
        children: [
          {
            name: 'BizGoldOverview',
            path: '/biz/gold/overview',
            component: () => import('#/views/biz/gold/overview.vue'),
            meta: {
              icon: 'lucide:layout-dashboard',
              title: '投资面板',
            },
          },
          {
            name: 'BizGoldTrades',
            path: '/biz/gold/trades',
            component: () => import('#/views/biz/gold/trades.vue'),
            meta: {
              icon: 'lucide:receipt-text',
              title: '买入流水',
            },
          },
          {
            name: 'BizGoldPrices',
            path: '/biz/gold/prices',
            component: () => import('#/views/biz/gold/prices.vue'),
            meta: {
              icon: 'lucide:chart-line',
              title: '行情数据',
            },
          },
          {
            name: 'BizGoldSetting',
            path: '/biz/gold/setting',
            component: () => import('#/views/biz/gold/setting.vue'),
            meta: {
              icon: 'lucide:settings-2',
              title: '参数设置',
            },
          },
        ],
      },
      {
        name: 'BizOrder',
        path: '/biz/order',
        component: () => import('#/views/biz/order/index.vue'),
        meta: {
          icon: 'lucide:shopping-cart',
          title: '订单管理',
        },
      },
      {
        name: 'BizRedeem',
        path: '/biz/redeem',
        component: () => import('#/views/biz/redeem/index.vue'),
        meta: {
          icon: 'lucide:ticket',
          title: '兑换码',
        },
      },
      {
        name: 'BizFeedback',
        path: '/biz/feedback',
        component: () => import('#/views/biz/feedback/index.vue'),
        meta: {
          icon: 'lucide:message-square',
          title: '问题反馈',
        },
      },
      {
        name: 'BizMedal',
        path: '/biz/medal',
        component: () => import('#/views/biz/medal/index.vue'),
        meta: {
          icon: 'lucide:medal',
          title: '勋章管理',
        },
      },
    ],
  },
];

export default routes;
