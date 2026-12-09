"""Caption key words (phase 1 of the visual upgrade): only words really spoken survive, at most two, and the composition receives the format."""
from pathlib import Path

from services.motion_generator import MotionProject, clean_keywords


def test_keeps_only_spoken_words():
    assert clean_keywords(["twenty", "Tesla", "telegraph"], "Round two, reach: Tesla's current, over twenty.") == ["twenty"]


def test_phrases_need_every_word_and_two_at_most():
    narration = "In nineteen seventeen, Tesla accepted the Edison Medal, named after his rival."
    assert clean_keywords(["Edison Medal", "nineteen seventeen", "rival"], narration) == ["Edison Medal", "nineteen seventeen"]
    assert clean_keywords(["Edison Prize"], narration) is None
    assert clean_keywords(None, narration) is None


def test_props_carry_format_and_keywords():
    path = Path(__file__).resolve().parent.parent / "data" / "scripts" / "edison_tesla_duel.json"
    props = MotionProject.model_validate_json(path.read_text(encoding="utf-8")).to_props()
    assert props["format"] == "duel"
    assert any(s.get("keywords") for s in props["scenes"])
