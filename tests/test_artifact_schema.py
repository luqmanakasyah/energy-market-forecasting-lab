import json
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker


def test_published_artifacts_match_versioned_schema() -> None:
    root = Path(__file__).resolve().parents[1]
    schema = json.loads((root / "schemas" / "forecast-v1.schema.json").read_text())
    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    for relative in ("artifacts/forecast-latest.json", "public/artifacts/forecast-latest.json"):
        artifact = json.loads((root / relative).read_text())
        errors = sorted(validator.iter_errors(artifact), key=lambda error: list(error.path))
        assert not errors, f"{relative}: {errors}"
