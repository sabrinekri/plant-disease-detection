import json
import zipfile

SRC = "final_model.keras"
DST = "final_model_patched.keras"


def strip(o):
    """Retire la clé 'quantization_config' (inconnue des Keras < 3.13)."""
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items() if k != "quantization_config"}
    if isinstance(o, list):
        return [strip(v) for v in o]
    return o


with zipfile.ZipFile(SRC) as zin, zipfile.ZipFile(DST, "w") as zout:
    for item in zin.infolist():
        data = zin.read(item.filename)
        if item.filename == "config.json":
            data = json.dumps(strip(json.loads(data))).encode("utf-8")
        zout.writestr(item, data)

print("OK ->", DST)