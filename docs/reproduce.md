# 运行完整实验

## 环境

完整数值运行使用 Python 3.13。`requirements.txt` 固定已验证的 NumPy、SciPy、pandas、scikit-learn、EMD-signal 和小波库版本；绘图及 Notebook 工具的实际版本记录在 [environment.json](../results/environment.json)。

在仓库根目录安装：

```bash
python -m pip install -r requirements.txt
```

## 从原始数据执行

将原始文件按[数据说明](data.md)放置。`--data-dir` 指向直接包含 `附件1` 至 `附件9`、`附件10.xls` 的目录：

```bash
python run.py --data-dir /path/to/raw-data --output-dir ./outputs
```

命令依次执行信号处理、特征提取、震源识别、震级回归、区间估计、水库属性分析和结果导出，并在输出目录保存包含运行结果的 `.ipynb` 与由它导出的 `.html`。已有输出目录中同名结果会被本次运行替换。

缺失值填补和标准化的参数在训练折内拟合；特征组合、原始或对数幅值、模型参数由内层验证选择。随机种子为 42，数值库线程数为 2，主要使用 CPU。完整流程包含 300 次随机划分对照及以下预测区间计算。

### 预测区间的计算

1. 在每个外层训练集中，按事件分组做 3 折验证；每个校准训练折重新选择特征、幅值表示与模型参数，取得未参与对应训练的事件残差。
2. 对外层训练事件有放回重抽样，按已选配置重新拟合支持向量回归（SVR）、最小二乘支持向量机（LS-SVM）与随机森林。对每条台站记录取三模型预测的中位数，再计算事件均值。
3. 每次重抽样预测随机加入一个校准事件的平均残差，以所得事件预测分布的 5% 与 95% 分位数构成经验 90% 预测区间。外层留出事件各重抽样 200 次；事件 9 使用全部已知事件训练，重抽样 300 次。

## 在 Notebook 或 Kaggle 中运行

安装本包后打开 [seismic_waveform_modeling.ipynb](../notebooks/seismic_waveform_modeling.ipynb)，可在启动 Jupyter 前设置环境变量：

```powershell
$env:SEISMIC_DATA_DIR = 'D:\data\seismic\raw-data'
$env:SEISMIC_OUTPUT_DIR = 'D:\data\seismic\outputs'
jupyter lab
```

Kaggle 中挂载原始数据与本仓库源码，安装 `requirements.txt` 后运行同一本 Notebook。未设置数据变量时，入口在 `/kaggle/input` 中寻找唯一同时包含 `附件1` 和 `附件10.xls` 的目录；输出默认为 `/kaggle/working`。源码可通过安装包导入，也可直接从挂载目录的 `src/` 发现。

## 文件与指标

- [Notebook](../notebooks/seismic_waveform_modeling.ipynb)：完整实验顺序、模型调用和可读输出。
- [源码](../src/)：信号特征、广义回归神经网络（GRNN）、LS-SVM、训练折内调参与运行配置。
- [结果索引](../results/README.md)：每条指标对应的汇总表、逐条预测、参数与工作簿。

`protocol_comparison.csv` 比较固定特征和模型参数在不同划分下的误差；`magnitude_metrics.csv` 记录嵌套留一事件验证的结果。事件级误差先对同一事件的台站预测求均值，台站级误差直接评价每条记录。结果表的 `SVM` 标识对应 SVR。水库模型描述给定五属性与震级的统计关系，字段来源见[数据说明](data.md)。

## 导出原样 HTML

对已执行的 Notebook，直接使用本机 nbconvert：

```bash
jupyter nbconvert --to html outputs/seismic_waveform_modeling.ipynb
```

此命令转换已有输出，不再次拟合模型。
