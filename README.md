<div align="center">

# 地震波形信号建模

**机理特征与跨事件验证**

从物理信号到可解释特征，检验模型学到了什么。

[项目展示](https://yuanzaai.github.io/seismic-waveform-modeling/) · [完整实验报告](https://yuanzaai.github.io/seismic-waveform-modeling/experiment.html) · [执行 Notebook](notebooks/seismic_waveform_modeling.ipynb) · [Python 源码](src/) · [结果表](results/)

</div>

以 **190 条、200 Hz 地震波形**为研究对象，完成天然/非天然震源识别与未知事件震级估计。项目保留时域统计、HHT 与样本熵的特征骨架，将信号处理、嵌套验证、表征消融、模型融合和预测区间连成一套可重跑流程。

## 从幅值尺度出发，而不是只增加模型

震级采用对数标度，观测幅值又受台站和传播路径影响。对幅值直接做线性回归容易在大幅值事件上外推失控；逐条归一化则会抹去幅值信息。这里先保留信号尺度，再将原值与对数幅值放进同一事件划分中比较。

![对数幅值表征的同折消融](docs/assets/amplitude-ablation.svg)

**LinearSVR 的事件级 MSE**：一般特征由 **3.104 → 1.015**，联合特征由 **5.722 → 1.106**，分别降低 **67.3% / 80.7%**。收益依赖模型：SVM 的一般特征组合并未因对数变换变好，因此最终表征由训练事件内的验证选择。[逐组结果](results/amplitude_ablation.csv)

## 三个值得查看的实验

| 实验问题 | 设计与观察 | 证据 |
|---|---|---|
| 同一事件的台站分到两侧，会怎样？ | 固定联合特征与随机森林参数，随机台站划分 MSE **0.551**，留一事件 MSE **1.421**，差约 **2.58 倍**。两者分别衡量已见事件的新台站与未见事件。 | [协议对照](results/protocol_comparison.csv) |
| 小样本回归怎样减少单模型外推？ | SVM、LS-SVM、随机森林分别在内层选择特征和参数；台站预测取三者中位数，再计算事件均值。嵌套留一事件 MAE **0.811**，较同折训练均值参照 **1.219** 降低 **33.4%**。 | [指标与配置](results/experiment_summary.json) |
| HHT、MFCC与纯频谱各贡献什么？ | 保留四组核心特征，增加频带能量、谱质心与主频对照。回归的事件块置换贡献主要来自标准差、负峰值、峰度和低频能量占比。 | [模型消融](results/magnitude_metrics.csv) · [特征贡献](results/magnitude_importance.csv) |

## 结果与评价单位

| 任务 | 评价方式 | 实测结果 |
|---|---|---|
| 天然/非天然震源识别 | 8 个已见事件内，170 条台站记录分层 5 折 × 3 次，参数在训练折内选择 | 联合特征 + BP：准确率、macro-F1 **1.000** |
| 震级：事件均值 | 7 个事件，内外层均留一事件 | MAE **0.811** · MSE **0.904** · R² **0.413** |
| 震级：单条台站记录 | 同一融合程序的 140 条折外预测 | MAE **1.133** · MSE **1.602** · R² **−0.039** |
| 事件 9 | 全部已知事件训练，整事件 bootstrap + 折外事件残差 | 预测 **6.2**；经验 90% 预测区间 **[3.92, 8.17]** |

![留出事件的预测与区间](docs/assets/event-predictions.svg)

区间在 7 个留出事件中覆盖 **6/7**。分类数据只有一个非天然事件，因此另报告天然事件留出召回；完整两类的跨事件识别需有更多非天然事件。所有指标均保留逐条预测与划分参数。[事件分布与区间](results/magnitude_event_intervals.csv) · [分类逐条预测](results/classification_selected_predictions.csv)

## 特征与模型

| 特征组 | 维度 | 表达的信息 |
|---|---:|---|
| 一般统计量 | 6 | 均值、标准差、正负峰值、峰度、偏度 |
| HHT 瞬时频率样本熵 | 3 | 前三个 IMF 的瞬时频率复杂度 |
| HHT 瞬时能量样本熵 | 3 | 前三个 IMF 包络能量的时序复杂度 |
| MFCC 样本熵 | 3 | 倒谱系数及其时间变化的复杂度 |
| 纯频谱 | 10 | 七个频带能量占比、谱质心、主频、过零率 |

- **信号处理**：50 Hz 零相位低通 + db4 小波软阈值，保留幅值；EMD 镜像端点，Hilbert 频率质量筛选，样本熵模板不跨缺口拼接。
- **有限样本熵**：共同模板长度、Chebyshev 距离、排除自匹配；对匹配率做有限计数正则化。保留参数、长度敏感性及 30 dB 扰动下的 EMD/CEEMDAN 对照。
- **经典模型**：分类 BP / GRNN / PSO-GRNN / MLP；回归 SVM / LS-SVM / RF / MLP / LinearSVR。标准化、缺失处理与参数选择均在训练折内完成。
- **机理回验**：以事件为独立单位，比较幅值、信号平方积分、频率分布与震级的秩相关，再对照折外特征贡献。[机理检查表](results/mechanism_checks.csv)

## 水库属性关系

102 个水库样本用于建立库深、库容、烈度、断层与岩性的分段加性关系，提供可计算系数和 `predict_reservoir()` 入口。分段岭回归的关系拟合 R² 为 **0.9966**。

这里的烈度在 **102/102** 条记录上与目标震级公式耦合，断层类别也来自原资料的按结果择近处理，因此这一分数表达给定属性的**关系重建**。属性消融将这部分信息贡献单独列出。[属性消融](results/reservoir_attribute_ablation.csv) · [模型参数](results/reservoir_model.json) · [字段来源](docs/data.md)

## 阅读与运行

**先看结果**：打开[在线实验报告](https://yuanzaai.github.io/seismic-waveform-modeling/experiment.html)，即可查看完整代码、真实执行输出和图表；无需安装环境或下载原始数据。

**全量重算**：准备 Python 3.13 与[数据目录](docs/data.md)，在仓库根目录运行：

```bash
python -m pip install -r requirements.txt
python run.py --data-dir /path/to/raw-data --output-dir ./outputs
```

执行从原始记录提取特征，完成全部模型、消融、区间及导出。计算以 CPU 为主；随机种子为 `42`，实际库版本和参数见 [environment.json](results/environment.json)。详细入口见[复现说明](docs/reproduce.md)。

```text
src/          信号处理、特征、估计器与验证函数
notebooks/    全流程、带真实输出的实验 Notebook
results/      指标、逐条预测、消融与结果工作簿
docs/         展示页、实验报告、数据与复现说明
run.py        从原始数据执行整本 Notebook
```

原始波形与水库表通过来源渠道获取，不随仓库分发。方法来源与信号单位见[数据说明](docs/data.md)。
