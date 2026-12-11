"""
Reference implementation of the Sedum watering engine (SPECS.md section 6).

Pure functions, no I/O. This file is the ground truth for the golden cases in
SPECS.md section 6.9: the TypeScript port (packages/engine) must reproduce its
numbers within the stated tolerance. Parameters are INITIAL values: they are
meant to be reviewed by a horticulturist and tuned with the in-app feedback loop.
"""
from __future__ import annotations

import json
import math
import sys
from dataclasses import asdict, dataclass


# ----------------------------------------------------------------- ET0 ------
def ra_mm_day(lat_deg: float, doy: int) -> float:
    """Extraterrestrial radiation (FAO-56 eq. 21) expressed as mm/day of evaporation."""
    gsc = 0.0820
    phi = math.radians(lat_deg)
    dr = 1 + 0.033 * math.cos(2 * math.pi / 365 * doy)
    delta = 0.409 * math.sin(2 * math.pi / 365 * doy - 1.39)
    x = max(-1.0, min(1.0, -math.tan(phi) * math.tan(delta)))
    ws = math.acos(x)
    ra = (24 * 60 / math.pi) * gsc * dr * (
        ws * math.sin(phi) * math.sin(delta) + math.cos(phi) * math.cos(delta) * math.sin(ws)
    )
    return 0.408 * ra


def et0_hargreaves(tmin: float, tmax: float, lat: float, doy: int) -> float:
    """Fallback ET0 (mm/day) when the weather provider does not return one."""
    tmean = (tmin + tmax) / 2
    return max(0.0, 0.0023 * ra_mm_day(lat, doy) * (tmean + 17.8) * math.sqrt(max(tmax - tmin, 0.0)))


# ------------------------------------------------------------- profiles -----
@dataclass(frozen=True)
class Profile:
    kc: float              # container crop coefficient (fraction of ET0 the plant uses)
    p: float               # allowed depletion before watering (0..1 of total available water)
    min_days: int
    max_days: int
    dormant_factor: float  # multiplier on kc when Tmean <= 8 C (1.0 = no dormancy)
    fill_eff: float        # volume multiplier: 1.2 soak-and-drain, 0.6 sip, 1.0 moist
    tol_early: int         # routine: days the plan may be moved EARLIER to hit a routine day
    tol_late: int          # routine: days the plan may be moved LATER
    prefer_late: bool      # tie-break toward the safe side (True = drought-tolerant, lean later)


PROFILES = {
    "succulent_rosette": Profile(kc=0.33, p=0.80, min_days=5, max_days=28, dormant_factor=0.55, fill_eff=1.2, tol_early=1, tol_late=3, prefer_late=True),
    "succulent_shade":   Profile(kc=0.30, p=0.75, min_days=7, max_days=28, dormant_factor=0.70, fill_eff=1.2, tol_early=1, tol_late=3, prefer_late=True),
    "cactus":            Profile(kc=0.17, p=0.85, min_days=7, max_days=45, dormant_factor=0.40, fill_eff=1.2, tol_early=2, tol_late=7, prefer_late=True),
    "tropical_foliage":  Profile(kc=0.70, p=0.40, min_days=3, max_days=14, dormant_factor=0.70, fill_eff=1.1, tol_early=1, tol_late=2, prefer_late=False),
    "fern_moist":        Profile(kc=0.90, p=0.20, min_days=2, max_days=7,  dormant_factor=0.80, fill_eff=1.0, tol_early=1, tol_late=0, prefer_late=False),
}

SUBSTRATE_AWC = {"cactus_mix": 0.12, "standard_mix": 0.22}          # available water, fraction of volume
MATERIAL_F = {"plastic": 1.00, "terracotta": 1.30, "glazed": 0.95, "concrete": 1.15}
LIGHT_F = {"low": 0.55, "medium": 0.80, "bright": 1.00, "direct": 1.15}
SIZE_F = {"small": 0.75, "balanced": 1.00, "large": 1.30}           # plant size relative to its pot
STAGE = {"seedling": (0.80, 0.60), "young": (0.90, 0.85), "mature": (1.00, 1.00)}  # (kc mult, p mult)
INDOOR_SCALE = 0.34                                                 # indoor ET as a fraction of outdoor ET0
OUTDOOR_F = {"shade": 0.70, "part_sun": 0.90, "full_sun": 1.00}
RAIN_EFF = 0.6                                                      # share of rain that reaches an exposed pot


@dataclass(frozen=True)
class Plant:
    profile: str
    pot_diameter_cm: float
    pot_height_cm: float
    material: str = "plastic"
    substrate: str = "standard_mix"
    size: str = "balanced"
    stage: str = "mature"
    indoor: bool = True
    light: str = "medium"       # indoor light or outdoor exposure key
    drainage: bool = True
    sip: bool = False           # force sip watering (tiny pots / seedlings)


@dataclass(frozen=True)
class Day:
    tmin: float
    tmax: float
    lat: float
    doy: int
    rain_mm: float = 0.0
    et0: float | None = None    # provider ET0 if available


def season_factor(prof: Profile, tmean: float) -> float:
    if tmean >= 18:
        return 1.0
    if tmean <= 8:
        return prof.dormant_factor
    return prof.dormant_factor + (1.0 - prof.dormant_factor) * (tmean - 8) / 10


def geometry(pl: Plant):
    r = pl.pot_diameter_cm / 2
    area_cm2 = math.pi * r * r
    depth_mm = max(pl.pot_height_cm - 1.5, 1.0) * 10          # substrate depth (1.5 cm headspace)
    return area_cm2, depth_mm


def daily_loss_mm(pl: Plant, d: Day) -> float:
    prof = PROFILES[pl.profile]
    et0 = d.et0 if d.et0 is not None else et0_hargreaves(d.tmin, d.tmax, d.lat, d.doy)
    kc_stage, _ = STAGE[pl.stage]
    env = INDOOR_SCALE * LIGHT_F[pl.light] if pl.indoor else OUTDOOR_F[pl.light]
    f = prof.kc * kc_stage * SIZE_F[pl.size] * MATERIAL_F[pl.material] * env
    return et0 * f * season_factor(prof, (d.tmin + d.tmax) / 2)


def depletion_series(pl: Plant, days: list[Day], cal: float = 1.0, horizon: int | None = None) -> list[float]:
    """Cumulative depletion (mm) at the end of day k=1..horizon after the last watering."""
    prof = PROFILES[pl.profile]
    dep, out = 0.0, []
    for d in days[: horizon or prof.max_days]:
        if not pl.indoor:
            dep = max(0.0, dep - RAIN_EFF * d.rain_mm)
        dep += daily_loss_mm(pl, d) * cal
        out.append(dep)
    return out


def snap_to_routine(n: int, last_weekday: int, routine: set[int], prof: Profile) -> int:
    """Move the due day n (days after the last watering) to the nearest day of the user's routine,
    inside the profile tolerance. weekday: Monday=0 .. Sunday=6. No candidate => n unchanged."""
    if not routine:
        return n
    lo, hi = max(prof.min_days, n - prof.tol_early), min(n + prof.tol_late, prof.max_days)
    cands = [k for k in range(lo, hi + 1) if (last_weekday + k) % 7 in routine]
    if not cands:
        return n
    return min(cands, key=lambda k: (abs(k - n), 0 if (k > n) == prof.prefer_late else 1))


def next_watering(pl: Plant, days: list[Day], cal: float = 1.0,
                  last_weekday: int | None = None, routine: set[int] | None = None):
    """days[0] is the first day AFTER the last watering.
    cal = per-plant calibration multiplier learned from user feedback (0.5..2.0).
    routine = optional set of preferred weekdays (needs last_weekday).
    Returns dict(interval_days, interval_raw_days, shift_days, depletion_mm, raw_mm, volume_ml, reminder)."""
    prof = PROFILES[pl.profile]
    area, depth = geometry(pl)
    taw = depth * SUBSTRATE_AWC[pl.substrate] * (0.8 if pl.size == "large" else 1.0)
    raw = taw * min(prof.p * STAGE[pl.stage][1], 0.95)
    series = depletion_series(pl, days, cal)
    n = prof.max_days
    for k in range(prof.min_days, prof.max_days + 1):
        if series[k - 1] >= raw:
            n = k
            break
    k = snap_to_routine(n, last_weekday, routine, prof) if routine and last_weekday is not None else n
    dep = series[k - 1]
    # CHECK = the model says the soil is still moist at the due day: ask the user to poke the soil.
    reminder = "WATER" if dep >= 0.6 * raw else "CHECK"
    fill = 0.6 if pl.sip else prof.fill_eff
    dose_mm = min(max(dep, 0.6 * raw), taw)                 # dose never below 60% of a full RAW dose
    vol = dose_mm * area * 0.1 * fill
    if not pl.drainage:
        vol *= 0.5                                         # never leave standing water without a drain hole
    return {"interval_days": k, "interval_raw_days": n, "shift_days": k - n, "depletion_mm": round(dep, 2),
            "raw_mm": round(raw, 2), "volume_ml": round(max(vol, 5.0)), "reminder": reminder}


def reserve_fraction(dep_mm: float, raw_mm: float) -> float:
    """Water reserve shown by the pot gauge: 1.0 = just watered, 0.0 = due. UI words: >0.66 high, 0.33-0.66 medium, <0.33 low."""
    return round(max(0.0, min(1.0, 1.0 - dep_mm / raw_mm)), 2) if raw_mm > 0 else 0.0


def round_summary(volumes_ml: list[float]) -> dict:
    """'Today round' for busy people: total water and an honest time estimate (60 s setup + 30 s per plant)."""
    n = len(volumes_ml)
    return {"plants": n, "total_ml": round(sum(volumes_ml)), "minutes": math.ceil((60 + 30 * n) / 60) if n else 0}


def update_calibration(cal: float, model_fraction: float, observed: str) -> float:
    """Feedback loop. model_fraction = depletion/RAW the model predicted at check time.
    observed in {'wet','moist','dry','very_dry'} (what the user felt in the soil)."""
    obs = {"wet": 0.25, "moist": 0.60, "dry": 1.00, "very_dry": 1.30}[observed]
    ratio = max(0.5, min(2.0, obs / max(model_fraction, 0.05)))
    return max(0.5, min(2.0, cal * ratio ** 0.5))


# ------------------------------------------------- friendly measures --------
# (key, ml per unit, max count shown). ml values are defaults; users can calibrate them.
UNITS = [
    ("spray_push", 1.0, 12), ("teaspoon", 5.0, 6), ("tablespoon", 15.0, 6),
    ("espresso_cup", 60.0, 4), ("glass", 200.0, 3), ("cup", 240.0, 4),
]
FRACTIONS = [0.25, 1 / 3, 0.5, 2 / 3, 0.75]


def friendly(ml: float, allow_spray: bool = False):
    """Pick the household measure that is cheapest to read and reproduces ml within 12%.
    Returns (unit, count, shown_ml) or None. cost = whole units + 1 for a half, +1.5 for other fractions."""
    best = None
    for key, per, cap in UNITS:
        if key == "spray_push" and not allow_spray:
            continue
        whole = max(0, int(ml // per))
        for w in {max(whole - 1, 0), whole, whole + 1}:
            for f in [0.0] + FRACTIONS:
                n = w + f
                if n <= 0 or n > cap:
                    continue
                if abs(n * per - ml) / ml > 0.12:
                    continue
                if key in ("teaspoon", "tablespoon") and f not in (0.0, 0.5):
                    continue                                  # no thirds/quarters of a spoon
                cost = w + (0 if f == 0 else (1 if f == 0.5 else 1.5)) + (3 if key == "spray_push" and ml > 12 else 0)
                score = (cost, abs(n * per - ml))
                if best is None or score < best[0]:
                    best = (score, (key, round(n, 2), round(n * per)))
    return best[1] if best else None


# --------------------------------------------------------- scenarios --------
def santiago_day(doy: int) -> Day:
    """Idealised Santiago de Chile climate (lat -33.45): sinusoidal Tmean, seasonal diurnal range."""
    tmean = 14.5 + 7.0 * math.cos(2 * math.pi * (doy - 15) / 365)
    rng = 12.5 + 3.0 * math.cos(2 * math.pi * (doy - 15) / 365)
    return Day(tmean - rng / 2, tmean + rng / 2, -33.45, doy)


def run(pl: Plant, start_doy: int):
    return next_watering(pl, [santiago_day(((start_doy + i - 1) % 365) + 1) for i in range(1, 80)])


CASES = {
    "echeveria_10cm_terracotta_indoor_bright_JAN": (Plant("succulent_rosette", 10, 9, "terracotta", "cactus_mix", light="bright"), 15),
    "echeveria_10cm_terracotta_indoor_bright_JUL": (Plant("succulent_rosette", 10, 9, "terracotta", "cactus_mix", light="bright"), 196),
    "echeveria_10cm_plastic_indoor_medium_JAN":    (Plant("succulent_rosette", 10, 9, "plastic", "cactus_mix", light="medium"), 15),
    "haworthia_8cm_plastic_indoor_medium_JAN":     (Plant("succulent_shade", 8, 7, "plastic", "cactus_mix", light="medium"), 15),
    "cactus_12cm_terracotta_outdoor_fullsun_JAN":  (Plant("cactus", 12, 11, "terracotta", "cactus_mix", indoor=False, light="full_sun"), 15),
    "cactus_12cm_terracotta_outdoor_fullsun_JUL":  (Plant("cactus", 12, 11, "terracotta", "cactus_mix", indoor=False, light="full_sun"), 196),
    "pothos_15cm_plastic_indoor_medium_JAN":       (Plant("tropical_foliage", 15, 14, "plastic", "standard_mix", light="medium"), 15),
    "pothos_15cm_plastic_indoor_medium_JUL":       (Plant("tropical_foliage", 15, 14, "plastic", "standard_mix", light="medium"), 196),
    "fern_14cm_glazed_indoor_medium_JAN":          (Plant("fern_moist", 14, 13, "glazed", "standard_mix", light="medium"), 15),
    "echeveria_seedling_5cm_indoor_bright_JAN":    (Plant("succulent_rosette", 5, 5, "plastic", "cactus_mix", stage="seedling", size="small", light="bright", sip=True), 15),
}

# (case, routine weekdays Mon=0..Sun=6, weekday of the last watering)
ROUTINE_CASES = {
    "echeveria_plastic_medium_JAN_routine_sun_wed": ("echeveria_10cm_plastic_indoor_medium_JAN", {6, 2}, 6),
    "pothos_JAN_routine_sun_wed":                   ("pothos_15cm_plastic_indoor_medium_JAN", {6, 2}, 6),
    "fern_JAN_routine_sun_wed":                     ("fern_14cm_glazed_indoor_medium_JAN", {6, 2}, 6),
    "cactus_outdoor_JAN_routine_sat_only":          ("cactus_12cm_terracotta_outdoor_fullsun_JAN", {5}, 6),
    "fern_JAN_routine_sat_only_no_candidate":       ("fern_14cm_glazed_indoor_medium_JAN", {5}, 6),
}


def hot(d: Day, delta: float) -> Day:
    return Day(d.tmin + delta, d.tmax + delta, d.lat, d.doy, d.rain_mm, d.et0)


def dump_fixtures(path: str) -> None:
    """Write golden fixtures for the TypeScript port: inputs (plant + daily weather) and expected outputs."""
    out = {"cases": [], "friendly": [], "calibration": []}
    for name, (pl, doy) in CASES.items():
        days = [santiago_day(((doy + i - 1) % 365) + 1) for i in range(1, 80)]
        out["cases"].append({"name": name, "plant": asdict(pl), "days": [asdict(d) for d in days],
                             "cal": 1.0, "expected": next_watering(pl, days)})
    for ml in (5, 10, 31, 45, 68, 90, 120, 155, 230, 350, 480):
        out["friendly"].append({"ml": ml, "allow_spray": ml <= 12, "expected": friendly(ml, ml <= 12)})
    for cal, frac, obs in ((1.0, 1.0, "moist"), (1.0, 1.0, "dry"), (1.0, 1.0, "wet"), (1.5, 0.5, "very_dry")):
        out["calibration"].append({"cal": cal, "model_fraction": frac, "observed": obs,
                                   "expected": round(update_calibration(cal, frac, obs), 4)})
    out["routine"] = []
    for name, (base, routine, wd) in ROUTINE_CASES.items():
        pl, doy = CASES[base]
        days = [santiago_day(((doy + i - 1) % 365) + 1) for i in range(1, 80)]
        out["routine"].append({"name": name, "plant": asdict(pl), "days": [asdict(d) for d in days],
                               "routine": sorted(routine), "last_weekday": wd,
                               "expected": next_watering(pl, days, 1.0, wd, routine)})
    out["reserve"] = [{"dep_mm": d, "raw_mm": 7.2, "expected": reserve_fraction(d, 7.2)} for d in (0.0, 3.6, 7.2, 9.0)]
    out["round"] = [{"volumes": v, "expected": round_summary(v)} for v in ([68, 230, 90], [], [31], [68] * 10)]
    with open(path, "w") as fh:
        json.dump(out, fh, indent=1)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--dump-fixtures":
        dump_fixtures(sys.argv[2])
        sys.exit(0)
    print(f"{'case':50s} {'days':>4s} {'dep':>6s} {'raw':>6s} {'ml':>4s} {'type':6s} friendly")
    for name, (pl, doy) in CASES.items():
        r = run(pl, doy)
        fr = friendly(r["volume_ml"], allow_spray=r["volume_ml"] <= 12)
        print(f"{name:50s} {r['interval_days']:4d} {r['depletion_mm']:6.2f} {r['raw_mm']:6.2f} {r['volume_ml']:4d} {r['reminder']:6s} {fr}")

    # --- scenario: heat wave (+8 C for the whole window)
    pl, doy = CASES["echeveria_10cm_plastic_indoor_medium_JAN"]
    base = run(pl, doy)["interval_days"]
    days = [hot(santiago_day(((doy + i - 1) % 365) + 1), 8) for i in range(1, 80)]
    print("\nheat wave +8C  :", base, "->", next_watering(pl, days)["interval_days"], "days")

    # --- scenario: outdoor rain (12 mm on day 3) delays watering
    pl, doy = CASES["cactus_12cm_terracotta_outdoor_fullsun_JAN"]
    dry = [santiago_day(((doy + i - 1) % 365) + 1) for i in range(1, 80)]
    wet = [Day(d.tmin, d.tmax, d.lat, d.doy, 12.0 if i == 2 else 0.0) for i, d in enumerate(dry)]
    print("rain 12mm day3 :", next_watering(pl, dry)["interval_days"], "->", next_watering(pl, wet)["interval_days"], "days")

    # --- scenario: calibration converges (true plant dries 40% slower than the model assumes)
    pl, doy = CASES["echeveria_10cm_plastic_indoor_medium_JAN"]
    cal = 1.0
    print("calibration    :", end=" ")
    for k in range(4):
        r = next_watering(pl, [santiago_day(((doy + i - 1) % 365) + 1) for i in range(1, 80)], cal)
        print(f"cal={cal:.2f} interval={r['interval_days']}", end=" | ")
        cal = update_calibration(cal, 1.0, "moist")      # user keeps finding the soil still moist at the due date
    print()

    # --- routine (busy people): snap due dates to preferred weekdays
    print("\nroutine (Sun+Wed unless noted; last watering on a Sunday):")
    for name, (base, routine, wd) in ROUTINE_CASES.items():
        pl, doy = CASES[base]
        r = next_watering(pl, [santiago_day(((doy + i - 1) % 365) + 1) for i in range(1, 80)], 1.0, wd, routine)
        print(f"  {name:48s} raw={r['interval_raw_days']:2d} -> {r['interval_days']:2d} (shift {r['shift_days']:+d}) {r['volume_ml']:4d} ml {r['reminder']}")
    print("round:", round_summary([68, 230, 90]), round_summary([]), round_summary([68] * 10))
    print("reserve:", [reserve_fraction(d, 7.2) for d in (0.0, 3.6, 7.2, 9.0)])

    # --- friendly measures
    print("\nfriendly:", {ml: friendly(ml, ml <= 12) for ml in (5, 10, 31, 45, 68, 90, 120, 155, 230, 350, 480)})
