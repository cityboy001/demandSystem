# 拾需 · 需求分析系统

应用代码和商业机会分析按目录分开维护。

| 目录 | 内容 |
| --- | --- |
| [需求分析系统](需求分析系统/README.md) | Electron 桌面应用、网页版演示、依赖清单、启动脚本和测试 |
| [商业机会](商业机会/) | 按选题存放的需求分析、商业测算和验证计划，当前收录[封闭式电动三轮车](商业机会/封闭式电动三轮车/README.md) |

## Windows 启动

安装 Node.js 24 后，打开 `需求分析系统` 子目录，双击 `start.cmd`。首次安装依赖需要联网。

也可以从仓库根目录运行以下 PowerShell 命令。

```powershell
Set-Location -LiteralPath '.\需求分析系统'
npm.cmd ci
npm.cmd start
```

已安装依赖时可跳过 `npm.cmd ci`。在应用子目录执行 `npm.cmd test` 运行测试。
