# BioLens 网页字体

本站从同一站点加载字体。简体中文使用 Noto Sans SC，英文使用 Source Serif 4。两者的 SIL Open Font License 随文件保留。

| 文件 | 官方来源 |
| --- | --- |
| `biolens-sans-sc.woff2` | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc)，从 `NotoSansSC[wght].ttf` 提取站内使用的汉字和全角标点，子集名称为 BioLens Sans SC |
| `source-serif-4.woff2` 和 `source-serif-4-italic.woff2` | [Source Serif 4](https://github.com/google/fonts/tree/main/ofl/sourceserif4)，从 `SourceSerif4[opsz,wght].ttf` 和 `SourceSerif4-Italic[opsz,wght].ttf` 提取拉丁字母、希腊字母和科学符号 |

新增课文需要更多字形时，可以用 `tools/build-web-fonts.py` 重新生成字形子集。把三个源字体重命名为 `NotoSansSC.ttf`、`SourceSerif4.ttf` 和 `SourceSerif4-Italic.ttf`，与对应的 `NotoSansSC-OFL.txt` 和 `SourceSerif4-OFL.txt` 放在同一输入目录。系统中文字体负责显示子集以外的汉字。
