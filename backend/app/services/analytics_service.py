from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from pymongo.database import Database

from app.services.gemini_service import (
    EDUCATIONAL_DISCLAIMER,
    GeminiUnavailableError,
    generate_body_impact_explanation,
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


def compute_lifestyle_aggregates(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Aggregate only logged non-null lifestyle values. Missing data stays None."""
    if not records:
        return {
            "days_logged": 0,
            "avg_steps": None,
            "avg_active_minutes": None,
            "avg_sitting_minutes": None,
            "avg_sleep_hours": None,
            "avg_focus_level": None,
            "avg_stress_level": None,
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
        }

    steps_vals: List[float] = []
    active_vals: List[float] = []
    sitting_vals: List[float] = []
    sleep_vals: List[float] = []
    focus_vals: List[float] = []
    stress_vals: List[float] = []
    water_vals: List[float] = []

    daily_calories: List[float] = []
    daily_protein: List[float] = []
    daily_carbs: List[float] = []
    daily_fat: List[float] = []

    total_activity_sessions = 0
    activity_minutes_logged: List[float] = []
    total_meals_logged = 0
    sleep_qualities: List[str] = []
    moods: List[str] = []

    for rec in records:
        mv = rec.get("movement") or {}
        if mv.get("steps") is not None:
            steps_vals.append(float(mv["steps"]))
        if mv.get("active_minutes") is not None:
            active_vals.append(float(mv["active_minutes"]))

        sit = rec.get("sitting") or {}
        if sit.get("sitting_duration_minutes") is not None:
            sitting_vals.append(float(sit["sitting_duration_minutes"]))

        slp = rec.get("sleep") or {}
        if slp.get("sleep_duration_hours") is not None:
            sleep_vals.append(float(slp["sleep_duration_hours"]))
        if slp.get("sleep_quality"):
            sleep_qualities.append(slp["sleep_quality"])

        mw = rec.get("mental_wellness") or {}
        if mw.get("focus_level") is not None:
            focus_vals.append(float(mw["focus_level"]))
        if mw.get("stress_level") is not None:
            stress_vals.append(float(mw["stress_level"]))
        if mw.get("mood"):
            moods.append(mw["mood"])

        add = rec.get("additional_info") or {}
        if add.get("water_intake_ml") is not None:
            water_vals.append(float(add["water_intake_ml"]))

        activities = rec.get("physical_activities") or []
        total_activity_sessions += len(activities)
        if activities:
            day_act_mins = sum(
                float(a["duration_minutes"])
                for a in activities
                if a.get("duration_minutes") is not None
            )
            activity_minutes_logged.append(day_act_mins)

        meals = rec.get("nutrition") or []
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

    return {
        "days_logged": len(records),
        "avg_steps": _avg(steps_vals),
        "avg_active_minutes": _avg(active_vals),
        "avg_sitting_minutes": _avg(sitting_vals),
        "avg_sleep_hours": _avg(sleep_vals),
        "avg_focus_level": _avg(focus_vals),
        "avg_stress_level": _avg(stress_vals),
        "avg_water_ml": _avg(water_vals),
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
    }


def _build_system_relevant_data(
    system_id: str, aggregates: Dict[str, Any], records: List[Dict[str, Any]]
) -> Dict[str, Any]:
    if not records:
        return {"available": False, "metrics": {}}

    if system_id == "muscular":
        metrics = {
            "total_activity_sessions": aggregates["total_activity_sessions"],
            "total_activity_minutes": aggregates["total_activity_minutes"],
            "avg_protein_g": aggregates["avg_protein_g"],
            "avg_sleep_hours": aggregates["avg_sleep_hours"],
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
    elif system_id == "skeletal":
        metrics = {
            "avg_steps": aggregates["avg_steps"],
            "avg_sitting_minutes": aggregates["avg_sitting_minutes"],
            "total_activity_sessions": aggregates["total_activity_sessions"],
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
    db: Database, user_id: str = "default-user"
) -> Dict[str, Any]:
    records = list_lifestyle_records(db, user_id=user_id, limit=30)
    aggregates = compute_lifestyle_aggregates(records)
    profile = get_profile(db, user_id=user_id)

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
        "profile_context": {
            "exists": profile.get("exists", False),
            "activity_level": profile.get("lifestyle_baseline", {}).get("activity_level"),
            "occupation_type": profile.get("lifestyle_baseline", {}).get("occupation_type"),
            "personal_goal": profile.get("body_baseline", {}).get("personal_goal"),
        },
        "disclaimer": (
            "Educational visualization only: AVENOUR maps your self-reported lifestyle "
            "records to general anatomical and physiological principles. It does not "
            "directly measure internal organs or clinical status."
        ),
    }


def get_dashboard_summary(
    db: Database,
    user_id: str = "default-user",
    selected_date: Optional[str] = None,
    days: int = 7,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id)
    all_records = list_lifestyle_records(db, user_id=user_id, limit=60)
    recent_records = all_records[:5]

    if selected_date:
        period_records = [r for r in all_records if r["date"] == selected_date]
    else:
        period_records = all_records[:days]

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

    return {
        "profile": profile,
        "selected_date": selected_date,
        "period_days": days,
        "has_records": len(all_records) > 0,
        "total_records_count": len(all_records),
        "period_summary": aggregates,
        "overall_summary": overall_aggregates,
        "recent_records": recent_records,
        "body_systems_overview": body_systems_preview,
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
            "lifestyle_days_logged": len(all_records),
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
    user_id: str = "default-user",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    include_ai: bool = True,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id)
    records = list_lifestyle_records(
        db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        limit=120,
    )
    aggregates = compute_lifestyle_aggregates(records)

    if not records:
        return {
            "user_id": user_id,
            "start_date": start_date,
            "end_date": end_date,
            "records_analyzed": 0,
            "has_sufficient_data": False,
            "summary_metrics": aggregates,
            "system_impacts": [],
            "positive_habits": [],
            "areas_for_improvement": [],
            "practical_suggestions": [],
            "ai_insights": None,
            "ai_generated": False,
            "ai_error": None,
            "disclaimer": EDUCATIONAL_DISCLAIMER,
        }

    positive_habits: List[str] = []
    areas_for_improvement: List[str] = []
    practical_suggestions: List[str] = []

    avg_sleep = aggregates["avg_sleep_hours"]
    if avg_sleep is not None:
        if 7.0 <= avg_sleep <= 9.0:
            positive_habits.append(
                f"Logged sleep averages {avg_sleep} hours/night, aligning with general adult sleep duration guidance (7-9 hours)."
            )
        elif avg_sleep < 7.0:
            areas_for_improvement.append(
                f"Logged sleep averages {avg_sleep} hours/night, which is below typical 7-9 hour adult recovery ranges."
            )
            practical_suggestions.append(
                "Consider protecting a consistent wind-down window to gradually increase total sleep opportunity."
            )

    avg_steps = aggregates["avg_steps"]
    if avg_steps is not None:
        if avg_steps >= 7000:
            positive_habits.append(
                f"Daily movement averages {int(round(avg_steps))} steps, providing steady weight-bearing and circulatory stimulus."
            )
        else:
            areas_for_improvement.append(
                f"Logged daily steps average {int(round(avg_steps))}, leaving room for additional light walking volume."
            )
            practical_suggestions.append(
                "Add short 10-minute walking breaks after meals or between work blocks to gently raise daily step volume."
            )

    avg_sitting = aggregates["avg_sitting_minutes"]
    if avg_sitting is not None:
        if avg_sitting <= 360:
            positive_habits.append(
                f"Average logged sitting time is {int(round(avg_sitting))} min/day, keeping prolonged static posture relatively moderated."
            )
        elif avg_sitting >= 480:
            areas_for_improvement.append(
                f"Average logged sitting duration is {int(round(avg_sitting))} min/day (~{round(avg_sitting / 60, 1)} hours), indicating extended sedentary load."
            )
            practical_suggestions.append(
                "Try standing or stretching for 2-3 minutes every 45-60 minutes of desk work to support spinal comfort and leg circulation."
            )

    avg_stress = aggregates["avg_stress_level"]
    if avg_stress is not None:
        if avg_stress <= 4.0:
            positive_habits.append(
                f"Self-reported stress averages {avg_stress}/10, reflecting manageable perceived daily strain."
            )
        elif avg_stress >= 7.0:
            areas_for_improvement.append(
                f"Self-reported stress averages {avg_stress}/10, which may coincide with higher autonomic arousal."
            )
            practical_suggestions.append(
                "Incorporate brief slow-breathing pauses or low-intensity outdoor walks to support nervous system down-regulation."
            )

    avg_water = aggregates["avg_water_ml"]
    if avg_water is not None:
        if avg_water >= 2000:
            positive_habits.append(
                f"Logged hydration averages {int(round(avg_water))} ml/day, supporting digestive transit and thermoregulation."
            )
        elif avg_water < 1500:
            areas_for_improvement.append(
                f"Logged water intake averages {int(round(avg_water))} ml/day, which is relatively modest."
            )
            practical_suggestions.append(
                "Keep water accessible during work and meals to support consistent daily hydration."
            )

    if aggregates["total_activity_sessions"] > 0:
        positive_habits.append(
            f"Recorded {aggregates['total_activity_sessions']} structured physical activity session(s) across {aggregates['days_logged']} logged day(s)."
        )
    else:
        areas_for_improvement.append(
            "No structured physical activity sessions were logged in this date range."
        )
        practical_suggestions.append(
            "Schedule accessible moderate activities such as brisk walking, cycling, or mobility routines as your baseline allows."
        )

    if not positive_habits:
        positive_habits.append(
            f"Consistent self-tracking across {aggregates['days_logged']} day(s) builds visibility into daily habits."
        )
    if not practical_suggestions:
        practical_suggestions.append(
            "Continue logging sleep, movement, nutrition, and stress regularly to uncover clearer multi-week patterns."
        )

    system_impacts = _build_impact_cards(aggregates)

    ai_insights: Optional[str] = None
    ai_generated = False
    ai_error: Optional[str] = None

    if include_ai:
        date_label = (
            f"{start_date or records[-1]['date']} to {end_date or records[0]['date']}"
        )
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
            )
            ai_generated = True
        except GeminiUnavailableError as exc:
            ai_error = str(exc)

    # Save analysis summary in analysis_history for Dashboard continuity
    db["analysis_history"].insert_one(
        {
            "user_id": user_id,
            "start_date": start_date,
            "end_date": end_date,
            "records_analyzed": len(records),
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
        "has_sufficient_data": True,
        "summary_metrics": aggregates,
        "system_impacts": system_impacts,
        "positive_habits": positive_habits,
        "areas_for_improvement": areas_for_improvement,
        "practical_suggestions": practical_suggestions,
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

        if sys_id == "muscular":
            if aggregates["total_activity_sessions"] > 0:
                factors.append(
                    f"{aggregates['total_activity_sessions']} activity session(s) ({aggregates['total_activity_minutes']} min total)"
                )
            if aggregates["avg_protein_g"] is not None:
                factors.append(f"Average logged protein: {aggregates['avg_protein_g']} g/day")
            if aggregates["avg_sleep_hours"] is not None:
                factors.append(f"Average logged sleep: {aggregates['avg_sleep_hours']} hrs/night")
            obs = (
                "Logged activity, protein, and sleep entries provide context on muscular stimulus and recovery opportunity."
                if factors
                else "No physical activity, protein, or sleep data was logged for muscular context."
            )

        elif sys_id == "cardiovascular":
            if aggregates["avg_steps"] is not None:
                factors.append(f"Average steps: {int(round(aggregates['avg_steps']))}/day")
            if aggregates["avg_active_minutes"] is not None:
                factors.append(f"Average active minutes: {aggregates['avg_active_minutes']} min/day")
            if aggregates["avg_sitting_minutes"] is not None:
                factors.append(f"Average sitting: {int(round(aggregates['avg_sitting_minutes']))} min/day")
            obs = (
                "Movement volume and sedentary sitting balance reflect circulatory demand habits in your logs."
                if factors
                else "Log steps, active minutes, or sitting time to inspect cardiovascular lifestyle context."
            )

        elif sys_id == "respiratory":
            if aggregates["avg_active_minutes"] is not None:
                factors.append(f"Average active minutes: {aggregates['avg_active_minutes']} min/day")
            if aggregates["avg_stress_level"] is not None:
                factors.append(f"Average perceived stress: {aggregates['avg_stress_level']}/10")
            obs = (
                "Aerobic movement challenges breathing capacity, while perceived stress can influence breathing depth."
                if factors
                else "Log active minutes or stress levels to connect respiratory lifestyle context."
            )

        elif sys_id == "digestive":
            if aggregates["total_meals_logged"] > 0:
                factors.append(f"{aggregates['total_meals_logged']} meal entry/entries logged")
            if aggregates["avg_calories"] is not None:
                factors.append(f"Average logged calories: {int(round(aggregates['avg_calories']))} kcal/day")
            if aggregates["avg_water_ml"] is not None:
                factors.append(f"Average water intake: {int(round(aggregates['avg_water_ml']))} ml/day")
            obs = (
                "Recorded meals and hydration reflect daily digestive substrate and fluid availability."
                if factors
                else "Log meals or water intake to examine digestive lifestyle patterns."
            )

        elif sys_id == "skeletal":
            if aggregates["avg_steps"] is not None:
                factors.append(f"Weight-bearing steps: {int(round(aggregates['avg_steps']))}/day")
            if aggregates["avg_sitting_minutes"] is not None:
                factors.append(f"Sitting duration: {int(round(aggregates['avg_sitting_minutes']))} min/day")
            obs = (
                "Walking volume applies cyclical bone loading, whereas extended sitting increases static spinal load."
                if factors
                else "Log steps or sitting time to view skeletal loading context."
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
                else "Log sleep, focus, or stress to inspect nervous system lifestyle context."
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


def get_cause_effect_insights(
    db: Database, user_id: str = "default-user"
) -> Dict[str, Any]:
    records = list_lifestyle_records(db, user_id=user_id, limit=30)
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
            "Distinction Notice: The flow diagrams represent established general physiological "
            "relationships observed in human biology. Your saved metrics provide personal context "
            "only and do not prove individual medical causation."
        ),
    }


def get_body_evolution(
    db: Database,
    user_id: str = "default-user",
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
) -> Dict[str, Any]:
    profile = get_profile(db, user_id=user_id)
    records = list_lifestyle_records(
        db,
        user_id=user_id,
        start_date=start_date,
        end_date=end_date,
        limit=365,
    )
    # Sort chronologically ascending for charts
    chronological = sorted(records, key=lambda r: r["date"])
    measurements = get_measurement_history(db, user_id=user_id)

    series = []
    for rec in chronological:
        mv = rec.get("movement") or {}
        sit = rec.get("sitting") or {}
        slp = rec.get("sleep") or {}
        mw = rec.get("mental_wellness") or {}
        add = rec.get("additional_info") or {}
        meals = rec.get("nutrition") or []
        activities = rec.get("physical_activities") or []

        cals = [float(m["calories"]) for m in meals if m.get("calories") is not None]
        prot = [float(m["protein_g"]) for m in meals if m.get("protein_g") is not None]
        act_mins = (
            sum(float(a["duration_minutes"]) for a in activities)
            if activities
            else None
        )

        series.append(
            {
                "date": rec["date"],
                "steps": mv.get("steps"),
                "active_minutes": mv.get("active_minutes"),
                "activity_session_minutes": act_mins,
                "sitting_minutes": sit.get("sitting_duration_minutes"),
                "sleep_hours": slp.get("sleep_duration_hours"),
                "focus_level": mw.get("focus_level"),
                "stress_level": mw.get("stress_level"),
                "water_ml": add.get("water_intake_ml"),
                "calories": round(sum(cals), 1) if cals else None,
                "protein_g": round(sum(prot), 1) if prot else None,
            }
        )

    comparison = None
    if len(chronological) >= 2:
        midpoint = len(chronological) // 2
        early_agg = compute_lifestyle_aggregates(chronological[:midpoint])
        recent_agg = compute_lifestyle_aggregates(chronological[midpoint:])
        comparison = {
            "early_period": f"{chronological[0]['date']} to {chronological[midpoint - 1]['date']}",
            "recent_period": f"{chronological[midpoint]['date']} to {chronological[-1]['date']}",
            "early": early_agg,
            "recent": recent_agg,
        }

    return {
        "has_sufficient_history": len(chronological) >= 2,
        "records_count": len(chronological),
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
            "All trends and comparisons are computed strictly from your actual saved lifestyle "
            "and profile records. Missing fields are omitted rather than estimated."
        ),
    }
