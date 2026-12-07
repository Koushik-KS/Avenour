from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pymongo.database import Database

from app.services.gemini_service import (
    EDUCATIONAL_DISCLAIMER,
    GeminiUnavailableError,
    generate_body_impact_explanation,
    generate_dashboard_insight,
)
from app.services.knowledge_base import (
    BODY_REGIONS,
    BODY_SYSTEMS,
    CAUSE_EFFECT_CHAINS,
)
from app.services.lifestyle_service import list_lifestyle_records
from app.services.profile_service import get_measurement_history, get_profile


def _avg(values: List[float]) -> Optional[float]:
    if not values:
        return None
    return round(sum(values) / len(values), 2)


def _group_records_by_date(records: List[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    """Group timestamped category records into per-day buckets."""
    by_day: Dict[str, Dict[str, Any]] = {}
    for rec in records:
        date_str = rec.get("date")
        if not date_str:
            continue
        bucket = by_day.setdefault(
            date_str,
            {
                "date": date_str,
                "nutrition": [],
                "physical_activities": [],
                "steps": [],
                "active_minutes": [],
                "sitting_minutes": [],
                "sleep_hours": [],
                "sleep_qualities": [],
                "water_ml": [],
                "focus_levels": [],
                "stress_levels": [],
                "energy_levels": [],
                "moods": [],
                "records_count": 0,
            },
        )
        bucket["records_count"] += 1
        cat = rec.get("category")
        vals = rec.get("values") or {}

        if cat == "nutrition":
            bucket["nutrition"].append(vals)
        elif cat == "physical_activity":
            bucket["physical_activities"].append(vals)
        elif cat == "movement":
            if vals.get("steps") is not None:
                bucket["steps"].append(float(vals["steps"]))
            if vals.get("active_minutes") is not None:
                bucket["active_minutes"].append(float(vals["active_minutes"]))
            if vals.get("sitting_duration_minutes") is not None:
                bucket["sitting_minutes"].append(float(vals["sitting_duration_minutes"]))
        elif cat == "sleep":
            if vals.get("sleep_duration_hours") is not None:
                bucket["sleep_hours"].append(float(vals["sleep_duration_hours"]))
            if vals.get("sleep_quality"):
                bucket["sleep_qualities"].append(vals["sleep_quality"])
        elif cat == "hydration":
            if vals.get("water_intake_ml") is not None:
                bucket["water_ml"].append(float(vals["water_intake_ml"]))
        elif cat == "wellness":
            if vals.get("focus_level") is not None:
                bucket["focus_levels"].append(float(vals["focus_level"]))
            if vals.get("stress_level") is not None:
                bucket["stress_levels"].append(float(vals["stress_level"]))
            if vals.get("energy_level") is not None:
                bucket["energy_levels"].append(float(vals["energy_level"]))
            if vals.get("mood"):
                bucket["moods"].append(vals["mood"])

    return by_day


def compute_lifestyle_aggregates(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Aggregate logged lifestyle records by day without fabricating missing fields."""
    if not records:
        return {
            "records_count": 0,
            "days_logged": 0,
            "avg_steps": None,
            "avg_active_minutes": None,
            "avg_sitting_minutes": None,
            "avg_sleep_hours": None,
            "avg_focus_level": None,
            "avg_stress_level": None,
            "avg_energy_level": None,
            "avg_water_ml": None,
            "avg_calories": None,
            "avg_protein_g": None,
            "avg_carbs_g": None,
            "avg_fat_g": None,
            "total_activity_sessions": 0,
            "total_activity_minutes": None,
            "total_meals_logged": 0,
            "sleep_qualities": [],
            "moods": [],
            "categories_logged": [],
        }

    by_day = _group_records_by_date(records)

    daily_steps: List[float] = []
    daily_active: List[float] = []
    daily_sitting: List[float] = []
    daily_sleep: List[float] = []
    daily_focus: List[float] = []
    daily_stress: List[float] = []
    daily_energy: List[float] = []
    daily_water: List[float] = []
    daily_calories: List[float] = []
    daily_protein: List[float] = []
    daily_carbs: List[float] = []
    daily_fat: List[float] = []

    total_activity_sessions = 0
    activity_minutes_logged: List[float] = []
    total_meals_logged = 0
    sleep_qualities: List[str] = []
    moods: List[str] = []

    for bucket in by_day.values():
        if bucket["steps"]:
            daily_steps.append(max(bucket["steps"]))
        if bucket["active_minutes"]:
            daily_active.append(sum(bucket["active_minutes"]))
        if bucket["sitting_minutes"]:
            daily_sitting.append(sum(bucket["sitting_minutes"]))
        if bucket["sleep_hours"]:
            daily_sleep.append(sum(bucket["sleep_hours"]))
        if bucket["focus_levels"]:
            daily_focus.append(sum(bucket["focus_levels"]) / len(bucket["focus_levels"]))
        if bucket["stress_levels"]:
            daily_stress.append(sum(bucket["stress_levels"]) / len(bucket["stress_levels"]))
        if bucket["energy_levels"]:
            daily_energy.append(sum(bucket["energy_levels"]) / len(bucket["energy_levels"]))
        if bucket["water_ml"]:
            daily_water.append(sum(bucket["water_ml"]))

        sleep_qualities.extend(bucket["sleep_qualities"])
        moods.extend(bucket["moods"])

        activities = bucket["physical_activities"]
        total_activity_sessions += len(activities)
        if activities:
            day_act = sum(
                float(a["duration_minutes"])
                for a in activities
                if a.get("duration_minutes") is not None
            )
            activity_minutes_logged.append(day_act)

        meals = bucket["nutrition"]
        total_meals_logged += len(meals)
        cals = [float(m["calories"]) for m in meals if m.get("calories") is not None]
        prot = [float(m["protein_g"]) for m in meals if m.get("protein_g") is not None]
        carb = [float(m["carbs_g"]) for m in meals if m.get("carbs_g") is not None]
        fat = [float(m["fat_g"]) for m in meals if m.get("fat_g") is not None]
        if cals:
            daily_calories.append(sum(cals))
        if prot:
            daily_protein.append(sum(prot))
        if carb:
            daily_carbs.append(sum(carb))
        if fat:
            daily_fat.append(sum(fat))

    categories_logged = sorted({r.get("category") for r in records if r.get("category")})

    return {
        "records_count": len(records),
        "days_logged": len(by_day),
        "avg_steps": _avg(daily_steps),
        "avg_active_minutes": _avg(daily_active),
        "avg_sitting_minutes": _avg(daily_sitting),
        "avg_sleep_hours": _avg(daily_sleep),
        "avg_focus_level": _avg(daily_focus),
        "avg_stress_level": _avg(daily_stress),
        "avg_energy_level": _avg(daily_energy),
        "avg_water_ml": _avg(daily_water),
        "avg_calories": _avg(daily_calories),
        "avg_protein_g": _avg(daily_protein),
        "avg_carbs_g": _avg(daily_carbs),
        "avg_fat_g": _avg(daily_fat),
        "total_activity_sessions": total_activity_sessions,
        "total_activity_minutes": (
            round(sum(activity_minutes_logged), 1)
            if activity_minutes_logged
            else None
        ),
        "total_meals_logged": total_meals_logged,
        "sleep_qualities": sleep_qualities,
        "moods": moods,
        "categories_logged": categories_logged,
    }


def _build_system_relevant_data(
    system_id: str, aggregates: Dict[str, Any], records: List[Dict[str, Any]]
) -> Dict[str, Any]:
    if not records:
        return {"available": False, "metrics": {}}

    if system_id == "musculoskeletal":
        metrics = {
            "total_activity_sessions": aggregates["total_activity_sessions"],
            "total_activity_minutes": aggregates["total_activity_minutes"],
            "avg_steps": aggregates["avg_steps"],
            "avg_sitting_minutes": aggregates["avg_sitting_minutes"],
            "avg_protein_g": aggregates["avg_protein_g"],
        }
    elif system_id == "cardiovascular":
        metrics = {
            "avg_steps": aggregates["avg_steps"],
            "avg_active_minutes": aggregates["avg_active_minutes"],
            "avg_sitting_minutes": aggregates["avg_sitting_minutes"],
            "avg_stress_level": aggregates["avg_stress_level"],
        }
    elif system_id == "respiratory":
        metrics = {
            "avg_active_minutes": aggregates["avg_active_minutes"],
            "total_activity_sessions": aggregates["total_activity_sessions"],
            "avg_stress_level": aggregates["avg_stress_level"],
            "avg_sitting_minutes": aggregates["avg_sitting_minutes"],
        }
    elif system_id == "digestive":
        metrics = {
            "total_meals_logged": aggregates["total_meals_logged"],
            "avg_calories": aggregates["avg_calories"],
            "avg_protein_g": aggregates["avg_protein_g"],
            "avg_carbs_g": aggregates["avg_carbs_g"],
            "avg_fat_g": aggregates["avg_fat_g"],
            "avg_water_ml": aggregates["avg_water_ml"],
        }
    elif system_id == "endocrine":
        metrics = {
            "avg_sleep_hours": aggregates["avg_sleep_hours"],
            "avg_stress_level": aggregates["avg_stress_level"],
            "avg_calories": aggregates["avg_calories"],
            "avg_active_minutes": aggregates["avg_active_minutes"],
        }
    elif system_id == "immune":
        metrics = {
            "avg_sleep_hours": aggregates["avg_sleep_hours"],
            "avg_stress_level": aggregates["avg_stress_level"],
            "avg_water_ml": aggregates["avg_water_ml"],
            "total_activity_sessions": aggregates["total_activity_sessions"],
        }
    elif system_id == "integumentary":
        metrics = {
            "avg_water_ml": aggregates["avg_water_ml"],
            "total_activity_minutes": aggregates["total_activity_minutes"],
            "avg_sleep_hours": aggregates["avg_sleep_hours"],
        }
    else:  # nervous
        metrics = {
            "avg_sleep_hours": aggregates["avg_sleep_hours"],
            "avg_focus_level": aggregates["avg_focus_level"],
            "avg_stress_level": aggregates["avg_stress_level"],
            "recent_sleep_qualities": aggregates["sleep_qualities"][:5],
        }

    has_any = any(v is not None and v != 0 and v != [] for v in metrics.values())
    return {"available": has_any, "metrics": metrics}


def get_body_systems_overview(
    db: Database, user_id: str, email: Optional[str] = None
) -> Dict[str, Any]:
    records = list_lifestyle_records(db, user_id=user_id, limit=200)
    aggregates = compute_lifestyle_aggregates(records)
    profile = get_profile(db, user_id=user_id, email=email)
    measurements = get_measurement_history(db, user_id=user_id)
    latest_impact = db["analysis_history"].find_one(
        {"user_id": user_id}, sort=[("created_at", -1)]
    )

    systems_payload = []
    for sys_item in BODY_SYSTEMS:
        saved_info = _build_system_relevant_data(sys_item["id"], aggregates, records)
        systems_payload.append(
            {
                **sys_item,
                "saved_lifestyle_data": saved_info,
            }
        )

    return {
        "systems": systems_payload,
        "regions": BODY_REGIONS,
        "days_logged": aggregates["days_logged"],
        "records_count": aggregates["records_count"],
        "aggregates": aggregates,
        "measurements_count": len(measurements),
        "latest_measurement": measurements[-1] if measurements else None,
        "latest_impact_summary": (
            {
                "created_at": latest_impact.get("created_at"),
                "positive_habits": latest_impact.get("positive_habits", [])[:2],
                "areas_for_improvement": latest_impact.get("areas_for_improvement", [])[:2],
            }
            if latest_impact
            else None
        ),
        "profile_context": {
            "exists": profile.get("exists", False),
            "name": profile.get("personal_info", {}).get("name"),
            "age": profile.get("personal_info", {}).get("age"),
            "body_baseline": profile.get("body_baseline", {}),
            "activity_level": profile.get("lifestyle_baseline", {}).get("activity_level"),
            "occupation_type": profile.get("lifestyle_baseline", {}).get("occupation_type"),
            "personal_goal": profile.get("body_baseline", {}).get("personal_goal"),
            "measurement_units": profile.get("settings", {}).get("measurement_units", "metric"),
        },
        "disclaimer": (
            "Visual & Educational Model: This 3D Human Digital Twin is a visual approximation "
            "personalized using your logged profile, measurements, and lifestyle records. It does "
            "not directly measure internal organs, body fat %, muscle mass, or clinical status."
        ),
    }


def get_dashboard_summary(
    db: Database,
    user_id: str,
    selected_date: Optional[str] = None,
    days: int = 7,
    include_ai: bool = False,
    email: Optional[str] = None,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id, email=email)
    all_records = list_lifestyle_records(db, user_id=user_id, limit=300)
    recent_records = all_records[:8]

    if selected_date:
        period_records = [r for r in all_records if r["date"] == selected_date]
    else:
        unique_dates = []
        for r in all_records:
            if r["date"] not in unique_dates:
                unique_dates.append(r["date"])
            if len(unique_dates) >= days:
                break
        target_dates = set(unique_dates)
        period_records = [r for r in all_records if r["date"] in target_dates]

    aggregates = compute_lifestyle_aggregates(period_records)
    overall_aggregates = compute_lifestyle_aggregates(all_records)
    measurements = get_measurement_history(db, user_id=user_id)
    latest_impact = db["analysis_history"].find_one(
        {"user_id": user_id}, sort=[("created_at", -1)]
    )

    body_systems_preview = [
        {
            "id": sys_item["id"],
            "name": sys_item["name"],
            "accent": sys_item["accent"],
            "has_logged_factors": _build_system_relevant_data(
                sys_item["id"], aggregates, period_records
            )["available"],
        }
        for sys_item in BODY_SYSTEMS
    ]

    # Daily trend series for Dashboard (chronological)
    by_day = _group_records_by_date(period_records)
    daily_trends = []
    for dt in sorted(by_day.keys()):
        b = by_day[dt]
        daily_trends.append(
            {
                "date": dt,
                "steps": max(b["steps"]) if b["steps"] else None,
                "sleep_hours": round(sum(b["sleep_hours"]), 2) if b["sleep_hours"] else None,
                "water_ml": round(sum(b["water_ml"])) if b["water_ml"] else None,
                "calories": (
                    round(
                        sum(
                            float(m["calories"])
                            for m in b["nutrition"]
                            if m.get("calories") is not None
                        ),
                        1,
                    )
                    if any(m.get("calories") is not None for m in b["nutrition"])
                    else None
                ),
            }
        )

    ai_dashboard_insight = None
    ai_dashboard_error = None
    if include_ai and all_records:
        try:
            ai_dashboard_insight = generate_dashboard_insight(
                profile_summary={
                    "activity_level": profile.get("lifestyle_baseline", {}).get("activity_level"),
                    "personal_goal": profile.get("body_baseline", {}).get("personal_goal"),
                },
                metrics_summary=aggregates,
                db=db,
                user_id=user_id,
            )
        except GeminiUnavailableError as exc:
            ai_dashboard_error = str(exc)

    return {
        "profile": profile,
        "selected_date": selected_date,
        "period_days": days,
        "has_records": len(all_records) > 0,
        "total_records_count": len(all_records),
        "period_summary": aggregates,
        "overall_summary": overall_aggregates,
        "daily_trends": daily_trends,
        "recent_records": recent_records,
        "body_systems_overview": body_systems_preview,
        "ai_dashboard_insight": ai_dashboard_insight,
        "ai_dashboard_error": ai_dashboard_error,
        "latest_impact_summary": (
            {
                "created_at": latest_impact.get("created_at"),
                "records_analyzed": latest_impact.get("records_analyzed"),
                "positive_habits": latest_impact.get("positive_habits", [])[:3],
                "areas_for_improvement": latest_impact.get("areas_for_improvement", [])[:3],
            }
            if latest_impact
            else None
        ),
        "evolution_summary": {
            "lifestyle_days_logged": overall_aggregates["days_logged"],
            "measurement_points_count": len(measurements),
            "earliest_date": all_records[-1]["date"] if all_records else None,
            "latest_date": all_records[0]["date"] if all_records else None,
            "latest_weight": (
                measurements[-1].get("weight")
                if measurements
                else profile.get("body_baseline", {}).get("current_weight")
            ),
            "measurement_units": profile.get("settings", {}).get(
                "measurement_units", "metric"
            ),
        },
    }


def analyze_body_impact(
    db: Database,
    user_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    include_ai: bool = True,
    email: Optional[str] = None,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id, email=email)
    records = list_lifestyle_records(
        db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        limit=300,
    )
    aggregates = compute_lifestyle_aggregates(records)

    if not records:
        return {
            "user_id": user_id,
            "start_date": start_date,
            "end_date": end_date,
            "records_analyzed": 0,
            "days_analyzed": 0,
            "has_sufficient_data": False,
            "summary_metrics": aggregates,
            "system_impacts": [],
            "positive_habits": [],
            "areas_for_improvement": [],
            "practical_suggestions": [],
            "limitations_and_missing_data": [
                "No lifestyle records were found for the selected date range."
            ],
            "ai_insights": None,
            "ai_generated": False,
            "ai_error": None,
            "disclaimer": EDUCATIONAL_DISCLAIMER,
        }

    positive_habits: List[str] = []
    areas_for_improvement: List[str] = []
    practical_suggestions: List[str] = []
    limitations: List[str] = [
        "All entries are self-reported and reflect correlation/patterns rather than clinical causality.",
        "AVENOUR does not directly measure internal biomarkers, hormones, or organ metrics.",
    ]

    if aggregates["avg_sleep_hours"] is None:
        limitations.append("Sleep duration was not logged in this period.")
    elif 7.0 <= aggregates["avg_sleep_hours"] <= 9.0:
        positive_habits.append(
            f"Logged sleep averages {aggregates['avg_sleep_hours']} hours/night, aligning with general 7-9 hour adult sleep guidance."
        )
    elif aggregates["avg_sleep_hours"] < 7.0:
        areas_for_improvement.append(
            f"Logged sleep averages {aggregates['avg_sleep_hours']} hours/night, below typical 7-9 hour adult recovery ranges."
        )
        practical_suggestions.append(
            "Consider protecting a consistent wind-down schedule to support sleep opportunity."
        )

    if aggregates["avg_steps"] is None:
        limitations.append("Daily step counts were not logged in this period.")
    elif aggregates["avg_steps"] >= 7000:
        positive_habits.append(
            f"Daily movement averages {int(round(aggregates['avg_steps']))} steps, supporting regular weight-bearing circulation."
        )
    else:
        areas_for_improvement.append(
            f"Logged steps average {int(round(aggregates['avg_steps']))}/day, leaving room for extra light walking."
        )
        practical_suggestions.append(
            "Add brief 10-minute walking breaks after meals or between seated tasks."
        )

    if aggregates["avg_sitting_minutes"] is None:
        limitations.append("Sitting duration was not logged in this period.")
    elif aggregates["avg_sitting_minutes"] <= 360:
        positive_habits.append(
            f"Average logged sitting is {int(round(aggregates['avg_sitting_minutes']))} min/day."
        )
    elif aggregates["avg_sitting_minutes"] >= 480:
        areas_for_improvement.append(
            f"Average sitting duration is {int(round(aggregates['avg_sitting_minutes']))} min/day (~{round(aggregates['avg_sitting_minutes'] / 60, 1)} hours)."
        )
        practical_suggestions.append(
            "Stand or stretch for 2-3 minutes every 45-60 minutes of desk work."
        )

    if aggregates["avg_water_ml"] is None:
        limitations.append("Hydration intake was not logged in this period.")
    elif aggregates["avg_water_ml"] >= 2000:
        positive_habits.append(
            f"Logged hydration averages {int(round(aggregates['avg_water_ml']))} ml/day."
        )
    elif aggregates["avg_water_ml"] < 1500:
        areas_for_improvement.append(
            f"Logged hydration averages {int(round(aggregates['avg_water_ml']))} ml/day."
        )
        practical_suggestions.append(
            "Keep water accessible across work blocks and meals to support consistent hydration."
        )

    if aggregates["total_meals_logged"] == 0:
        limitations.append("No nutrition/meal records were logged in this period.")
    elif aggregates["avg_calories"] is None:
        limitations.append("Meals were logged without calorie/macronutrient estimates.")

    if aggregates["avg_stress_level"] is None:
        limitations.append("Wellness stress ratings were not logged in this period.")
    elif aggregates["avg_stress_level"] <= 4.0:
        positive_habits.append(
            f"Self-reported stress averages {aggregates['avg_stress_level']}/10."
        )
    elif aggregates["avg_stress_level"] >= 7.0:
        areas_for_improvement.append(
            f"Self-reported stress averages {aggregates['avg_stress_level']}/10."
        )
        practical_suggestions.append(
            "Incorporate short slow-breathing pauses or light outdoor walks to ease perceived strain."
        )

    if aggregates["total_activity_sessions"] > 0:
        positive_habits.append(
            f"Recorded {aggregates['total_activity_sessions']} physical activity session(s) across {aggregates['days_logged']} day(s)."
        )
    else:
        areas_for_improvement.append(
            "No structured physical activity sessions were logged in this date range."
        )
        practical_suggestions.append(
            "Include accessible moderate activities such as brisk walking, cycling, or mobility sessions."
        )

    if not positive_habits:
        positive_habits.append(
            f"Consistent tracking across {aggregates['days_logged']} day(s) provides real baseline visibility."
        )
    if not practical_suggestions:
        practical_suggestions.append(
            "Continue logging meals, movement, sleep, hydration, and wellness consistently to strengthen multi-week insights."
        )

    system_impacts = _build_impact_cards(aggregates)

    ai_insights: Optional[str] = None
    ai_generated = False
    ai_error: Optional[str] = None

    if include_ai:
        dates = sorted({r["date"] for r in records})
        date_label = f"{start_date or dates[0]} to {end_date or dates[-1]}"
        profile_summary = {
            "age": profile.get("personal_info", {}).get("age"),
            "activity_level": profile.get("lifestyle_baseline", {}).get("activity_level"),
            "occupation_type": profile.get("lifestyle_baseline", {}).get("occupation_type"),
            "typical_sleep_duration": profile.get("lifestyle_baseline", {}).get("typical_sleep_duration"),
            "personal_goal": profile.get("body_baseline", {}).get("personal_goal"),
        }
        try:
            ai_insights = generate_body_impact_explanation(
                profile_summary=profile_summary,
                metrics_summary=aggregates,
                records_count=len(records),
                date_range_label=date_label,
                db=db,
                user_id=user_id,
            )
            ai_generated = True
        except GeminiUnavailableError as exc:
            ai_error = str(exc)

    db["analysis_history"].insert_one(
        {
            "user_id": user_id,
            "start_date": start_date,
            "end_date": end_date,
            "records_analyzed": len(records),
            "days_analyzed": aggregates["days_logged"],
            "positive_habits": positive_habits,
            "areas_for_improvement": areas_for_improvement,
            "created_at": datetime.now(timezone.utc),
        }
    )

    return {
        "user_id": user_id,
        "start_date": start_date,
        "end_date": end_date,
        "records_analyzed": len(records),
        "days_analyzed": aggregates["days_logged"],
        "has_sufficient_data": True,
        "summary_metrics": aggregates,
        "system_impacts": system_impacts,
        "positive_habits": positive_habits,
        "areas_for_improvement": areas_for_improvement,
        "practical_suggestions": practical_suggestions,
        "limitations_and_missing_data": limitations,
        "ai_insights": ai_insights,
        "ai_generated": ai_generated,
        "ai_error": ai_error,
        "disclaimer": EDUCATIONAL_DISCLAIMER,
    }


def _build_impact_cards(aggregates: Dict[str, Any]) -> List[Dict[str, Any]]:
    cards = []
    for system in BODY_SYSTEMS:
        sys_id = system["id"]
        factors: List[str] = []
        obs = ""

        if sys_id == "musculoskeletal":
            if aggregates["total_activity_sessions"] > 0:
                factors.append(
                    f"{aggregates['total_activity_sessions']} activity session(s) ({aggregates['total_activity_minutes']} min total)"
                )
            if aggregates["avg_steps"] is not None:
                factors.append(f"Average steps: {int(round(aggregates['avg_steps']))}/day")
            if aggregates["avg_sitting_minutes"] is not None:
                factors.append(f"Sitting duration: {int(round(aggregates['avg_sitting_minutes']))} min/day")
            if aggregates["avg_protein_g"] is not None:
                factors.append(f"Average protein: {aggregates['avg_protein_g']} g/day")
            obs = (
                "Logged activity, steps, sitting, and protein provide context on mechanical loading and tissue recovery."
                if factors
                else "No physical activity, steps, or protein logs available for musculoskeletal context."
            )
        elif sys_id == "cardiovascular":
            if aggregates["avg_steps"] is not None:
                factors.append(f"Average steps: {int(round(aggregates['avg_steps']))}/day")
            if aggregates["avg_active_minutes"] is not None:
                factors.append(f"Average active minutes: {aggregates['avg_active_minutes']} min/day")
            if aggregates["avg_sitting_minutes"] is not None:
                factors.append(f"Average sitting: {int(round(aggregates['avg_sitting_minutes']))} min/day")
            obs = (
                "Movement volume and sedentary balance reflect circulatory demand habits in your logs."
                if factors
                else "Log movement or activity records to inspect cardiovascular lifestyle context."
            )
        elif sys_id == "respiratory":
            if aggregates["avg_active_minutes"] is not None:
                factors.append(f"Average active minutes: {aggregates['avg_active_minutes']} min/day")
            if aggregates["avg_stress_level"] is not None:
                factors.append(f"Average perceived stress: {aggregates['avg_stress_level']}/10")
            obs = (
                "Aerobic movement challenges breathing capacity, while stress can coincide with breathing depth changes."
                if factors
                else "Log active minutes or wellness stress to connect respiratory context."
            )
        elif sys_id == "digestive":
            if aggregates["total_meals_logged"] > 0:
                factors.append(f"{aggregates['total_meals_logged']} meal entry/entries logged")
            if aggregates["avg_calories"] is not None:
                factors.append(f"Average calories: {int(round(aggregates['avg_calories']))} kcal/day")
            if aggregates["avg_water_ml"] is not None:
                factors.append(f"Average water: {int(round(aggregates['avg_water_ml']))} ml/day")
            obs = (
                "Recorded meals and hydration reflect daily digestive substrate and fluid availability."
                if factors
                else "Log nutrition or hydration records to view digestive lifestyle patterns."
            )
        elif sys_id == "endocrine":
            if aggregates["avg_sleep_hours"] is not None:
                factors.append(f"Average sleep: {aggregates['avg_sleep_hours']} hrs/night")
            if aggregates["avg_stress_level"] is not None:
                factors.append(f"Average stress: {aggregates['avg_stress_level']}/10")
            if aggregates["avg_calories"] is not None:
                factors.append(f"Average energy intake: {int(round(aggregates['avg_calories']))} kcal/day")
            obs = (
                "Sleep consistency, stress load, and meal energy supply align with general circadian and metabolic signaling."
                if factors
                else "Log sleep, stress, or nutrition to view endocrine lifestyle context."
            )
        elif sys_id == "immune":
            if aggregates["avg_sleep_hours"] is not None:
                factors.append(f"Average sleep: {aggregates['avg_sleep_hours']} hrs/night")
            if aggregates["avg_stress_level"] is not None:
                factors.append(f"Average stress: {aggregates['avg_stress_level']}/10")
            if aggregates["total_activity_sessions"] > 0:
                factors.append(f"{aggregates['total_activity_sessions']} activity session(s)")
            obs = (
                "Sleep duration, moderate activity, and stress balance relate to overall recovery readiness."
                if factors
                else "Log sleep, activity, or wellness to view immune recovery lifestyle context."
            )
        elif sys_id == "integumentary":
            if aggregates["avg_water_ml"] is not None:
                factors.append(f"Average water: {int(round(aggregates['avg_water_ml']))} ml/day")
            if aggregates["total_activity_minutes"] is not None:
                factors.append(f"Total exercise duration: {aggregates['total_activity_minutes']} min")
            obs = (
                "Hydration and exercise sweating patterns relate to thermoregulation and skin fluid balance."
                if factors
                else "Log hydration or physical activity to inspect integumentary context."
            )
        else:  # nervous
            if aggregates["avg_sleep_hours"] is not None:
                factors.append(f"Average sleep: {aggregates['avg_sleep_hours']} hrs/night")
            if aggregates["avg_focus_level"] is not None:
                factors.append(f"Average focus: {aggregates['avg_focus_level']}/10")
            if aggregates["avg_stress_level"] is not None:
                factors.append(f"Average stress: {aggregates['avg_stress_level']}/10")
            obs = (
                "Self-reported sleep, focus, and stress entries track perceived cognitive and autonomic load."
                if factors
                else "Log sleep or wellness entries to inspect nervous system lifestyle context."
            )

        cards.append(
            {
                "system_id": sys_id,
                "system_name": system["name"],
                "observed_factors": factors,
                "general_physiological_link": system["basic_function"],
                "personalized_observation": obs,
                "data_status": "logged" if factors else "unavailable",
            }
        )
    return cards


def get_cause_effect_insights(db: Database, user_id: str) -> Dict[str, Any]:
    records = list_lifestyle_records(db, user_id=user_id, limit=200)
    aggregates = compute_lifestyle_aggregates(records)

    enriched_chains = []
    for chain in CAUSE_EFFECT_CHAINS:
        metric_key = chain["metric_key"]
        observed_val = aggregates.get(metric_key)
        enriched_chains.append(
            {
                **chain,
                "user_observed_value": observed_val,
                "has_user_data": observed_val is not None,
            }
        )

    return {
        "chains": enriched_chains,
        "days_logged": aggregates["days_logged"],
        "summary_metrics": aggregates,
        "scientific_notice": (
            "Distinction Notice: These pathways summarize established general physiological "
            "relationships in human biology. Your saved metrics provide personal context only "
            "and do not prove individual medical causation."
        ),
    }


def get_body_evolution(
    db: Database,
    user_id: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    email: Optional[str] = None,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id, email=email)
    records = list_lifestyle_records(
        db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        limit=500,
    )
    measurements = get_measurement_history(db, user_id=user_id)
    by_day = _group_records_by_date(records)
    sorted_dates = sorted(by_day.keys())

    series = []
    for dt in sorted_dates:
        b = by_day[dt]
        cals = [float(m["calories"]) for m in b["nutrition"] if m.get("calories") is not None]
        prot = [float(m["protein_g"]) for m in b["nutrition"] if m.get("protein_g") is not None]
        act_mins = (
            sum(float(a["duration_minutes"]) for a in b["physical_activities"])
            if b["physical_activities"]
            else None
        )
        series.append(
            {
                "date": dt,
                "records_count": b["records_count"],
                "steps": max(b["steps"]) if b["steps"] else None,
                "active_minutes": sum(b["active_minutes"]) if b["active_minutes"] else None,
                "activity_session_minutes": act_mins,
                "sitting_minutes": sum(b["sitting_minutes"]) if b["sitting_minutes"] else None,
                "sleep_hours": round(sum(b["sleep_hours"]), 2) if b["sleep_hours"] else None,
                "focus_level": (
                    round(sum(b["focus_levels"]) / len(b["focus_levels"]), 1)
                    if b["focus_levels"]
                    else None
                ),
                "stress_level": (
                    round(sum(b["stress_levels"]) / len(b["stress_levels"]), 1)
                    if b["stress_levels"]
                    else None
                ),
                "water_ml": round(sum(b["water_ml"])) if b["water_ml"] else None,
                "calories": round(sum(cals), 1) if cals else None,
                "protein_g": round(sum(prot), 1) if prot else None,
            }
        )

    comparison = None
    if len(sorted_dates) >= 2:
        midpoint = len(sorted_dates) // 2
        early_dates = set(sorted_dates[:midpoint])
        recent_dates = set(sorted_dates[midpoint:])
        early_agg = compute_lifestyle_aggregates(
            [r for r in records if r["date"] in early_dates]
        )
        recent_agg = compute_lifestyle_aggregates(
            [r for r in records if r["date"] in recent_dates]
        )
        comparison = {
            "early_period": f"{sorted_dates[0]} to {sorted_dates[midpoint - 1]}",
            "recent_period": f"{sorted_dates[midpoint]} to {sorted_dates[-1]}",
            "early": early_agg,
            "recent": recent_agg,
        }

    return {
        "has_sufficient_history": len(sorted_dates) >= 2,
        "days_count": len(sorted_dates),
        "records_count": len(records),
        "timeline": series,
        "comparison": comparison,
        "body_measurements": {
            "profile_baseline": profile.get("body_baseline", {}),
            "measurement_units": profile.get("settings", {}).get(
                "measurement_units", "metric"
            ),
            "history": measurements,
        },
        "disclaimer": (
            "All trends and comparisons are computed strictly from your actual saved MongoDB "
            "lifestyle and measurement records. Missing dates or fields are omitted rather than estimated."
        ),
    }
