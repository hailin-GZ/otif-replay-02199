# 双仓晨会 · 到货复盘

**5 月 8 日补齐了最后一件货，准时率为什么仍是 33.3%？** 选 7 日，点北仓 Q，核对 A2，再切回 8 日。最后一件到货时已经过了 7 日的承诺期限。当天缺口归零，历史迟到仍计入考核。

这是供应链数据看板题 02199 的独立参考解，难度为困难。数据与角色全部虚构。仅用于演示这一周的到货复盘。

![5 月 8 日的全仓快照](preview.jpg)

## 启动与复验

下载并解包整个目录，在有原生 dialog 支持的现代浏览器中双击 **index.html**。保留同级文件，启用 JavaScript。无需安装包、构建、登录、运行服务或联网。测试用 Node.js 24，只有内置模块。

```sh
node --version
node check.cjs
node verify.cjs
```

[实测命令、版本和输出](tests.txt) 保留了原始记录。check.cjs 核查基准日期和异常。verify.cjs 单独读取 CSV，按累计收足的首日判断是否及时，再对比 7 天 × 3 种仓库范围 × 3 种品类范围。修改任何一份输入而未同步内嵌样本会令验证失败。

## 从需求到验收

| 部分 | 内容 |
|---|---|
| [委托原文](brief.md) | 三轮模拟委托及四项需求 |
| [输入说明](inputs.md) | [六条订单行](lines.csv)、[七条收货记录](lots.csv)、计量单位、截止日口径 |
| [参考页面](index.html) | [计算逻辑](supply.js) 与 [图表和交互](dashboard.js)，原生 HTML、CSS、SVG 和 JavaScript |
| [验收表](rubric.md) | 可逐项判断的是非题及七天标准值 |

R1 的每日还原在 supply.js 的 report 中完成。R2 的交叉筛选、趋势与详情分别见 dashboard.js 的 render、history 和 show。R3 的重复批次与冲突校验见 readLedger。R4 的复位、抽屉回焦和响应式样式见 dashboard.js 及 index.html。总览分布始终保留全仓，点击同一交叉格可取消筛选。

打开 [双宽预览](screen-test.html) 或 [投影宽度预览](wide-test.html) 检查布局。内层窗口分别固定为 390、1280 和 1440 个 CSS 像素，外层按可用空间缩小。[并排实拍](responsive.jpg) 和 [宽屏实拍](wide.jpg) 来自桌面浏览器模拟窗口。未做实体手机测量。

## 来源与授权

本题由 AI 编程助手按仓储业务流程独立创作，未使用真实生产记录或客户身份。委托、数据、实现和验收组合专为本题制作，未交付给其他订单。

| 文件 | 来源 |
|---|---|
| brief.md、inputs.md、rubric.md、README.md | 本题原创需求、业务口径、验收条件和使用说明 |
| lines.csv、lots.csv | 按业务边界构造的虚构样本，重复行与跨日补货均为测试设计 |
| index.html、supply.js、dashboard.js、screen-test.html、wide-test.html | 本题独立实现，图表使用自绘 SVG 和 CSS |
| check.cjs、verify.cjs、tests.txt | 自编断言与独立复算脚本、实跑命令和输出 |
| preview.jpg、responsive.jpg、wide.jpg | 本项目页面实际截屏，未引用第三方图片 |

对于提供方有权许可的上述交付内容，允许本题接收方复制、使用、改写、加工并用于 AI 模型训练和评测。未随包分发第三方库、地图、字体文件或外购素材。浏览器、系统字体和 Node.js 由运行方自行提供，相关软件权利仍归各自权利人。
