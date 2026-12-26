#!/usr/bin/env bash
# ============================================================================
# Attune (知音) — 一键发布到 GitHub 并触发全平台自动构建 (macOS/Win/Linux/Android)
# ============================================================================
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

OWNER="FuerYang0624"
REPO_NAME="Attune"
REMOTE_URL="https://github.com/${OWNER}/${REPO_NAME}.git"
DEFAULT_TAG="$(python3 -c 'import json; print(json.load(open("version.json"))["tag"])')"
TAG="${1:-$DEFAULT_TAG}"

echo "=================================================="
echo "  Attune (知音) · 一键发布至 GitHub (${OWNER}/${REPO_NAME})"
echo "=================================================="
echo ""

git remote set-url origin "$REMOTE_URL" 2>/dev/null || git remote add origin "$REMOTE_URL"

# 1. Check whether the repository exists on GitHub
if ! GIT_TERMINAL_PROMPT=0 git ls-remote "https://github.com/${OWNER}/${REPO_NAME}.git" HEAD >/dev/null 2>&1; then
  echo "检测到 GitHub 账号 ${OWNER} 下尚未创建 ${REPO_NAME} 仓库。"
  echo "正在为你打开 GitHub 新建仓库页面（直接点击绿色 Create repository 即可，无需勾选 README）："
  open "https://github.com/new?name=${REPO_NAME}&description=Attune%20(%E7%9F%A5%E9%9F%B3)%20-%20Attune%3A%20music%20that%20understands%20you."
  echo ""
  read -r -p "在浏览器点击 Create repository 后，按回车继续推送代码与触发全平台打包..."
fi

# 2. Commit any uncommitted local edits
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  git commit -m "chore: update Attune workspace before release ${TAG}"
fi

# 3. Push main branch & release tag
echo ""
echo "正在推送 main 分支到 ${REMOTE_URL} ..."
git push -u origin main

if ! git rev-parse "$TAG" >/dev/null 2>&1; then
  git tag -a "$TAG" -m "Attune ${TAG} multi-platform release"
fi
echo "正在推送发布标签 ${TAG}（将自动触发 GitHub Actions 编译 macOS / Windows / Linux / Android 安装包）..."
git push origin "$TAG"

echo ""
echo "发布成功！"
echo "仓库主页：https://github.com/${OWNER}/${REPO_NAME}"
echo "自动构建进度：https://github.com/${OWNER}/${REPO_NAME}/actions"
echo "全平台下载页：https://github.com/${OWNER}/${REPO_NAME}/releases"
open "https://github.com/${OWNER}/${REPO_NAME}/actions"
