"""Execute the complete notebook and export its real outputs as HTML."""

import argparse
import os
from pathlib import Path

import nbformat
from nbclient import NotebookClient
from nbconvert import HTMLExporter


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, help="Directory containing 附件1 … 附件9 and 附件10.xls")
    parser.add_argument("--output-dir", type=Path, help="Experiment outputs; defaults to SEISMIC_OUTPUT_DIR or ./outputs")
    parser.add_argument("--kernel", default="python3", help="Installed Jupyter kernel name")
    args = parser.parse_args()

    project = Path(__file__).resolve().parent
    output = (args.output_dir or Path(os.environ.get("SEISMIC_OUTPUT_DIR", "outputs"))).expanduser().resolve()
    output.mkdir(parents=True, exist_ok=True)
    environment = os.environ.copy()
    environment["SEISMIC_OUTPUT_DIR"] = str(output)
    environment["PYTHONPATH"] = os.pathsep.join(filter(None, [str(project / "src"), environment.get("PYTHONPATH")]))
    if args.data_dir is not None:
        environment["SEISMIC_DATA_DIR"] = str(args.data_dir.expanduser().resolve())
    source = project / "notebooks" / "seismic_waveform_modeling.ipynb"
    notebook = nbformat.read(source, as_version=4)
    for cell in notebook.cells:
        if cell.cell_type == "code":
            cell.outputs = []
            cell.execution_count = None
        cell.metadata.pop("execution", None)
    executed = output / source.name
    client = NotebookClient(notebook, timeout=None, kernel_name=args.kernel, allow_errors=False, record_timing=False)
    try:
        client.execute(cwd=str(project), env=environment)
    finally:
        # 失败时也保留实际完成的单元和报错，便于定位运行问题。
        nbformat.write(notebook, executed)
    html, _ = HTMLExporter(template_name="lab").from_notebook_node(notebook)
    html_path = executed.with_suffix(".html")
    html_path.write_text(html, encoding="utf-8")
    print(f"Executed notebook: {executed}")
    print(f"HTML report: {html_path}")


if __name__ == "__main__":
    main()
