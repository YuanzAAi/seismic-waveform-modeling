# 实验结果索引

| 要查看的内容 | 文件 |
|---|---|
| 三项任务的主要结果、运行配置与样本量 | [experiment_summary.json](experiment_summary.json)、[environment.json](environment.json) |
| 分类模型与特征对照 | [classification_metrics.csv](classification_metrics.csv) |
| 分类折外逐条预测、天然事件留出 | [classification_selected_predictions.csv](classification_selected_predictions.csv)、[natural_event_generalization.csv](natural_event_generalization.csv) |
| 震级各模型/特征的嵌套留一事件结果 | [magnitude_metrics.csv](magnitude_metrics.csv)、[magnitude_folds.csv](magnitude_folds.csv) |
| 同参数随机台站划分与留一事件对照 | [protocol_comparison.csv](protocol_comparison.csv) |
| 原幅值与对数幅值消融 | [amplitude_ablation.csv](amplitude_ablation.csv)、[amplitude_ablation_folds.csv](amplitude_ablation_folds.csv) |
| 最终融合预测、事件区间 | [magnitude_selected_predictions.csv](magnitude_selected_predictions.csv)、[magnitude_event_intervals.csv](magnitude_event_intervals.csv) |
| 事件 9 的预测和配置 | [event9_result.json](event9_result.json)、[event9_predictions.csv](event9_predictions.csv) |
| 机理关系与模型贡献 | [mechanism_checks.csv](mechanism_checks.csv)、[magnitude_importance.csv](magnitude_importance.csv) |
| 熵敏感性、模态分解扰动 | [entropy_parameter_summary.csv](entropy_parameter_summary.csv)、[decomposition_stability.csv](decomposition_stability.csv) |
| 水库关系、属性消融和公式参数 | [reservoir_metrics.csv](reservoir_metrics.csv)、[reservoir_attribute_ablation.csv](reservoir_attribute_ablation.csv)、[reservoir_model.json](reservoir_model.json) |
| Excel 主表与完整附表 | [workbooks/](workbooks/) |

震级表中的 `event_MAE` / `event_MSE` 按 7 个事件的台站预测均值计算；`MAE` / `MSE` 按 140 条台站记录计算。`protocol_comparison.csv` 使用固定参数，`magnitude_metrics.csv` 使用内层选型，二者对应不同实验。

水库 `FullPiecewise` 指定五属性的分段关系模型；字段来源与结果含义见[数据说明](../docs/data.md)。
