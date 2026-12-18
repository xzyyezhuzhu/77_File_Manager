# 77 File Manager

[English](README.md) · [下载 1.0.4](https://github.com/xzyyezhuzhu/77_File_Manager/releases/tag/1.0.4)

为 macOS 和 Windows 上的 Obsidian 设计的双栏文件管理器。左栏保留一级目录与根目录文件，右栏逐层展开。打开笔记时，目录仍留在原位。

## 安装

需要 Obsidian 桌面版 1.15.1 或更高版本。在「设置 → 第三方插件 → 浏览」搜索 **77 File Manager**，点击「安装」并启用，然后点击左侧的文件夹按钮打开。

### 手动安装

1. 从同一个 Release 下载 `main.js`、`manifest.json` 和 `styles.css`。
2. 将三个文件放进笔记库的 `.obsidian/plugins/zhuzhu/` 目录。
3. 重启 Obsidian，在「设置 → 第三方插件」中启用 **77 File Manager**。

## 常用操作

- **图标**。按中英文目录名称推荐，也可以右键自选 SVG，或切换成彩色笔记本。自备 SVG 放入插件目录下的 icons 文件夹。文件图标按扩展名统一设置，可同步至标签页。
- **排序和移动**。拖到横线处调整显示顺序，拖到高亮文件夹会实际移动文件。左栏一级目录也可以接收文件。批量整理前请备份。
- **复制和剪切**。在插件内使用右键菜单，或按 Cmd/Ctrl 配合 C、X、V。按 Esc 取消剪切。重名副本会自动编号，移动遇到重名会停止。
- **搜索与编辑**。搜索当前目录及子目录，按名称、类型、时间、大小或自定义顺序排列。高级设置支持添加纯文本后缀、自动保存和华为 VRP 高亮。
- **系统集成**。支持 VS Code、系统默认应用和关闭时最小化。macOS 通过 osascript 查询 AppKit，Windows 使用 PowerShell 和 Electron 查询应用图标。外部文件可能运行程序，请只打开可信文件。栏宽和外部打开确认偏好按设备保存。

图标库可离线使用，无需额外社区插件。原创代码使用 [MIT 许可证](LICENSE)，第三方组件请参阅 [NOTICE.txt](NOTICE.txt) 和 [LICENSE-VRP.txt](LICENSE-VRP.txt)。

### 从预览版迁移

如果原目录名是 `77-file-manager`，请先退出 Obsidian，将目录改名为 `zhuzhu`，再替换三个文件。保留原有的 `data.json`，重启后重新启用插件，避免同时启用两份。
