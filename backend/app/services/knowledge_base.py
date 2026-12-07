from typing import Any, Dict, List


BODY_SYSTEMS: List[Dict[str, Any]] = [
    {
        "id": "muscular",
        "name": "Muscular System",
        "accent": "red",
        "basic_function": (
            "Generates force for movement, maintains posture and joint stability, "
            "and supports metabolic energy use during physical activity."
        ),
        "related_lifestyle_factors": [
            "Physical activity duration and intensity",
            "Daily protein intake and total energy availability",
            "Movement volume (steps and active minutes)",
            "Prolonged sitting duration",
            "Sleep duration for neuromuscular recovery",
        ],
        "educational_explanation": (
            "Skeletal muscle fibers adapt to mechanical loading through muscle protein "
            "turnover and neuromuscular coordination. Regular resistance or aerobic movement "
            "stimulates cellular energy pathways, while adequate dietary protein and sleep "
            "support tissue repair. Prolonged uninterrupted sitting reduces muscular contractile "
            "activity in the lower body."
        ),
        "related_body_regions": ["upper_limbs", "core_torso", "lower_limbs", "neck_shoulders"],
    },
    {
        "id": "cardiovascular",
        "name": "Cardiovascular System",
        "accent": "red",
        "basic_function": (
            "Circulates blood throughout the body to deliver oxygen, nutrients, and hormones "
            "while removing metabolic byproducts and assisting temperature regulation."
        ),
        "related_lifestyle_factors": [
            "Aerobic and vigorous physical activity",
            "Daily step count and active minutes",
            "Prolonged sedentary sitting time",
            "Sleep duration and perceived sleep quality",
            "Perceived stress levels and hydration",
        ],
        "educational_explanation": (
            "During physical movement, cardiac output increases to supply working tissues with "
            "oxygenated blood. Consistent moderate-to-vigorous activity is widely associated in "
            "exercise physiology with improved vascular responsiveness and endurance capacity. "
            "Extended sitting can slow peripheral venous return, whereas breaking up sitting "
            "periods with light movement supports circulation."
        ),
        "related_body_regions": ["chest_thorax", "upper_limbs", "lower_limbs", "head_brain"],
    },
    {
        "id": "respiratory",
        "name": "Respiratory System",
        "accent": "cyan",
        "basic_function": (
            "Facilitates gas exchange by bringing oxygen into the bloodstream and expelling "
            "carbon dioxide to maintain acid-base balance."
        ),
        "related_lifestyle_factors": [
            "Physical activity intensity and endurance duration",
            "Active minutes and daily steps",
            "Postural habits during sitting",
            "Stress levels affecting breathing patterns",
        ],
        "educational_explanation": (
            "Ventilation rate and tidal volume scale dynamically with physical exertion to match "
            "muscular oxygen demand. Aerobic activities train respiratory muscle endurance and "
            "oxygen-delivery efficiency. Conversely, high acute stress often correlates with "
            "shallower thoracic breathing, while slumped sitting can mechanically restrict full "
            "diaphragmatic excursion."
        ),
        "related_body_regions": ["chest_thorax", "neck_shoulders"],
    },
    {
        "id": "digestive",
        "name": "Digestive System",
        "accent": "cyan",
        "basic_function": (
            "Breaks down consumed foods into absorbable macronutrients, micronutrients, and "
            "water while supporting gut motility and energy regulation."
        ),
        "related_lifestyle_factors": [
            "Meal timing, portion size, and food composition",
            "Calories, protein, carbohydrates, and dietary fat",
            "Water intake",
            "Light post-meal movement and daily steps",
            "Stress levels and sleep consistency",
        ],
        "educational_explanation": (
            "Digestion and nutrient absorption rely on coordinated smooth-muscle motility, "
            "enzyme secretion, and adequate hydration. Balanced meals distribute energy steady "
            "across the day, while water assists luminal transit. Light walking supports "
            "gastrointestinal motility, whereas elevated psychological stress can alter gut-brain "
            "signaling."
        ),
        "related_body_regions": ["abdomen_core"],
    },
    {
        "id": "skeletal",
        "name": "Skeletal System",
        "accent": "cyan",
        "basic_function": (
            "Provides structural framework, protects vital organs, anchors muscles for leverage, "
            "and serves as a mineral reservoir."
        ),
        "related_lifestyle_factors": [
            "Weight-bearing physical activity and steps",
            "Prolonged sitting posture and spinal loading",
            "Overall nutrition and protein/energy adequacy",
            "Body weight load distribution",
        ],
        "educational_explanation": (
            "Bone tissue responds continuously to mechanical strain through remodeling processes. "
            "Weight-bearing movement such as walking, running, or resistance training places "
            "healthy mechanical signals on the skeleton, particularly in the spine and lower "
            "limbs. Prolonged static sitting alters spinal alignment and hip flexor tension."
        ),
        "related_body_regions": ["spine_back", "chest_thorax", "lower_limbs", "upper_limbs"],
    },
    {
        "id": "nervous",
        "name": "Nervous System",
        "accent": "red",
        "basic_function": (
            "Coordinates sensory perception, cognitive focus, motor control, autonomic balance, "
            "and stress responses across all organ systems."
        ),
        "related_lifestyle_factors": [
            "Sleep duration and self-reported sleep quality",
            "Perceived stress level, focus level, and mood",
            "Physical activity and movement breaks",
            "Hydration and steady nutrient availability",
        ],
        "educational_explanation": (
            "The central and autonomic nervous systems integrate sleep-wake cycles, cognitive "
            "load, and physical exertion. Sufficient restorative sleep supports memory "
            "consolidation, reaction speed, and emotional regulation. Regular movement promotes "
            "neurotransmitter balance and helps modulate autonomic stress arousal."
        ),
        "related_body_regions": ["head_brain", "spine_back", "neck_shoulders"],
    },
]

BODY_REGIONS: List[Dict[str, Any]] = [
    {
        "id": "head_brain",
        "name": "Head & Cranial Region",
        "primary_systems": ["nervous", "cardiovascular"],
        "summary": "Central command for cognitive focus, sleep-wake regulation, sensory processing, and autonomic control.",
        "relevant_factors": ["Sleep duration & quality", "Focus level", "Stress level", "Hydration"],
    },
    {
        "id": "neck_shoulders",
        "name": "Neck & Shoulders",
        "primary_systems": ["muscular", "nervous", "respiratory"],
        "summary": "Supports cervical posture, upper-limb stabilization, and accessory breathing muscles.",
        "relevant_factors": ["Sitting duration", "Occupation posture", "Stress tension", "Upper-body activity"],
    },
    {
        "id": "chest_thorax",
        "name": "Chest & Thorax",
        "primary_systems": ["cardiovascular", "respiratory", "skeletal"],
        "summary": "Houses the heart and lungs within the protective rib cage, driving oxygen transport and circulation.",
        "relevant_factors": ["Aerobic activity", "Exercise intensity", "Sitting posture", "Stress & breathing"],
    },
    {
        "id": "abdomen_core",
        "name": "Abdomen & Digestive Core",
        "primary_systems": ["digestive", "muscular"],
        "summary": "Coordinates nutrient breakdown, hydration absorption, and core trunk stabilization.",
        "relevant_factors": ["Meal composition & timing", "Water intake", "Core movement", "Stress levels"],
    },
    {
        "id": "spine_back",
        "name": "Spine & Posterior Chain",
        "primary_systems": ["skeletal", "nervous", "muscular"],
        "summary": "Central structural axis protecting the spinal cord while transmitting loads during sitting and movement.",
        "relevant_factors": ["Sitting duration", "Daily steps", "Physical activity", "Sleep posture"],
    },
    {
        "id": "upper_limbs",
        "name": "Upper Limbs & Arms",
        "primary_systems": ["muscular", "skeletal", "cardiovascular"],
        "summary": "Enables functional reach, lifting, resistance loading, and peripheral circulation.",
        "relevant_factors": ["Resistance or sports activity", "Protein intake", "Movement breaks"],
    },
    {
        "id": "lower_limbs",
        "name": "Lower Limbs & Legs",
        "primary_systems": ["muscular", "skeletal", "cardiovascular"],
        "summary": "Primary locomotor engine driving weight-bearing movement, balance, and venous blood return.",
        "relevant_factors": ["Daily steps", "Active minutes", "Prolonged sitting", "Running/walking/cycling"],
    },
]

CAUSE_EFFECT_CHAINS: List[Dict[str, Any]] = [
    {
        "id": "sleep_deficit_cognition",
        "factor_key": "sleep",
        "lifestyle_factor": "Insufficient or Fragmented Sleep",
        "physiological_process": (
            "Reduced slow-wave and REM sleep cycles limit neural metabolic clearance and "
            "autonomic parasympathetic recovery overnight."
        ),
        "related_system_id": "nervous",
        "related_system_name": "Nervous System",
        "possible_effect": (
            "Lower daytime cognitive focus, heightened perceived stress sensitivity, and "
            "slower neuromuscular reaction readiness."
        ),
        "general_evidence_note": (
            "Established sleep physiology links short or low-quality sleep with reduced next-day "
            "alertness across populations; individual sensitivity varies."
        ),
        "metric_key": "avg_sleep_hours",
    },
    {
        "id": "aerobic_activity_circulation",
        "factor_key": "physical_activity",
        "lifestyle_factor": "Regular Moderate-to-Vigorous Physical Activity",
        "physiological_process": (
            "Sustained rhythmic muscle contraction increases heart rate, stroke volume, and "
            "pulmonary ventilation to match cellular oxygen demand."
        ),
        "related_system_id": "cardiovascular",
        "related_system_name": "Cardiovascular System",
        "possible_effect": (
            "Supports aerobic endurance, vascular responsiveness, and efficient oxygen delivery "
            "during daily tasks."
        ),
        "general_evidence_note": (
            "General exercise science associates consistent aerobic training with favorable "
            "cardiorespiratory conditioning over weeks to months."
        ),
        "metric_key": "avg_active_minutes",
    },
    {
        "id": "prolonged_sitting_load",
        "factor_key": "sitting",
        "lifestyle_factor": "Prolonged Uninterrupted Sitting",
        "physiological_process": (
            "Extended static posture reduces lower-limb muscle pump activity and sustains "
            "flexion load across lumbar and cervical structures."
        ),
        "related_system_id": "skeletal",
        "related_system_name": "Skeletal System",
        "possible_effect": (
            "May contribute to postural stiffness, reduced lower-body circulation, and lower "
            "daily non-exercise energy expenditure."
        ),
        "general_evidence_note": (
            "Ergonomic and sedentary-behavior research links long uninterrupted sitting blocks "
            "with musculoskeletal stiffness; frequent movement breaks help offset static load."
        ),
        "metric_key": "avg_sitting_minutes",
    },
    {
        "id": "nutrition_muscle_recovery",
        "factor_key": "nutrition",
        "lifestyle_factor": "Balanced Protein & Energy Intake",
        "physiological_process": (
            "Digested amino acids and carbohydrates supply substrates for muscle protein "
            "synthesis and glycogen replenishment after movement."
        ),
        "related_system_id": "muscular",
        "related_system_name": "Muscular System",
        "possible_effect": (
            "Supports muscular maintenance, post-activity recovery, and sustained physical output."
        ),
        "general_evidence_note": (
            "Nutritional physiology demonstrates that dietary protein and adequate energy "
            "support tissue repair alongside physical activity."
        ),
        "metric_key": "avg_protein_g",
    },
    {
        "id": "hydration_digestive_transit",
        "factor_key": "hydration",
        "lifestyle_factor": "Consistent Daily Hydration & Meal Rhythm",
        "physiological_process": (
            "Adequate fluid availability supports enzymatic secretions, nutrient dissolution, "
            "and smooth-muscle peristalsis along the gastrointestinal tract."
        ),
        "related_system_id": "digestive",
        "related_system_name": "Digestive System",
        "possible_effect": (
            "Helps maintain digestive comfort, steady nutrient absorption, and daytime energy stability."
        ),
        "general_evidence_note": (
            "General gastrointestinal physiology recognizes fluid intake and regular eating "
            "patterns as supportive of normal digestive transit."
        ),
        "metric_key": "avg_water_ml",
    },
    {
        "id": "stress_respiratory_autonomic",
        "factor_key": "mental_wellness",
        "lifestyle_factor": "Elevated Daily Stress & Mental Load",
        "physiological_process": (
            "Perceived stress activates sympathetic nervous system signaling, shifting breathing "
            "mechanics toward faster, shallower chest patterns and raising muscle tone."
        ),
        "related_system_id": "respiratory",
        "related_system_name": "Respiratory System",
        "possible_effect": (
            "Can coincide with perceived fatigue, reduced focus, and elevated tension in the "
            "neck, shoulders, and upper chest."
        ),
        "general_evidence_note": (
            "Autonomic physiology shows bidirectional links between psychological stress, "
            "breathing rhythm, and perceived tension; self-reported logs reflect subjective experience."
        ),
        "metric_key": "avg_stress_level",
    },
    {
        "id": "daily_steps_bone_heart",
        "factor_key": "movement",
        "lifestyle_factor": "Consistent Daily Step Volume",
        "physiological_process": (
            "Repeated weight-bearing strides apply cyclical mechanical loading to bones and "
            "engage calf-muscle pumping to assist blood return."
        ),
        "related_system_id": "skeletal",
        "related_system_name": "Skeletal System",
        "possible_effect": (
            "Supports bone-remodeling stimulus, joint mobility, and baseline cardiovascular activity."
        ),
        "general_evidence_note": (
            "Population movement studies link higher daily walking volume with general metabolic "
            "and musculoskeletal support."
        ),
        "metric_key": "avg_steps",
    },
]
