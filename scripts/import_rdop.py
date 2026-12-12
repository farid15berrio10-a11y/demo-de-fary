"""Extract just the synthetic RDOP series, and cross-check the two published tables."""
import argparse
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
RUN = "20261211-220123-0a91f12"
SHA256 = "df0a6da9603b1ce166da2f0b978f76d998e903fd84340145dcb4216618ab3882"


def sheet(book, index, strings):
    xml = ET.fromstring(book.read(f"xl/worksheets/sheet{index}.xml"))
    rows = iter(xml.findall(".//{*}row"))
    headers = {c.get("r").rstrip("1"): strings[int(c.findtext("{*}v"))] for c in next(rows)}
    for row in rows:
        values = {}
        for c in row:
            value = c.findtext("{*}v")
            if value is not None:
                name = headers[c.get("r").rstrip("0123456789")]
                values[name] = strings[int(value)] if c.get("t") == "s" else value
        yield values


def history(path):
    # Only this public, synthetic challenge workbook may be exported.
    if sha256(path.read_bytes()).hexdigest() != SHA256:
        raise ValueError("El Excel no corresponde a la corrida pública de RDOP")
    with ZipFile(path) as book:
        strings = ["".join(s.itertext()) for s in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        catalog = list(sheet(book, 2, strings))
        series = defaultdict(dict)
        for row in sheet(book, 4, strings):
            material = series[row["id_material"]]
            month = row["mes"][:7]
            if month in material or int(row["demanda"]) - int(row["consumo"]) != int(row["faltante"]):
                raise ValueError(f"Registro inconsistente en {month}")
            material[month] = row
    months = sorted({m for item in series.values() for m in item})
    if (len(catalog), len(series), len(months)) != (100, 90, 60):
        raise ValueError("Cobertura distinta a la del informe")
    materials = []
    for row in catalog:
        key = row["id_material"]
        data = series.get(key)
        if data and sorted(data) != months:
            raise ValueError(f"Serie incompleta en {key}")
        values = None
        if data:
            values = {name: [int(data[m][column]) for m in months] for name, column in (
                ("stock", "stock_final"), ("transit", "en_transito_final"),
                ("demand", "demanda"), ("served", "consumo"),
            )}
        materials.append(dict(id=key, name=row["descripcion"], group=row["clase"],
                              unit=row["unidad"], cost=int(row["costo_unitario_cop"]), series=values))
    return {"months": months, "materials": materials}


def number(value):
    if value == "—":
        return None
    return float(value.replace("−", "-").replace(".", "").replace(",", ".").split()[0].rstrip("*"))


def compare(script):
    text = script.read_text(encoding="utf-8")
    if RUN not in text:
        raise ValueError("Guion de otra corrida")
    with ZipFile(ROOT / "public/Informe_RDOP.docx") as report:
        table = ET.fromstring(report.read("word/document.xml")).find(".//{*}tbl")
        rows = [["".join(cell.itertext()) for cell in row.findall("{*}tc")]
                for row in table.findall("{*}tr")][1:]
    lines = re.findall(r"^\| (.+?) \|$", text.split("## Paso 3")[1].split("## Paso 4")[0], re.M)
    keys = ["average", "closing", "releasedAverage", "releasedClosing", "excess", "service",
            "serviceAB", "stockoutsAB"]
    policies = {key: {} for key in ("P0_obs", "P0_sim", "P1", "P2")}
    for metric, line, row in zip(keys, lines[1:], rows, strict=True):
        values = list(map(number, line.split(" | ")[1:]))
        if values != list(map(number, row[1:])):
            raise ValueError(f"Diferencia entre el guion y Word en {metric}")
        for policy, value in zip(policies.values(), values, strict=True):
            policy[metric] = int(value) if value is not None and value.is_integer() else value
    return policies


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("excel", type=Path)
    parser.add_argument("guion", type=Path)
    args = parser.parse_args()
    dataset = history(args.excel)
    snapshot = {"run": RUN, "policies": compare(args.guion), "months": dataset["months"]}
    output = ROOT / "src/lib/rdop-data.json"
    # One material per line keeps changes reviewable without expanding 21,600 values.
    lines = [json.dumps(item, ensure_ascii=False, separators=(",", ":"))
             for item in dataset["materials"]]
    header = json.dumps(snapshot, ensure_ascii=False, indent=2).removesuffix("\n}")
    output.write_text(header + ',\n  "materials": [\n    ' + ',\n    '.join(lines) + '\n  ]\n}\n',
                      encoding="utf-8")
