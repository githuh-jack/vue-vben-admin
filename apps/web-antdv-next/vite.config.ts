import { defineConfig } from '@vben/vite-config';

export default defineConfig(async ({ mode }) => {
  if (mode === 'production' && !process.env.VITE_APP_STORE_SECURE_KEY) {
    throw new Error('生产构建必须配置 VITE_APP_STORE_SECURE_KEY');
  }
  return {
    application: {},
    vite: {
      server: {
        proxy: {
          '/api': {
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api/, ''),
            // 后端auth单体服务地址（不使用网关）
            target: 'http://localhost:9200',
            ws: true,
          },
          // 相对路径图片资源(/biz/upload/image/**、/biz/avatar/** 等)直接代理到后端
          '/biz/avatar': {
            changeOrigin: true,
            target: 'http://localhost:9200',
          },
          '/biz/upload/image': {
            changeOrigin: true,
            target: 'http://localhost:9200',
          },
          // OA 文档/合同附件
          '/upload/file': {
            changeOrigin: true,
            target: 'http://localhost:9200',
          },
        },
      },
    },
  };
});
