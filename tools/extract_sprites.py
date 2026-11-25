"""Copy the inspection sprites the page uses out of the game into calc/img/.

Needs UnityPy (pip install UnityPy), e.g. in F:\\temp\\unitypy_venv:
    F:\\temp\\unitypy_venv\\Scripts\\python.exe tools\\extract_sprites.py
Re-run after a game patch. Only reads the game files.
"""
import os
import re
from pathlib import Path

import UnityPy

GAME = Path(os.environ.get("PS_GAME", r"G:\SteamLibrary\steamapps\common\Probably Stolen\Probably Stolen_Data"))
OUT = Path(__file__).resolve().parent.parent / "calc" / "img"

# folder -> sprite names (as in sharedassets1.assets). Layer order and meaning: docs/game-data.md.
WANT = {
    "plasma": ["cartridge", "color_normal", "color_high_quality", "color_poor1", "color_poor2",
               "condition_wear", "condition_heavy_wear", "condition_screws", "condition_reinforced",
               "condition_crack1", "seal_ll", "seal_zhong", "seal_republic", "seal_ignition"],
    "cig": ["box_ok", "seal-correct", "seal-open", "letter-correct", "letter-font", "letter-incorrect1",
            "letter-incorrect2", "letter-incorrect3", "letter-incorrect4", "letter-chinese",
            "letter-incorrect5", "logo-correct", "logo-simple", "logo-complexe1", "logo-complexe2"],
    "vax": ["slot", "injector_base", "injector_color1", "injector_color2", "injector_dam1", "injector_dam2",
            "injector_dam3", "indicator_green", "indicator_orange", "indicator_missing", "indicator_red", "cap"],
    # prosthetic hand: AppHandUI lists per material (456×402 layers). Names are the game's own, typos included
    # (carbon "symboll", gold "interface"); calc/index.html maps them.
    "hand": [f"{p}_{s}" for p in ("1steel", "2carbon", "3gold")
             for s in ("hand_1normal", "hand_2wear", "hand_3damage", "addon_1armor", "addon_2blade")]
            + [f"1steel_int_{k}_{i}" for k in ("full", "syml") for i in ("emg", "emgp", "ni")]
            + [f"2carbon_int_{k}_{i}" for k in ("full", "symboll") for i in ("emg", "emgp", "ni")]
            + [f"3gold_interface_{k}{i}" for k in ("", "symbol_") for i in ("emg", "emgp", "ni")],
    # ribwich: RibwichUI (265×104 layers). "warp_normal" is the game's typo for the sealed wrap; "ribs" = normal meat.
    "rib": ["bottom_bun", "ribs", "double_meat", "pickles", "pickles_extra", "top_bun_normal", "top_bun_deluxe",
            "warp_normal", "wrap_open_flipped", "bar_code", "facility", "davre_logo_correct"]
           + [f"davre_logo_incorrect{i}" for i in range(1, 8)]
           + ["ribwich_logo"] + [f"ribwich_logo_incorrect{i}" for i in range(1, 4)],
    # food stamp: StampUI lists, all 137×96 layers over "card"; index 0 = genuine (seal golden = the real seal)
    "stamp": ["card", "text box", "seal golden", "seal holo", "chip correct", "chip color", "chip damaged",
              "chip_cracked", "logo correct", "logo incorrect", "logo incorrect2", "logo incorrect3",
              "logo incorrect4", "logo incorrect5", "letter correct", "letter incorrect", "letter incorrect2",
              "letter incorrect3", "letter incorrect4", "letter incorrect5", "letter incorrect6",
              "letter incorrect7", "letter incorrect8"],
}


def main():
    names = {n: folder for folder, ns in WANT.items() for n in ns}
    env = UnityPy.load(str(GAME / "sharedassets1.assets"))
    done = set()
    for obj in env.objects:
        if obj.type.name != "Sprite":
            continue
        try:
            name = obj.peek_name()
        except Exception:
            continue
        if name in names and name not in done:
            d = OUT / names[name]
            d.mkdir(parents=True, exist_ok=True)
            obj.read().image.save(d / (re.sub(r"[^\w\-]", "_", name) + ".png"))
            done.add(name)
    missing = sorted(set(names) - done)
    print(f"{len(done)} sprites written to {OUT}" + (f"; missing: {missing}" if missing else ""))


if __name__ == "__main__":
    main()
