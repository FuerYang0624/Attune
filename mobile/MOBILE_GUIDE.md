# Attune · 知音 移动端指南 (iOS & Android Mobile Guide)

## 1. 最快捷：原生级全屏 PWA（iOS & Android 均适用，零证书零签名）
1. 在 Mac / PC 上以局域网模式启动 Attune：
   ```bash
   python run.py --lan
   ```
2. 在电脑端打开 `偏好设置 → 跨端同步`，查看你的局域网地址（例如 `http://192.168.1.10:5050`）。
3. **iPhone / iPad (iOS)**：用 Safari 打开该地址 → 点击底部分享按钮 → 选择 **「添加到主屏幕」**，即可获得独立图标与全屏无地址栏的原生 App 体验，支持后台播放与锁屏控制。
4. **Android**：用 Chrome / Edge 打开该地址 → 菜单选择 **「安装应用」** 或 **「添加到主屏幕」**。

## 2. Android 原生 APK 安装包
- 每次仓库发布新版本（push `v*` tag），GitHub Actions 会自动使用 Capacitor 构建 `Attune-Android.apk` 并上传到 **GitHub Releases**。
- 也可本地构建：
  ```bash
  cd mobile
  npm install
  npx cap add android
  npm run build:android
  ```

## 3. iOS Xcode 侧载（个人免费 Apple ID 可用）
```bash
cd mobile
npm install
npx cap add ios
npx cap sync ios
npx cap open ios   # 在 Xcode 中连接 iPhone 选择自己的 Apple ID 直接运行安装
```

## 4. 可选：Supabase 云同步建表 SQL
若希望使用自己的免费 Supabase 账号登录同步，在 Supabase SQL Editor 执行一次：
```sql
create table if not exists public.attune_sync (
  user_id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);
alter table public.attune_sync enable row level security;
create policy "Users manage own sync" on public.attune_sync
  for all using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);
```
