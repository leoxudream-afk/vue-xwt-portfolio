# Vue XWT Portfolio — 新电脑 Git 上传操作手册

> 生成日期：2026-12-17  
> 更新日期：2026-12-21
> 适用场景：换电脑后，把本项目继续上传到同一个 GitHub 仓库。  
> 下次操作前，如果远程地址有变化，以 `git remote -v` 的结果为准。

---

## 0. 仓库信息

| 项目 | 值 |
|---|---|
| 远程仓库（SSH） | `git@github.com:leoxudream-afk/vue-xwt-portfolio.git` |
| 远程仓库（HTTPS） | `https://github.com/leoxudream-afk/vue-xwt-portfolio.git` |
| 生产分支 | `main` |
| Node 版本建议 | `22.18+` 或 `24.12+`（与 `netlify.toml` 一致） |

当前项目使用 Netlify 部署。向 `main` push 会触发生产部署，每次成功部署消耗 **15 credits**。如果账号 credits 用尽，部署会被 skipped，不会发布；额度恢复后，会部署恢复当时 `main` 的最新提交。

如果不准备上线，先推到分支：

```bash
git checkout -b next-update
git push -u origin next-update
```

---

## 1. 推荐方案：新电脑从零克隆仓库

这是最稳妥的方式，不会产生 Git 历史冲突。

### 1.1 选择认证方式

#### 方式 A：HTTPS（最简单）

直接克隆：

```bash
git clone https://github.com/leoxudream-afk/vue-xwt-portfolio.git
```

HTTPS push 时，用户名填 GitHub 用户名，密码填 **Personal Access Token**，不是账户登录密码。Token 需要有 `repo` 权限。

#### 方式 B：SSH（和当前这台电脑一致）

先在另一台电脑生成 SSH key：

```bash
ssh-keygen -t ed25519 -C "你的GitHub邮箱"
cat ~/.ssh/id_ed25519.pub
```

把输出的公钥复制到：

```text
GitHub → Settings → SSH and GPG keys → New SSH key
```

测试连接：

```bash
ssh -T git@github.com
```

看到类似下面的提示即成功：

```text
Hi xxx! You've successfully authenticated
```

然后克隆：

```bash
git clone git@github.com:leoxudream-afk/vue-xwt-portfolio.git
```

---

### 1.2 安装依赖

```bash
cd vue-xwt-portfolio
npm install
```

---

### 1.3 日常修改后上传

```bash
git status
git add .
git commit -m "feat: 说明这次改了什么"
git pull --rebase origin main
git push origin main
```

提交信息可以按需换成：

```bash
git commit -m "fix: 修复首页视频加载"
git commit -m "feat: 更新作品数据"
git commit -m "chore: 同步配置"
```

---

## 2. 如果另一台电脑已经有一份项目文件夹

### 2.1 最稳妥做法：克隆正式仓库，再复制改动

```bash
# 1. 把现有文件夹改名备份
mv vue-xwt-portfolio vue-xwt-portfolio-local-backup

# 2. 克隆正式仓库
git clone https://github.com/leoxudream-afk/vue-xwt-portfolio.git

# 3. 把备份里的改动复制到新仓库
# macOS / Linux 可用 rsync，排除 node_modules、dist、.git
rsync -av \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='.git' \
  vue-xwt-portfolio-local-backup/ vue-xwt-portfolio/

# 4. 检查、提交、上传
cd vue-xwt-portfolio
git status
git add .
git commit -m "feat: 同步另一台电脑的改动"
git pull --rebase origin main
git push origin main
```

Windows 没有 `rsync` 时，用文件管理器手动复制，务必排除：

```text
node_modules/
dist/
.git/
```

---

### 2.2 备用做法：直接在现有文件夹初始化 Git

```bash
cd /path/to/vue-xwt-portfolio

git init
git remote add origin https://github.com/leoxudream-afk/vue-xwt-portfolio.git
git fetch origin
git branch -M main

# 让当前分支对齐远程 main，但保留本地文件
git reset --mixed origin/main

git status
```

`git reset --mixed origin/main` 会重置 Git 索引到远程 `main`，但不会删除你本地的工作文件。确认 `git status` 后正常提交：

```bash
git add .
git commit -m "feat: 同步另一台电脑的改动"
git pull --rebase origin main
git push origin main
```

如果你确定要丢弃本地所有差异、完全使用远程版本，把 `--mixed` 换成 `--hard`：

```bash
git reset --hard origin/main
```

注意：`--hard` 会删除本地未提交改动。

---

## 3. push 被拒绝时怎么处理

如果看到类似：

```text
! [rejected] main -> main (fetch first)
```

说明远程有你本地没有的提交。先执行：

```bash
git pull --rebase origin main
```

如果没有冲突：

```bash
git push origin main
```

如果有冲突：

```bash
# 解决冲突文件中的内容
git add .
git rebase --continue
git push origin main
```

不要直接用：

```bash
git push -f
```

除非你明确知道要强制覆盖远程历史。

---

## 4. 提交前检查清单

上传前执行：

```bash
git status
git log -1 --oneline
git diff --check
npm run build
```

确认：

- 没有提交 `node_modules/`；
- 没有提交 `dist/`；
- 没有提交 `.env*.local`；
- 没有提交 `admin-auth.json`；
- 没有提交 `src/data/visits.json`；
- 没有提交密钥、Cookie、个人隐私文件；
- 本地构建通过。

这些已经被 `.gitignore` 忽略：

```text
node_modules
dist
.env*.local
admin-auth.json
src/data/visits.json
.codebuddy/
.DS_Store
```

当前项目没有超过 50MB 的待提交文件，正常不会触发 GitHub 单文件 100MB 限制。

---

## 5. Netlify 发布提醒

向 `main` push 后：

1. GitHub 端会立即更新；
2. Netlify 会尝试生产部署；
3. credits 充足时，成功部署扣 15 credits 并发布；
4. credits 用尽时，部署会被 skipped，线上不会更新；
5. 恢复额度后，下一次部署的是当时 `main` 的最新提交，不会逐个补发中间版本。

所以：

- 测试性改动不要直接 push `main`；
- 先推分支或用 Deploy Preview；
- 确认可发布后再合并到 `main`；
- 不要在额度不足时反复 Trigger deploy。

---

## 6. 最短命令速查

### 新电脑第一次

```bash
git clone https://github.com/leoxudream-afk/vue-xwt-portfolio.git
cd vue-xwt-portfolio
npm install
```

### 每次改完上传

```bash
git status
git add .
git commit -m "feat: 说明改动"
git pull --rebase origin main
git push origin main
```

### 暂时不发布，只备份代码

```bash
git checkout -b next-update
git add .
git commit -m "feat: 说明改动"
git push -u origin next-update
```

---

## 7. 换电脑完整迁移：Git 配置 + 本地数据

代码和素材已经在 Git 里，新电脑 `git clone` 即可拿到。需要单独迁移的是 **Git 登录身份** 和 **被 `.gitignore` 忽略的本地数据**。

### 7.1 Git 配置迁移

推荐在新电脑重新生成 SSH key，不要复制私钥。

```bash
ssh-keygen -t ed25519 -C "leoxudream-afk@users.noreply.github.com"
cat ~/.ssh/id_ed25519.pub
```

把公钥复制到：

```text
GitHub → Settings → SSH and GPG keys → New SSH key
```

测试连接：

```bash
ssh -T git@github.com
```

当前电脑的 SSH 公钥指纹：

```text
SHA256:Nt03xqonH4kl+Xnc+IwOrpeuYGlFqomEjEPByGSnk8U
```

旧电脑的全局 Git 配置只有代理：

```text
http.proxy=http://127.0.0.1:11119
https.proxy=http://127.0.0.1:11119
```

**不要复制这个代理配置**，新电脑一般不需要，反而可能导致网络失败。

克隆后设置本仓库提交身份：

```bash
git clone git@github.com:leoxudream-afk/vue-xwt-portfolio.git
cd vue-xwt-portfolio
git config user.name "leoxudream-afk"
git config user.email "leoxudream-afk@users.noreply.github.com"
```

### 7.2 需要单独复制的本地数据

| 文件 / 目录 | 作用 | 是否必须 |
|---|---|---|
| `admin-auth.json` | 后台登录密码和密钥 | 建议复制；不复制会恢复默认密码 `admin123` |
| `src/data/visits.json` | 本地浏览量统计 | 可选；线上统计走 Netlify 函数 |
| `.codebuddy/` | CodeBuddy 项目配置 | 建议复制 |
| `.workbuddy/` | WorkBuddy 项目记忆 | 建议复制 |
| `.env` / `.env.local` | 环境变量 | 当前项目里没有；以后新增要单独安全复制 |

不需要复制：

```text
node_modules/
dist/
```

它们可以重新安装和构建。

复制示例：

```bash
scp admin-auth.json src/data/visits.json 用户名@新电脑IP:/目标路径/vue-xwt-portfolio/
```

设置权限：

```bash
chmod 600 admin-auth.json
```

### 7.3 新电脑启动流程

```bash
cd vue-xwt-portfolio
npm ci
npm run dev -- --host 0.0.0.0
```

如果启动时报：

```text
Cannot find native binding
```

先试：

```bash
npm install
```

如果仍不行，且新电脑也是 macOS x64，可手动补齐：

```bash
npm pack @rolldown/binding-darwin-x64@1.2.13 --pack-destination /tmp
mkdir -p node_modules/@rolldown/binding-darwin-x64
tar -xzf /tmp/rolldown-binding-darwin-x64-1.2.13.tgz \
  -C node_modules/@rolldown/binding-darwin-x64 --strip-components=1
```

然后重新启动：

```bash
npm run dev -- --host 0.0.0.0
```

### 7.4 迁移后验证

```bash
git remote -v
git status --short --branch
git log -1 --oneline
```

期望看到：

```text
origin  git@github.com:leoxudream-afk/vue-xwt-portfolio.git (fetch)
origin  git@github.com:leoxudream-afk/vue-xwt-portfolio.git (push)
```

本地与远端同步：

```text
HEAD = origin/main
```

打开：

```text
http://localhost:5173/
http://localhost:5173/admin.html
```

后台能正常登录，说明 `admin-auth.json` 迁移成功。
