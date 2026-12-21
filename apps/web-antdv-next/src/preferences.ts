import { defineOverridesPreferences } from '@vben/preferences';

/**
 * @description 项目配置文件
 * 只需要覆盖项目中的一部分配置，不需要的配置不用覆盖，会自动使用默认配置
 * !!! 更改配置后请清空缓存，否则可能不生效
 */
export const overridesPreferences = defineOverridesPreferences({
  // overrides
  app: {
    name: import.meta.env.VITE_APP_TITLE,
    // 界面与组件内置文案(弹窗确定/取消等)默认中文
    locale: 'zh-CN',
    // 使用后端接口返回菜单数据
    accessMode: 'backend',
    // 登录后默认落地页（vben 默认的 /analytics 在 backend 菜单模式下未注册，会 404）
    defaultHomePath: '/dashboard/analytics',
  },
});
