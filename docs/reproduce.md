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

命令依次执行信号处理、特征提取、震源识别、震级回归、区间估计、水库属性关系和结果导出，并在输出目录保存实际执行的 `.ipynb` 与由它导出的 `.html`。已有输出目录中同名结果会被本次运行替换。

所有学习型预处理都在训练折内拟合。随机种子为 42，数值库线程数为 2；主要计算使用 CPU。全流程包含 300 次随机划分对照和嵌套区间校准，运行量明显高于单次模型拟合。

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
- [源码](../src/)：信号特征、自定义 GRNN/LS-SVM、折内调参与运行配置。
- [结果索引](../results/README.md)：每条指标对应的汇总表、逐条预测、参数与工作簿。

`protocol_comparison.csv` 比较同一固定参数在不同划分下的误差；`magnitude_metrics.csv` 是嵌套留一事件调参结果。事件级误差对台站预测先求均值，台站级误差直接评价每条记录。水库结果按给定五属性解释，输入字段来源见[数据说明](data.md)。

## 导出原样 HTML

对已执行的 Notebook，直接使用本机 nbconvert：

```bash
jupyter nbconvert --to html outputs/seismic_waveform_modeling.ipynb
```

此命令转换已有输出，不再次拟合模型。
