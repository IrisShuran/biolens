# BioLens · 生物，看得见

**中文** · [English](README.en.md)

**从细胞开始，看见生命活动如何相连。**

一个中英双语的交互式生物学习网站。旋转模型、改变条件、观察过程，把细胞结构、物质运输、遗传信息与能量转换联系起来。

**[在线体验](https://biolens-rouge.vercel.app/?lang=zh)** · [课程地图](https://biolens-rouge.vercel.app/curriculum.html?lang=zh)

<a href="https://biolens-rouge.vercel.app/?lang=zh"><img src="docs/images/home-zh.png" alt="BioLens 中文首页：深色背景上的细胞示意图与学习入口" width="1000"></a>

## 从一个问题，选择一条路线

首页用细胞、膜、DNA、能量与分裂五幕串起概念。继续向下，可以沿问题选择学习路线，也可以从课程库直接进入一个单元；课程地图帮助你查看结构与过程之间的关系。

<img src="docs/images/learning-routes-zh.png" alt="中文学习路线与课程库：按问题组织的路线、DNA 核心实验和各单元入口" width="1000">

| 想探索什么 | 可以怎样学 |
| --- | --- |
| [细胞世界](https://biolens-rouge.vercel.app/?lang=zh#cell) | 旋转、选择细胞结构，理解细胞器之间的协作 |
| [细胞膜](https://biolens-rouge.vercel.app/membrane.html?lang=zh)与[被动运输](https://biolens-rouge.vercel.app/passive.html?lang=zh) | 观察磷脂双分子层，比较浓度与载体条件，理解双向跨膜与动态平衡 |
| [DNA 复制](https://biolens-rouge.vercel.app/?lang=zh#dna) | 探索复制叉、碱基配对与合成方向，比较关键酶失效后的结果 |
| [线粒体](https://biolens-rouge.vercel.app/?lang=zh#mito)与[ATP 合成](https://biolens-rouge.vercel.app/?lang=zh#atp) | 把膜结构、质子梯度与能量转换联系起来 |
| [细胞分裂](https://biolens-rouge.vercel.app/mitosis.html?lang=zh) | 沿时间轴观察染色体如何分配到两个子细胞 |

## 改变一个条件，看看会发生什么

**如果一种酶停止工作，DNA 复制会怎样？** 在复制单元中，先认识模板与新链，再比较正常复制、关闭引物酶与关闭连接酶的结果。你可以旋转复制叉模型、暂停过程，结合分步说明解释观察到的变化。

<img src="docs/images/dna-zh.png" alt="中文 DNA 复制学习界面：酶干预选项、三维复制叉、播放控件与分步解释" width="1000">

被动运输单元则从“动态平衡时，分子还在动吗？”出发，按“预测 → 操作 → 观察 → 解释”组织学习，让你回看自己的最初判断。

站内支持中文与 English 切换，分享链接和站内导航保留语言选择。第三方结构查看器 Mol* 自带的工具栏仍为英文。

## 本地运行

需要 Node.js 22 或更新版本，以及近期版本的 Edge 或 Chrome。在仓库根目录执行：

```sh
node tools/preview.cjs 4188
```

打开 <http://127.0.0.1:4188/>。网页源码与资源位于 `dist/`，无需安装 npm 包或配置 API 密钥。请通过本地服务访问；三维页面需要 WebGL 支持。

## 科学范围与项目说明

BioLens 面向高中生物与部分 AP Biology 主题，使用教学简化模型。粒子数量、运动速度与结构比例用于解释概念，不是实际生理测量；目前尚无正式学习成效实验。它不是完整的 AP 备考课程，也未经 College Board 官方认可。

首页课程库与课程地图提供四个双语复习实验。打开本地 [水与氢键](http://127.0.0.1:4188/review.html?topic=water&lang=zh)、[细胞大小](http://127.0.0.1:4188/review.html?topic=size&lang=zh)、[渗透与水势](http://127.0.0.1:4188/review.html?topic=osmosis&lang=zh)或[钠钾泵](http://127.0.0.1:4188/review.html?topic=pump&lang=zh)，先预测，再操作模型，最后用简答题核对自己的解释。作答内容仅留在当前页面。渗透练习使用教学示例数据，钠钾泵只表示一种主动运输机制。

转录、翻译、胞吞与胞吐、细胞周期专题等规划内容尚无独立课程，不计入已覆盖内容。课程依据与双语记录见[课程对照草稿](AP_MAPPING.md)、[中英术语表](TERMINOLOGY_ZH_EN.md)和[翻译校对记录](TRANSLATION_REVIEW.md)。

<details>
<summary>开发方式与许可</summary>

作品由参赛者确定学习问题、课程路线、科学边界与验收方式，并在 OpenAI Codex、DeepSeek Harness 和豆包协作下完成开发、视觉改版与返工。网站运行时不调用大模型，不要求学生登录，也不采集学生学习档案。

Three.js、Mol* 及其许可证随 `dist/vendor/` 提供；开发用文案提取器 Acorn 的许可证位于 `tools/acorn-LICENSE.txt`。项目自有代码未另行授予开源许可证，第三方组件仍遵守各自许可。

</details>

欢迎通过 [Issues](https://github.com/IrisShuran/biolens/issues) 反馈：哪一步帮助你理解了现象，哪一步仍然让你困惑？
