# 格物 · 物理知识点题库

一个部署在 Cloudflare Workers 上的物理知识点题库应用：落地页、登录注册（必须勾选同意隐私政策与服务条款）、学生刷题、管理员后台，数据分别存放在 D1 / KV / R2。

- 技术栈：Cloudflare Workers + Hono（API）+ D1（数据）+ KV（会话）+ R2（图片资源）+ Vite + React 19 + Tailwind CSS v4
- 设计语言：实验室仪器面板 · 暗黑科技，单一电光青强调色，全直角体系，数字与公式使用 Geist Mono
- 双主题：暗黑（默认，强调色 `#3ee6c4`）/ 浅色（强调色 `#0a7f6c`），右上角太阳 / 月亮按钮切换，选择记在 localStorage（`gewu-theme`），首屏无闪烁
- 服务联系邮箱：soralabe@foxmail.com（已展示在落地页页脚、隐私政策、服务条款）

---

## 一、功能一览

| 模块 | 说明 |
| --- | --- |
| 落地页 `/` | 非对称 Hero（抛体运动实时画布）、Bento 功能区、知识点地图、三步使用说明、页脚（隐私政策 / 服务条款 / 管理员入口） |
| 浅色 / 暗黑主题 | 落地页、登录注册、刷题、后台、法务页均有两套配色；顶栏太阳 / 月亮按钮切换；通过 `<html data-theme>` + CSS 变量实现，`index.html` 内联脚本在首屏前应用已存主题 |
| 登录 `/login` | 账号（用户名或邮箱）+ 密码；**未勾选「我已阅读并同意《隐私政策》与《服务条款》」时登录按钮禁用**，服务端同样校验 |
| 注册 `/register` | 用户名 3-20 位、邮箱、密码 ≥ 8 位；同样必须勾选同意才能注册；注册即登录 |
| 隐私政策 `/privacy` | 收集哪些信息、用途、D1/KV/R2 存储说明、Cookie 说明、用户权利等 |
| 服务条款 `/terms` | 服务说明、账号规范、使用规范、免责等 |
| 学生刷题 `/app` | 左侧知识点列表（含作答进度条），右侧题目卡片：单选 / 多选 / 判断，提交后即时判分、高亮正误、显示解析；每轮结束给出正确率 |
| 错题本 `/app` → 错题本 | 答错的题自动进入错题本（累计错误次数）；可「重做全部错题」，重做答对后自动移出，也可手动移出或收藏 |
| 收藏 `/app` → 收藏 | 刷题时点题目右上角「收藏」加入收藏夹，收藏页可随时回看题目与解析、取消收藏 |
| 导出答题记录 `/app` → 导出答题记录 | 一键下载 CSV（含 BOM，Excel 直接打开）：时间、知识点、题型、题目、我的选择、正确答案、结果 |
| 管理员后台 `/admin` | 概览统计、用户管理（查看注册信息 / 重置密码 / 停用启用 / 删除）、知识点卡片增删改、题库增删改（含选项与答案设置）、R2 图片资源上传与删除 |
| 个人 | 修改密码（学生与管理员均可），修改后旧会话失效并换发新会话 |

### 默认账号（来自 `db/seed.sql`）

| 角色 | 用户名 | 密码 |
| --- | --- | --- |
| 管理员 | `admin` | `Gewu@2026` |
| 演示学生 | `student` | `Physics@2026` |

> 部署到公网前，请先登录 `admin`，在右上角「修改密码」中改掉默认密码；演示账号 `student` 可自行在后台删除。

### 种子题库

10 个高中物理知识点（力学 / 电磁学 / 振动与波 / 近代物理），共 28 道题，每题带解析。可在后台继续增删改。

---

## 二、目录结构

```
gewu-physics/
├─ wrangler.toml          # Workers 配置：D1 / KV / R2 / 静态资源绑定
├─ vite.config.ts         # Vite + React + Tailwind v4
├─ index.html
├─ db/
│  ├─ schema.sql          # D1 建表语句
│  └─ seed.sql            # 管理员、演示账号、知识点与题目种子数据
├─ public/favicon.svg     # 项目图标（原子轨道 + 电光青）
└─ src/
   ├─ worker/             # Cloudflare Worker 后端（Hono）
   │  ├─ index.ts         # 入口：API 路由 + 静态资源回退
   │  ├─ types.ts
   │  ├─ lib/crypto.ts    # PBKDF2-SHA256 密码哈希
   │  ├─ lib/session.ts   # KV 会话 + requireAuth / requireAdmin 中间件
   │  └─ routes/
   │     ├─ auth.ts       # 注册 / 登录 / 退出 / me / 改密码
   │     ├─ study.ts      # 知识点、题目、作答记录、统计
   │     └─ admin.ts      # 用户、知识点、题库、R2 资源
   └─ client/             # 前端（React）
      ├─ App.tsx          # 路由与权限守卫
      ├─ pages/           # Landing / Login / Register / Practice / Admin / Privacy / Terms
      ├─ components/      # Logo、PhysicsCanvas、ChangePassword、LegalPage
      └─ lib/             # api 封装、登录态 Context
```

---

## 三、本地运行（不需要 Cloudflare 账号）

`wrangler dev` 会在本地模拟 D1 / KV / R2。

```bash
npm install

# 1. 初始化本地数据库（建表 + 导入种子数据）
npm run db:local

# 2. 构建前端
npm run build

# 3. 启动（默认 http://127.0.0.1:8787）
npm run preview
```

打开 `http://127.0.0.1:8787` 即可看到落地页，用上面的默认账号登录。

> 本地数据保存在 `.wrangler/state` 下（已 gitignore）。想重置本地数据：删除 `.wrangler` 目录后重新执行 `npm run db:local`。

---

## 四、推送到 GitHub

仓库已经 `git init` 并完成首次提交，你只需要：

```bash
# 在 GitHub 网页上新建一个空仓库（不要勾选 README / .gitignore），例如 gewu-physics

cd gewu-physics
git branch -M main
git remote add origin https://github.com/<你的用户名>/gewu-physics.git
git push -u origin main
```

如果本机还没配置 Git 身份或凭据，先执行：

```bash
git config --global user.name "你的名字"
git config --global user.email "你的邮箱"
```

---

## 五、部署到 Cloudflare

### 1. 登录 wrangler

```bash
npx wrangler login
```

### 2. 创建 D1 数据库、KV 命名空间、R2 存储桶

```bash
npx wrangler d1 create gewu-db
npx wrangler kv namespace create SESSIONS
npx wrangler r2 bucket create gewu-assets
```

把输出里的 ID 填进 `wrangler.toml`：

```toml
[[d1_databases]]
binding = "DB"
database_name = "gewu-db"
database_id = "上一步返回的 database_id"   # 替换 REPLACE_WITH_D1_DATABASE_ID

[[kv_namespaces]]
binding = "SESSIONS"
id = "上一步返回的 id"                       # 替换 REPLACE_WITH_KV_NAMESPACE_ID

[[r2_buckets]]
binding = "BUCKET"
bucket_name = "gewu-assets"
```

> 绑定变量名必须保持 `DB`、`SESSIONS`、`BUCKET` 不变，否则后端读不到。

### 3. 初始化线上数据库

```bash
npm run db:remote
```

（等价于依次执行 `wrangler d1 execute gewu-db --remote --file=./db/schema.sql` 和 `--file=./db/seed.sql`）

### 4. 构建并部署

```bash
npm run deploy
```

等价于 `vite build && wrangler deploy`。成功后终端会输出 `https://gewu-physics.<你的子域>.workers.dev`。

> 如果数据库是在「错题本 / 收藏」功能之前创建的（已经执行过旧版 schema.sql），再执行一次迁移：
>
> ```bash
> npx wrangler d1 execute gewu-db --remote --file=./db/migrate-002.sql   # 线上
> npx wrangler d1 execute gewu-db --local  --file=./db/migrate-002.sql   # 本地
> ```
>
> 全新部署直接执行 `npm run db:remote` / `npm run db:local` 即可（schema.sql 已包含这些表）。

### 5. 首次登录后

1. 打开部署后的地址，用 `admin / Gewu@2026` 登录（记得勾选同意条款）。
2. 右上角「修改密码」改掉默认管理员密码。
3. 需要的话，在后台「用户」里删除演示账号 `student`。
4. 可选：在 Cloudflare 控制台 → Workers & Pages → 你的 Worker → Settings → Domains & Routes 绑定自定义域名。

### 以后更新代码

```bash
git add -A && git commit -m "..." && git push
npm run deploy
```

（想自动部署，可以在 GitHub 仓库设置 Secrets `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`，再加一个 `cloudflare/wrangler-action` 的 workflow；本仓库未预置，需要时再加。）

---

## 六、数据模型（D1）

| 表 | 主要字段 | 说明 |
| --- | --- | --- |
| `users` | username、email、password_hash、role、status、agreed_terms、agreed_at、created_at、last_login_at | `role`：user / admin；`status`：active / disabled |
| `knowledge_points` | name、chapter、summary、formula、sort_order | 知识点卡片 |
| `questions` | kp_id、type(single/multiple/judge)、stem、options(JSON)、answer(JSON 索引数组)、explanation、difficulty | 题目 |
| `practice_logs` | user_id、question_id、correct、selected、created_at | 每次作答记录（含所选选项），用于统计与 CSV 导出 |
| `wrong_book` | user_id、question_id、wrong_count、resolved、last_wrong_at | 错题本：答错写入/累计；答对后 `resolved=1`（不再出现在错题本） |
| `favorites` | user_id、question_id、created_at | 收藏夹 |
| `assets` | key、name、mime、size、uploaded_by、created_at | R2 文件元信息 |

## 七、API 一览

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | 公开 | 注册（`agree: true` 必填） |
| POST | `/api/auth/login` | 公开 | 登录（`agree: true` 必填） |
| POST | `/api/auth/logout` | 公开 | 退出 |
| GET | `/api/auth/me` | 公开 | 当前登录用户 |
| PATCH | `/api/auth/password` | 登录 | 修改自己的密码 |
| GET | `/api/public/overview` | 公开 | 落地页数据（知识点、题目数） |
| GET | `/api/knowledge-points` | 登录 | 知识点 + 个人作答进度 |
| GET | `/api/questions?kp=1` | 登录 | 按知识点取题（含答案与解析） |
| POST | `/api/practice` | 登录 | 提交一条作答记录 |
| GET | `/api/stats` | 登录 | 个人汇总统计（含错题数、收藏数） |
| GET | `/api/wrong-book` | 登录 | 错题本（`?all=1` 可包含已掌握的题） |
| DELETE | `/api/wrong-book/:questionId` | 登录 | 从错题本移除 |
| GET | `/api/favorites` | 登录 | 收藏列表 |
| POST | `/api/favorites/:questionId` | 登录 | 收藏 / 取消收藏（切换） |
| GET | `/api/practice/export` | 登录 | 导出个人答题记录 CSV |
| GET | `/api/admin/overview` | 管理员 | 后台概览 |
| GET | `/api/admin/users` | 管理员 | 用户列表（`?q=` 搜索） |
| PATCH | `/api/admin/users/:id/status` | 管理员 | 启用 / 停用 |
| POST | `/api/admin/users/:id/password` | 管理员 | 重置任意用户密码 |
| DELETE | `/api/admin/users/:id` | 管理员 | 删除普通用户 |
| GET/POST/PATCH/DELETE | `/api/admin/knowledge-points[/:id]` | 管理员 | 知识点卡片 CRUD |
| GET/POST/PATCH/DELETE | `/api/admin/questions[/:id]` | 管理员 | 题库 CRUD |
| POST/GET/DELETE | `/api/admin/assets[/:id]` | 管理员 | R2 图片上传 / 列表 / 删除（≤5MB，仅图片） |
| GET | `/api/files/*` | 公开 | 读取 R2 文件 |

## 八、安全说明

- 密码使用 PBKDF2-SHA256（10 万次迭代 + 16 字节随机盐）哈希存储，不保存明文。
- 会话令牌为 32 字节随机数，存于 KV（30 天过期），通过 `HttpOnly`、`SameSite=Lax` Cookie 传递；HTTPS 下自动加 `Secure`。
- 修改密码后会删除旧会话并换发新会话。
- 管理员接口统一经过 `requireAdmin` 中间件；被停用的账号无法登录和调用接口。
- 所有 SQL 使用 D1 预处理语句参数绑定，防止注入。
- 生产环境建议把 `wrangler.toml` 中的占位 ID 换成真实 ID，并在 Cloudflare 开启 Access / WAF 等按需加固。
