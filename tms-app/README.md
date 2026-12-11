# TMS App（司机端）

基于 **Expo + React Native** 的 TMS 司机端前端，后端接口后续接入。

## 技术栈

- Expo SDK 58 / React Native 0.88 / React 19
- React Navigation（Native Stack + Bottom Tabs）
- Zustand + AsyncStorage
- expo-linear-gradient / expo-image / Reanimated

## 快速开始

```bash
pnpm install
pnpm start
```

然后按终端提示用 Expo Go 扫码，或运行：

```bash
pnpm android
pnpm ios
```

## 目录结构

```
src/
  api/          # 业务接口（login / register 等）
  components/   # 可复用 UI
  constants/    # 常量
  interface/    # 按模块划分的类型定义
  navigation/   # 路由
  screens/      # 页面（引导 / 登录 / Tab）
  store/        # 轻量状态
  theme/        # 设计 token
  utils/        # 工具（http / token / toast / crypto）
```

## 已实现页面

1. 引导页（可滑动 / 跳过）
2. 登录页 / 注册页（已对接后端 `/api/login`、`/api/register`）
3. 主页 Tab：首页 / 运单 / 消息 / 我的

## 后端联调

1. 启动后端（默认 `http://localhost:8080`，context-path `/api`）
2. 复制 `.env.example` 为 `.env`，按运行环境修改 `EXPO_PUBLIC_API_URL`
3. `application.yml` 中需 `tms.registerUser: true`（已开启）
4. 登录/注册密码会按与 Web 端相同规则 AES 加密后提交
5. 注册分身份：
   - **社会司机**：写 `sys_user` + 新建 `tms_driver`（`driver_type=social`，无承运商）
   - **公司司机**：写 `sys_user`，按手机号绑定已有公司司机档案（需后台先录入）
6. 库表变更请执行 `sql/patch_driver_user_bind.sql`（增加 `user_id` / `driver_type`）

## HTTP 拦截器

封装在 `src/utils/http`，用法接近 axios：

```ts
import { http } from '@/utils/http';

// 请求拦截
http.interceptors.request.use((config) => {
  // 改 headers / url 等
  return config;
});

// 响应拦截
http.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
);

await http.get('/userInfo');
await http.post('/login', data, { auth: false });
```

默认已注册：自动带 Token、解包 `{ code, data, msg }`、401 清会话。

## 性能相关约定

- Tab `lazy` + `freezeOnBlur`，降低后台页开销
- 列表统一 `FlatList`：`initialNumToRender` / `windowSize` / `removeClippedSubviews` / `getItemLayout`
- 列表行组件 `memo`，Zustand 按 selector 订阅
- 图片优先使用 `expo-image`（后续接入真实资源）
