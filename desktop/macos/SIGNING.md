# Attune 的本机签名

在同一台 Mac 上保留本机签名，有助于 macOS 在升级后沿用「文件和文件夹」授权。首次从临时签名切换时，系统可能再询问一次。请从 Attune 菜单「检查更新」升级，或使用本机的打包脚本。直接把公开 DMG 里的应用拖到原位置会绕过本机签名流程。

## 首次配置

仅在选择启用本机签名的 Mac 上运行一次。命令从仓库根目录执行。

```sh
bash desktop/macos/setup_local_signing.sh
bash desktop/macos/build_macos.sh
```

- 证书名为 `Attune Local Code Signing`。登录钥匙串保存不可导出的私钥，预授权的签名工具为 `/usr/bin/codesign`。脚本不会添加系统信任、修改隐私数据库或向发布服务器上传密钥。
- `~/Library/Application Support/Attune/Signing/local.sha1` 保存公开的证书指纹，用于选择同一把钥匙。保留该文件和钥匙串中的对应身份。若配置意外丢失，请先对照已安装应用的签名要求和钥匙串中原证书的指纹，确认一致再恢复。换用新密钥可能触发新的授权。
- 未配置的构建机及 CI 使用临时签名。个人签名适用于本机，公开分发的 Developer ID 签名与公证需要单独配置。

## 更新校验

应用先从指定仓库的 GitHub Releases API 获取正式版本及其 DMG 的 SHA-256，验证下载内容后才挂载。安装前还会核对 bundle ID、目标版本和签名。当前安装使用本机固定签名时，更新器验证当前安装的身份，再使用相同证书签署通过校验的临时签名版本，先签后端、再签主程序。新旧版本必须相互满足原有的签名要求。无法核实时保留现有安装。

如果曾用公开版覆盖本机签名版，旧版更新程序可能把保存的指纹误当成当前安装的身份，报 `test-requirement` 错误。4.3.0 起会分别检查主程序和后端的实际签名。两者均为公开版临时签名时，更新器保留这种签名类型，不调用钥匙串中的私钥。仍在使用旧版公开包时，可以手动安装一次官方 DMG。需要恢复本机签名时，请保留原指纹和私钥，使用本机打包脚本。若两处签名类型不一致或原证书不可用，请先检查安装来源和证书。

以下命令只检查签名，不触碰网络曲库。升级前后对比两条 `designated` 要求，主程序和后端各自的标识及证书指纹应保持一致。构建内容变更后，CDHash 可以不同。

```sh
app="$HOME/Applications/Attune.app"
for binary in "$app" "$app/Contents/Resources/backend/attune-backend"; do
  /usr/bin/codesign --verify --deep --strict "$binary"
  /usr/bin/codesign --display -r- "$binary"
done
python3 scripts/check_mac_signing.py
```

参考 [Apple 代码签名与身份要求](https://developer.apple.com/documentation/technotes/tn3127-inside-code-signing-requirements)、[Apple 文件系统权限说明](https://developer.apple.com/forums/thread/678819) 和 [GitHub Releases API](https://docs.github.com/en/rest/releases/releases)。
