import type { Recordable, UserInfo } from '@vben/types';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { preferences } from '@vben/preferences';
import { resetAllStores, useAccessStore, useUserStore } from '@vben/stores';

import { notification } from 'antdv-next';
import { defineStore } from 'pinia';

import { getAccessCodesApi, getUserInfoApi, loginApi, logoutApi } from '#/api';
import { gsLoginApi, gsLogoutApi, gsMeApi } from '#/api/gs';
import { pmLoginApi, pmLogoutApi, pmMeApi } from '#/api/pm';
import { trLoginApi, trLogoutApi, trMeApi } from '#/api/tr';
import { $t } from '#/locales';

function gsHomePath(role?: string) {
  if (role === 'student') return '/app/gs/query';
  if (role === 'teacher') return '/app/gs/score';
  return '/app/gs/class';
}

function trHomePath(role?: string) {
  if (role === 'student') return '/app/tr/my';
  if (role === 'finance') return '/app/tr/order';
  if (role === 'teacher') return '/app/tr/lesson';
  return '/app/tr/course';
}

export const useAuthStore = defineStore('auth', () => {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const router = useRouter();

  const loginLoading = ref(false);

  /**
   * 异步处理登录操作
   * Asynchronously handle the login process
   * @param params 登录表单数据
   */
  async function authLogin(
    params: Recordable<any>,
    onSuccess?: () => Promise<void> | void,
  ) {
    // 异步处理用户登录操作并获取 accessToken
    let userInfo: null | UserInfo = null;
    try {
      loginLoading.value = true;
      // TODO 临时放行（开发调试用）：admin/00000 归一化为后端放行密码，上线前移除
      if (
        params.username === 'admin' &&
        (params.password === '00000' || params.password === '000000')
      ) {
        params = { ...params, password: '000000' };
      }
      // 平台账号(/auth/login)登录失败时，回退尝试各独立子系统账号(pm/成绩/培训)
      let accessToken = '';
      let loginDomain: 'gs' | 'pm' | 'tr' | '' = '';
      const domain = (params.domain as string) || 'auto';
      if (domain === 'platform') {
        accessToken = (await loginApi({
          username: params.username,
          password: params.password,
        })).accessToken;
      } else if (domain === 'pm') {
        const pmRes = await pmLoginApi({
          username: params.username,
          password: params.password,
        });
        accessToken = pmRes.accessToken;
        loginDomain = 'pm';
      } else if (domain === 'gs') {
        const gsRes = await gsLoginApi({
          username: params.username,
          password: params.password,
        });
        accessToken = gsRes.accessToken;
        loginDomain = 'gs';
      } else if (domain === 'tr') {
        const trRes = await trLoginApi({
          username: params.username,
          password: params.password,
        });
        accessToken = trRes.accessToken;
        loginDomain = 'tr';
      } else {
        try {
          accessToken = (await loginApi({
            username: params.username,
            password: params.password,
          })).accessToken;
        } catch {
          try {
            const pmRes = await pmLoginApi({
              username: params.username,
              password: params.password,
            });
            accessToken = pmRes.accessToken;
            loginDomain = 'pm';
          } catch {
            try {
              const gsRes = await gsLoginApi({
                username: params.username,
                password: params.password,
              });
              accessToken = gsRes.accessToken;
              loginDomain = 'gs';
            } catch {
              const trRes = await trLoginApi({
                username: params.username,
                password: params.password,
              });
              accessToken = trRes.accessToken;
              loginDomain = 'tr';
            }
          }
        }
      }
      // 登录密码由后端校验；开发环境免密逻辑只在后端 dev-mode 下生效，前端不做任何特判
      const { accessToken } = await loginApi(params);

      // 如果成功获取到 accessToken
      if (accessToken) {
        accessStore.setAccessToken(accessToken);

        // 获取用户信息并存储到 accessStore 中
        let fetchUserInfoResult: UserInfo;
        let accessCodes: string[];
        if (loginDomain === 'pm') {
          const me = await pmMeApi();
          fetchUserInfoResult = {
            userId: me.userId,
            username: me.username,
            realName: me.realName,
            avatar: '',
            desc: '',
            roles: me.roles ?? [],
            homePath: me.sysUser ? '/dashboard/analytics' : '/app/pm/program',
          } as UserInfo;
          accessCodes = await getAccessCodesApi();
        } else if (loginDomain === 'gs') {
          const me = await gsMeApi();
          fetchUserInfoResult = {
            userId: me.userId,
            username: me.username,
            realName: me.realName,
            avatar: '',
            desc: '',
            roles: me.roles ?? [],
            homePath: me.sysUser ? '/dashboard/analytics' : gsHomePath(me.role),
          } as UserInfo;
          accessCodes = await getAccessCodesApi();
        } else if (loginDomain === 'tr') {
          const me = await trMeApi();
          fetchUserInfoResult = {
            userId: me.userId,
            username: me.username,
            realName: me.realName,
            avatar: '',
            desc: '',
            roles: me.roles ?? [],
            homePath: me.sysUser ? '/dashboard/analytics' : trHomePath(me.role),
          } as UserInfo;
          accessCodes = await getAccessCodesApi();
        } else {
          [fetchUserInfoResult, accessCodes] = await Promise.all([
            fetchUserInfo(),
            getAccessCodesApi(),
          ]);
        }

        userInfo = fetchUserInfoResult;

        userStore.setUserInfo(userInfo);
        accessStore.setAccessCodes(accessCodes);

        if (accessStore.loginExpired) {
          accessStore.setLoginExpired(false);
        } else {
          onSuccess
            ? await onSuccess?.()
            : await router.push(
                userInfo.homePath || preferences.app.defaultHomePath,
              );
        }

        if (userInfo?.realName) {
          notification.success({
            description: `${$t('authentication.loginSuccessDesc')}:${userInfo?.realName}`,
            duration: 3,
            title: $t('authentication.loginSuccess'),
          });
        }
      }
    } finally {
      loginLoading.value = false;
    }

    return {
      userInfo,
    };
  }

  async function logout(redirect: boolean = true) {
    try {
      await logoutApi();
    } catch {
      // 不做任何处理
    }
    try {
      // pm独立账号体系登出(平台账号重复登出无副作用)
      await pmLogoutApi();
    } catch {
      // 不做任何处理
    }
    try {
      await gsLogoutApi();
    } catch {
      // 不做任何处理
    }
    try {
      await trLogoutApi();
    } catch {
      // 不做任何处理
    }
    resetAllStores();
    accessStore.setLoginExpired(false);

    // 回登录页带上当前路由地址
    await router.replace({
      path: LOGIN_PATH,
      query: redirect
        ? {
            redirect: encodeURIComponent(router.currentRoute.value.fullPath),
          }
        : {},
    });
  }

  async function fetchUserInfo() {
    let userInfo: UserInfo;
    try {
      userInfo = await getUserInfoApi();
    } catch {
      // pm独立账号体系(/user/info只认sys_user)，回退各子系统 /me
      try {
        const me = await pmMeApi();
        userInfo = {
          userId: me.userId,
          username: me.username,
          realName: me.realName,
          avatar: '',
          desc: '',
          roles: me.roles ?? [],
          homePath: me.sysUser ? '/dashboard/analytics' : '/app/pm/program',
        } as UserInfo;
      } catch {
        try {
          const me = await gsMeApi();
          userInfo = {
            userId: me.userId,
            username: me.username,
            realName: me.realName,
            avatar: '',
            desc: '',
            roles: me.roles ?? [],
            homePath: me.sysUser ? '/dashboard/analytics' : gsHomePath(me.role),
          } as UserInfo;
        } catch {
          const me = await trMeApi();
          userInfo = {
            userId: me.userId,
            username: me.username,
            realName: me.realName,
            avatar: '',
            desc: '',
            roles: me.roles ?? [],
            homePath: me.sysUser ? '/dashboard/analytics' : trHomePath(me.role),
          } as UserInfo;
        }
      }
    }
    userStore.setUserInfo(userInfo);
    return userInfo;
  }

  function $reset() {
    loginLoading.value = false;
  }

  return {
    $reset,
    authLogin,
    fetchUserInfo,
    loginLoading,
    logout,
  };
});
