"""Series mechanics (phase 5a): a what-if script gets its real and counterfactual branches even without marks, and the composition receives them."""
from pathlib import Path

from services.motion_generator import MotionProject, infer_branches

SCRIPTS = Path(__file__).resolve().parent.parent / "data" / "scripts"


def test_whatif_branches_are_inferred_from_hedges():
    p = MotionProject.model_validate_json((SCRIPTS / "sarajevo_wrong_turn.json").read_text(encoding="utf-8"))
    infer_branches(p)
    kinds = {s.narration.split()[0]: s.branch for s in p.scenes}
    assert p.scenes[0].branch is None and p.scenes[-1].branch is None
    assert kinds["Now"] == "whatif" and kinds["Perhaps"] == "whatif" and kinds["Two"] == "real"


def test_marked_scripts_are_left_alone_and_other_formats_untouched():
    p = MotionProject.model_validate_json((SCRIPTS / "sarajevo_wrong_turn.json").read_text(encoding="utf-8"))
    p.scenes[1].branch = "whatif"
    infer_branches(p)
    assert sum(1 for s in p.scenes if s.branch) == 1
    duel = MotionProject.model_validate_json((SCRIPTS / "edison_tesla_duel.json").read_text(encoding="utf-8"))
    infer_branches(duel)
    assert not any(s.branch for s in duel.scenes)


def test_props_carry_the_branches():
    p = MotionProject.model_validate_json((SCRIPTS / "sarajevo_wrong_turn.json").read_text(encoding="utf-8"))
    assert {s.get("branch") for s in p.to_props()["scenes"]} == {None, "real", "whatif"}
